"""Optional local HEOS transport for Spotify Connect on one fixed receiver."""
import asyncio
import json
import re
import time
from urllib.parse import parse_qsl


def fields(packet):
    return dict(parse_qsl(packet['heos'].get('message', '')))


def spotify_state(media, state):
    if str(media.get('sid')) != '4' or state not in ('play', 'pause'):
        return None
    def value(key):
        raw = media.get(key)
        return raw.strip()[:256] if isinstance(raw, str) else ''
    title = value('song') or value('station') or 'Spotify'
    return dict(transport='spotify', state='playing' if state == 'play' else 'paused',
                track=value('mid') or title, title=title, artist=value('artist'), album=value('album'))


class Receiver:
    def __init__(self, host, pid, refresh, port=1255):
        if not re.fullmatch(r'-?[0-9]{1,16}', pid):
            raise ValueError('Invalid HEOS id')
        self.host, self.port, self.pid = host, port, pid
        self.refresh = refresh
        self.current = None
        self.other_source = False
        self.progress = {}

    async def request(self, reader, writer, path):
        writer.write(('heos://' + path + '\r\n').encode())
        await writer.drain()
        while True:
            packet = json.loads(await reader.readline())
            header = packet['heos']
            if header.get('command') != path.split('?')[0]:
                continue
            if 'command under process' in header.get('message', '').lower():
                continue
            if header.get('result') != 'success':
                raise ValueError('HEOS request failed')
            return packet

    async def inspect(self, expected=None, action=None):
        # No input, power, volume, account, URI or playlist commands.
        async with asyncio.timeout(2):
            reader, writer = await asyncio.open_connection(self.host, self.port)
            try:
                suffix = '?pid=' + self.pid
                media = (await self.request(reader, writer, 'player/get_now_playing_media' + suffix))['payload']
                state = fields(await self.request(reader, writer, 'player/get_play_state' + suffix))
                current = spotify_state(media, state.get('state'))
                self.other_source = (state.get('state') in ('play', 'pause')
                                     and str(media.get('sid')) not in ('4', '1024'))
                if current != self.current:
                    if not current or not self.current or current['track'] != self.current['track']:
                        self.progress = {}
                    elif self.progress and current['state'] != self.current['state']:
                        now = time.monotonic()
                        if self.current['state'] == 'playing':
                            self.progress['elapsed'] += max(0, now - self.progress['stamp'])
                        self.progress['stamp'] = now
                    self.current = current
                    self.refresh.set()
                if expected is None:
                    return current
                if not current or any(expected.get(k) != v for k, v in current.items()):
                    return False
                if action not in ('play', 'pause') or (action == 'play') != (current['state'] == 'paused'):
                    return False
                await self.request(reader, writer, 'player/set_play_state' + suffix + '&state=' + action)
                return True
            finally:
                writer.close()

    async def listen(self):
        # Change subscriptions live only for this TCP connection.
        delay = 2
        while True:
            writer = None
            try:
                async with asyncio.timeout(4):
                    reader, writer = await asyncio.open_connection(self.host, self.port)
                    await self.request(reader, writer, 'system/register_for_change_events?enable=on')
                    await self.inspect()
                delay = 2
                async for line in reader:
                    packet = json.loads(line)
                    args = fields(packet)
                    if args.get('pid') != self.pid:
                        continue
                    event = packet['heos']['command']
                    if event in ('event/player_now_playing_changed', 'event/player_state_changed'):
                        await self.inspect()
                    elif event == 'event/player_now_playing_progress' and self.current:
                        if time.monotonic() - self.progress.get('stamp', 0) > 10:
                            self.progress = dict(elapsed=max(0, int(args.get('cur_pos', 0))) / 1000,
                                                 duration=max(0, int(args.get('duration', 0))) / 1000,
                                                 stamp=time.monotonic())
                            self.refresh.set()
            except (OSError, KeyError, TypeError, ValueError, AttributeError):
                pass
            finally:
                if writer:
                    writer.close()
                if self.current:
                    self.current = None
                    self.progress = {}
                    self.refresh.set()
            await asyncio.sleep(delay)
            delay = min(60, delay * 2)
