"""Simulate a lagging Music Assistant queue and the HA library's transport services."""
import asyncio
from pathlib import Path
import sys
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
from xml.etree import ElementTree

sys.path.insert(0, str(Path.cwd()))
from bridge import dlna, server


async def main():
    pid = '123'
    protocol = 'uuid:receiver'
    actual = 'PLAYING'
    flow = 'first'
    calls = []
    parked = False
    opening = False
    receiver = SimpleNamespace(host='127.0.0.1', pid=pid, current=None, other_source=False,
                               inspect=AsyncMock())

    async def read(http, url, action):
        if action == 'GetTransportInfo':
            return ElementTree.fromstring(f'<r><CurrentTransportState>{actual}</CurrentTransportState></r>')
        assert action == 'GetPositionInfo'
        return ElementTree.fromstring(f'<r><TrackURI>http://127.0.0.1:8097/flow/{flow}/{pid}/start/{protocol}.flac</TrackURI></r>')

    class Response:
        status = 200

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            pass

    def post(url, *, json, allow_redirects):
        nonlocal actual, parked, opening
        assert not allow_redirects and url == 'http://127.0.0.1:8123/api/webhook/test'
        if parked:
            assert json.pop('parked') == 'library://track/7'
            parked, opening = False, True
        assert set(json) == {'action', 'queue'} and json['queue'] == pid
        calls.append(json['action'])
        actual = 'PAUSED_PLAYBACK' if json['action'] == 'pause' else 'PLAYING'
        return Response()

    class Fake(server.Session):
        async def api(self, name):
            nonlocal opening
            if parked:
                if name == 'players/all':
                    return [dict(player_id=pid, active_source=pid, available=True, supported_features=['pause'],
                                 playback_state='idle')]
                return [dict(queue_id=pid, state='idle', active=True, available=True, elapsed_time=91, resume_pos=91,
                             current_item=dict(queue_item_id='song', name='Plex', media_item={'uri':'library://track/7'}))]
            if opening and name == 'player_queues/all':
                opening = False
                return []
            if name == 'players/all':
                return [dict(player_id=pid, active_source=pid, available=True, supported_features=['pause'],
                             playback_state='playing', active_output_protocol=protocol)]
            return [dict(queue_id=pid, state='playing', active=True, available=True,
                         current_item=dict(queue_item_id='song', name='Plex'))]

    for forbidden in ('Play', 'Pause', 'Stop', 'SetAVTransportURI'):
        try:
            await dlna._request(None, '', forbidden)
        except ValueError:
            continue
        raise AssertionError(forbidden)

    with patch.object(server, 'BIND', '127.0.0.1'), patch.object(server, 'HA_WEBHOOK', 'test'), \
            patch.object(dlna, '_request', read):
        client = Fake(None, SimpleNamespace(post=post), 'unused', True)
        client.receiver = receiver
        client.player = pid

        async def display():
            state, stream = await client.status(with_stream=True)
            assert stream and 'first' not in str(state)
            client.displayed = client.identity(state, stream)
            client.last_command = -100
            return state['state']

        for action, before in [('pause', 'playing'), ('play', 'paused')]:
            assert await display() == before
            assert await client.command(dict(command=action, player=pid, track='song'))
        assert await display() == 'playing'
        flow = 'another'
        assert not await client.command(dict(command='pause', player=pid, track='song'))
        await display()
        receiver.other_source = True
        assert not await client.command(dict(command='pause', player=pid, track='song'))
        assert calls == ['pause', 'play']
        receiver.other_source = False
        parked = True
        assert await display() == 'paused'
        assert await client.command(dict(command='play', player=pid, track='song'))
        assert calls == ['pause', 'play', 'play']
    print('PASS: HA-only DLNA play and pause, delayed MA state, changed stream, source change')


if __name__ == '__main__':
    asyncio.run(main())
