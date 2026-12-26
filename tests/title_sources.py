"""Verify display preferences without any network requests or transport writes."""
import asyncio
from pathlib import Path
import sys
from unittest.mock import AsyncMock

sys.path.insert(0, str(Path.cwd()))
from bridge.server import Session


async def test():
    player = dict(player_id='demo', name='Room', active_source='demo', available=True,
                  playback_state='playing', current_media={'title':'Device'})
    item = dict(queue_item_id='entry', media_item={'name':'Station'},
                streamdetails={'stream_metadata':{'title':'Live'}})
    queue = dict(queue_id='demo', active=True, available=True, state='playing',current_item=item)
    session = Session(None,None,'')
    session.player = 'demo'
    session.api = AsyncMock(side_effect=lambda name: [player] if name=='players/all' else [queue])
    for mode,title in [('auto','Live'),('queue','Station'),('player','Device')]:
        session.metadata = mode
        data = await session.status()
        assert data['title']==title and data['track']=='entry' and not data['control']
    player['current_media'] = {}
    assert (await session.status())['title']=='Live'
    print('PASS track sources, fallback, unchanged transport')


asyncio.run(test())
