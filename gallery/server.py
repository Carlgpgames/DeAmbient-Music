"""TV-only original image streaming and conditional scene profile updates."""
import asyncio
import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import stat
from pathlib import Path

from aiohttp import web

ROOT = Path('/shares')
DIR_FLAGS = os.O_RDONLY | os.O_NOFOLLOW | os.O_DIRECTORY
LEGACY = tuple(os.environ.get('ART_LEGACY', 'Media').split('/'))
EXT = {'.jpg', '.jpeg', '.png', '.webp', '.bmp', '.gif'}
LIMIT = 256 * 1024
PROFILE = re.compile(r'deambient(?:-mio-[0-9]{1,16})?\.json')
HEADERS = {'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store',
           'X-Content-Type-Options': 'nosniff'}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def valid_name(name):
    return not any(0xD800 <= ord(c) <= 0xDFFF for c in name)


def entries(fd):
    with os.scandir(fd) as items:
        for item in items:
            if item.name.startswith('.') or not valid_name(item.name):
                continue
            yield item


def folder_id(parts):
    # Retain the identifiers and image URLs used by the 1.12 client.
    if parts[:-1] == LEGACY:
        return digest(parts[-1].encode())[:24]
    raw = '/'.join(parts).encode()
    tag = hmac.digest(KEY, b'directory\0' + raw, 'sha256')[:16]
    return 'v2_' + base64.urlsafe_b64encode(tag + raw).decode().rstrip('=')


def open_parts(parts):
    fd = os.open(ROOT, DIR_FLAGS)
    try:
        for part in parts:
            if not part or part.startswith('.') or '/' in part or '\0' in part:
                raise web.HTTPNotFound()
            child = os.open(part, DIR_FLAGS, dir_fd=fd)
            os.close(fd)
            fd = child
        return fd
    except BaseException:
        os.close(fd)
        raise


def resolve(folder):
    if not isinstance(folder, str):
        raise web.HTTPNotFound()
    if re.fullmatch('[a-f0-9]{24}', folder):
        fd = open_parts(LEGACY)
        try:
            for item in entries(fd):
                parts = LEGACY + (item.name,)
                if item.is_dir(follow_symlinks=False) and folder_id(parts) == folder:
                    return parts
        finally:
            os.close(fd)
    elif re.fullmatch('v2_[A-Za-z0-9_-]{23,5600}', folder):
        try:
            raw = base64.urlsafe_b64decode(folder[3:] + '===')
            parts = tuple(raw[16:].decode().split('/'))
            if hmac.compare_digest(folder_id(parts), folder):
                return parts
        except ValueError:
            pass
    raise web.HTTPNotFound()


def browse(parts):
    fd = open_parts(parts)
    try:
        folders, pictures = [], False
        for item in entries(fd):
            if item.is_dir(follow_symlinks=False):
                if os.access(item.name, os.R_OK | os.X_OK, dir_fd=fd, follow_symlinks=False):
                    folders.append({'name': item.name, 'folder': folder_id(parts + (item.name,))})
            elif parts and not pictures and Path(item.name).suffix.lower() in EXT:
                pictures = item.is_file(follow_symlinks=False)
        return {'folders': sorted(folders, key=lambda f: f['name'].casefold()), 'pictures': pictures}
    finally:
        os.close(fd)


def open_folder(folder):
    return open_parts(resolve(folder))


def images(folder, fd):
    files = []
    for name in sorted(os.listdir(fd), key=str.casefold):
        if name.startswith('.') or Path(name).suffix.lower() not in EXT or not valid_name(name):
            continue
        info = os.stat(name, dir_fd=fd, follow_symlinks=False)
        if not stat.S_ISREG(info.st_mode):
            continue
        tag = f'{folder}/{name}/{info.st_mtime_ns}/{info.st_size}'.encode()
        files.append({'name': name, 'id': hmac.digest(KEY, tag, 'sha256').hex()})
    return files


def reader(fd, name):
    handle = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
    if not stat.S_ISREG(os.fstat(handle).st_mode):
        os.close(handle)
        raise web.HTTPNotFound()
    return os.fdopen(handle, 'rb')


def replace(fd, name, data):
    temp = '.deambient-' + secrets.token_hex(12)
    handle = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o660, dir_fd=fd)
    try:
        with os.fdopen(handle, 'wb') as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp, name, src_dir_fd=fd, dst_dir_fd=fd)
        os.fsync(fd)
    except BaseException:
        if os.path.exists(f'/proc/self/fd/{fd}/{temp}'):
            os.unlink(temp, dir_fd=fd)
        raise


def operate(data):
    op = data.get('op')
    if op == 'list':
        return [dict(item, path='/'.join(LEGACY + (item['name'],)))
                for item in browse(LEGACY)['folders']]
    if op == 'browse':
        return browse(resolve(data['folder']) if 'folder' in data else ())
    folder = data.get('folder')
    fd = open_folder(folder)
    try:
        name = data.get('file', 'deambient.json')
        if not isinstance(name, str) or not PROFILE.fullmatch(name):
            raise web.HTTPBadRequest()
        if op == 'images':
            return images(folder, fd)
        try:
            with reader(fd, name) as handle:
                old = handle.read(LIMIT+1)
        except FileNotFoundError:
            old = None
        rev = digest(old) if old is not None else ''
        if old is not None and len(old) > LIMIT:
            raise web.HTTPConflict()
        if op == 'read':
            return {'revision': rev, 'profile': json.loads(old.decode('utf-8-sig')) if old is not None else None}
        config = data.get('profile')
        if op != 'save' or not isinstance(config, dict) or config.get('version') != 1:
            raise web.HTTPBadRequest()
        if data.get('revision') != rev:
            raise web.HTTPConflict()
        encoded = (json.dumps(config, ensure_ascii=False, allow_nan=False, indent=2)+'\n').encode()
        if len(encoded) > LIMIT:
            raise web.HTTPBadRequest()
        if old is not None:
            if json.loads(old.decode('utf-8-sig')).get('version') != 1:
                raise web.HTTPConflict()
            replace(fd, name+'.bak', old)
        replace(fd, name, encoded)
        return {'revision': digest(encoded)}
    finally:
        os.close(fd)


async def api(request):
    try:
        data = await request.json()
        key = data.pop('key', '') if isinstance(data, dict) else ''
        if not isinstance(key, str) or not hmac.compare_digest(key.encode(), KEY):
            raise web.HTTPForbidden()
        async with LOCK:
            result = await asyncio.to_thread(operate, data)
        return web.json_response(result, headers=HEADERS)
    except (ValueError, AttributeError, OSError, RecursionError):
        raise web.HTTPUnprocessableEntity(headers=HEADERS) from None


def original(folder, image):
    fd = open_folder(folder)
    try:
        name = next((i['name'] for i in images(folder, fd) if i['id'] == image), None)
        if not name:
            raise web.HTTPNotFound()
        return reader(fd, name), mimetypes.guess_type(name)[0] or 'application/octet-stream'
    finally:
        os.close(fd)


async def photo(request):
    try:
        file, mime = await asyncio.to_thread(original, request.match_info['folder'], request.match_info['id'])
    except OSError:
        raise web.HTTPNotFound() from None
    with file:
        response = web.StreamResponse(headers={**HEADERS, 'Content-Type': mime,
                                      'Cache-Control': 'private, max-age=86400, immutable'})
        response.content_length = os.fstat(file.fileno()).st_size
        await response.prepare(request)
        if request.method != 'HEAD':
            while chunk := await asyncio.to_thread(file.read, 256 * 1024):
                await response.write(chunk)
        return response


@web.middleware
async def local(request, handler):
    if request.remote not in (BIND, TV) or request.headers.get('Origin', 'null') not in ('null', 'file://'):
        raise web.HTTPForbidden()
    try:
        return await handler(request)
    except web.HTTPException as exc:
        exc.headers.update(HEADERS)
        raise


async def identify(request):
    return web.json_response({'service': 'deambient-art', 'host': BIND}, headers=HEADERS)


if __name__ == '__main__':
    BIND, TV = os.environ['BIND'], os.environ['TV']
    KEY = Path('/art.key').read_bytes().strip()
    assert len(KEY) == 64
    LOCK = asyncio.Lock()
    app = web.Application(middlewares=[local], client_max_size=LIMIT*2)
    app.router.add_get('/deambient', identify)
    app.router.add_post('/art', api)
    app.router.add_get('/original/{folder}/{id}', photo)
    web.run_app(app, host=BIND, port=int(os.getenv('ART_PORT', '18766')), access_log=None, print=None)
