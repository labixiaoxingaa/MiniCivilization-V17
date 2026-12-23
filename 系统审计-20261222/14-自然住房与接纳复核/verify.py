"""Read growing D/G ladder files once; measure native decisions on each version's own verified game page."""
from pathlib import Path
import gzip,json,hashlib,sys,tempfile,threading
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parent;A=P.parent;ROOT=A.parent;sys.path.insert(0,str(ROOT));import server
class Quiet(server.Handler):
 def log_message(self,*args):pass
def H(b):return hashlib.sha256(b).hexdigest()
def stable_assets(tag):
 files=json.loads((A/('候选'+('E' if tag=='D' else 'G')+'指纹.json')).read_text('utf-8-sig'))[tag];js={}
 for n,expected in files.items():
  q=A/('冻结'+tag+'变更文件')/n
  if not q.is_file():q=ROOT/n
  raw=q.read_bytes();assert H(raw)==expected,(tag,n);js[n]=raw
 return js
def main():
 out={'mode':'Native frozen D vs native frozen G, same seed 2026, map width 192, initial 120. Matched ladder accounting; unmodified full checkpoints, units in days. Do not compare different dates as causal treatment.','ladderMatched':[],'snapshots':[],'shortWindow':[]}
 paths={t:A/'万人自然阶梯'/(t+'-s2026-w192-i120') for t in ['D','G']};log={}
 for t,p in paths.items():log[t]={v['day']:v for v in (json.loads(i) for i in (p/'自然经济指标.jsonl').read_text('utf8').splitlines())}
 overlap=sorted(set(log['D'])&set(log['G']))
 for j in sorted(({750,930,1830,2190,2550,2820,max(overlap)}&set(overlap))):
  r={'day':j}
  for t in ['D','G']:
   v=log[t][j];r[t]={k:v[k] for k in ['population','newcomers','births','deaths','houses']};r[t]['largestLocal']=max(x['residents'] for x in v['towns'])
   assert v['population']==120+v['newcomers']+v['births']-v['deaths']
  out['ladderMatched'].append(r)
 probes=(P/'probe.js').read_text('utf8');candidate=[]
 for tag,qq in [('D',sorted((paths['D']/'逐期完整世界').glob('*.gz'))),('G',[paths['G']/'上一世界.json.gz',paths['G']/'最近世界.json.gz'])]:
  for q in qq:
   raw=q.read_bytes();w=json.loads(gzip.decompress(raw))['world'];candidate.append((tag,q.name,H(raw),w))
 def save(): (P/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);err=[]
  try:
   for idx,(tag,file,sha,w) in enumerate(candidate):
    raw=json.dumps(w,ensure_ascii=False,separators=(',',':')).encode();js=stable_assets(tag);ctx=browser.new_context();pg=ctx.new_page();pg.on('pageerror',lambda ex:err.append(str(ex)))
    def intercept(r):
     n=r.request.url.split('?')[0].rsplit('/',1)[-1]
     if n=='review-snapshot.json':r.fulfill(body=raw,content_type='application/json')
     elif n in js or n=='':r.fulfill(body=js[n or 'index.html'],content_type='text/html; charset=utf-8' if n in ['index.html',''] else 'text/javascript; charset=utf-8')
     else:r.continue_()
    pg.route('**/*',intercept);pg.goto('http://127.0.0.1:%s/'%http.server_port,wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof familyReadinessTrace142==='function'&&!restoring",timeout=120000)
    pg.evaluate("""async()=>{running=false;valley3D?.enable(false);cancelPendingSave();restoreWorld(await(await fetch('/review-snapshot.json')).json());running=false;cancelPendingSave();}""")
    st=pg.evaluate(probes);assert st['day']==w['day'] and st['world']==len(w['peopleIds']);out['snapshots'].append(dict(tag=tag,file=file,compressedSHA256=sha,**st));print(tag,st['day'],st['world'],st['birthGate'],st['migration']['fullNativeOffer'],flush=True);save()
    if idx==len(candidate)-1:
     for n in range(18):
      pg.evaluate("()=>{step();running=false;cancelPendingSave();}")
      if (n+1)%3==0:
       s=pg.evaluate(probes);out['shortWindow'].append(s);print('G+',n+1,s['world'],s['migration']['fullNativeOffer'],flush=True)
    ctx.close()
   assert not err,err;out['pageErrors']=err;out['complete']=True;save()
  finally:browser.close();http.shutdown()
if __name__=='__main__':main()
