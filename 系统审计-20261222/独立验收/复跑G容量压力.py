"""Frozen G isolated synthetic initialization. Never load or modify a natural/user world."""
from pathlib import Path
import json,sys,time,threading,tempfile,shutil,hashlib,subprocess,datetime,os
import psutil
P=Path(__file__).resolve();Q=P.parent;A=Q.parent;ROOT=A.parent;sys.path.insert(0,str(ROOT/'tests'))
sha=lambda b:hashlib.sha256(b).hexdigest()
manifest=json.loads((A/'候选G指纹.json').read_text(encoding='utf8'));G=manifest['G'];assert sha(json.dumps(G,sort_keys=True).encode())==manifest['bundle']=='744de7fcc8aedb97034d4cb2694befd864c03891e552e8653d744c7f5e6be520'
TARGET=Q/'G-人工规模压力.json';selfdir=Q
def put(path,x):
 t=path.with_name(path.name+'.tmp');t.write_text(json.dumps(x,ensure_ascii=False,indent=2),encoding='utf8');t.replace(path)
if '--case' in sys.argv:
 from diag_evolution import Quiet,server,sync_playwright
 n=int(sys.argv[2]);mode=sys.argv[3];z={ 'requested':n,'mode':mode,'errors':[],'bundle':manifest['bundle']};out=Path(sys.argv[4]);put(out,z)
 def stage(label):z['phase']=label;put(out,z);print(n,label,flush=True)
 with tempfile.TemporaryDirectory() as td,server.WorldServer(('127.0.0.1',0),Quiet)as http,sync_playwright() as pw:
  root=Path(td)/'www';root.mkdir()
  for k,v in G.items():
   s=next(x for x in (A/'冻结G变更文件'/k,ROOT/k)if x.is_file()and sha(x.read_bytes())==v);shutil.copy2(s,root/k)
  for f in ROOT.glob('*.css'):shutil.copy2(f,root/f.name)
  shutil.copy2(ROOT/'metricsWorker16.js',root/'metricsWorker16.js');server.ROOT=root;server.OBSERVATION_ROOT=Path(td)/'obs';threading.Thread(target=http.serve_forever,daemon=True).start()
  br=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);ctx=br.new_context(viewport={'width':1280,'height':720});pg=ctx.new_page();pg.on('pageerror',lambda e:z['errors'].append(str(e)));pg.goto(f'http://127.0.0.1:{http.server_port}/',wait_until='domcontentloaded',timeout=120000);pg.wait_for_function('!restoring&&day>0',timeout=120000);stage('synthetic-init')
  z['init']=pg.evaluate("""n=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('worldSize').value='192';$('initial').max=MAX_POP;$('initial').value=n;
  const tm=performance.now();init();running=false;valley3D?.enable(false);cancelPendingSave();return {ms:performance.now()-tm,actual:people.length,cap:MAX_POP,beds:housing(),width:W,height:H,day};}""",n);assert z['init']['actual']==n,z['init'];stage('simulated-day')
  profile=ctx.new_cdp_session(pg);profile.send('Profiler.enable');profile.send('Profiler.setSamplingInterval',{'interval':2000});profile.send('Profiler.start')
  if mode=='tick':z['dayTick']=pg.evaluate("""()=>{const tm=performance.now();step();cancelPendingSave();return {ms:performance.now()-tm,day,pop:people.length};}""")
  prof=profile.send('Profiler.stop')['profile'];nodes=prof['nodes'];parents={kid:nd for nd in nodes for kid in nd.get('children',[])};z['cpuTop']=[{'name':nd['callFrame']['functionName'],'script':nd['callFrame']['url'].split('/')[-1],'line':nd['callFrame']['lineNumber']+1,'samples':nd.get('hitCount',0),'caller':parents.get(nd['id'],{}).get('callFrame',{}).get('functionName')}for nd in sorted(nodes,key=lambda nd:-nd.get('hitCount',0))[:14]];stage('native-render')
  z['renderMs']=pg.evaluate("()=>{const tm=performance.now();render();return performance.now()-tm}");z['mainHeapBeforeSave']=profile.send('Runtime.getHeapUsage')
  key="""()=>{const sum=(k)=>people.reduce((a,p)=>a+(p[k]||0),0),ids=people.map(p=>p.id),last=ids.at(-1);return {day,pop:ids.length,first:ids[0],last,rng:random.state(),cash:sum('money'),food:sum('food'),firms:economy.firms.length,townAssets:activeTribes().map(t=>[t.id,t.stock.money,t.stock.food]),births,deaths,roads:roads.size,buildings:buildings.length};}"""
  before=pg.evaluate(key);stage('serialize-save')
  z['serialization']=pg.evaluate("()=>{const t=performance.now(),raw=JSON.stringify(worldSnapshot());return {ms:performance.now()-t,bytes:new Blob([raw]).size}}")
  z['save']=pg.evaluate("""async()=>{const t=performance.now();if(!saveWorld(true))throw Error('native save false');await saveQueue;const mark=localStorage.getItem(SAVE_KEY);return {ms:performance.now()-t,where:mark===BIG_WORLD?'IndexedDB':'localStorage',ui:$('saveStatus').textContent,localChars:mark?.length};}""");stage('native-reload');ts=time.perf_counter()
  pg.reload(wait_until='domcontentloaded',timeout=120000);pg.wait_for_function("b=>!restoring&&day===b.day&&people.length===b.pop",arg=before,timeout=120000);pg.evaluate('()=>{running=false;valley3D?.enable(false);cancelPendingSave()}')
  z['reloadMs']=(time.perf_counter()-ts)*1000;after=pg.evaluate(key);z['preserved']=before==after;z['before']=before;z['after']=after;assert z['preserved'],(before,after)
  z['complete']=not z['errors'];stage('complete');ctx.close();br.close();http.shutdown()
else:
 sizes=[int(x) for x in sys.argv[1:] if x.isdigit()] or [1000,5000,10000];summary={'bundle':manifest['bundle'],'hostRAMMiB':psutil.virtual_memory().total//2**20,'scope':'人工超大开局，只测试1天及原生存读、绘制；不计作自然成就。不包括GPU画质和万人多年稳态。各规模串行，保护玩家与G192长跑。','cases':[]}
 if TARGET.is_file():
  old=json.loads(TARGET.read_text(encoding='utf8'));summary['cases']=[r for r in old['cases']if r['n'] not in sizes]
 for n in sizes:
  free=psutil.virtual_memory().available//2**20;prior=next((r for r in reversed(summary['cases'])if r.get('out',{}).get('complete')),None);mode='tick'
  if prior and prior['out'].get('dayTick',{}).get('ms',0)>20000:mode='init-save-only'
  row={'n':n,'mode':mode,'availableMiBBefore':free};summary['cases'].append(row)
  if free<({1000:2000,5000:2400,10000:2800}.get(n,2800)):
   row['stop']='预留内存不足：未启动';put(TARGET,summary);print(n,row['stop'],free,flush=True);continue
  with tempfile.TemporaryDirectory() as td:
   out=Path(td)/'case.json';pr=subprocess.Popen([sys.executable,'-B',str(P),'--case',str(n),mode,str(out)]);pid=psutil.Process(pr.pid);start=time.monotonic();peak=0;peakRSS=0;low=free;stop=None
   while pr.poll() is None:
    free_now=psutil.virtual_memory().available//2**20;low=min(low,free_now)
    try:tree=[pid,*pid.children(recursive=True)]
    except psutil.Error:tree=[]
    mem=[]
    for proc in tree:
     try:mem.append(proc.memory_info())
     except psutil.Error:pass
    peak=max(peak,sum(getattr(x,'private',x.vms)for x in mem)//2**20);peakRSS=max(peakRSS,sum(x.rss for x in mem)//2**20)
    if free_now<1450 or peak>2450 or time.monotonic()-start>({1000:160,5000:195,10000:220}.get(n,180)):
     stop=f'资源守护触发: 空闲{free_now}MiB/自有进程峰值{peak}MiB/壁钟{round(time.monotonic()-start)}秒'
     for proc in reversed(tree):
      try:proc.terminate()
      except psutil.Error:pass
     try:pr.wait(timeout=10)
     except subprocess.TimeoutExpired:pass
     break
    time.sleep(.5)
   row.update(peakPrivateMiB=peak,peakRSSsumMiB=peakRSS,lowestFreeMiB=low,wallSec=round(time.monotonic()-start,2),exit=pr.poll(),out=json.loads(out.read_text(encoding='utf8'))if out.exists()else {})
   if stop:row['stop']=stop
   put(TARGET,summary);print('SIZE',n,'done',row['out'].get('complete'),row['out'].get('dayTick'),row.get('stop'),flush=True)
   if stop or not row['out'].get('complete'):
    for s in sizes[sizes.index(n)+1:]:summary['cases'].append({'n':s,'stop':'较小规模已触发护栏，本轮不扩大'})
    put(TARGET,summary);break
