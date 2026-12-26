"""Measure rendered pixels of the packaged app, including a simulated TV without filter support."""
from base64 import b64encode
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright


def rgb(page):
    png = page.screenshot(clip={'x':958,'y':538,'width':4,'height':4})
    return page.evaluate("""async b => {
      const img=new Image();
      img.src='data:image/png;base64,' + b;
      await img.decode();
      const ctx=document.createElement('canvas').getContext('2d');
      ctx.drawImage(img,0,0);
      return Array.from(ctx.getImageData(1,1,1,1).data).slice(0,3);
    }""",b64encode(png).decode())


def test(browser, path, fallback):
    errors = []
    page = browser.new_page(viewport={'width':1920,'height':1080})
    page.set_default_timeout(7000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://**/*',lambda r:r.abort())
    if fallback:
        page.add_init_script("delete CanvasRenderingContext2D.prototype.filter")
    page.add_init_script("""
        localStorage.setItem('ambiente.atenuacion','{"noche":false,"minutos":0}');
        window.realTimer=window.setTimeout;
        window.setTimeout=function(f,ms) {
          if (f.name==='siguienteFoto' && ms===10000) ms=550;
          return realTimer.apply(window,[f,ms].concat(Array.prototype.slice.call(arguments,2)));
        };
    """)
    page.goto(path)
    page.add_style_tag(content='*{transition:none!important;animation:none!important}')
    js=page.evaluate
    js("""() => {
      function sample(color) {
        const canvas = document.createElement('canvas');
        canvas.width=320; canvas.height=180;
        const c=canvas.getContext('2d');
        c.fillStyle=color; c.fillRect(0,0,320,180);
        return {src:canvas.toDataURL(), titulo:color};
      }
      const items=[sample('#d22e16'),sample('#32e040')];
      // Pixel comparisons require red first. Shuffle has a separate multi-pass test.
      localStorage.setItem('ambiente.imagen.nga-paisajes', JSON.stringify({order:'sequence'}));
      Galerias.cargar=(g,done)=>done(items);
      App.setEscena('nga-paisajes');
    }""")
    page.wait_for_selector('.foto.visible')
    def keys(*seq):
        js('seq=>seq.forEach(keyCode=>document.dispatchEvent(new KeyboardEvent("keydown",{keyCode})))',list(seq))
    assert js("App.imagen('intervalo')")==90
    initial=rgb(page)
    assert initial[0]>190 and initial[1]<60,initial
    js("App.setImagen('saturacion',0)")
    gray=rgb(page)
    assert max(gray)-min(gray)<3,gray
    js("App.setImagen('saturacion',100);App.setImagen('tono',120)")
    changed=rgb(page)
    assert changed[1]>changed[0]+50,changed
    js("App.setImagen('tono',0)")
    assert rgb(page)==initial
    keys(39,*[40]*4,13)
    assert 'Bildwechsel' in page.locator('#menu-lista li.foco').inner_text()
    keys(13,*[38]*4,13,10009,10009)
    assert js("App.imagen('intervalo')")==10
    page.wait_for_function("document.getElementById('fotoA').classList.contains('visible')")
    js("App.setImagen('intervalo',0)")
    page.wait_for_timeout(800)
    assert rgb(page)[1]>195
    js("App.setEscena('nga-marinas')")
    assert js("App.imagen('intervalo')")==90
    js("App.setEscena('nga-paisajes')")
    assert js("App.imagen('intervalo')")==0
    page.wait_for_function("document.getElementById('credito-titulo').textContent.includes('d22e16')")
    js("""() => {
        const uri=document.querySelector('.foto.visible').style.backgroundImage.slice(5,-2);
        const id=App.crearAmbiente({nombre:'Example',modo:'cuadro',paspartu:'blanco',items:[{tipo:'imagen',uri}]});
        App.setEscena(id);
        App.setImagen('saturacion',0);
    }""")
    page.wait_for_selector('.cuadro .color-output')
    assert js("App.imagen('intervalo')")==60
    assert not errors,errors
    print('Software' if fallback else 'Canvas', 'pixels',initial,gray,changed, 'timer, off, profiles and frame OK')
    page.close()


with TemporaryDirectory() as root,sync_playwright() as pw:
    with ZipFile('build/DeAmbient-Music.wgt') as z:
        z.extractall(root)
    chrome=next((Path.home()/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
    browser=pw.chromium.launch(executable_path=chrome)
    path=(Path(root)/'index.html').as_uri()
    for fallback in [False,True]:
        test(browser,path,fallback)
    browser.close()
