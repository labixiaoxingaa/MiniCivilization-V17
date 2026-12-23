'use strict';
// Saves are authoritative. The observer never advances the time or the simulation RNG.
const WorldI=(()=>{
 const schema=1, phases=['opening','day','eve','night','closing','settled'];
 function state(){
  return economy.evolutionI??={
   schema,seed:Number($('seed').value)>>>0,streams:{},phase:'settled',date:day,
   base:people.length-births+deaths-(economy.newcomers||0),
   serial:0,events:[],first:{},counts:{},sums:{},pending:{},consignments:{},checks:0,errors:0,issues:[],
   current:{},months:[],years:[],scale:{},high:{},lastClosed:day,days:0
  };
 }
 function issue(code,detail){
  const w=state();
  w.errors++;
  w.issues.push({day,code,detail});
  if(w.issues.length>24)w.issues.shift();
 }
 function check(code,actual,expected,ref){
  state().checks++;
  if(Number.isFinite(actual)&&Number.isFinite(expected)&&Math.abs(actual-expected)<1e-7)return true;
  issue(code,{actual,expected,ref});return false;
 }
 // New stochastic domains get independent named streams. V17 choices retain their original sequence.
 function draw(domain){
  if(!/^[a-z][a-z0-9-]{0,40}$/.test(domain)||Object.hasOwn(Object.prototype,domain))throw Error('无效随机域');
  const w=state();
  if(!w.streams[domain]){
   let seed=w.seed;
   for(const c of domain)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
   w.streams[domain]={seed,calls:0};
  }
  const row=w.streams[domain],next=rng(row.seed),v=next();
  row.seed=next.state();row.calls++;row.last=day;
  return v;
 }
 function open(){
  const w=state();
  if(w.phase!=='settled'||w.date!==day)throw Error('上一日尚未完成，不能重复开日');
  w.date=++day;w.phase='opening';
 }
 function enter(phase){
  const w=state();
  // A saved legacy AI round visits residents sequentially, without parallel phase barriers.
  if(w.date!==day||!(phases[phases.indexOf(w.phase)+1]===phase||
    (w.phase==='opening'&&phase==='closing')))throw Error('日程顺序错误 '+w.phase+' → '+phase);
  w.phase=phase;
 }
 function schedule(turns,cfg){
  for(const phase of ['day','eve','night']){
   enter(phase);
   for(const turn of turns)residentPhase182(turn,phase,cfg);
   if(typeof infraAfterPhase212==='function')infraAfterPhase212(phase);
   if(phase==='eve'){
    compulsoryAid166();schoolClose166();urbanServicesCloseDay();v10UtilityClose();
   }
  }
 }
 function sum(name,n){
  const w=state();
  for(const table of [w.sums,w.current])table[name]=(table[name]||0)+n;
 }
 // A flow is [resource, source account, destination account, quantity]. No mixing quantities.
 function post(type,fields,flows=[],milestone=null){
  const w=state();
  for(const [key,from,to,n] of flows){
   if(!key||!from||!to||from===to||!Number.isFinite(n)||n<=0)throw Error('无效分录 '+type+' '+key);
  }
  const event={v:schema,id:++w.serial,day,phase:w.phase,type,...fields,flows};
  w.counts[type]=(w.counts[type]||0)+1;
  w.events.push(event);
  if(w.events.length>400)w.events.shift();
  if(milestone)w.first[milestone]??=event;
  return event.id;
 }
 function observePopulation(){
  const w=state(),seen=new Set(),town={},nation={},built={},metro={};
  for(const p of people){
   if(!p.alive||seen.has(p.id)||registry.get(p.id)!==p)issue('居民身份冲突',p.id);
   seen.add(p.id);
   if(p.tribeId!=null)town[p.tribeId]=(town[p.tribeId]||0)+1;
  }
  check('人口守恒',people.length,w.base+births-deaths+(economy.newcomers||0),day);
  const unions=charterReport212(false).unions,member=new Set(unions.flatMap(x=>x.members));
  const isNation=id=>{
   const t=tribes.find(z=>z.id===id);
   return t?.nation&&polityStatus24(t,livingMembers(t)).kind==='nation';
  };
  for(const t of tribes)if(!member.has(t.id)&&town[t.id]){
   const key=politicalSovereign25(t)??t.id;
   if(isNation(key))nation['n'+key]=(nation['n'+key]||0)+town[t.id];
  }
  for(const u of unions)if(u.members.length>=2&&u.paid>0&&day-u.lastService<=60&&u.members.every(isNation))
   nation['f'+u.id]=u.residents;
  if(people.length>=500||day%30===0){
   const z=urbanSpatial213();
   for(const item of z.regions)if(item.polycentric)metro[item.id]=item.lawfullyHoused;
   for(const item of z.components)if(item.qualifying)built[item.id]=item.housed;
   w.spatial={day,built:Math.max(0,...Object.values(built)),metro:Math.max(0,...Object.values(metro))};
  }
  const groups={world:{all:people.length},town,nation,built,metro};
  w.latest={day,pop:people.length,births,deaths,incoming:economy.newcomers||0,
   town:Math.max(0,...Object.values(town)),nation:Math.max(0,...Object.values(nation)),spatial:w.spatial||null};
  for(const [group,items] of Object.entries(groups)){
   for(const [id,n] of Object.entries(items)){
    if(n>(w.high[group]?.n||0))w.high[group]={day,n,id};
    for(const limit of [500,1000,10000])if(n>=limit){
     const key=group+'-'+id+'-'+limit;
     const s=w.scale[key]??={group,id,limit,first:day,best:0};
     s.run=s.last===day-1?s.run+1:1;s.last=day;s.best=Math.max(s.best,s.run);
    }
   }
  }
  for(const s of Object.values(w.scale))if(s.last!==day&&s.run){s.run=0;s.dropped=day;}
 }
 function close(){
  const w=state();
  if(w.lastClosed===day)return false;
  if(w.phase!=='closing'||w.date!==day)throw Error('日结时点错误');
  observePopulation();
  LedgerI.reconcile();
  w.days++;w.lastClosed=day;
  if(day%30===0){
   w.months.push({...w.latest,flows:w.current,totalEvents:w.serial,errors:w.errors});
   w.current={};if(w.months.length>36)w.months.shift();
   // Independent, reproducible audit sample. Never used to make economic decisions.
   if(w.events.length){
    const e=w.events[Math.floor(draw('audit')*w.events.length)];
    w.sample={day,id:e.id,type:e.type};
    for(const [key,,,n] of e.flows)if(!LedgerI.catalog()[key]||!(n>0))issue('抽样分录异常',e.id);
   }
  }
  if(day%civilYearDays169()===0)w.years.push({...w.latest,cumulative:{...w.sums},errors:w.errors});
  enter('settled');return true;
 }
 function canSave(){
  const w=economy?.evolutionI;
  return !w||(w.date===day&&(w.phase==='settled'||(w.phase==='opening'&&!!aiRound)));
 }
 function validate(snapshot){
  const w=snapshot.economy?.evolutionI;
  if(!w)return;
  if(!w.consignments||!w.pending||!w.streams||!w.sums)throw Error("缺少核算状态");
  if(w.schema!==schema||w.date!==snapshot.day||!Array.isArray(w.events)||
   !(w.phase==='settled'||w.phase==='opening'&&snapshot.aiRound))throw Error('演化内核版本或日程不一致');
 }
 // Read the simulation clock even while a legacy save is still being restored.
 function today(){return day;}
 function due(period,offset=0){return day%period===offset%period;}
 return {state,open,enter,schedule,close,draw,post,check,issue,sum,canSave,validate,today,due};
})();
