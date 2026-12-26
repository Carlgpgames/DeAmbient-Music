"""Read only the existing Music Assistant AVTransport stream."""
import asyncio
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

import aiohttp

SERVICE = 'urn:schemas-upnp-org:service:AVTransport:1'
STATES = {'PLAYING': 'playing', 'PAUSED_PLAYBACK': 'paused'}


async def _request(http, url, action):
    if action not in ('GetTransportInfo', 'GetPositionInfo'):
        raise ValueError('Read-only transport')
    body = ('<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" '
            's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">'
            f'<s:Body><u:{action} xmlns:u="{SERVICE}"><InstanceID>0</InstanceID>'
            f'</u:{action}></s:Body></s:Envelope>')
    headers = {'Connection': 'close', 'SOAPACTION': f'"{SERVICE}#{action}"',
               'Content-Type': 'text/xml; charset="utf-8"'}
    async with http.post(url, data=body, headers=headers, allow_redirects=False) as response:
        if response.status != 200:
            raise ValueError('AVTransport request failed')
        data = bytearray()
        async for chunk in response.content.iter_chunked(8192):
            data.extend(chunk)
            if len(data) > 131072:
                raise ValueError('Oversized response')
        if b'<!DOCTYPE' in data.upper() or b'\x00' in data:
            raise ValueError('Unexpected document')
        return ElementTree.fromstring(data)


async def inspect(host, origin, pid, protocol):
    """Never follow TrackURI. Only the fixed local receiver may receive SOAP."""
    url = f'http://{host}:60006/upnp/control/renderer_dvc/AVTransport'
    try:
        async with asyncio.timeout(2), aiohttp.ClientSession(
                connector=aiohttp.TCPConnector(force_close=True)) as http:
            info = await _request(http, url, 'GetTransportInfo')
            state = STATES.get(info.findtext('.//CurrentTransportState'))
            if not state:
                return None
            position = await _request(http, url, 'GetPositionInfo')
            uri = urlsplit(position.findtext('.//TrackURI') or '')
            parts = unquote(uri.path).split('/')
            # A continuous flow's item ID is its initial track, not necessarily
            # the track playing now. Pin the stream session across keypresses.
            if (uri.scheme != 'http' or uri.hostname != origin or len(parts) != 6
                    or parts[1] not in ('flow', 'single') or not parts[2] or parts[3] != pid
                    or not parts[4] or parts[5].rsplit('.', 1)[0] != protocol):
                return None
            stream = (protocol, parts[1], parts[2], parts[4])
            return state, stream
    except (aiohttp.ClientError, TimeoutError, ElementTree.ParseError, ValueError):
        return None
