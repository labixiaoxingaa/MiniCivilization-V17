from pathlib import Path
import json,hashlib,tempfile,time,sys,shutil,threading,statistics,psutil
from overlay import apply
D=Path(__file__).resolve().parent;Q=D.parent;A=Q.parent;ROOT=A.parent;sys.path.insert(0,str(ROOT/'tests'))
from diag_evolution import Quiet,server,sync_playwright
der=lambda b:hashlib.sha256(b).hexdigest()
m=json.loads((A/'候选G指纹.json').read_text(encoding='utf8'));g=m['G'];assert der(json.dumps(g,sort_keys=True).encode())==m['bundle']=='744de7fcc8aedb97034d4cb2694befd864c03891e552e8653d744c7f5e6be520'
src={k:next(x for x in [A/'冻结G变更文件'/k,ROOT/k] if x.is_file() and der(x.read_bytes())==v).read_bytes()for k,v in g.items()};pfx=apply(src);delta=[k for k in src if src[k]!=pfx[k]];assert sorted(delta)==['institutions.js','physics.js']
out={'base':m['bundle'],'changes':{k:der(pfx[k])for k in delta},'test':'人工压力初态存为临时样本，两臂均由同一份存档恢复、同日顺序；每步与终态比完整世界序列化指纹。不证明自然万人或成熟工业长期性能。','sizes':{}}
report=D/'小型算法验收.json'
wanted={int(x) for x in sys.argv[1:] if x.isdigit()}
if wanted and report.exists():out=json.loads(report.read_text(encoding='utf8'))
digest="""async()=>{const bytes=new TextEncoder().encode(JSON.stringify(worldSnapshot()));const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));return {sha:[...hash].map(v=>v.toString(16).padStart(2,'0')).join(''),bytes:bytes.length,day,pop:people.length,rng:random.state()}}"""
with tempfile.TemporaryDirectory()as td,server.WorldServer(('127.0.0.1',0),Quiet)as http,sync_playwright()as pw:
 temp=Path(td);root=temp/'src';root.mkdir();server.ROOT=root;server.OBSERVATION_ROOT=temp/'obs';threading.Thread(target=http.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{http.server_port}/'
 for k,v in src.items():(root/k).write_bytes(v)
 for f in ROOT.glob('*.css'):shutil.copy2(f,root/f.name)
 shutil.copy2(ROOT/'metricsWorker16.js',root/'metricsWorker16.js')
 br=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
 def new():
  c=br.new_context(viewport={'width':1280,'height':720});p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)));p.goto(url,wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring&&day>0',timeout=120000);return c,p
 for n,iterations in [(800,['G','P','P','G']),(192,['G','P'])]:
  if wanted and n not in wanted:continue
  errs=[];res=out['sizes'][str(n)]={'runs':[],'errors':errs};free=psutil.virtual_memory().available//2**20
  if free<2150:res['stop']=f'系统仅余{free}MiB，不加压';report.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8');print(res['stop'],flush=True);break
  for k in delta:(root/k).write_bytes(src[k])
  inp=temp/'fresh.json'
  if n==192:
   import gzip
   data=json.loads(gzip.decompress((Q/'D_750日复现快照.gz').read_bytes()))['world'];raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode('utf8');res['desc']='已存真实D750日/192地图→同一G迁移起点，非192个居民'
  else:
   c,p=new();p.evaluate("n=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('worldSize').value='192';$('initial').max=MAX_POP;$('initial').value=n;init();running=false;cancelPendingSave()}",n);raw=p.evaluate('JSON.stringify(worldSnapshot())').encode('utf8');c.close()
  res['startSHA']=der(raw);inp.write_bytes(raw);del raw
  for variant in iterations:
   for k in delta:(root/k).write_bytes((src if variant=='G' else pfx)[k])
   c,p=new();p.route('**/__input__.json',lambda r:r.fulfill(path=str(inp),content_type='application/json'));p.evaluate("async()=>{running=false;valley3D?.enable(false);restoreWorld(await(await fetch('/__input__.json')).json());running=false;cancelPendingSave()}")
   p.evaluate("""()=>{window.scan218={};for(const name of ['spaceBase','academyCount','unlockedCandidates','nextInvention','experimentTarget','fieldSite']){const f=window[name];window[name]=function(){scan218[name]=(scan218[name]||0)+1;return f.apply(this,arguments)}}}""")
   rr={'kind':variant,'ms':[],'states':[]}
   for step in range(4):
    if psutil.virtual_memory().available//2**20<1500:raise RuntimeError('resource guard')
    rr['ms'].append(p.evaluate("()=>{const tm=performance.now();step();cancelPendingSave();return performance.now()-tm}"));rr['states'].append(p.evaluate(digest))
   rr['calls']=p.evaluate('scan218');res['runs'].append(rr);c.close();print(n,variant,rr['ms'],[x['sha'][:8]for x in rr['states']],flush=True)
   report.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
  first=res['runs'][0]['states'];res['fullStateIdentical']=all(z['states']==first for z in res['runs']);assert res['fullStateIdentical'] and not errs,res
  for k in ('G','P'):res[k+'medianFourDayMs']=statistics.median(sum(rr['ms'])for rr in res['runs'] if rr['kind']==k)
  report.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
 report.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8');br.close();http.shutdown()
