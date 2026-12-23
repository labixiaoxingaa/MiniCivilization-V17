from pathlib import Path
import sys,json,gzip,time,hashlib,tempfile,threading,shutil,datetime
S=Path(__file__).resolve();Q=S.parent;A=Q.parent;R=A.parent;sys.path.insert(0,str(R/'tests'));from diag_evolution import Quiet,server,sync_playwright
sha=lambda b:hashlib.sha256(b).hexdigest()
m=json.loads((A/'候选G指纹.json').read_text(encoding='utf8'));g=m['G'];assert len(g)==106 and sha(json.dumps(g,sort_keys=True).encode())==m['bundle']=='744de7fcc8aedb97034d4cb2694befd864c03891e552e8653d744c7f5e6be520'
addon=(A/'设施修复候选/民用配电公交货铁/货铁现金与真实货场/freight_rail216.js').read_bytes();assert sha(addon)=='9ab0ff0ab1fa03a9532782c26c160445d7f617e2f4f2a83bbe46db2cea3342e0'
cp=next((A/'万人自然阶梯/D-s2026-w192-i120/逐期完整世界').glob('*2190*.gz'));cb=cp.read_bytes();w=json.loads(gzip.decompress(cb))['world'];assert w['day']==2190
obs="""()=>{window.tallyHplus={byMode:{},domestic:{},matched:{},trains:[],externalSales:0,total:0};const old=railReceipt210;railReceipt210=function(t,j){const r=tallyHplus,mode=j.fleetTruck?'truck':j.mode||'unknown',qty=Number(j.amount)||0;const f=(a)=>{const o=a[mode]??={tickets:0,units:0,unitDays:0};o.tickets++;o.units+=qty;o.unitDays+=qty*Math.max(0,day-j.depart)};f(r.byMode);r.total++;if(j.lot12||j.factoryFirm!=null||j.serviceSite!=null||j.tradePeer23!=null)r.externalSales+=Number(j.tradePeer23!=null);else if(j.tribe===t.id){f(r.domestic);if(day>2247&&j.tribe===2&&j.fromSite===11260&&j.toSite===11247&&j.resource==='food'&&qty>0)f(r.matched);}if(mode==='train')r.trains.push({id:j.id,day,qty,from:j.fromSite,to:j.toSite,local:j.tribe===t.id,resource:j.resource});return old.apply(this,arguments);};}"""
snap="""()=>({day,pop:people.length,births,deaths,cash:activeTribes().map(t=>[t.id,t.stock.money]),rail:railways.size,rng:random.state(),mov:tallyHplus,freight:civilFreightSummary(),towns:activeTribes().map(t=>({id:t.id,receipts:(t.freightRail216?.receipts||[]).length,proposal:t.freightRail216?.lastProposal||null,activeKind:economy.civicProjects?.open?.[t.id]?.kind||null,completed:(t.freightRail216?.completed||[]).map(l=>({id:l.id,from:l.from,to:l.to,opened:l.opened,tiles:l.path.length,pads:l.bays,work:l.crew.length,paidWages:l.crew.reduce((a,b)=>a+b.wage,0),metal:l.crew.reduce((a,b)=>a+(b.metal||0),0),wood:l.crew.reduce((a,b)=>a+(b.wood||0),0),wires:l.crew.reduce((a,b)=>a+(b.wire||0),0),funds:l.funders.reduce((a,b)=>a+(b.n||0),0),loads:l.loads,units:l.delivered,arrivals:l.arrivals})),tax30:(t.fiscal161?.rows||[]).map(r=>r.personal+r.corporate).reduce((a,b)=>a+b,0)}))})"""
out={'bundle':m['bundle'],'addon':sha(addon),'sourceSnapshot':cp.name,'checkpointSHA256':sha(cb),'startDay':2190,'endDay':2310,'mode':'两臂独立从同一D原档迁入完整G；H仅插入一个已签挿件。非G原生连续轨迹，不改玩家存档，也不将企业向本国库调拨当销售。','arms':{}}
target=Q/'G与货铁H-同世界配对.json'
with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
 root=Path(tmp)/'web';root.mkdir();server.ROOT=root;server.OBSERVATION_ROOT=Path(tmp)/'observe';threading.Thread(target=http.serve_forever,daemon=True).start()
 for name,d in g.items():
  orig=next(x for x in [A/'冻结G变更文件'/name,R/name] if x.is_file()and sha(x.read_bytes())==d);shutil.copy2(orig,root/name)
 for p in R.glob('*.css'):shutil.copy2(p,root/p.name)
 shutil.copy2(R/'metricsWorker16.js',root/'metricsWorker16.js');html=(root/'index.html').read_bytes()
 br=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);url=f'http://127.0.0.1:{http.server_port}/'
 for kind in ('G','G+H'):
  errs=[];ar=out['arms'][kind]={'errors':errs,'snapshots':[]};ctx=br.new_context();p=ctx.new_page();p.on('pageerror',lambda err:errs.append(str(err)))
  if kind=='G+H':
   assert html.count(b'</body>')==1 and b'</script' not in addon.lower()
   (root/'index.html').write_bytes(html.replace(b'</body>',b'<script>\n'+addon+b'\n</script>\n</body>'))
  p.goto(url,wait_until='domcontentloaded',timeout=180000);p.wait_for_function('!restoring',timeout=180000)
  p.evaluate("s=>{running=false;valley3D?.enable(false);cancelPendingSave();restoreWorld(s);running=false;cancelPendingSave()}",w)
  assert p.evaluate("typeof window.railProject216==='object'")==(kind=='G+H'); p.evaluate(obs)
  for day in [2190,2205,2235,2280,2310]:
   p.evaluate('x=>{while(day<x)step();cancelPendingSave()}',day);z=p.evaluate(snap);assert z['day']==day;ar['snapshots'].append(z);target.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8');print(kind,day,z['pop'],z['rail'],z['mov']['total'],len(z['mov']['trains']),flush=True)
  assert not errs;ctx.close()
 br.close();http.shutdown()
out['complete']=True;target.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
