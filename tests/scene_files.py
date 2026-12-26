"""Exercise on-TV scene files, simulated USB and shuffle in the signed WGT."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

with TemporaryDirectory() as root, sync_playwright() as pw:
    with ZipFile('build/DeAmbient-Music.wgt') as z:
        z.extractall(root)
    chrome=next((Path.home()/'.cache/ms-playwright').glob('chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell'))
    browser=pw.chromium.launch(executable_path=chrome)
    page=browser.new_page()
    page.set_default_timeout(4000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('https://**/*',lambda r:r.abort())
    page.route('http://**/*',lambda r:r.abort())
    page.add_init_script("""localStorage.setItem('ambiente.escena','"aurora"')""")
    page.goto((Path(root)/'index.html').as_uri())
    js=page.evaluate
    js("""() => {
      window.disk = {};
      let folder = 'file:///USB/A';
      const file = (name) => ({name,fullPath:folder+'/'+name,
        openStream(mode,ok) {ok({bytesAvailable:disk[name]?.length,
          write:s=>{disk[name]=s},read:()=>disk[name],close:()=>{}})},
        toURI:()=>new URL('music-191.png',location.href).href
      });
      const dir={fullPath:folder, listFiles:ok=>ok(Object.keys(disk).map(file)),createFile:file,
        moveTo(src,dest,overwrite,ok) {
          let k=src.split('/').pop(); disk[dest.split('/').pop()]=disk[k];delete disk[k];ok();
        }};
      window.tizen={filesystem:{resolve(uri,ok,fail,mode){
        if (uri===folder && !window.offline && mode==='rw')ok(dir);else fail(Error('offline'));
      }}};
      window.create=()=>App.crearAmbiente({uri:folder,nombre:'USB',items:[{uri:file().toURI(),name:'Bild.jpg',tipo:'imagen'}]});
      window.scene=create();App.setEscena(scene);
    }""")
    page.wait_for_function("disk['deambient.json']")
    js("""App.setImagen('brillo',55);App.setImagen('saturacion',120);App.setImagen('order','shuffle');
          App.setReloj('fecha',false);App.setUbicacion({nombre:'Test',lat:12,lon:22});""")
    page.wait_for_function("JSON.parse(disk['deambient.json']).location.latitude===12")
    js("""window.first=JSON.parse(disk['deambient.json']);window.second=create();App.setEscena(second)""")
    page.wait_for_function("disk['deambient-'+second+'.json']")
    assert js("App.imagen('brillo')===100 && App.reloj().fecha===true && App.ubicacion().lat!==12")
    assert js("first.picture.brightness===55 && first.picture.saturation===120 && first.clock.fecha===false")
    js("""first.picture.brightness=85;disk['deambient.json']=JSON.stringify(first);
          App.setEscena(scene)""")
    page.wait_for_function("App.imagen('brillo')===85")
    js("window.offline=true;App.reloadScene()")
    page.wait_for_function("SceneFiles.detail().includes('Nur auf')")
    js("App.setImagen('brillo',50);SceneFiles.flush();window.offline=false;App.setEscena(scene)")
    page.wait_for_function("JSON.parse(disk['deambient.json']).picture.brightness===50")
    assert js("""() => {
      for(let size=2;size<=30;size++){
        let list=Array.from({length:size},(_,i)=>'img'+i);
        let deck=SceneOrder.deck('mock',list,'shuffle'), previous=null;
        for(let run=0;run<30;run++){
          let seen=new Set();
          for(let i=0;i<size;i++){
            let next=deck.next();
            if(seen.has(next)||previous===next)return false;
            seen.add(next);previous=next;
          }
        }
        deck.shown(previous);
        if(SceneOrder.deck('mock',list,'shuffle').next()===previous)return false;
      }
      let seq=['b','z','a'];
      return ['sequence','name','reverse'].every((m,i)=>{
        const d=SceneOrder.deck('demo',seq,m);
        return seq.map(()=>d.next()).join('')===['bza','abz','azb'][i]
      });
    }"""
    )
    assert not errors,errors
    browser.close()
    print('PASS USB mock, multiple scenes per folder, settings, offline edits and 870 shuffle rounds')
