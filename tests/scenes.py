"""Signed widget in an offline browser. Scene upgrades and a simulated MA subscription."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

D, R, OK, BACK = 40, 39, 13, 10009

with TemporaryDirectory() as root, sync_playwright() as pw:
    with ZipFile('build/DeAmbient-Music.wgt') as package:
        assert 'js/light.js' not in package.namelist()
        package.extractall(root)
    chrome = next((Path.home()/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
    browser = pw.chromium.launch_persistent_context(str(Path(root)/'profile'), executable_path=chrome,
        viewport={'width':1920,'height':1080},device_scale_factor=.5)
    page = browser.new_page()
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.route('https://**/*',lambda r:r.abort())
    page.route('http://**/*',lambda r:r.abort())
    page.add_init_script("""
      if (!localStorage.getItem('ambiente.escena')) {
        localStorage.setItem('ambiente.escena','"aurora"');
        localStorage.setItem('ambiente.atenuacion','{"noche":false,"minutos":0}');
        localStorage.setItem('ambiente.nowPlaying','{"enabled":true,"seconds":15,"transparency":40}');
      }
      window.WebSocket=class {
        constructor(url) { this.url=url; window.conn=this; }
        send(data) { this.fields=Object.keys(JSON.parse(data)).sort().join(','); }
        close() { this.closed=true; }
      };
    """)
    page.goto((Path(root)/'index.html').as_uri())
    js=page.evaluate
    def keys(*seq):
        js('seq=>seq.forEach(keyCode=>document.dispatchEvent(new KeyboardEvent("keydown",{keyCode})))',list(seq))
    def pref(scene):
        return js("id=>JSON.parse(localStorage.getItem('ambiente.nowPlaying.'+id))",scene)
    assert not errors,errors
    assert js('NowPlaying.enabled() && !window.RoomLight && !App.setLight')
    js("""window.first=conn;conn.onopen();
       conn.onmessage({data:JSON.stringify({player:'A',players:{A:'Denon'},state:'playing',title:'Test'})})""")
    assert js("conn.fields")== 'cover,key,player'
    keys(R,D,D,D,OK)
    assert 'Nur für diese Szene · Polarlicht' in page.locator('#menu-scene').inner_text()
    keys(D,OK,D,OK,D,OK,D,OK,D,OK,D,OK,D,OK,D,OK,D)
    assert page.locator('#menu-scene').is_visible()
    js("""window.firstService = Servers.selected('ma'); Servers.save({type:'ma',host:'192.168.1.42',port:18765,key:'demo'.repeat(16)});
       NowPlaying.setServer('192.168.1.42')""")
    a=pref('aurora')
    assert a==dict(enabled=True,mode='off',player='',metadata='auto',changes=False,seconds=30,cover=False,
                   progress=False,transparency=55,size=31,server='192.168.1.42'),a
    assert js("first.closed && !first.onmessage && !document.querySelector('#np.visible')")
    keys(BACK,BACK)
    js("Servers.save(firstService);App.setEscena('minimal')")
    assert js("NowPlaying.enabled() && NowPlaying.server()===Servers.address(firstService)")
    keys(R,D,D,D,OK,OK,BACK,BACK)
    b=pref('minimal')
    assert not b['enabled'] and b['seconds']==15 and b['mode']=='auto' and b['cover'] and b['progress']
    assert b['size']==26 and b['transparency']==40 and b['player']==''
    js("App.setEscena('aurora'); App.setImagen('brillo',75)")
    page.reload(wait_until='load')
    assert js("NowPlaying.server()==='192.168.1.42' && conn.url==='ws://192.168.1.42:18765/tv'"),(js("App.escena()"),pref("aurora"),errors)
    # Hidden bar keeps the transport active, without loading the artwork.
    js("conn.onopen();conn.onmessage({data:JSON.stringify({player:'A',state:'playing',title:'Test'})})")
    assert not page.locator('#np.visible').count()
    assert pref('aurora')==a and pref('minimal')==b
    assert js("JSON.parse(localStorage.getItem('ambiente.nowPlaying')).seconds")==15
    print('PASS all MA preferences, legacy migration, menu scope, scene change and restart')
    # A saved 1.10.1 profile must keep the manual value and all other settings.
    js("""localStorage.setItem('ambiente.imagen.aurora', JSON.stringify({
        brillo:75, tono:25, saturacion:80, contraste:115, sombra:true, intensidad:45, altura:60,
        light:{enabled:true, min:15, max:55, offset:-20, daylight:500},
        atenuacion:{noche:false, minutos:0, nivelNoche:40, nivelInactivo:15}
    }))""")
    page.reload(wait_until='load')
    assert js("App.imagen('brillo')===75 && atenuador.style.opacity==='0.25'")
    assert js("App.imagen('light')===undefined && !window.RoomLight && !App.setLight")
    for lang,label,scope in [('de','Helligkeit','Nur für diese Szene'),
                             ('en','Brightness','This scene only'),('es','Brillo','Solo esta escena')]:
        js("lang=>App.setIdioma(lang)",lang)
        keys(R,D,D,D,D,OK)
        assert scope in page.locator('#menu-scene').inner_text()
        assert page.locator('#menu-titulo').text_content()=={'de':'Einstellungen','en':'Settings','es':'Ajustes'}[lang]
        assert js('''() => {
          function check(reference, localized) {
            return Object.keys(reference).every(k => typeof localized[k]===typeof reference[k] &&
              (typeof reference[k] !== 'object' || check(reference[k],localized[k])));
          }
          return check(TEXTOS.en,App.t()) && App.t().orderNames.shuffle && !!App.t().choosePictures;
        }''')
        assert page.locator('#menu-lista li.foco .texto').inner_text()==label
        menu=page.locator('#menu-lista').inner_text().lower()
        assert 'sensor' not in menu and 'lux' not in menu
        keys(BACK,BACK)
    keys(38)
    assert js("App.imagen('brillo')===85 && atenuador.style.opacity==='0.15'")
    saved=js("JSON.parse(localStorage.getItem('ambiente.imagen.aurora'))")
    assert 'light' not in saved
    assert [saved[k] for k in ('tono','saturacion','contraste','sombra','intensidad','altura')]==[25,80,115,True,45,60]
    assert saved['atenuacion']['nivelNoche']==40
    keys(D)
    js("const h=new Date().getHours();App.setAtenuacion('desde',(h+23)%24);App.setAtenuacion('hasta',(h+2)%24);App.setAtenuacion('noche',true)")
    assert js("atenuador.style.opacity")== '0.7'
    js("App.setAtenuacion('noche',false)")
    assert js("atenuador.style.opacity")== '0.25'
    js("App.resetImagen()")
    # Hidden bar keeps the transport active, without loading the artwork.
    js("conn.onopen();conn.onmessage({data:JSON.stringify({player:'A',state:'playing',title:'Test'})})")
    assert not page.locator('#np.visible').count()
    assert pref('aurora')==a and pref('minimal')==b
    print('PASS upgrade from 1.10.1, manual brightness, night dimming, reset and three languages')
    js("""const custom=App.crearAmbiente({nombre:'My scene',modo:'cuadro',paspartu:'blanco',items:[]});
      App.setEscena(custom); App.setImagen('brillo',85);NowPlaying.setServer('192.168.1.33');
      window.removed=custom;App.borrarAmbiente(custom)""")
    assert not js("localStorage.getItem('ambiente.imagen.'+removed) || localStorage.getItem('ambiente.nowPlaying.'+removed)")
    assert not errors,errors
    print('PASS custom scene deletion')
    browser.close()
