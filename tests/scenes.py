"""Signed widget in an offline browser. Simulated TV sensors and MA subscription only."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

D, R, OK, BACK = 40, 39, 13, 10009

with TemporaryDirectory() as root, sync_playwright() as pw:
    with ZipFile('build/DeAmbient-Music.wgt') as package:
        package.extractall(root)
    chrome = next((Path.home()/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
    browser = pw.chromium.launch(executable_path=chrome)
    page = browser.new_page(viewport={'width':1920,'height':1080},device_scale_factor=.5)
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
      window.starts=0;window.stops=0;
      window.tizen={systeminfo:{getCapability:k=>k.endsWith('photometer')},
        sensorservice:{getDefaultSensor:type=>{
          if(type!=='LIGHT') throw Error('wrong type');
          return {
            start(cb){ starts++; cb(); },
            getLightSensorData(cb){ cb({lightLevel:0}); },
            setChangeListener(cb){window.sample=cb;},
            unsetChangeListener(){},stop(){stops++;}
          };
        }}};
    """)
    page.goto((Path(root)/'index.html').as_uri())
    js=page.evaluate
    def keys(*seq):
        js('seq=>seq.forEach(keyCode=>document.dispatchEvent(new KeyboardEvent("keydown",{keyCode})))',list(seq))
    def pref(scene):
        return js("id=>JSON.parse(localStorage.getItem('ambiente.nowPlaying.'+id))",scene)
    def snap(name):
        page.wait_for_timeout(500)
        page.screenshot(path='build/'+name+'-1.10.png')
    assert not errors,errors
    assert js('NowPlaying.enabled() && starts===0')
    js("""window.first=conn;conn.onopen();
       conn.onmessage({data:JSON.stringify({player:'A',players:{A:'Denon'},state:'playing',title:'Test'})})""")
    assert js("conn.fields")== 'cover,key,player'
    keys(R,D,D,D,OK)
    assert 'Nur für diese Szene · Polarlicht' in page.locator('#menu-scene').inner_text()
    keys(D,OK,D,OK,D,OK,D,OK,D,OK,D,OK,D,OK,D,OK,D)
    assert page.locator('#menu-scene').is_visible()
    js("NowPlaying.setServer('192.168.1.42')")
    a=pref('aurora')
    assert a==dict(enabled=True,mode='off',player='A',changes=False,seconds=30,cover=False,
                   progress=False,transparency=55,size=31,server='192.168.1.42'),a
    assert js("first.closed && !first.onmessage && !document.querySelector('#np.visible')")
    keys(BACK,BACK)
    js("App.setEscena('minimal')")
    assert js("NowPlaying.enabled() && NowPlaying.server()==='192.168.1.31'")
    keys(R,D,D,D,OK,OK,BACK,BACK)
    b=pref('minimal')
    assert not b['enabled'] and b['seconds']==15 and b['mode']=='auto' and b['cover'] and b['progress']
    assert b['size']==26 and b['transparency']==40 and b['player']==''
    js("App.setEscena('aurora'); App.setImagen('brillo',75)")
    page.reload()
    assert js("NowPlaying.server()==='192.168.1.42' && !window.conn")
    assert pref('aurora')==a and pref('minimal')==b
    assert js("JSON.parse(localStorage.getItem('ambiente.nowPlaying')).seconds")==15
    print('PASS all MA preferences, legacy migration, menu scope, scene change and restart')
    keys(R,D,D,D,D,OK,*([D]*6),OK)
    assert page.locator('#menu-titulo').text_content()=='Lichtsensor'
    assert js('RoomLight.report().lux===0 && RoomLight.level()===null && starts===1')
    assert js("atenuador.style.opacity")=='0.25'
    keys(OK)
    assert js("RoomLight.level()===15 && atenuador.style.opacity==='0.85'")
    js("sample({lightLevel:500})")
    assert js("RoomLight.level()===100 && atenuador.style.transitionDuration==='10s'")
    js("sample({lightLevel:85});sample({lightLevel:NaN});sample({lightLevel:-1})")
    assert 15 < js("RoomLight.level()") < 100 and js("RoomLight.report().lux")==85
    snap('sensor')
    keys(D,D,D,OK,D,OK,D,OK,BACK,BACK,BACK)
    assert js("App.imagen('light')")==dict(enabled=True,min=20,max=55,daylight=1000,offset=0)
    keys(38)
    assert js("App.imagen('light').offset===10 && RoomLight.level()===47")
    js("window.oldSample=sample;App.setEscena('minimal');oldSample({lightLevel:200})")
    assert js("stops===1 && !App.imagen('light').enabled && RoomLight.report().lux===null")
    js("App.setEscena('aurora')")
    page.reload()
    assert js("RoomLight.level()===30 && App.imagen('brillo')===75")
    js("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
    assert js("RoomLight.level()===null && stops===1")
    js("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
    assert js("RoomLight.level()===30 && starts===2")
    js("App.resetImagen()")
    assert js("RoomLight.level()===null && !App.imagen('light').enabled && stops===2")
    assert pref('aurora')==a
    print('PASS native lux, limits, invalid samples, transition, visibility, reset and stale callbacks')
    js("""delete window.tizen;
          window.AmbientLightSensor=class {
            start(){this.illuminance=1000;this.onreading();} stop(){}
          };
          App.setLight('enabled',true)""")
    assert js("RoomLight.report().provider==='AmbientLightSensor' && RoomLight.level()===100")
    js("""delete window.AmbientLightSensor;RoomLight.retry();
       window.dispatchEvent(Object.assign(new Event('devicelight'),{value:0}))""")
    assert js('RoomLight.level()')==15
    js("""window.AmbientLightSensor=class {constructor(){throw new DOMException('', 'SecurityError')}};
         App.setImagen('brillo',60); RoomLight.retry()""")
    page.wait_for_function("RoomLight.report().status==='blocked'",timeout=6000)
    assert js("RoomLight.level()===null && atenuador.style.opacity==='0.4'")
    js("delete window.AmbientLightSensor;RoomLight.retry()")
    keys(R,D,D,D,D,OK,*([D]*6),OK)
    page.wait_for_function("RoomLight.report().status==='unavailable'",timeout=6000)
    snap('unavailable')
    keys(D,OK)
    assert page.locator('#menu-titulo').text_content()=='Sensordetails'
    assert 'Tizen LIGHT' in page.locator('#menu-lista').inner_text()
    assert js("RoomLight.report().details.Tizen==='missing'")
    snap('details')
    js("window.dispatchEvent(Object.assign(new Event('devicelight'),{value:83}))")
    assert js("RoomLight.report().lux===83 && RoomLight.level()!==null")
    js("""window.tizen={systeminfo:{getCapabilities(){return {photometer:true}}},
          sensorservice:{getDefaultSensor(){return {
            start(cb){cb()},stop(){},unsetChangeListener(){},
            setChangeListener(cb,interval){if(interval) throw TypeError('unsupported');window.changeLight=cb;},
            getLightSensorData(cb,err){err({name:'ServiceNotAvailableError'});}
          }}}};
          RoomLight.retry()""")
    page.wait_for_function("RoomLight.report().status==='unavailable'",timeout=6000)
    assert js("RoomLight.report().details.Tizen==='waiting' && RoomLight.report().capability==='yes'")
    js("changeLight({lightLevel:76})")
    assert js("RoomLight.report().provider==='Tizen' && RoomLight.report().lux===76")
    js("delete window.tizen;RoomLight.retry()")
    keys(BACK)
    page.wait_for_function("RoomLight.report().status==='unavailable'",timeout=6000)
    page.wait_for_timeout(500)
    print('PASS delayed TV events after initial timeout, read error, alternate listener and sensor details')
    assert 'Kein Lux-Wert' in page.locator('#menu-lista').inner_text()
    assert js("RoomLight.level()===null && atenuador.style.opacity==='0.4'")
    keys(BACK,BACK,BACK)
    js("""const custom=App.crearAmbiente({nombre:'My scene',modo:'cuadro',paspartu:'blanco',items:[]});
      App.setEscena(custom); App.setImagen('brillo',85);NowPlaying.setServer('192.168.1.33');
      window.removed=custom;App.borrarAmbiente(custom)""")
    assert not js("localStorage.getItem('ambiente.imagen.'+removed) || localStorage.getItem('ambiente.nowPlaying.'+removed)")
    assert not errors,errors
    print('PASS browser lux, legacy events, denied access, unsupported TV, manual fallback and scene deletion')
    browser.close()
