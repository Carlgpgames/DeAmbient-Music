"""Authenticated TV metadata and narrowly scoped pause/resume."""
import asyncio
import base64
import hmac
import logging
import math
import os
import re
import time
from collections import OrderedDict
from pathlib import Path

import aiohttp
from aiohttp import web

if __package__:
    from .spotify import Receiver
else:
    from spotify import Receiver

BASE = 'http://127.0.0.1:8095'
BIND = os.getenv('BIND', '127.0.0.1')
TV = os.getenv('TV', '127.0.0.1')
CACHE = OrderedDict()
CONTROL = ''
HEOS_HOST = os.getenv('HEOS_HOST', '')
HEOS_ID = os.getenv('HEOS_ID', '587783247')
LOSSLESS = {'flac', 'alac', 'wav', 'aiff', 'ape', 'wv', 'truehd'}
LOSSY = {'mp3', 'aac', 'vorbis', 'opus', 'wma', 'wmav1', 'wmav2', 'mp2', 'ac3'}



def number(value):
    return value if type(value) in (float, int) and math.isfinite(value) and value > 0 else 0


def text(value):
    if not isinstance(value, str) or value.strip().lower() in ('unknown', 'null', 'none', 'unavailable'):
        return ''
    return value.strip()[:256]


def quality(item):
    """Match the library's four source-quality levels. MA reports kbit/s."""
    details = item.get('streamdetails') or {}
    if not isinstance(details, dict):
        return None
    audio = details.get('audio_format')
    if not isinstance(audio, dict):
        media = item.get('media_item')
        sources = media.get('provider_mappings') if isinstance(media, dict) else None
        if not isinstance(sources, list) or len(sources) != 1 or not isinstance(sources[0], dict):
            return None
        audio = sources[0].get('audio_format')
    if not isinstance(audio, dict):
        return None
    container = text(audio.get('content_type')).lower()
    codec = text(audio.get('codec_type')).lower()
    if not codec or codec == '?':
        codec = container
    if not re.fullmatch('[a-z0-9_+.-]{1,24}', codec):
        return None
    bits, rate, kbps, channels = [number(audio.get(field)) for field in
                                  ('bit_depth', 'sample_rate', 'bit_rate', 'channels')]
    label = {'vorbis': 'Vorbis', 'opus': 'Opus', 'wmav2': 'WMA'}.get(codec, codec.upper())
    lossless = codec in LOSSLESS or codec.startswith(('pcm_', 'dsd'))
    level = 0
    if codec.startswith('pcm_'):
        label = container.upper() + ' / PCM' if container and container != codec else 'PCM'
    if codec.startswith('dsd'):
        level = 4
        label = ('DSD' + str(round(rate / 44100)) if rate else 'DSD') + (' (DSF)' if container == 'dsf' else '')
    elif lossless and bits and rate:
        level = 4 if bits >= 16 and rate >= 44100 else 3
    elif codec in LOSSY and kbps:
        level = 1 if kbps < 128 else 2 if kbps < 192 else 3
    return dict(format=label, level=level, bits=bits if lossless else 0,
                rate=rate, kbps=0 if lossless else kbps, channels=channels)


def snapshot(player, queue):
    pid = player['player_id']
    state = queue.get('state')
    active = (player.get('available') and queue.get('available') and queue.get('active')
              and player.get('active_source') == pid and queue.get('queue_id') == pid
              and state in ('playing', 'paused') and player.get('playback_state') == state)
    def mapping(obj):
        return obj if isinstance(obj, dict) else {}
    item = mapping(queue.get('current_item'))
    if not active or not item.get('queue_item_id'):
        # Native HEOS sources can be playing while the MA queue is stale.
        m = mapping(player.get('current_media'))
        state = player.get('playback_state')
        if not (state in ('playing', 'paused') and player.get('available') and m):
            return {'state': 'idle'}
        # HEOS source 4 is the Spotify Connect session on this receiver.
        spotify = (str(player.get('provider', '')).split('--')[0] == 'heos'
                   and str(player.get('active_source')) == '4' and str(m.get('source_id')) == '4')
        image = re.search(r'/imageproxy/([a-f0-9]{64})', text(m.get('image_url')))
        return dict(state=state, transport='spotify' if spotify else '',
                    track=text(m.get('queue_item_id')) or text(m.get('title')),
                    title=text(m.get('title')), artist=text(m.get('artist')), album=text(m.get('album')),
                    elapsed=number(player.get('elapsed_time')), duration=number(m.get('duration')),
                    image=image.group(1) if image else '')
    media = mapping(item.get('media_item'))
    album = media.get('album') or {}
    names = media.get('artists')
    artists = ', '.join(filter(None, (text(mapping(a).get('name')) for a in names))) if isinstance(names, list) else text(names)
    stream = mapping(item.get('streamdetails')).get('stream_metadata') or {}
    if not isinstance(stream, dict):
        stream = {}
    duration = number(item.get('duration')) or number(media.get('duration'))
    elapsed = number(queue.get('elapsed_time'))
    stamp = number(queue.get('elapsed_time_last_updated'))
    if state == 'playing' and stamp:
        elapsed += max(0, time.time() - stamp)
    return dict(state=state, track=item['queue_item_id'], transport='queue', quality=quality(item),
                title=text(stream.get('title')) or text(media.get('name')) or text(item.get('name')),
                artist=text(stream.get('artist')) or text(artists),
                album=text(album.get('name') if isinstance(album, dict) else album),
                elapsed=min(elapsed, duration) if duration else elapsed, duration=duration,
                image=text(mapping(item.get('image')).get('proxy_id')))


async def cover(http, key):
    if not re.fullmatch('[a-f0-9]{64}', key):
        return ''
    if key not in CACHE:
        try:
            async with http.get(BASE + '/imageproxy/' + key + '?size=160&fmt=jpeg',
                                allow_redirects=False, timeout=3) as response:
                if response.status != 200 or response.content_type != 'image/jpeg':
                    return ''
                data = bytearray()
                async for chunk in response.content.iter_chunked(8192):
                    data.extend(chunk)
                    if len(data) > 131072:
                        return ''
                CACHE[key] = 'data:image/jpeg;base64,' + base64.b64encode(data).decode()
                if len(CACHE) > 12:
                    CACHE.popitem(last=False)
        except (aiohttp.ClientError, TimeoutError):
            return ''
    CACHE.move_to_end(key)
    return CACHE[key]


class Session:
    def __init__(self, ws, http, token, control=False):
        self.ws, self.http, self.token = ws, http, token
        self.player = ''
        self.image = None
        self.want_cover = False
        self.refresh = asyncio.Event()

        self.receiver = Receiver(HEOS_HOST, HEOS_ID, self.refresh) if HEOS_HOST else None
        self.last = 0
        self.control = control
        self.last_command = -math.inf
        self.displayed = None

    async def api(self, name):
        if name not in ('players/all', 'player_queues/all'):
            raise ValueError('read-only')
        async with self.http.post(BASE + '/api', allow_redirects=False,
                                  headers={'Authorization': 'Bearer ' + self.token},
                                  json=dict(command=name, message_id='tv', args={})) as r:
            r.raise_for_status()
            return await r.json()

    async def status(self):
        players, queues = await asyncio.gather(self.api('players/all'), self.api('player_queues/all'))
        entries = {p['player_id']: text(p.get('name')) or p['player_id'] for p in players}
        pid = self.player or ('587783247' if '587783247' in entries else next(iter(entries), ''))
        player = next((p for p in players if p['player_id'] == pid), None)
        queue = next((q for q in queues if q['queue_id'] == pid), {})
        state = snapshot(player, queue) if player else {'state': 'idle'}
        if self.receiver and pid == self.receiver.pid and self.receiver.current and player:
            local = self.receiver.current
            same = state.get('transport') == 'spotify' and state.get('title') == local['title']
            state = dict(local, image=state.get('image', '') if same else '',
                         duration=state.get('duration', 0) if same else 0,
                         elapsed=state.get('elapsed', 0) if same else 0)
            progress = self.receiver.progress
            if progress:
                drift = max(0, time.monotonic() - progress['stamp']) if local['state'] == 'playing' else 0
                state.update(duration=progress['duration'], elapsed=progress['elapsed'] + drift)
        controllable = bool(self.control and player and player.get('available') and state.get('transport') and state.get('track')
                            and not player.get('synced_to') and not player.get('active_group')
                            and 'pause' in (player.get('supported_features') or []))
        return dict(state, player=pid, players=entries, control=controllable)

    @staticmethod
    def identity(state):
        return (state['player'], state.get('track'), state.get('state'), state.get('transport'),
                state.get('title'), state.get('artist'))

    async def command(self, msg):
        if (not self.control or not self.displayed or not isinstance(msg, dict)
                or set(msg) != {'command', 'player', 'track'}):
            return False
        action = msg['command']
        if action not in ('pause', 'play') or time.monotonic() - self.last_command < .5:
            return False
        self.last_command = time.monotonic()
        expected = self.displayed
        required = 'playing' if action == 'pause' else 'paused'
        if expected[:3] != (msg['player'], msg['track'], required):
            return False
        local = self.receiver and self.receiver.pid == expected[0]
        if local:
            await self.receiver.inspect()
            if self.receiver.other_source:
                return False
        current = await self.status()
        if not current['control'] or self.identity(current) != expected or self.displayed != expected:
            return False
        # Resolve the target server-side. Never take an API path or source from the TV.
        if current['transport'] == 'queue':
            endpoint, arg = 'player_queues/', 'queue_id'
        elif current['transport'] == 'spotify':
            if local:
                self.displayed = None
                return await self.receiver.inspect(current, action)
            endpoint, arg = 'players/cmd/', 'player_id'
        else:
            return False
        self.displayed = None
        async with self.http.post(BASE + '/api', allow_redirects=False,
                                  headers={'Authorization': 'Bearer ' + self.token},
                                  json=dict(command=endpoint + action, message_id='transport',
                                            args={arg: current['player']})) as response:
            response.raise_for_status()
            return True

    async def commands(self):
        async for packet in self.ws:
            if not self.control or packet.type != aiohttp.WSMsgType.TEXT:
                return
            try:
                accepted = await self.command(packet.json())
            except (ValueError, TypeError, KeyError, OSError, AttributeError, aiohttp.ClientError):
                accepted = False
            if not accepted:
                await self.ws.send_json({'controlError': True})
            self.refresh.set()
            await asyncio.sleep(.5)

    async def events(self):
        async with self.http.ws_connect(BASE + '/ws', heartbeat=20, max_msg_size=8388608) as feed:
            await feed.receive_json(timeout=6)
            await feed.send_json(dict(command='auth', message_id='tv', args={'token': self.token}))
            reply = await feed.receive_json(timeout=6)
            if 'result' not in reply:
                return
            self.refresh.set()
            async for msg in feed:
                event = msg.json().get('event')
                if event in ('player_added', 'player_removed', 'queue_added', 'queue_updated',
                             'queue_removed', 'player_updated'):
                    self.refresh.set()
                elif event == 'queue_time_updated' and time.monotonic() - self.last > 10:
                    self.refresh.set()

    async def updates(self):
        while True:
            try:
                await asyncio.wait_for(self.refresh.wait(), timeout=25)
            except TimeoutError:
                await self.ws.send_json({'heartbeat': True})
                continue
            await asyncio.sleep(.25)
            self.refresh.clear()
            data = await self.status()
            self.last = time.monotonic()
            key = data.pop('image', '') if self.want_cover else ''
            if not self.want_cover:
                data.pop('image', None)
            if key != self.image:
                data['cover'] = await cover(self.http, key)
                self.image = key if data['cover'] else ''
            self.displayed = self.identity(data) if data.get("control") else None
            await self.ws.send_json(data)
            if not getattr(self, 'sent', False):
                self.sent = True
                print('Delivered initial player state', flush=True)


async def connect(request):
    if request.remote not in (TV, BIND):
        raise web.HTTPForbidden()
    origin = request.headers.get('Origin', 'null')
    if origin not in ('null', 'file://'):
        print('Rejected origin type:', origin.split(':')[0] if origin.startswith(('file:', 'http:', 'https:', 'widget:')) else 'other', flush=True)
        raise web.HTTPForbidden()
    ws = web.WebSocketResponse(heartbeat=20, max_msg_size=1024)
    await ws.prepare(request)
    tasks = []
    try:
        hello = await ws.receive_json(timeout=4)
        secret = hello.get('key', '')
        control = bool(CONTROL and hmac.compare_digest(secret, CONTROL))
        if not (control or hmac.compare_digest(secret, KEY)) or BUSY.locked():
            print('Session busy' if BUSY.locked() else 'Key rejected', flush=True)
            await ws.close(code=1008)
            return ws
        async with BUSY, aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=6)) as http:
            session = Session(ws, http, TOKEN, control)
            session.player = text(hello.get('player'))
            session.want_cover = hello.get('cover') is True
            tasks = [asyncio.create_task(f()) for f in (session.events, session.updates, session.commands)]
            if session.receiver and session.player in ('', session.receiver.pid):
                tasks.append(asyncio.create_task(session.receiver.listen()))
            try:
                finished, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
                for task in finished:
                    if not task.cancelled():
                        print('Session ended:', task.get_coro().__name__, type(task.exception()).__name__, flush=True)
            finally:
                for task in tasks:
                    task.cancel()
                await asyncio.gather(*tasks, return_exceptions=True)
    except (ValueError, TypeError, TimeoutError, AttributeError, ConnectionError):
        pass
    finally:
        await ws.close()
    return ws


if __name__ == '__main__':
    KEY = Path('/tv.key').read_text().strip()
    if Path('/control.key').is_file():
        CONTROL = Path('/control.key').read_text().strip()
        if len(CONTROL) < 32 or CONTROL == KEY:
            raise ValueError('Separate transport credential required')
    TOKEN = Path('/ma.token').read_text().strip()
    assert len(KEY) >= 32 and TOKEN
    BUSY = asyncio.Lock()
    app = web.Application()
    app.router.add_get('/tv', connect)
    logging.disable(logging.CRITICAL)
    web.run_app(app, host=BIND, port=18765, access_log=None, print=None)
