"""Universal WGT, D-pad navigation and simulated USB. Optional read-only tests of a real setup file."""
from pathlib import Path
import json
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

live = len(sys.argv)>1
config = (json.loads(Path(sys.argv[1]).read_text()) if live else {
    'version':1,
    'imageServer':dict(host='10.42.0.5', port=19766,key='a'*64),
    'musicAssistant':dict(host='music.home.arpa',port=19765,key='b'*64,player='room',metadata='queue')})
art,ma = config['imageServer'],config['musicAssistant']
D,U,R,OK,BACK=40,38,39,13,10009
with TemporaryDirectory() as root, sync_playwright() as pw:
    with ZipFile('build/DeAmbient-Music-1.14.0.wgt') as z:
        raw=b''.join(z.read(n) for n in z.namelist())
        assert all(s['key'].encode() not in raw for s in (art,ma))
        assert b'window.ART_KEY =' not in raw and b'window.MA_KEY =' not in raw
        assert b'window.ART_HOST =' not in raw and b'window.MA_HOST =' not in raw
        z.extractall(root)
    chrome=next((Path.home()/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
    def launch():
        return pw.chromium.launch_persistent_context(str(Path(root)/'profile'), executable_path=chrome,
            viewport={'width':1920,'height':1080})
    browser=launch()
    page=browser.new_page()
    errors,requests=[],[]
    page.set_default_timeout(6000)
    page.on('pageerror',lambda e:errors.append(e.name))
    page.route('https://**/*',lambda route:route.abort())
    def service(route):
        req=route.request
        requests.append(req.method)
        if live:
            if any(req.url=='http://%s:%d%s'%(s['host'],s['port'],path)
                   for s,path in [(art,'/art'),(ma,'/test')]):
                route.continue_()
            else:route.abort()
            return
        headers={'Access-Control-Allow-Origin':'*'}
        if req.method=='GET' and req.url.endswith('/deambient'):
            assert not req.post_data
            if 'deambient-art.local' in req.url:
                return route.fulfill(json={'service':'deambient-art','host':'172.19.0.3'},headers=headers)
            if 'deambient-ma.local' in req.url:
                return route.fulfill(json={'service':'deambient-ma','host':'10.10.0.3'},headers=headers)
            return route.abort()
        if req.method!='POST':return route.abort()
        data=json.loads(req.post_data)
        if data.get('key')=='x'*64: return route.fulfill(status=403,headers=headers)
        if req.url.endswith('/art'):
            assert data['op']=='browse'
            return route.fulfill(json={'pictures':False,'folders':[{'name':'Studio','folder':'e'*24}]},headers=headers)
        if req.url.endswith('/test'):
            return route.fulfill(json={'players':{'room':'Demo'}},headers=headers)
        route.abort()
    page.route('http://**/*',service)
    init="""
      localStorage.setItem('ambiente.escena','"aurora"');
      window.WebSocket=class {constructor(url){window.ws=this; this.url=url}
        send(s){window.hello=JSON.parse(s)} close(){}};
    """
    page.add_init_script(init)
    page.goto((Path(root)/'index.html').as_uri())
    js=page.evaluate
    js("""() => {
       window.reads=0;
       const file={name:'deambient.txt',fileSize:500,openStream(mode,ok) {
          if(mode!=='r')throw Error('mode');
          reads++; ok({bytesAvailable:usb.length,read:()=>usb,close(){}});
       }};
       window.tizen={filesystem:{
          listStorages:ok=>ok([{type:'INTERNAL',state:'MOUNTED',label:'local'},
            {type:'EXTERNAL',state:'MOUNTED',label:'stick'}]),
          resolve:(label,ok,fail,mode)=>{
            if(mode==='r' && label==='stick')ok({listFiles:done=>done([file])});else fail();
          }
       }};
    }""")
    def keys(*seq):
        js("seq=>seq.forEach(keyCode=>document.dispatchEvent(new KeyboardEvent('keydown',{keyCode})))",list(seq))
    def wait(label):
        page.locator('#menu-lista').get_by_text(label,exact=True).first.wait_for(state='attached')
    def select(label):
        keys(*[U]*20)
        for _ in range(25):
            el=page.locator('#menu-lista li.foco')
            if el.count() and el.text_content().startswith(label):
                keys(OK)
                return
            keys(D)
        raise AssertionError(label)
    def enter(label,value):
        select(label)
        keys(OK)
        if label=='Zugriffsschlüssel': assert page.locator('#buscar').get_attribute('type')=='password'
        page.locator('#buscar').fill(value)
        keys(OK)
    assert not js('reads') and not requests and not js("NowPlaying.enabled()")
    assert js("['10.3.2.1','office.local','house.lan','192.168.88.1','172.31.1.2'].every(Servers.valid)")
    assert js("['127.0.0.1','10.0.2.300','8.8.8.8','https://a.local','a:3','x@a.local','../a','0x7f000001'].every(s=>!Servers.valid(s))")
    js("window.usb='bad file'")
    keys(R)
    select('Von USB importieren')
    wait('Erneut suchen')
    assert 'ungültig' in page.locator('#menu-lista').inner_text()
    if not live:
        js('v=>window.usb=JSON.stringify(v)',dict(config,musicAssistant=dict(ma,key='x'*64)))
        select('Erneut suchen')
        wait('Verbindungen prüfen und übernehmen')
        select('Verbindungen prüfen und übernehmen')
        page.wait_for_function("document.querySelector('#menu-lista').textContent.includes('verweigert')")
        assert js("!Servers.selected('ma') && !Servers.selected('art')")
    js('v=>window.usb=String.fromCharCode(65279)+JSON.stringify(v)',config)
    select('Erneut suchen')
    wait('Verbindungen prüfen und übernehmen')
    assert js("![...Object.values(JSON.parse(usb.slice(1)))].some(s=>s.key && document.body.innerText.includes(s.key))")
    select('Verbindungen prüfen und übernehmen')
    page.wait_for_function("!!Servers.selected('art') && !!Servers.selected('ma')")
    assert js('NowPlaying.profile().player')==ma['player']
    assert js('NowPlaying.profile().metadata')==ma['metadata']
    for endpoint in (art,ma):
        assert endpoint['key'] not in js('JSON.stringify(App.sceneProfile())')
    assert not js('NowPlaying.enabled()')
    browser.close()
    browser=launch()
    page=browser.new_page()
    page.set_default_timeout(6000)
    page.on('pageerror',lambda e:errors.append(e.name))
    page.route('https://**/*',lambda route:route.abort())
    page.route('http://**/*',service)
    page.add_init_script(init)
    page.goto((Path(root)/'index.html').as_uri())
    js=page.evaluate
    assert js('NowPlaying.profile().player')==ma['player']
    assert js("!!Servers.selected('art') && !!Servers.selected('ma')")
    keys(R)
    select('Szene erstellen')
    select('Server durchsuchen')
    page.wait_for_function("!!document.querySelector('#menu-lista .foco')")
    keys(BACK,BACK)
    select('Music Assistant')
    select('Music Assistant')
    js('ws.onopen()')
    assert js('ws.url')=='ws://%s:%d/tv'%(ma['host'],ma['port'])
    assert js('hello.player')==ma['player']
    assert js("Object.keys(hello).every(k=>['key','player','cover','metadata'].includes(k))")
    if not live:
        assert js('hello.metadata')=='queue'
        select('Titelerkennung')
        select('Server automatisch suchen')
        wait('10.10.0.3:18765')
        keys(BACK,BACK,BACK)
        select('Einstellungen')
        select('Bildserver')
        select('Server automatisch suchen')
        wait('172.19.0.3:18766')
        select('172.19.0.3:18766')
        assert 'Nicht eingerichtet' in page.locator('#menu-lista').inner_text()
        keys(BACK,BACK)
        select('Server manuell hinzufügen')
        enter('IP-Adresse oder Hostname','photos.local')
        enter('Port','29876')
        enter('Zugriffsschlüssel','d'*64)
        select('Verbindung testen')
        page.wait_for_function("document.querySelector('#menu-lista').textContent.includes('Freigaben')")
        select('Speichern und verwenden')
        page.wait_for_function("Servers.selected('art').port===29876")
        assert js("Servers.list('art').length") == 2
        select('photos.local:29876')
        enter('Port','29877')
        assert 'Nicht eingerichtet' in page.locator('#menu-lista').inner_text()
        keys(BACK)
        select('photos.local:29876')
        select('Server entfernen')
        select('Erneut OK zum Entfernen')
        assert js("Servers.list('art').length") == 1
    assert not errors,errors
    print('PASS universal WGT, USB, hidden keys, persistence, gallery, metadata', 'real endpoints' if live else 'mock LAN, discovery, auth failure, add, test, use & remove')
    browser.close()
