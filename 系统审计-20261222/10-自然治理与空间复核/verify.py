"""Read existing full natural checkpoints, then one short untouched continuation. No world copy is written."""
from pathlib import Path
import json,gzip,hashlib,sys,tempfile,threading,argparse
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parent;A=D.parent;ROOT=A.parent;sys.path.insert(0,str(ROOT));import server
class Quiet(server.Handler):
 def log_message(self,*a):pass
def h(b):return hashlib.sha256(b).hexdigest()
def assets():
 version='G' if (A/'候选G指纹.json').is_file() else 'F'
 verified=json.loads((A/('候选'+version+'指纹.json')).read_text('utf-8-sig'))[version]
 out={}
 for name,c in verified.items():
  p=A/('冻结'+version+'变更文件')/name;p=p if p.is_file() else ROOT/name;b=p.read_bytes()
  if h(b)!=c:raise ValueError(f'{name} fails frozen {version} fingerprint')
  out[name]=b
 # Idempotently layer the read-only audited modules onto the verified base if not already in official G.
 e=out['evolution14.js'];u=b'politicalSovereign25(q)';v=b'(typeof charterBase212==="function"?charterBase212(q):politicalSovereign25(q))'
 if v not in e:
  assert e.count(u)==2;out['evolution14.js']=e.replace(u,v)
 for name,pin,path,tag in [('politicalAccession25.js','4d86f2946c7fcc45560110dc389ed06fa4530cb9dcb539fe90accd89ecfbddc1', A/'08-和平联邦隔离候选'/'charterUnion212.js',b'const charterMunicipalSovereign212='),('metropolis17.js','2753969b49495abc199cd7d369dbb1ff06310839701bd41e404e809205c4c494',A/'09-都市空间隔离候选'/'urbanFootprint213.js',b'const urbanOldShift213=')]:
  data=path.read_bytes();assert h(data)==pin
  if tag not in out[name]:out[name]+=b'\n'+data+b'\n'
 return version,out
def main():
 p=argparse.ArgumentParser();p.add_argument('--historical-labor-only',action='store_true');p.add_argument('--window',type=int,default=48);p.add_argument('--output',type=Path,default=D/'results.json');args=p.parse_args()
 base,js=assets();probe=(D/'probe.js').read_text('utf8')
 f=A/'万人自然阶梯'/'D-s2026-w192-i120'
 candidates=[A/'高阶工业采购候选'/'审计取样世界.json.gz',*sorted((f/'逐期完整世界').glob('*2190*.gz')),f/'最近世界.json.gz']
 marks=[];compressed={}
 for q in candidates:
  if args.historical_labor_only and q.name=='最近世界.json.gz':continue
  if not q.is_file():continue
  data=q.read_bytes();sig=h(data);compressed[sig]=data;marks.append((q,sig))
 out={'scenario':'Frozen D natural snapshots, same original people, balances, locations and random state; no interventions in the fork. Old files do not contain future G shift records.','loadedBase':base,'overlaidModules':['charterUnion212','urbanFootprint213'],'assetFingerprint':h(json.dumps({n:h(v) for n,v in sorted(js.items())},sort_keys=True).encode()),'screens':[],'window':[]}
 if args.historical_labor_only:
  out=json.loads(args.output.read_text('utf8'));out['fixedHistoricalEmploymentDiagnostics']=[]
 def persist():args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);errs=[]
  def make(sig):
   cp=json.loads(gzip.decompress(compressed[sig]));w=cp['world'];body=json.dumps(w,ensure_ascii=False,separators=(',',':')).encode();ctx=browser.new_context();pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
   def route(r):
    path=r.request.url.split('?')[0].rsplit('/',1)[-1]
    if path=='checkpoint-review.json':r.fulfill(body=body,content_type='application/json')
    elif path in js:r.fulfill(body=js[path],content_type='text/html; charset=utf-8' if path.endswith('html') else 'text/javascript; charset=utf-8')
    elif path=='':r.fulfill(body=js['index.html'],content_type='text/html; charset=utf-8')
    else:r.continue_()
   pg.route('**/*',route);pg.goto('http://127.0.0.1:%s/'%http.server_port,wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("typeof urbanSpatial213==='function'&&!restoring",timeout=120000)
   pg.evaluate("""async()=>{running=false;valley3D?.enable(false);cancelPendingSave();const a=await(await fetch('/checkpoint-review.json')).json();restoreWorld(a);running=false;cancelPendingSave();}""")
   start=pg.evaluate(probe);assert start['day']==w['day'] and start['world']==len(w['peopleIds'])
   raw={t['id']:t.get('stock',{}).get('money',0) for t in w['tribes']};assert all(abs(q['cash']-raw[q['id']])<=.006 for q in start['cities'])
   return ctx,pg,start
  try:
   for f,sig in marks:
    ctx,pg,s=make(sig);ctx.close();
    if args.historical_labor_only:
     out['fixedHistoricalEmploymentDiagnostics'].append({'day':s['day'],'sourceSHA256':sig,'samplingAssetFingerprint':h(json.dumps({n:h(v) for n,v in sorted(js.items())},sort_keys=True).encode()),**s['laborAndTrade']});continue
    out['screens'].append({'file':str(f.relative_to(ROOT)),'compressedSHA256':sig,'screen':s});print('screen',s['day'],s['world'],[(z['id'],z['first'],z['n']) for z in s['pairs']],flush=True);persist()
   if args.historical_labor_only:
    assert not errs,errs;persist();print('fixed samples',[(z['day'],z['nativeCrossPoolEligiblePeople'],z['fundedVacancies']) for z in out['fixedHistoricalEmploymentDiagnostics']],flush=True);return
   # Strongest realistic coalition first; ties choose recent. Does not change any resident or objective.
   def rank(r):
    s=r['screen'];best=max((int('statehood' not in p['fail'] and 'population' not in p['fail'])*10+p['n'],int('votes' not in p['fail']),int('link' not in p['fail'])) for p in s['pairs'])
    return best,s['day']
   src=max(out['screens'],key=rank);ctx,pg,initial=make(src['compressedSHA256']);out['sourceDay']=initial['day'];out['sourceSHA256']=src['compressedSHA256'];out['window'].append(initial);persist()
   for k in range(0,args.window,12):
    n=min(12,args.window-k);pg.evaluate("n=>{for(let i=0;i<n;i++)step();running=false;cancelPendingSave();}",n);s=pg.evaluate(probe);out['window'].append(s);print('natural step',s['day'],s['world'],s['phaseCounts'],s['charters']['unions'],flush=True);persist()
   ctx.close();out['pageErrors']=errs;out['complete']=not errs;persist();assert not errs,errs
  finally:browser.close();http.shutdown()
if __name__=='__main__':main()
