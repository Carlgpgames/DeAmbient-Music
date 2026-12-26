"""Run the signed widget against the installed gallery using a disposable scene."""
import json
import os
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

art = Path(os.environ['ART_DIRECTORY'])
images = sorted((p for p in art.glob('*/*.jpg') if p.is_file()), key=lambda p:p.stat().st_size)
assert len(images) >= 2
with TemporaryDirectory(dir=art,prefix='00-check-') as d, TemporaryDirectory() as root, sync_playwright() as pw:
    parent = Path(d)
    folder = parent / 'Ä Bilder #1'
    folder.mkdir()
    (parent/'empty').mkdir()
    (parent/'hidden-link').symlink_to(folder)
    (parent/'.hidden').mkdir()
    for src,name in zip(images,['A one.jpg','B ä.jpg']):
        shutil.copyfile(src,folder/name)
    with ZipFile('build/DeAmbient-Music.wgt') as z:
        z.extractall(root)
    chrome = next((Path.home()/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
    browser = pw.chromium.launch(executable_path=chrome)
    page = browser.new_page(viewport={'width':1920,'height':1080})
    page.set_default_timeout(6500)
    errors, hits = [], []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda req: hits.append(req.method) if ':18766/' in req.url else None)
    page.route('https://**/*',lambda r:r.abort())
    page.add_init_script("""if(!localStorage.getItem('ambiente.escena'))localStorage.setItem('ambiente.escena','"aurora"')""")
    page.goto((Path(root)/'index.html').as_uri())
    js=page.evaluate
    def keys(*seq):
        js("seq=>seq.forEach(keyCode=>document.dispatchEvent(new KeyboardEvent('keydown',{keyCode})))",list(seq))
    assert not hits and not js('App.misAmbientes().length')
    keys(39,40,13)
    assert 'Server durchsuchen' in page.locator('#menu-lista').inner_text() and not hits
    keys(13)
    def choose(label):
        page.locator('#menu-lista li').filter(has_text=label).first.wait_for()
        keys(*[38]*page.locator('#menu-lista li').count())
        for i in range(page.locator('#menu-lista li').count()):
            if page.locator('#menu-lista .foco').text_content().startswith(label):
                keys(13)
                return
            keys(40)
        raise AssertionError(label)
    for segment in os.environ.get('ART_TEST_PATH','Media').split('/'):
        choose(segment)
    choose(parent.name)
    page.locator('#menu-lista li').filter(has_text=folder.name).wait_for()
    assert 'hidden' not in page.locator('#menu-lista').inner_text()
    choose('empty')
    page.locator('#menu-lista li').filter(has_text='Keine Bilder oder Unterordner').wait_for()
    keys(10009)
    assert page.locator('#menu-lista .foco').text_content()=='empty'
    choose(folder.name)
    choose('Bilder auswählen')
    page.wait_for_function("document.querySelector('#menu-lista').textContent.includes('A one')")
    assert page.locator('#menu-lista .valor').nth(1).text_content()==folder.name
    path = '/'+os.environ.get('ART_TEST_PATH','Media')+'/'+parent.name+'/'+folder.name
    assert page.locator('#menu-lista .storage').first.text_content().endswith(path)
    keys(40,13,13)
    page.locator('#buscar').fill('Atelier')
    keys(13,38)
    # A hung Tizen callback and a temporary network failure must not suppress first save.
    js("window.tizen={filesystem:{resolve(){}}}; SceneFiles.open('aurora')")
    failures=[]
    def interrupt(route):
        if not failures and json.loads(route.request.post_data)['op']=='save':
            failures.append(True)
            route.abort()
        else: route.continue_()
    page.route('**/art',interrupt)
    keys(13,13)
    page.wait_for_selector('.foto.visible')
    assert page.locator('#menu-lista li.foco .texto').text_content().startswith('Atelier')
    assert page.locator('#menu-lista li.foco .storage').text_content().endswith(path)
    cfg=folder/'deambient.json'
    def matching(fn):
        for _ in range(50):
            if cfg.exists() and fn(json.loads(cfg.read_text())):return
            page.wait_for_timeout(100)
        raise AssertionError((js('SceneFiles.detail()'),errors))
    matching(lambda c:c['order']=='shuffle' and len(c['files'])==2)
    assert failures and json.loads(cfg.read_text())['name']=='Atelier'
    page.unroute('**/art',interrupt)
    assert 'ART_KEY' not in cfg.read_text() and 'http://' not in cfg.read_text()
    last = js('localStorage.getItem("ambiente.lastImage."+App.escena())')
    assert last and '/original/v2_' in last
    page.reload()
    page.wait_for_selector('.foto.visible')
    page.wait_for_function("SceneFiles.detail().includes('Synchronisiert')")
    assert js('localStorage.getItem("ambiente.lastImage."+App.escena())') != last
    js("App.setImagen('brillo',65);App.setAtenuacion('minutos',5);App.setReloj('fecha',false)")
    matching(lambda c:c['picture']['brightness']==65 and not c['clock']['fecha'] and c['dimming']['idleMinutes']==5)
    data=json.loads(cfg.read_text())
    data['order']='sequence'
    data['files'].reverse()
    data['picture']['hue']=25
    data['intervalSeconds']=0
    data['musicAssistant']['seconds']=30
    cfg.write_text(json.dumps(data))
    js('App.reloadScene()')
    page.wait_for_function("App.imagen('tono')===25")
    assert js("App.sceneProfile().musicAssistant.seconds===30 && App.imagen('intervalo')===0")
    assert js("App.sceneProfile().files[0]")=='B ä.jpg'
    keys(39,40,40,40,40,13,40,13,40,40,40,40,13)
    assert 'Bilder verschieben' in page.locator('#menu-titulo').text_content(), (page.locator('#menu-titulo').text_content(),page.locator('#menu-lista').text_content()[:150],errors)
    keys(13,40,13)
    matching(lambda c:c['files'][0]=='A one.jpg' and c['order']=='sequence')
    keys(10009,10009,10009,10009)
    # Select the new controls using only D-pad events and the TV text field.
    def select(label):
        for _ in range(38):
            text=page.locator('#menu-lista .foco').text_content()
            if text.startswith(label):
                keys(13)
                return
            keys(40)
        raise AssertionError((label,page.locator('#menu-lista').inner_text(),errors))
    keys(39)
    select('Szene bearbeiten')
    select('Szenenname')
    keys(13)
    page.locator('#buscar').fill('Monet am Abend')
    keys(13)
    assert page.locator('#menu-lista .storage').first.text_content().endswith(path)
    select('Dateiauswahl')
    page.wait_for_function("document.querySelector('#menu-lista').textContent.includes('Auswahl speichern')")
    keys(40,40,40,13,38,38,38,13)
    matching(lambda c:c['name']=='Monet am Abend' and len(c['files'])==1 and not c['includeNew'])
    select('Dateiauswahl')
    page.wait_for_function("document.querySelector('#menu-lista').textContent.includes('Auswahl speichern')")
    keys(40,13,38,13)
    select(js('App.t().presentacion'))
    select('Rahmen')
    keys(10009)
    select(js('App.t().paspartu'))
    select(js('App.t().paspartus.negro'))
    keys(10009,10009,10009)
    matching(lambda c:c['includeNew'] and len(c['files'])==2 and c['layout']=='frame' and c['mat']=='black')
    keys(39)
    select(js('App.t().relojClima'))
    select('Uhr einblenden')
    keys(10009)
    select('Ort')
    keys(*[38]*16)
    select('Ort manuell')
    select('Breitengrad')
    keys(13)
    page.locator('#buscar').fill('47,25')
    keys(13,10009,10009,10009)
    matching(lambda c:c['clock']['visible'] and c['location']['latitude']==47.25)
    keys(39,40,40,40,13)
    select("Player-ID")
    keys(13)
    page.locator("#buscar").fill("test-player")
    keys(13,10009,10009)
    matching(lambda c:c["musicAssistant"]["player"]=="test-player")
    data['order']='reverse'
    cfg.write_text(json.dumps(data))
    js("App.setImagen('brillo',80)")
    page.wait_for_function("SceneFiles.detail().includes('extern')")
    assert json.loads(cfg.read_text())==data
    js("App.reloadScene()")
    page.wait_for_function("App.imagen('order')==='reverse'")
    cfg.write_text('{bad json')
    js('App.reloadScene()')
    page.wait_for_function("SceneFiles.detail().includes('Nur auf')")
    assert cfg.read_text()=='{bad json' and js('App.imagen("tono")')==25
    # Second scene in the same directory gets a separate file and preserves a broken primary.
    js('''() => {
      const a=App.misAmbientes()[0];
      const second=App.crearAmbiente({nombre:'Zweite',uri:a.uri,path:a.path,items:a.items});
      App.setEscena(second);
      App.setEscena('aurora');
    }''')
    for _ in range(50):
        extra=list(folder.glob('deambient-mio-*.json'))
        if extra: break
        page.wait_for_timeout(100)
    assert len(extra)==1 and json.loads(extra[0].read_text())['name']=='Zweite'
    assert cfg.read_text()=='{bad json'
    # Adopt a local scene without overwriting another scene in the same folder.
    js('''() => {
      const img = {name:'A one.jpg',tipo:'imagen',uri:new URL('music-191.png',location.href).href};
      window.localId=App.crearAmbiente({nombre:'USB',uri:'file:///USB/Alle%20Bilder',items:[img]});
      App.setEscena(localId);
      App.setImagen('brillo',70);
    }''')
    keys(39)
    select('Szene bearbeiten')
    assert 'Alle Bilder' in page.locator('#menu-lista .storage').first.text_content()
    select('Mit Serverordner verbinden')
    for segment in os.environ.get('ART_TEST_PATH','Media').split('/'):
        choose(segment)
    choose(parent.name)
    choose(folder.name)
    choose('Diesen Ordner verbinden')
    page.wait_for_function("SceneFiles.detail().includes('Synchronisiert')")
    linked = folder/('deambient-'+js('window.localId')+'.json')
    assert json.loads(linked.read_text())['picture']['brightness']==70
    assert json.loads(linked.read_text())['files']==['A one.jpg']
    assert cfg.read_text()=='{bad json' and json.loads(extra[0].read_text())['name']=='Zweite'
    assert page.locator('#menu-lista .storage').first.text_content().endswith(path)
    assert not errors,errors
    browser.close()
    print('PASS manual selection, originals, shuffle across restart, JSON round trip, conflict and broken file')
