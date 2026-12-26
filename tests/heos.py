"""Use a local fake HEOS receiver. No real transport commands."""
import asyncio
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit, parse_qs

sys.path.insert(0, str(Path.cwd()))
from bridge.server import Session
from bridge.spotify import Receiver


async def main():
    # Receiver connections below point exclusively to the loopback fixture.
    pid = '123456789'
    mock = dict(sid=4, state='play', song='Current Spotify', artist='Artist')
    listeners, commands = set(), []
    async def event():
        for output in list(listeners):
            output.write((json.dumps(dict(heos=dict(command='event/player_state_changed',message='pid='+pid)))+'\r\n').encode())
            await output.drain()
    async def heos(reader, writer):
        try:
            async for raw in reader:
                request = urlsplit(raw.decode().strip())
                command = request.netloc + request.path
                args = parse_qs(request.query)
                data = {'heos':{'command':command,'result':'success','message':'pid='+pid}}
                if command == 'system/register_for_change_events':
                    listeners.add(writer)
                elif command == 'player/get_play_state':
                    data['heos']['message'] += '&state=' + mock['state']
                elif command == 'player/get_now_playing_media':
                    data['payload'] = dict(mock)
                else:
                    assert command == 'player/set_play_state' and args['pid']==[pid]
                    commands.append(args['state'][0])
                    mock['state'] = commands[-1]
                writer.write((json.dumps(data)+'\r\n').encode())
                await writer.drain()
                if command=='player/set_play_state':
                    await event()
        finally:
            listeners.discard(writer)
            writer.close()
    class Fake(Session):
        async def api(self, name):
            if name=='players/all':
                return [dict(player_id=pid, active_source=pid, available=True, supported_features=['pause'],
                             playback_state='playing',provider='heos--test')]
            return [dict(queue_id=pid, state='playing', active=True, available=True,
                         current_item=dict(queue_item_id='stale',name='Old Plex item'))]
    async with await asyncio.start_server(heos, '127.0.0.1', 0) as tcp:
        client=Fake(None,None,'test',True)
        receiver=Receiver('127.0.0.1',pid,client.refresh,port=tcp.sockets[0].getsockname()[1])
        client.receiver=receiver
        listener=asyncio.create_task(receiver.listen())
        try:
            await asyncio.wait_for(client.refresh.wait(),2)
            for op in ['pause','play']:
                state=await client.status()
                assert state['transport']=='spotify' and state['track']==mock['song']
                client.displayed=client.identity(state)
                msg=dict(command=op,player=pid,track=mock['song'])
                assert not await client.command(dict(msg,source='other'))
                assert not await client.command(dict(msg,command='stop'))
                client.control=False
                assert not await client.command(msg)
                client.control=True
                client.refresh.clear()
                assert await client.command(msg)
                await asyncio.wait_for(client.refresh.wait(),2)
                assert not await client.command(msg)
                await asyncio.sleep(.55)
            client.displayed=client.identity(await client.status())
            mock['sid']=3
            assert not await client.command(dict(msg,command='pause'))
            client.displayed=client.identity(await client.status())
            client.last_command=-10
            assert not await client.command(dict(command='pause',player=pid,track='stale'))
            assert commands==['pause','play']
            print('PASS HEOS Spotify over stale Plex, read-only key, replay, source change and command restrictions')
        finally:
            listener.cancel()
            await asyncio.gather(listener,return_exceptions=True)

asyncio.run(main())
