"""Natural population ladder. Never fabricates residents, food, cash, buildings, tech or trips.
One headless copy of the game; durable gzip checkpoints include the native random generator state."""
import argparse,gzip,hashlib,json,os,re,sys,tempfile,threading,time
from pathlib import Path
from diag_evolution import Quiet,server,sync_playwright
ROOT=Path(__file__).resolve().parents[1]; AUD=ROOT/'系统审计-20261222'
def read(p):return p.read_text(encoding='utf8')
def savej(p,x):
 q=p.with_suffix('.tmp');q.write_text(json.dumps(x,ensure_ascii=False,indent=2),encoding='utf8');q.replace(p)
RANK=r"""n=>{for(let i=0;i<n&&people.length;i++){step();cancelPendingSave();let u=window.ladder183;u.days++;u.rdays+=people.length;let m=0;for(const p of people){const f=p.lastMeal28;if(f?.day===day&&f.eaten+1e-8<f.required)m++;}u.misses+=m;
let count={},cc={};for(const p of people)if(p.tribeId!=null)count[p.tribeId]=(count[p.tribeId]||0)+1;
for(const t of activeTribes()){let k=politicalSovereign25(t);cc[k]=(cc[k]||0)+(count[t.id]||0);}
for(const [ns,obj] of [['tribe',count],['polity',cc],['world',{world:people.length}]]){
 const seen=new Set();for(const [key,v] of Object.entries(obj))for(const q of [500,1000,10000]){
 let id=ns+':'+key+':'+q;seen.add(id);if(v>=q){if(!(u.streak[id]>0))u.first[id]??=day;u.streak[id]=(u.streak[id]||0)+1;u.best[id]=Math.max(u.best[id]||0,u.streak[id]);}else if(u.streak[id])u.streak[id]=0;}
 for(const id of Object.keys(u.streak))if(id.startsWith(ns+':')&&!seen.has(id))u.streak[id]=0; }
 if(u.maturity.some(q=>Object.entries(u.streak).some(([k,v])=>k.endsWith(':'+q)&&!k.startsWith('world:')&&v>=360)))break;
 }return day;}"""
SNAP=r"""()=>{const u=window.ladder183,l=lifeBook(),d=industrialLifeSummary19(),ts=activeTribes(),econ={};for(const f of economy.firms){let x=econ[f.sector]??={count:0,stock:0,money:0,profit:0,worked:0}; x.count++;for(const [a,k] of [['stock','stock'],['money','money'],['profit','profit'],['worked','shifts']])x[a]+=f[k]||0;}
 const towns=ts.map(t=>{const m=livingMembers(t), a=t.modern16||{},g=foodSupply28(t,m),re=fiscalBrief161(t);return {id:t.id,name:t.name,capital:politicalSovereign25(t),kind:polityStatus24(t,m).kind,residents:m.length,housed:m.filter(p=>p.home).length,govCash:t.stock?.money||0,floor:re.floor,reserveDays:g.reserveDays,coverage:g.coverage,era:era16(t),tech:t.knowledge.length,sites:Object.keys(a.sites||{}),feeders:(a.feeders||[]).map(f=>({key:f.key,live:!!f.live})),gdp30:a.metro17?.month?.gdp||0}});
 return {day,population:people.length,births,deaths,newcomers:economy.newcomers||0,towns,missed:u.misses,residentDays:u.rdays,first:u.first,best:u.best,rng:random.state(),realCash:totals().treasury,techDiscoveries,preorders:l.seasonPreorder183||null,causes:lineagePopulationBook().deathCauses,industry:econ,houses:Object.keys(l.houses).length,rails:railways.size,realPassenger:Object.values(economy.transit10?.lines||{}).map(l=>({id:l.id,t:l.town,mode:l.mode,boarded:l.boarded||0,completed:l.completed||0})),freight:{cart:d.freight.cartUnits,train:d.freight.trainUnits,trainTrips:d.freight.trainTrips},power:economy.utilities10?.powerDelivered||0,grain:d.supply,agTools:d.farming?.simpleAdditional,educationSeats:economy.education145?.lessonSeats||0,foreignModelRequests:aiRequests};
}"""
# G adds physical urban districts without altering any entity or RNG. It does not pool unrelated towns.
RANK_G=RANK.replace("let k=politicalSovereign25(t);","let k=politicalSovereign25(t)??t.id;").replace("for(const [ns,obj] of [['tribe',count],['polity',cc],['world',{world:people.length}]]){", """const metros={},built={},nations={};const unions=charterReport212(false).unions,member=new Set(unions.flatMap(x=>x.members));
for(const z of activeTribes()){if(member.has(z.id))continue;let root=politicalSovereign25(z)??z.id,seat=tribes.find(v=>v.id===root);if(seat?.nation&&polityStatus24(seat,livingMembers(seat)).kind==='nation')nations['state-'+root]=(nations['state-'+root]||0)+(count[z.id]||0);}
for(const u of unions)if(u.members.length>=2&&u.paid>0&&day-u.lastService<=60&&u.members.every(id=>{const t=tribes.find(q=>q.id===id);return t?.nation&&polityStatus24(t,livingMembers(t)).kind==='nation';}))nations['federal-'+u.id]=u.residents;
if(people.length>=500){let sp=urbanSpatial213();for(const x of sp.regions)if(x.polycentric)metros[x.id]=x.lawfullyHoused;for(const x of sp.components)if(x.qualifying)built[x.id]=x.housed;}
for(const [ns,obj] of [['tribe',count],['polity',cc],['verifiedNation',nations],['metro',metros],['built',built],['world',{world:people.length}]]){""")
# A city's smallest building ID alone cannot verify multi-year identity after fission/merger.
# Track urban streaks as evidence; automatically stop only for one continuously verified named nation.
RANK_G=RANK_G.replace("!k.startsWith('world:')","k.startsWith('verifiedNation:')")
G_METRICS=r"""()=>{const ts=activeTribes(),so={},sp=urbanSpatial213(),w=Object.values(economy.fieldExpansion213?.plots||{});
 const townFinance=ts.map(t=>{const id=politicalSovereign25(t)??t.id;so[id]=(so[id]||0)+livingMembers(t).length;const rows=t.fiscal161?.rows||[],m=t.modern16||{},mr=m.metro17?.rows||[],fx=rows.slice(-30),sum=(v,k)=>v.reduce((a,x)=>a+(Number(x[k])||0),0);return {town:t.id,polity:id,residents:livingMembers(t).length,cash:t.stock?.money||0,floor:fiscalBrief161(t).floor,taxPersonal30:sum(fx,'personal'),taxFirm30:sum(fx,'corporate'),cashStart:fx[0]?.opening??null,cashClose:fx.at(-1)?.closing??null,workingDays30:sum(mr.slice(-30),'worked'),jobsBlocked30:sum(mr.slice(-30),'blocked'),waterPersonEquiv30:sum(mr.slice(-30),'water'),powerPersonEquiv30:sum(mr.slice(-30),'power'),gdp30:sum(mr.slice(-30),'gdp'),firmCount:economy.firms.filter(f=>f.tribe===t.id).length,industrialPhysical:{...(m.totals||{})},builtPlantUses:Object.entries(m.sites||{}).map(([key,v])=>[key,v.id,v.last??null,v.uses??null])};});
 return {largestSovereign:Math.max(0,...Object.values(so)),largestBuilt:Math.max(0,...sp.components.filter(c=>c.qualifying).map(c=>c.housed)),largestProvenMetro:Math.max(0,...sp.regions.filter(v=>v.polycentric).map(v=>v.lawfullyHoused)),polities:so,townFinance,farmExtension:{plots:w.length,complete:w.filter(x=>x.ready&&!x.invalid).length,...(economy.fieldExpansion213?.audit||{})},metros:sp.regions.filter(v=>v.polycentric).map(v=>({id:v.id,pop:v.lawfullyHoused,workers:v.verifiedCrossCenterWorkers,centers:v.employmentCenters})),trackedManufacturingPlants:ts.reduce((a,t)=>a+Object.keys(t.modern16?.sites||{}).length,0)};}"""
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--profile',choices=['D','G','H'],default='D');ap.add_argument('--seed',type=int,default=2026);ap.add_argument('--map',choices=[96,144,192],type=int,default=192);ap.add_argument('--initial',choices=[80,120],type=int,default=120);ap.add_argument('--max-days',type=int,default=7200);ap.add_argument('--budget-min',type=float,default=45);ap.add_argument('--milestone',choices=[500,1000,10000],type=int,default=500);ap.add_argument('--resume',action='store_true');ap.add_argument('--from-g',type=int,choices=[3990],help='immutable G natural checkpoint; separate H fork, reset duration counters');ap.add_argument('--after-g',action='store_true',help='wait until the G owner has saved/stopped, and 3 GiB available');args=ap.parse_args()
 prof=args.profile;tag=f'{prof}-s{args.seed}-w{args.map}-i{args.initial}';gdir=AUD/'万人自然阶梯'/'G-s2026-w192-i120';branch=None
 if args.from_g:
  assert (prof,args.seed,args.map,args.initial)==('H',2026,192,120) and args.max_days>args.from_g
  branch=gdir/'关键自然世界/G-D3990-cdaf7bf18.json.gz';assert hashlib.sha256(branch.read_bytes()).hexdigest()=='cdaf7bf188b626c70f6f2ffbcb3ac27ffb66846854b6ed0085f2ffc7ddb47710'
  tag+='-G'+str(args.from_g)
 work=AUD/'万人自然阶梯'/tag;work.mkdir(parents=True,exist_ok=True)
 initial=args.initial;mark=work/'最近世界.json.gz';notes=work/'当前进度.json';samples=work/'自然经济指标.jsonl'
 if notes.exists() and not args.resume and not (args.from_g and not mark.exists() and json.loads(read(notes)).get('state')=='queued behind G'):raise SystemExit('Run exists; use --resume rather than restarting')
 if args.resume and not mark.exists():raise SystemExit('No durable world to resume')
 d=AUD/('冻结'+prof+'变更文件');meta=json.loads(read(AUD/'120人灾年-隔离提前订粮试验.json')) if prof=='D' else {'source_files':json.loads(read(AUD/('候选'+prof+'指纹.json')))[prof]};loaded={}
 for name,expected in meta['source_files'].items():
  p=next(x for x in ([d/name,AUD/'冻结G变更文件'/name,ROOT/name] if prof=='H' else [d/name,ROOT/name]) if x.is_file());src=p.read_bytes();assert hashlib.sha256(src).hexdigest()==expected,name;loaded[name]=src
 t0=time.monotonic();status={'seed':args.seed,'map':args.map,'initial':initial,'profile':'冻结D（独立预购实验，非当前默认）' if prof=='D' else '冻结G（联合开发744de7fc，自然独立新开）','goals':[500,1000,10000],'stage':args.milestone,'state':'initializing','errors':[]}
 if prof=='H':
  status['profile']='冻结H（完整G＋有偿货铁）'+('· 从真实G的D'+str(args.from_g)+'日迁入，未沿用G的连续达标日数' if branch else '· 独立荒地开局');status['branchProvenance']={'gameSource':'G','fromDay':args.from_g,'startSnapshotSHA256':'cdaf7bf188b626c70f6f2ffbcb3ac27ffb66846854b6ed0085f2ffc7ddb47710','originalResidents':602,'originalRNG':2222460948} if branch else None
 if args.after_g:
  assert prof=='H';import psutil
  gate=time.monotonic()+3600
  while (gdir/'运行中.lock').exists() or psutil.virtual_memory().available<3*1024**3:
   if time.monotonic()>gate:raise SystemExit('G active or insufficient memory; re-run later')
   if not args.resume:status.update(state='queued behind G',utc=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()));savej(notes,status)
   time.sleep(20)
  t0=time.monotonic()
 lock=work/'运行中.lock'
 try:fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY)
 except FileExistsError:raise SystemExit('An existing worker owns this world. Verify PID before any manual recovery.')
 os.write(fd,str(os.getpid()).encode());os.close(fd)
 try:
  with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
   server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);pg=b.new_page();pg.on('pageerror',lambda e:status['errors'].append(str(e)))
   def route(r):
    k=r.request.url.split('?')[0].rsplit('/',1)[-1] or 'index.html'
    if k in loaded:r.fulfill(body=loaded[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8')
    else:r.continue_()
   pg.route('**/*',route);pg.goto(f'http://127.0.0.1:{http.server_port}/',wait_until='domcontentloaded',timeout=120000);pg.wait_for_function('!restoring',timeout=120000)
   if args.resume or branch:
    source=mark if args.resume else branch
    with gzip.open(source,'rt',encoding='utf8') as f: cp=json.load(f)
    if not args.resume:
     assert cp['profile']==json.loads(read(AUD/'候选G指纹.json'))['G'] and cp['world']['day']==3990 and len(cp['world']['peopleIds'])==602 and cp['world']['randomState']==2222460948
     cp['ladder']={'days':0,'rdays':0,'misses':0,'first':{},'streak':{},'best':{}}
    else:assert cp['profile']==meta['source_files']
    assert cp['world']['W']==args.map
    pg.evaluate("x=>{running=false;valley3D?.enable(false);restoreWorld(x.world);running=false;cancelPendingSave();window.ladder183=x.ladder;}",cp)
    check=pg.evaluate('()=>[day,people.length,random.state()]');assert check==[cp['world']['day'],len(cp['world']['peopleIds']),cp['world']['randomState']],check
   else:
    pg.evaluate("([s,w,n])=>{running=false;valley3D?.enable(false);$('seed').value=s;$('worldSize').value=w;$('initial').value=n;init();running=false;cancelPendingSave();window.ladder183={days:0,rdays:0,misses:0,first:{},streak:{},best:{}}}",[args.seed,args.map,initial])
   pg.evaluate('n=>window.ladder183.maturity=[n]',args.milestone);day=pg.evaluate('day');last=day;checkpoint=day
   while day<args.max_days:
    start=time.monotonic();old=day;day=pg.evaluate(RANK_G if prof in ('G','H') else RANK,min(30,args.max_days-day));ts=max(.001,time.monotonic()-start)
    row=pg.evaluate(SNAP);
    if prof in ('G','H'):
     row['development']=pg.evaluate(G_METRICS)
     if prof=='H':row['development']['naturalRail']=pg.evaluate("()=>activeTribes().map(t=>({town:t.id,count:t.freightRail216?.completed?.length||0,realLoads:totalOf(t.freightRail216?.completed||[],j=>j.loads||0),signedGrain:totalOf(t.freightRail216?.completed||[],j=>j.delivered||0)}))")
    row['stepMs']=(ts*1000/max(1,day-old));row['runSec']=round(time.monotonic()-t0,2);assert row['population']==initial+row['births']-row['deaths']+row['newcomers']
    assert row['foreignModelRequests']==0 and not status['errors'],status
    stop=row['population']==0 or day>=args.max_days or time.monotonic()-t0>=60*args.budget_min or any(v>=360 for k,v in row['best'].items() if (k.startswith('verifiedNation:') if prof in ('G','H') else not k.startswith('world:')) and k.endswith(':'+str(args.milestone)))
    if day-last>=90 or stop or day<=30:
     with samples.open('a',encoding='utf8') as f:f.write(json.dumps(row,ensure_ascii=False,separators=(',',':'))+'\n')
     last=day
    if day-checkpoint>=360 or stop or not mark.exists():
     raw=pg.evaluate("()=>JSON.stringify({world:worldSnapshot(),ladder:window.ladder183})");cp=json.loads(raw);cp['profile']=meta['source_files']
     new=work/'世界写入中.gz'
     with gzip.open(new,'wt',encoding='utf8',compresslevel=2) as out:json.dump(cp,out,ensure_ascii=False,separators=(',',':'))
     with gzip.open(new,'rt',encoding='utf8') as f:verify=json.load(f);assert verify['world']['day']==day
     if mark.exists():mark.replace(work/'上一世界.json.gz')
     new.replace(mark);checkpoint=day
    status.update(state='paused' if stop else 'running',day=day,pop=row['population'],births=row['births'],deaths=row['deaths'],newcomers=row['newcomers'],largestTown=max([t['residents'] for t in row['towns']]+[0]),stepMs=round(row['stepMs'],2),checkpoint=checkpoint,milestones=row['best'],utc=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()));savej(notes,status)
    if prof in ('G','H'):
     status.update(bundle=hashlib.sha256(json.dumps(meta['source_files'],sort_keys=True).encode()).hexdigest(),largestSovereign=row['development']['largestSovereign'],largestBuilt=row['development']['largestBuilt'],largestProvenMetro=row['development']['largestProvenMetro'],farmExtension=row['development']['farmExtension'],financeByTown=row['development']['townFinance']);savej(notes,status)
    if prof=='H':status['naturalRail']=row['development']['naturalRail'];savej(notes,status)
    if day==30 or day%360==0 or stop:print(day,row['population'],status['largestTown'],status['stepMs'],status['state'],flush=True)
    if stop:break
   b.close();http.shutdown()
 finally:
  if lock.exists():lock.unlink()
if __name__=='__main__':main()

