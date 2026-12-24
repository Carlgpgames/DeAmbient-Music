"""Check both XML signatures, payload coverage, local author and package identity."""
import base64
import subprocess
import sys
import hashlib
import zipfile
from pathlib import Path
from urllib.parse import unquote

import xmlsec
from lxml import etree as ET

data = Path.home()/'.local/share/deambient'
author = subprocess.check_output(['openssl','pkcs12','-legacy','-clcerts','-nokeys',
    '-in', data/'music.p12', '-passin', 'file:'+str(data/'author.pass')])
expected = subprocess.check_output(['openssl','x509','-outform','der'],input=author)
with zipfile.ZipFile(sys.argv[1]) as z:
    files = {n for n in z.namelist() if not n.endswith('/')}
    assert not z.testzip() and len(z.namelist()) == len(set(z.namelist()))
    config = ET.fromstring(z.read('config.xml'))
    app = config.find('{*}application')
    icon = z.read(config.find('{*}icon').get('src'))
    if config.find('{*}icon').get('src') == 'music-191.png':
        assert icon[16:26] == (117).to_bytes(4,'big') * 2 + bytes([8,6])
    assert ("var VERSION = '" + config.get('version') + "';").encode() in z.read('js/main.js')
    assert app.get('id') == 'AmbMusic01.DeAmbientMusic' and app.get('package') == 'AmbMusic01'
    assert (data/'ma.token').read_bytes().strip() not in b''.join(z.read(f) for f in files)
    payload = files - {'author-signature.xml','signature1.xml'}
    for name in ['author-signature.xml','signature1.xml']:
        root = ET.fromstring(z.read(name))
        refs = {unquote(e.get('URI')) for e in root.findall('.//{*}Reference')}
        assert refs == payload | {'#prop'}, refs ^ payload
        cert = base64.b64decode(root.find('.//{*}X509Certificate').text)
        if name == 'author-signature.xml':
            assert cert == expected
        xmlsec.tree.add_ids(root,['Id'])
        ctx = xmlsec.SignatureContext()
        ctx.key = xmlsec.Key.from_memory(cert,xmlsec.KeyFormat.CERT_DER,None)
        for ref in root.findall('.//{*}Reference'):
            uri = unquote(ref.get('URI'))
            part = ET.tostring(ET.fromstring(ET.tostring(root.find('{*}Object'))),method='c14n') if uri == '#prop' else z.read(uri)
            assert hashlib.sha512(part).digest() == base64.b64decode(ref.find('{*}DigestValue').text), uri
        signed = ET.tostring(root.find('{*}SignedInfo'),method='c14n',exclusive=True)
        ctx.verify_binary(signed, xmlsec.Transform.RSA_SHA512, base64.b64decode(root.find('{*}SignatureValue').text))
        print(name, 'verified', len(payload), 'files')
        payload.add(name)
