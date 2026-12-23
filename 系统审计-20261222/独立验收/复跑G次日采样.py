from pathlib import Path
import psutil,time,json,hashlib,shutil,tempfile,threading,sys,collections
q=Path(__file__).resolve().parent;au=q.parent;rt=au.parent;sys.path.insert(0,str(rt/'tests'));from diag_evolution import Quiet,server,sync_playwright
m=json.loads((au/'候选G指纹.json').read_text(encoding='utf8'));sha=lambda s:hashlib.sha256(s).hexdigest();assert sha(json.dumps(m['G'],sort_keys=True).encode())==m['bundle']=='744de7fcc8aedb97034d4cb2694befd864c03891e552e8653d744c7f5e6be520'
out={'bundle':m['bundle'],'scope':'800人192×128同一人工新局连续4天；按真正day内含render取得V8样本。仅诊断，不碰自然进程。','days':[]}
path=q/'G-次日调用栈采样.json'
wait=time.monotonic()
while psutil.virtual_memory().available//2**20<2250 and time.monotonic()-wait<95:time.sleep(3)
free=psutil.virtual_memory().available//2**20
if free<2250:
 out['stop']=f'内存仅余{free}MiB，先不用新浏览器';path.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8');print(out['stop']);sys.exit(0)
def top(v,n):return [[nm,round(ti/1000,3)] for nm,ti in sorted(v.items(),key=lambda x:-x[1])[:n]]
with tempfile.TemporaryDirectory()as td,server.WorldServer(('127.0.0.1',0),Quiet)as http,sync_playwright()as pw:
 web=Path(td)/'www';web.mkdir();server.ROOT=web;server.OBSERVATION_ROOT=Path(td)/'obs';threading.Thread(target=http.serve_forever,daemon=True).start()
 for k,v in m['G'].items():
  f=next(f for f in (au/'冻结G变更文件'/k,rt/k)if f.is_file()and sha(f.read_bytes())==v);shutil.copy2(f,web/k)
 for f in [*rt.glob('*.css'),rt/'metricsWorker16.js']:shutil.copy2(f,web/f.name)
 b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);c=b.new_context(viewport={'width':1280,'height':720});p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));p.goto('http://127.0.0.1:'+str(http.server_port)+'/',wait_until='domcontentloaded',timeout=120000);p.wait_for_function('!restoring&&day>0',timeout=120000)
 p.evaluate("()=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('worldSize').value=192;$('initial').max=MAX_POP;$('initial').value=800;init();running=false;cancelPendingSave();}")
 sess=c.new_cdp_session(p);sess.send('Profiler.enable');sess.send('Profiler.setSamplingInterval',{'interval':250})
 for ix in range(1,5):
  free=psutil.virtual_memory().available//2**20
  if free<1450:out['stop']=f'资源余量{free}MiB';break
  sess.send('Profiler.start');z=p.evaluate("()=>{let t=performance.now();step();cancelPendingSave();return {day,ms:performance.now()-t,rng:random.state(),pop:people.length,tribes:activeTribes().length,buildings:buildings.length}}");pf=sess.send('Profiler.stop')['profile'];nodes={x['id']:x for x in pf['nodes']};parent={ch:nd['id'] for nd in nodes.values()for ch in nd.get('children',[])};exc=collections.Counter();inc=collections.Counter();bands=collections.Counter();stacks=collections.Counter();names={}
  for id,nd in nodes.items():
   f=nd['callFrame'];names[id]=f"{f['functionName']or '(匿名)'}@{f['url'].split('/')[-1] or 'inline'}:{f['lineNumber']+1}"
  ts=sum(pf['timeDeltas']);covered=0
  for leaf,span in zip(pf['samples'],pf['timeDeltas']):
   ids=[];x=leaf
   while x in nodes:ids.append(x);x=parent.get(x)
   labels=[names[k]for k in ids];fn=[nodes[k]['callFrame']['functionName']for k in ids]
   if 'step' not in fn:continue
   covered+=span;exc[labels[0]]+=span
   for tag in set(labels):inc[tag]+=span
   cut=fn.index('step');stacks[' < '.join(labels[:min(cut+1,7)])]+=span
   broad=next((k for k in ['render','finishDay','residentPhase182','finishResidentTurn182','beginDay','beginResidentTurn182','infraAfterPhase212','v10UtilityClose']if k in fn),'other-step');bands[broad]+=span
  z.update(samples=len(pf['samples']),sampledInsideStepMs=round(covered/1000,2),availableMiB=free,bands=top(bands,10),exclusive=top(exc,18),inclusive=top(inc,30),stacks=top(stacks,20));out['days'].append(z);path.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8');print('day',z['day'],z['ms'],z['bands'][:5],z['exclusive'][:5],flush=True)
 out['errors']=err;path.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8');b.close();http.shutdown()
