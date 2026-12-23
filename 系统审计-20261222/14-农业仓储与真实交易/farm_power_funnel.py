from pathlib import Path
import sys,json,gzip,tempfile,threading,hashlib
from urllib.parse import urlsplit
D=Path(__file__).resolve().parent;A=D.parent;R=A.parent;sys.path.insert(0,str(R/'tests'))
from build_candidate_h183 import buildH
from diag_evolution import server,Quiet,sync_playwright
def main():
 sources,_=buildH();sources['index.html']=(A/'冻结G变更文件/index.html').read_bytes()
 f=A/'万人自然阶梯/G-s2026-w192-i120/关键自然世界/G-D3990-cdaf7bf18.json.gz';raw=f.read_bytes();assert hashlib.sha256(raw).hexdigest()=='cdaf7bf188b626c70f6f2ffbcb3ac27ffb66846854b6ed0085f2ffc7ddb47710'
 world=json.loads(gzip.decompress(raw))['world'];ws=json.dumps(world,ensure_ascii=False,separators=(',',':')).encode();q=(D/'农机门槛.js').read_text('utf8')
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   k=urlsplit(r.request.url).path.lstrip('/') or 'index.html'
   if k=='qa.json':return r.fulfill(body=ws,content_type='application/json')
   if k in sources:return r.fulfill(body=sources[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8')
   r.continue_()
  p.route('**/*',route);p.goto(f'http://127.0.0.1:{http.server_port}/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring',timeout=120000);p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await(await fetch('/qa.json')).json());cancelPendingSave();running=false;const old=farmIndustrialStatus22;window.agModes217={};farmIndustrialStatus22=function(){const ret=old.apply(this,arguments);agModes217[ret||'blocked']=(agModes217[ret||'blocked']||0)+1;return ret;}}")
  out={'world':f.name,'scope':'Regular daily-close cross-sections in a G mature true G3990 save. Sampling every three days, plus native positive mode callbacks. No resources or people injected. No farm-machine successes inferred from gate-only observations.','rows':[],'pageErrors':errors}
  for offset in range(0,37,3):
   p.evaluate('d=>{while(day<d&&people.length)step();cancelPendingSave()}',3990+offset);before=p.evaluate('Object.assign({},agModes217)');out['rows'].append(p.evaluate(q));p.evaluate('a=>{window.agModes217=a;}',before)
  out['calls']=p.evaluate('agModes217');assert not errors;print(len(out['rows']),out['calls'],flush=True);(D/'G3990农机实际准入.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8');b.close();http.shutdown()
if __name__=='__main__':main()
