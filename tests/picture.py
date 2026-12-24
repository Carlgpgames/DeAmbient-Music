"""Offline regression tests for the signed widget, with no device access."""
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

UP, DOWN, RIGHT, OK, BACK = 38, 40, 39, 13, 10009
with TemporaryDirectory() as root, sync_playwright() as pw:
    with ZipFile('build/DeAmbient-Music.wgt') as package:
        package.extractall(root)
        version = ElementTree.fromstring(package.read('config.xml')).get('version')
    chrome = next((Path.home()/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
    browser = pw.chromium.launch(executable_path=chrome)
    page = browser.new_page(viewport={'width':1920,'height':1080}, device_scale_factor=0.5)
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.route('https://**/*',lambda route: route.abort())
    page.route('http://**/*',lambda route: route.abort())
    page.add_init_script("""
      window.starts=0;
      HTMLMediaElement.prototype.play=function(){window.starts++; return Promise.resolve();};
      if (!localStorage.getItem('ambiente.escena')) {
        localStorage.setItem('ambiente.escena','"aurora"');
        localStorage.setItem('ambiente.brillo','0.8');
        localStorage.setItem('ambiente.atenuacion','{"noche":false,"minutos":5}');
        localStorage.setItem('ambiente.musica','{"tipo":"radio","nombre":"Saved","url":"https://example.invalid/"}');
      }
    """)
    page.goto((Path(root)/'index.html').as_uri())
    js = page.evaluate
    def keys(*seq):
        js('''seq => seq.forEach(keyCode=>document.dispatchEvent(
          new KeyboardEvent("keydown",{keyCode,bubbles:true,cancelable:true})))''',list(seq))
    def value(key):
        return js('key => App.imagen(key)',key)
    def capture(name):
        page.wait_for_timeout(430)
        page.screenshot(path=str(Path('build')/name))
    assert not errors,errors
    assert js('App.VERSION')==version
    assert not js('Musica.habilitada()') and not js('starts')
    keys(415,10252,427,428,10233)
    assert not js('starts')
    keys(RIGHT)
    capture('menu-1.9.png')
    assert page.locator('#menu-version').inner_text()=='v'+version
    keys(DOWN,DOWN,OK)
    assert page.locator('#menu-lista li').count()==1
    keys(OK)
    assert js('Musica.habilitada()') and not js('starts')
    keys(OK,BACK,BACK)
    assert not js('Musica.habilitada()')
    assert value('brillo')==80 and js('App.atenuacion().minutos')==5
    assert not value('sombra') and page.locator('#sombra').is_hidden()
    assert js("getComputedStyle(document.querySelector('#scene-picture')).filter")=='none'
    keys(UP)
    assert value('brillo')==90
    keys(RIGHT,DOWN,DOWN,DOWN,DOWN,DOWN,OK)
    assert page.locator('#menu-titulo').text_content()=='Bild je Szene'
    keys(OK,UP,OK)
    assert value('brillo')==85
    keys(DOWN,OK,DOWN)
    assert value('tono')==0 and js('SceneColor.rgb([220,60,30])[1]')!=60
    keys(BACK)
    assert js('SceneColor.rgb([220,60,30])')==[220,60,30]
    keys(OK,DOWN,DOWN,OK,DOWN,OK,UP,OK,DOWN,OK,DOWN,OK)
    assert [value(k) for k in ['tono','saturacion','contraste']]==[10,95,105]
    assert js("getComputedStyle(document.querySelector('#np')).filter")=='none'
    keys(DOWN,OK,OK,BACK)
    assert js('App.atenuacion().noche')
    keys(DOWN,OK)
    assert value('sombra') and page.locator('#sombra').is_visible()
    assert js("document.querySelector('#sombra').style.opacity")=='0.55'
    assert page.locator('#sombra').bounding_box()['height']==648
    keys(DOWN,OK,UP,OK,DOWN,OK,DOWN,OK)
    assert [value(k) for k in ['intensidad','altura']]==[50,65]
    capture('picture-1.9.png')
    keys(BACK,BACK)
    js("App.setAtenuacion('minutos',30); App.setAtenuacion('nivelNoche',40); App.setEscena('minimal')")
    assert value('brillo')==80 and value('tono')==0 and not value('sombra')
    assert not js('App.atenuacion().noche') and js('App.atenuacion().minutos')==5
    keys(DOWN)
    js("App.setImagen('saturacion',0);App.setAtenuacion('minutos',0)")
    page.reload()
    assert not js('starts') and value('brillo')==70 and value('saturacion')==0, (js('starts'),js('App.escena()'),value('brillo'),value('saturacion'),errors)
    js("App.setEscena('aurora')")
    assert [value(k) for k in ['brillo','tono','saturacion','contraste','sombra','intensidad','altura']]==[85,10,95,105,True,50,65]
    assert js('App.atenuacion().minutos')==30 and js('App.atenuacion().nivelNoche')==40
    keys(RIGHT,*([DOWN]*5),OK,*([DOWN]*8),OK,DOWN,OK)
    assert value('brillo')==100 and not value('sombra') and value('saturacion')==100
    js("App.setEscena('minimal')")
    assert value('brillo')==70 and js('App.atenuacion().minutos')==0
    assert not errors,errors
    print('PASS', version, 'local audio opt-in, menu, preview, gradient, legacy settings, dimming, two scenes, restart, reset')
    browser.close()
