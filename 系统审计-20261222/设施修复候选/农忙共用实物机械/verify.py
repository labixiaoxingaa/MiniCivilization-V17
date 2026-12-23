from pathlib import Path
import sys,json,gzip,tempfile,threading,hashlib,argparse
from urllib.parse import urlsplit
D=Path(__file__).resolve().parent;R=next(x for x in D.parents if (x/'server.py').is_file());A=R/'系统审计-20261222';sys.path.insert(0,str(R/'tests'))
from build_candidate_h183 import buildH
from diag_evolution import server,Quiet,sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('--days',type=int,default=36);ap.add_argument('--fixture',action='store_true');ap.add_argument('--candidate',action='store_true');args=ap.parse_args()
sources,_=buildH();sources['index.html']=(A/'冻结G变更文件/index.html').read_bytes()
f=next((A/'万人自然阶梯').rglob('G-D3990-*.gz'));raw=f.read_bytes();sha=hashlib.sha256(raw).hexdigest();assert sha=='cdaf7bf188b626c70f6f2ffbcb3ac27ffb66846854b6ed0085f2ffc7ddb47710'
world=json.loads(gzip.decompress(raw))['world'];ws=json.dumps(world,ensure_ascii=False,separators=(',',':')).encode()
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  k=urlsplit(r.request.url).path.lstrip('/') or 'index.html'
  if k=='qa.json':return r.fulfill(body=ws,content_type='application/json')
  if k in sources:return r.fulfill(body=sources[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8')
  r.continue_()
 p.route('**/*',route);p.goto(f'http://127.0.0.1:{http.server_port}/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring',timeout=120000);p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await(await fetch('/qa.json')).json());cancelPendingSave();running=false;}")
 p.add_script_tag(content=(D/'audit218.js').read_text('utf8'));p.evaluate('monitor218()')
 if args.candidate or args.fixture:p.add_script_tag(content=(D/'lease218.js').read_text('utf8'))
 if args.fixture: 
  p.add_script_tag(content=(D/'checks218.js').read_text('utf8'));z=p.evaluate('check218()');assert not errors; dest='受控验收.json'
 else:
  rows=[];start=p.evaluate('day')
  for off in range(args.days+1):
   if off:p.evaluate('n=>{while(day<n)step();cancelPendingSave();}',start+off)
   rows.append(p.evaluate('farmProfile218()'))
  z={'sha':sha,'rows':rows,'observe':p.evaluate('({meters:observeRig218.meters,work:observeRig218.work})'),'lease':p.evaluate('economy.rental218||null')};assert not errors;dest=('有偿租赁观察' if args.candidate else '原生匹配观察')+'.json'
 (D/dest).write_text(json.dumps(z,ensure_ascii=False,separators=(',',':')),'utf8');print('OK',dest,len(json.dumps(z)),flush=True);b.close();http.shutdown()