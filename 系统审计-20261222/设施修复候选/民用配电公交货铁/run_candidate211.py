"""Start the sealed, independent candidate on a fresh localhost origin (no existing save).
Run from a terminal, or double-click 启动独立设施候选.cmd. Ctrl+C closes the temporary server.
This build never replaces the project's default index or source scripts.
"""
from pathlib import Path
import json,hashlib,re,sys,tempfile,webbrowser,threading
from urllib.parse import urlparse,unquote
HERE=Path(__file__).resolve().parent
ROOT=next(p for p in HERE.parents if (p/'index.html').is_file() and (p/'server.py').is_file())
sys.path.insert(0,str(ROOT));import server
pack=HERE/'frozen_web';manifest=json.loads((pack/'sha256.json').read_text(encoding='utf-8')); sources={k:(pack/k).read_bytes() for k in manifest}
assert all(hashlib.sha256(b).hexdigest()==manifest[k] for k,b in sources.items())
files=['infraCivic211.js']
if '--phase' in sys.argv:
 from phase_patch212 import patch_phase
 sources=patch_phase(sources);files.append('phase_service212.js')
if '--field' in sys.argv or '--freight' in sys.argv:files.append('field_grid215.js')
if '--freight' in sys.argv:files.append('freight_rail216.js')
for f in files:sources[f]=((HERE/'有偿电网工段'/f) if f=='field_grid215.js' else (HERE/'货铁现金与真实货场'/f) if f=='freight_rail216.js' else (HERE/f)).read_bytes()
text=sources['index.html'].decode('utf-8-sig'); locations=list(re.finditer(r'</script>', text[:text.find('<script>')],re.I));assert locations
pos=locations[-1].end();text=text[:pos]+''.join('\n<script src="'+f+'"></script>' for f in files if f not in ('field_grid215.js','freight_rail216.js'))+text[pos:]
if 'field_grid215.js' in files:
 pos=list(re.finditer(r'</script>',text,re.I))[-1].end();text=text[:pos]+''.join('\n<script src="'+f+'"></script>' for f in files if f in ('field_grid215.js','freight_rail216.js'))+text[pos:]
sources['index.html']=text.encode('utf-8')
class Handler(server.Handler):
 def do_GET(self):
  path=unquote(urlparse(self.path).path).lstrip('/') or 'index.html'
  if path not in sources:return super().do_GET()
  data=sources[path];self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8' if path=='index.html' else 'application/javascript; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0),Handler) as http:
 server.OBSERVATION_ROOT=Path(tmp);url='http://127.0.0.1:%d/'%http.server_port
 print('Independent infrastructure candidate; fresh temporary origin:',url,flush=True)
 if '--test' in sys.argv:
  import urllib.request
  t=threading.Thread(target=http.serve_forever,daemon=True);t.start()
  doc=urllib.request.urlopen(url).read().decode(); assert all('<script src="'+f+'"></script>' in doc and urllib.request.urlopen(url+f).read()==sources[f] for f in files)
  from playwright.sync_api import sync_playwright
  with sync_playwright() as pw:
   browser=pw.chromium.launch(channel='msedge',headless=True);page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(url);page.wait_for_function('!restoring');page.evaluate('running=false;cancelPendingSave()')
   assert page.evaluate("typeof infraCivicSite211==='function'||typeof railStation210==='function'");assert page.evaluate("typeof infraAfterPhase212==='function'") == ('--phase' in sys.argv);assert page.evaluate("typeof fieldWirePlan215==='function'") == ('--field' in sys.argv or '--freight' in sys.argv);assert page.evaluate("typeof window.railProject216?.plan==='function'") == ('--freight' in sys.argv)
   assert page.evaluate("step.toString().includes('infraAfterPhase212')") == ('--phase' in sys.argv)
   page.evaluate("step();step();cancelPendingSave()");assert not errors,errors;browser.close()
  http.shutdown();print('PASS: full Edge startup + 2 simulation days + exact loaded modules:',files)
 else:
  threading.Timer(.3,lambda:webbrowser.open(url)).start()
  try:http.serve_forever()
  except KeyboardInterrupt:pass
