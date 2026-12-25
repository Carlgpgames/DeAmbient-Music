"""Run the signed TV widget against an isolated bridge and simulated MA players."""
import asyncio
import sys
import tempfile
import threading
import zipfile
from pathlib import Path
from queue import Queue

from aiohttp import web
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path.cwd()))
from bridge import server

pid = '587783247'
player = dict(player_id=pid, provider='heos--test', active_source=pid, available=True,
              name='Denon AVR-X2800H', playback_state='playing', supported_features=['pause'])
queue = dict(queue_id=pid, active=True, available=True, state='playing', elapsed_time=17,
             current_item=dict(queue_item_id='first', duration=153, media_item=dict(name='First light',
                               artists=[{'name':'Demo'}], album={'name':'Album'}),
                               streamdetails=dict(audio_format=dict(content_type='mp3', sample_rate=44100,
                                                                  bit_rate=246, channels=2))))
writes = []
feeds = set()
started = Queue()


async def changed():
    for feed in list(feeds):
        if not feed.closed:
            await feed.send_json({'event':'player_updated'})


async def api(request):
    msg = await request.json()
    cmd = msg['command']
    if cmd == 'players/all':
        return web.json_response([player])
    if cmd == 'player_queues/all':
        return web.json_response([queue])
    writes.append((cmd,msg['args']))
    state = 'paused' if cmd.endswith('/pause') else 'playing'
    player['playback_state'] = state
    if cmd.startswith('player_queues/'):
        queue['state'] = state
    await changed()
    return web.json_response(None)


async def events(request):
    feed = web.WebSocketResponse()
    await feed.prepare(request)
    await feed.send_json({})
    await feed.receive_json()
    await feed.send_json({'result':True})
    feeds.add(feed)
    try:
        async for _ in feed:
            pass
    finally:
        feeds.discard(feed)
    return feed


async def local(app):
    runner = web.AppRunner(app,access_log=None)
    await runner.setup()
    await web.TCPSite(runner,'127.0.0.1',0).start()
    return runner.addresses[0][1]


async def serve():
    fake = web.Application()
    fake.router.add_post('/api',api)
    fake.router.add_get('/ws',events)
    server.HEOS_HOST = ''  # Never contact a real receiver from this test.
    server.BASE = 'http://127.0.0.1:%d' % await local(fake)
    server.BIND = server.TV = '127.0.0.1'
    server.KEY = 'test-reader'
    server.TOKEN = 'test-only'
    server.CONTROL = (Path.home()/'.local/share/deambient/control.key').read_text().strip()
    server.BUSY = asyncio.Lock()
    app = web.Application()
    app.router.add_get('/tv', server.connect)
    started.put((await local(app),asyncio.get_running_loop()))
    await asyncio.Event().wait()


def test():
    for codec, bits, rate, kbps, expected in [
        ('flac',24,96000,0,4),('flac',16,44100,0,4),('wav',8,32000,0,3),
        ('aac',0,44100,127,1),('mp3',0,44100,128,2),('opus',0,48000,192,3),('mp3',0,0,0,0)]:
        result=server.quality({'streamdetails':{'audio_format':dict(content_type=codec,bit_depth=bits,
                                                                   sample_rate=rate,bit_rate=kbps)}})
        assert result['level']==expected
    assert server.quality({}) is None
    threading.Thread(target=lambda:asyncio.run(serve()),daemon=True).start()
    port,loop=started.get(timeout=5)
    def notify():
        asyncio.run_coroutine_threadsafe(changed(),loop).result(timeout=2)
    with tempfile.TemporaryDirectory() as root, sync_playwright() as pw:
        with zipfile.ZipFile('build/DeAmbient-Music.wgt') as package:
            package.extractall(root)
        chrome=next((Path.home()/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
        browser=pw.chromium.launch(executable_path=chrome)
        page=browser.new_page(viewport={'width':1920,'height':1080})
        page.set_default_timeout(4500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://**/*',lambda r:r.abort())
        page.route('http://**/*',lambda r:r.abort())
        page.add_init_script("""
          localStorage.setItem('ambiente.escena','"aurora"');
          localStorage.setItem('ambiente.nowPlaying.aurora','{"enabled":true,"mode":"always"}');
          window.keys=new Set();
          window.tizen={tvinputdevice:{registerKey:k=>keys.add(k),unregisterKey:k=>keys.delete(k)}};
          window.WebSocket=class extends WebSocket { constructor(){super('ws://127.0.0.1:PORT/tv');window.link=this;} };
        """.replace('PORT',str(port)))
        page.goto((Path(root)/'index.html').as_uri())
        js=page.evaluate
        def press(k,repeat=False):
            js('ev=>document.dispatchEvent(new KeyboardEvent("keydown",ev))',dict(keyCode=k,repeat=repeat))
        page.wait_for_selector('#np.visible')
        assert js("keys.size===3 && keys.has('MediaPlayPause') && keys.has('MediaPause') && keys.has('MediaPlay')")
        assert js("document.body.classList.contains('oculto') && getComputedStyle(panel).opacity==='0'")
        assert page.locator('#np-format').inner_text()=='MP3 · 246 kbit/s · 44,1 kHz · Stereo'
        assert page.locator('#np-meter .filled').count()==3
        page.wait_for_timeout(550)
        page.screenshot(path='build/transport.png')
        press(19); press(19,True)
        page.wait_for_function("document.querySelector('#np-status').textContent===App.t().pausada")
        assert writes==[('player_queues/pause',{'queue_id':pid})],writes
        page.wait_for_timeout(600)
        press(19)
        page.wait_for_function("document.querySelector('#np-status').textContent===App.t().ma.playing")
        assert writes[-1]==('player_queues/play',{'queue_id':pid}) and len(writes)==2
        player.update(active_source='4', current_media={'source_id':'4','title':'Spotify test','artist':'Demo'})
        notify()
        page.wait_for_function("document.querySelector('#np-player').textContent.startsWith('Spotify')")
        assert page.locator('#np-quality').is_hidden()
        page.wait_for_timeout(550)
        press(10252)
        page.wait_for_function("document.querySelector('#np-status').textContent===App.t().pausada")
        page.wait_for_timeout(550)
        press(415)
        page.wait_for_function("document.querySelector('#np-status').textContent===App.t().ma.playing")
        assert writes[2:]==[('players/cmd/'+op,{'player_id':pid}) for op in ('pause','play')],writes
        # Switch sources without telling the TV. The bridge must check again first.
        player.update(active_source='3',current_media={'source_id':'3','title':'Radio'})
        page.wait_for_timeout(550)
        press(10252)
        page.wait_for_function("document.querySelector('#np-title').textContent==='Radio'")
        press(19)
        player.update(playback_state='idle')
        notify()
        page.wait_for_function("!document.querySelector('#np.visible')")
        press(19)
        page.wait_for_timeout(650)
        assert len(writes)==4 and not errors,(writes,errors)
        browser.close()
        print('PASS signed widget + isolated WebSocket: quality, clock, MA, HEOS Spotify, repeat, stale, radio, idle')


if __name__ == '__main__':
    test()
