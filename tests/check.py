"""Run from the repository root on the bridge host. Only reads MA and opens local browser pages."""
import asyncio
import json
import sys
import tempfile
import time
import threading
from queue import Queue
import zipfile
from pathlib import Path

import aiohttp
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path.cwd()))
from bridge.server import Session, snapshot, cover

home = Path.home()
private = home/'.local/share/deambient'
env = dict(line.split('=', 1) for line in Path('bridge/.env').read_text().splitlines() if '=' in line)
addr = 'ws://%s:%s/tv' % (env['BIND'],env.get('MA_PORT','18765'))


def isolated_proxy():
    # Keep the installed TV's single active session intact during regression runs.
    from bridge import server
    from aiohttp import web
    ready = Queue()

    async def serve():
        server.BIND = server.TV = '127.0.0.1'
        server.KEY = (private/'tv.key').read_text().strip()
        server.CONTROL = (private/'control.key').read_text().strip() if (private/'control.key').exists() else ''
        server.TOKEN = (private/'ma.token').read_text().strip()
        server.BUSY = asyncio.Lock()
        app = web.Application()
        app.router.add_get('/tv',server.connect)
        runner = web.AppRunner(app,access_log=None)
        await runner.setup()
        await web.TCPSite(runner,'127.0.0.1',0).start()
        ready.put(runner.addresses[0][1])
        await asyncio.Event().wait()

    threading.Thread(target=lambda: asyncio.run(serve()), daemon=True).start()
    return 'ws://127.0.0.1:%d/tv' % ready.get(timeout=5)



async def sample():
    async with aiohttp.ClientSession() as http:
        async with http.ws_connect(addr, origin='null') as ws:
            await ws.send_json(dict(key='invalid'))
            assert (await ws.receive(timeout=4)).data == 1008
        try:
            await http.ws_connect(addr, origin='https://example.org')
            raise AssertionError('foreign origin accepted')
        except aiohttp.WSServerHandshakeError as err:
            assert err.status == 403
        session = Session(None, http, (private/'ma.token').read_text().strip())
        actual = await session.status()
        async with http.ws_connect(addr, origin='null') as ws:
            await ws.send_json(dict(key=(private/'tv.key').read_text().strip()))
            received = await ws.receive_json(timeout=8)
            for k in ('players','player','state','title','artist'):
                assert actual.get(k) == received.get(k)
            print('Live MA and proxy agree:',received['players'],received['state'])
        player = next(p for p in await session.api('players/all') if p['player_id']==actual['player'])
        queue = next(q for q in await session.api('player_queues/all') if q['queue_id']==actual['player'])
        # Change only the local in-memory copy of the last entry.
        player.update(available=True,playback_state='playing',active_source=player['player_id'])
        queue.update(state='playing',active=True,available=True,elapsed_time=42,elapsed_time_last_updated=time.time())
        assert snapshot(player,dict(queue,current_item=None))['state'] in ('idle','playing')
        assert snapshot(dict(player,available=False),queue)=={'state':'idle'}
        data = snapshot(player,queue)
        assert data['title'] and data['artist'] and data['album'] and data['duration']>45
        key = data.pop('image')
        data['cover'] = await cover(http,key)
        assert data['cover'].startswith('data:image/jpeg') and await cover(http,key)==data['cover']
        assert not await cover(http,'../')
        return dict(data,player=actual['player'],players=actual['players'])


def run(root, data):
    with sync_playwright() as playwright:
        chrome = next((home/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
        browser = playwright.chromium.launch(executable_path=chrome)
        page = browser.new_page(viewport={'width':1920,'height':1080})
        if '--isolated' in sys.argv:
            page.add_init_script("window.WebSocket=class extends WebSocket { constructor(){ super("+json.dumps(addr)+"); } }")
        page.set_default_timeout(15000)
        errors, sockets = [], []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('websocket',lambda ws: sockets.append(ws.url))
        page.goto((root/'index.html').as_uri())
        page.wait_for_selector('.foto.visible')
        assert page.evaluate('''() => {
          let image=getComputedStyle(document.querySelector('.foto.visible'),'::after');
          return image.width==='1920px' && image.height==='1080px';
        }''')
        assert not sockets and page.evaluate("App.idioma()")=='de'
        def keys(*codes):
            for k in codes:
                page.evaluate("k=>document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:k,bubbles:true,cancelable:true}))",k)
        def pref():
            return page.evaluate("JSON.parse(localStorage.getItem('ambiente.nowPlaying.' + App.escena()))")
        assert page.evaluate("document.body.classList.contains('oculto')")
        keys(13)
        assert not page.evaluate("document.body.classList.contains('oculto')")
        keys(13,39,40,40,40,13)
        assert page.locator('#menu-titulo').text_content().strip()=='Music Assistant', (page.locator('#menu-titulo').text_content(),errors)
        keys(13)
        assert pref()['enabled'] and pref()['mode']=='auto'
        page.wait_for_function("document.querySelector('#menu-lista').innerText.includes('Denon')")
        page.screenshot(path=str(private/'menu.png'))
        keys(40,40,13,40,40,13)
        assert pref()['seconds']==15 and pref()['player']==data['player']
        keys(10009,10009)
        page.reload()
        assert page.evaluate('NowPlaying.enabled()') and pref()['seconds']==15
        print('Gallery, live subscription, remote, menu and persistence OK')
        page.add_init_script("""window.WebSocket=class {
          constructor(){ this.readyState=1; window.count=(window.count||0)+1; window.link=this; setTimeout(()=>this.onopen && this.onopen(),5); }
          send(s){ window.requests=(window.requests||[]).concat([Object.keys(JSON.parse(s)).sort().join(',')]); }
          close(){}
        }""")
        page.evaluate("""localStorage.setItem('ambiente.nowPlaying.' + App.escena(),JSON.stringify({enabled:true,seconds:5}))""")
        page.reload()
        page.wait_for_selector('.foto.visible')
        page.wait_for_function('window.requests')
        def update(**changes):
            page.evaluate("o=>link.onmessage({data:JSON.stringify(o)})",dict(data,**changes))
        before = page.locator('#fotos').bounding_box()
        update(quality={'format':'FLAC','bits':24,'rate':96000,'channels':2,'level':4})
        assert page.locator('#np-format').inner_text()=='FLAC · 24 Bit · 96 kHz · Stereo'
        assert page.locator('#np-meter .filled').count()==4
        page.wait_for_selector('#np.visible')
        page.wait_for_function("document.getElementById('np-cover').naturalWidth>0")
        page.wait_for_timeout(1300)
        assert page.locator('#np-elapsed').inner_text()=='00:43'
        assert page.locator('#np-title').inner_text()==data['title']
        assert page.locator('#np-byline').inner_text().endswith(data['album'])
        assert page.locator('#fotos').bounding_box()==before==dict(x=0,y=0,width=1920,height=1080)
        keys(37)
        assert not page.locator('#np.visible').count()
        keys(37)
        update(state='paused')
        page.wait_for_timeout(1100)
        assert page.locator('#np-elapsed').inner_text()=='00:42'
        update(title='Test · Neuer Titel')
        page.wait_for_timeout(1100)
        page.screenshot(path=str(private/'display.png'))
        page.wait_for_function("!document.querySelector('#np.visible')",timeout=6000)
        update(title='A'*200, artist=None, album=None, duration=0, cover='')
        assert page.locator('#np.visible').count() and page.locator('#np-track').is_hidden()
        assert page.locator('#np-left').inner_text()=='LIVE'
        update(state='idle')
        assert not page.locator('#np.visible').count()
        update()
        page.evaluate('link.onclose()')
        assert not page.locator('#np.visible').count() and page.locator('.foto.visible').count()
        page.wait_for_function('window.count===2')
        update()
        assert page.locator('#np.visible').count()
        assert set(page.evaluate('window.requests'))=={'cover,key,player'}
        keys(39,40,40,40,13,40,13)
        assert pref()['mode']=='off'
        keys(10009,10009,37)
        assert not page.locator('#np.visible').count()
        keys(39,40,40,40,13,40,13,10009,10009)
        assert pref()['mode']=='always'
        page.wait_for_timeout(100)
        update()
        page.wait_for_timeout(5200)
        assert page.locator('#np.visible').count()
        keys(37)
        assert not page.locator('#np.visible').count()
        keys(39,40,40,40,13,13,10009,10009)
        assert not pref()['enabled']
        page.evaluate("App.setIdioma('en')")
        keys(39,40,40,40,13)
        assert 'Playback bar' in page.locator('#menu-lista').inner_text()
        assert not errors, errors
        print('Simulated track, pause, interpolation, cover, timeout, live, offline, reconnect and off OK')
        browser.close()


if __name__=='__main__':
    if '--isolated' in sys.argv:
        addr = isolated_proxy()
    with tempfile.TemporaryDirectory() as tmp:
        with zipfile.ZipFile('build/DeAmbient-Music.wgt') as z:
            z.extractall(tmp)
        run(Path(tmp),asyncio.run(sample()))
