'use strict';
// Direction restrictions are separate from the topology used by pedestrians and rail.
function v10RoadBook(){
 return economy.roadNetwork10??={rules:{},signals:{},pressure:{},junctionDays:{},rev:0,projects:0,bridges:0,signalsBuilt:0,denied:0};
}
function v10Allowed(a,b,mode='road'){
 if(mode==='rail'||mode==='train'||mode==='walk')return true;
 const rule=economy.roadNetwork10?.rules?.[roadWorksKey(a,b)];
 if(!rule)return true;
 if(rule.oneWay&&rule.oneWay!==a+'>'+b)return false;
 if(rule.freightBan&&mode!=='passenger'&&mode!=='bus')return false;
 return true;
}
let v10GraphCache={tag:null,modes:{}};
function v10MotorGraph(mode='road'){
 const b=economy.roadNetwork10,tag=archiveId+':'+networkRevision+':'+(b?.rev||0);
 if(v10GraphCache.tag!==tag)v10GraphCache={tag,modes:{}};
 if(v10GraphCache.modes[mode])return v10GraphCache.modes[mode];
 const edges=streetEdges.map((list,a)=>list.filter(to=>v10Allowed(a,to,mode)&&
  (mode!=='rail'&&mode!=='train'||railways.has(a)&&railways.has(to))));
 v10GraphCache.modes[mode]=edges;
 return edges;
}
function v10TravelCost(a,b,mode='road'){
 if(mode==='train'||mode==='rail')return 1;
 const grade=trafficCapacityRoadLevel(roadWorksKey(a,b));
 return (grade===3?.72:grade===2?.86:1)+(1-v10RoadCondition(a,b))*.55;
}
function v10MotorRoute(start,goal,mode='road',skip=null){
 if(start==null||!roads.has(start))return [];
 const graph=v10MotorGraph(mode),parent=new Map([[start,-1]]),distance=new Map([[start,0]]),heap=[];
 function push(key,cost){
  let i=heap.length;
  while(i>0){const up=(i-1)>>1;if(heap[up].cost<=cost)break;heap[i]=heap[up];i=up;}
  heap[i]={key,cost};
 }
 function pop(){
  const item=heap[0],last=heap.pop();if(!heap.length)return item;
  let i=0;
  while(i*2+1<heap.length){let n=i*2+1;if(n+1<heap.length&&heap[n+1].cost<heap[n].cost)n++;
   if(last.cost<=heap[n].cost)break;heap[i]=heap[n];i=n;}
  heap[i]=last;return item;
 }
 push(start,0);
 while(heap.length){
  const {key,cost}=pop();if(cost!==distance.get(key))continue;
  if(goal(key)){const path=[];for(let p=key;p!==-1;p=parent.get(p))path.push(p);return path.reverse();}
  for(const next of graph[key]||[]){
   if(skip&&key===skip.a&&next===skip.b)continue;
   const edge=trafficProfile(key,next,mode).key,wait=transport.capacity?.prior?.[edge]||0;
   const value=cost+v10TravelCost(key,next,mode)+Math.min(3,wait)*.3+motorPenalty12(key,next,mode);
   if(value>=(distance.get(next)??Infinity))continue;
   distance.set(next,value);parent.set(next,key);push(next,value);
  }
 }
 return [];
}
function v10MotorPath(start,end,mode='road',skip=null){
 if(start===end&&roads.has(start))return [start];
 if(end==null||!roads.has(end))return [];
 return v10MotorRoute(start,k=>k===end,mode,skip);
}
function v10RoadChanged(){
 v10RoadBook().rev++;
 networkChanged();
}
function v10JunctionDay(){
 const state=transport.intersections10??={day:-1,items:{},history:[],prior:{}};
 if(state.day===day)return state;
 if(state.day>=0){
  const rows=Object.values(state.items);
  state.history.push({day:state.day,used:totalOf(rows,e=>e.used),waited:totalOf(rows,e=>e.waited)});
  if(state.history.length>90)state.history.shift();
  state.prior=Object.fromEntries(rows.map(e=>[e.tile,{ew:e.demandEW,ns:e.demandNS}]));
 }
 state.day=day;state.items={};return state;
}
function v10JunctionEntry(job,a,b){
 if(job.v10PreviousTile!=null&&streetEdges[a]?.includes(job.v10PreviousTile))return job.v10PreviousTile;
 if(job.voyage?.leg>0&&job.path?.[job.voyage.leg]===a)return job.path[job.voyage.leg-1];
 return null;
}
function v10JunctionPermit(job,a,b,mode,commit=false){
 if(bridgeAxis14(a,b,v10JunctionEntry(job,a,b)))return true;
 if(mode==='train'||mode==='rail'||(streetEdges[a]?.length||0)<3)return true;
 const levels=streetEdges[a].map(i=>trafficCapacityRoadLevel(roadWorksKey(a,i)));
 const signal=economy.roadNetwork10?.signals?.[a];
 // Rural junctions are unsignalised, but only urban roads have managed turning capacity.
 if(!signal&&!levels.some(n=>n>=1))return true;
 const state=v10JunctionDay(),prior=state.prior[a]||{},capacity=signal?14:8;
 const ew=Math.max(3,Math.min(capacity-3,Math.round(capacity*(1+(prior.ew||0))/(2+(prior.ew||0)+(prior.ns||0)))));
 const e=state.items[a]??={tile:a,capacity,ew,ns:capacity-ew,used:0,usedEW:0,usedNS:0,demandEW:0,demandNS:0,waited:0,blocked:{}};
 const previous=v10JunctionEntry(job,a,b),axis=(previous==null?Math.abs(b-a):Math.abs(a-previous))===1?'EW':'NS';
 const turning=previous!=null&&Math.abs(a-previous)!==Math.abs(b-a);
 // Turning across a crossing consumes extra conflict space. The two approaches
 // are allocated disjoint portions of the simulation day's available crossing time.
 const cost=turning?2:1;
 const cap=axis==='EW'?e.ew:e.ns,used=e['used'+axis],id=String(job.id??job.trafficKey??'unknown')+':'+b;
 if(commit){e['used'+axis]+=cost;e.used+=cost;e['demand'+axis]+=cost;return true;}
 if(used+cost>cap||e.used+cost>e.capacity){
  if(!e.blocked[id]){e.blocked[id]=true;e.waited++;e['demand'+axis]+=cost;v10RoadBook().denied++;}
  return false;
 }
 return true;
}
function v10RoadObserve(){
 const b=v10RoadBook(),state=transport.intersections10;
 v10ObserveDirectionalQueues();v10WearRoads();v10ObserveClearance();
 if(state?.day!==day)return;
 for(const [key,rows] of Object.entries(b.pressure)){
  b.pressure[key]=rows.filter(x=>day-x.day<24);if(!b.pressure[key].length)delete b.pressure[key];
 }
 for(const e of Object.values(state.items)){
  if(e.waited>0&&!b.signals[e.tile]){
   const list=b.pressure[e.tile]??=[];
   if(list.at(-1)?.day!==day)list.push({day,n:e.waited});
  }
 }
}
function v10SignalOffer(t){
 if(!t.knowledge.includes('machinery'))return null;
 const b=v10RoadBook();
 const ranked=Object.entries(b.pressure).filter(([k,r])=>r.length>=3&&streetEdges[k]?.length>=3&&cellTribe(cells[k])?.id===t.id&&!b.signals[k])
  .sort((a,c)=>totalOf(c[1],e=>e.n)-totalOf(a[1],e=>e.n));
 if(!ranked.length)return null;
 const [key,rows]=ranked[0];
 return {kind:'signal10',tile:+key,wood:3,money:6,labor:3,why:'路口 '+cells[key].x+','+cells[key].y+' 出现 '+rows.length+' 天转向排队；申请分相协调'};
}
function v10RuleOffer(t,a,b,kind){
 if(!t.knowledge.includes('machinery')||!streetEdges[a]?.includes(b)||!streetEdges[b]?.includes(a)||roadWorksTown({a,b})?.id!==t.id)return null;
 const key=roadWorksKey(a,b),rule=v10RoadBook().rules[key];
 if(kind==='oneWay'){
  if(rule?.oneWay===a+'>'+b)return null;
  const alternate=v10MotorPath(b,a,'road',{a:b,b:a});
  if(!alternate.length||alternate.length>20)return null;
 }else if(kind==='truckBan'){
  if(rule?.freightBan)return null;
  if(!v10MotorPath(a,b,'road',{a,b}).length||!v10MotorPath(b,a,'road',{a:b,b:a}).length)return null;
 }else if(kind==='restore'){
  if(!rule)return null;
 }else return null;
 return {kind:'rule10',a,b,rule:kind,wood:1,money:2,labor:2,why:kind==='oneWay'?'单向通行，反向已有合法替代路线':kind==='truckBan'?'限制重型货运，客运与行人继续使用': '恢复普通双向客货通行'};
}
function v10CorridorBuildable(t,key){
 const c=cells[key];return c&&!c.building&&!roads.has(key)&&!reservedSites().has(key)&&
  (!cellTribe(c)||cellTribe(c).id===t.id)&&(!c.water||riverColumns.has(c.x))&&(c.water||groundHeight(c.x,c.y)<.45);
}
function v10CorridorCandidate(t,from,to){
 if(!from||!to||!roads.size)return null;
 const a=streetStop(from),b=streetStop(to);
 if(a==null||b==null||a===b)return null;
 const old=v10MotorPath(a,b,'road');
 if(old.length&&old.length<Math.hypot(cells[a].x-cells[b].x,cells[a].y-cells[b].y)*1.7+5)return null;
 if(dist(cells[a],cells[b])>16)return null;
 const blocked=reservedSites(),allowed=k=>{
  const c=cells[k];return roads.has(k)||!!c&&!c.building&&!blocked.has(k)&&
   (!cellTribe(c)||cellTribe(c).id===t.id)&&(!c.water||riverColumns.has(c.x))&&(c.water||groundHeight(c.x,c.y)<.45);
 };
 const path=streetSearch([a],k=>k===b,allowed,connections);
 const tiles=path.filter(k=>!roads.has(k));
 if(path.length<2||tiles.length<1||tiles.length>12||old.length&&path.length>=old.length-4)return null;
 const bridge=tiles.filter(k=>cells[k].water).length;
 return {kind:'corridor10',path,tiles,wood:tiles.length+bridge*3,money:tiles.length*1.5+bridge*3,
  labor:tiles.length+bridge*2,why:'多次真实通勤受阻或绕路，拟增建 '+tiles.length+' 格联络路（桥面 '+bridge+' 格）'};
}
// A real bank-to-bank shortcut, not a bridge quota. The ordinary corridor
// vote, escrow, dry-bank working positions and validation still apply.
function v10BankCrossingOffer142(t){
 const candidates=[];
 for(const x of riverColumns)for(let y=1;y<H-1;y++){
  const k=tileKey(x,y),c=cells[k],a=cells[k-1],b=cells[k+1];
  if(!c?.water||!roads.has(k-1)||!roads.has(k+1)||!a||!b||!v10CorridorBuildable(t,k))continue;
  const ao=cellTribe(a),bo=cellTribe(b);
  if(ao?.id!==t.id&&bo?.id!==t.id||ao&&ao.id!==t.id||bo&&bo.id!==t.id)continue;
  if(![a,b].every(q=>q.walk12>=4&&day-(q.visit12??-1000)<=7))continue;
  candidates.push({k,a,b,interest:Math.min(a.walk12,b.walk12)});
 }
 for(const {k,a,b} of candidates.sort((a,b)=>b.interest-a.interest||a.k-b.k).slice(0,4)){
  const old=v10MotorPath(k-1,k+1,'road'),back=v10MotorPath(k+1,k-1,'road');
  if(old.length&&back.length&&Math.max(old.length,back.length)<10)continue;
  return {kind:'corridor10',path:[k-1,k,k+1],tiles:[k],wood:4,money:4.5,labor:3,
   why:'两岸现有道路近七天反复有人步行，车辆绕行至少八格或未连通，提议在干岸施工连接。'};
 }
 return null;
}
function v10CorridorOffer(t){
 const m=livingMembers(t),candidates=m.filter(p=>p.commuteExposure?.blockedStreak>=2||p.v10LongTrip>=3).slice(0,12);
 if(!t.knowledge.includes('woodcraft')||!roads.size)return null;
 for(const p of candidates){
  const f=business(p.finance?.job)||business(p.commuteExposure?.firm);
  const home=buildings.find(b=>b.id===p.home)||p;if(!f)continue;
  const plan=v10CorridorCandidate(t,home,f);
  if(plan)return plan;
 }
 return v10BankCrossingOffer142(t)||periphery14(t);
}
function v10RoadProjectValid(t,j){
 if(j.kind==='signal10')return Number.isInteger(j.tile)&&streetEdges[j.tile]?.length>=3&&cellTribe(cells[j.tile])?.id===t.id&&!v10RoadBook().signals[j.tile]&&j.wood===3&&j.money===6&&j.labor===3;
 if(j.kind==='repair10'){
  const key=roadWorksKey(j.a,j.b),e=j.clearance!=null?roadWorksPhysicalEdge(key):roadWorksEdge(key);
  if(!e||roadWorksTown(e)?.id!==t.id||j.wood!==4||j.money!==6||j.labor!==3)return false;
  return j.clearance!=null?v10RoadObstruction(e.a,e.b)?.since===j.clearance&&!trialClosedEdge(e.a,e.b):v10RoadCondition(e.a,e.b)<.85;
 }
 if(j.kind==='rule10'){
  const o=v10RuleOffer(t,j.a,j.b,j.rule);
  return !!o&&o.wood===j.wood&&o.money===j.money&&o.labor===j.labor;
 }
 if(j.kind!=='corridor10'||!Array.isArray(j.path)||!Array.isArray(j.tiles)||j.path.length<2||!roads.has(j.path[0])||!roads.has(j.path.at(-1)))return false;
 if(new Set(j.path).size!==j.path.length||j.path.some((k,i)=>i&&!connections[j.path[i-1]]?.includes(k)))return false;
 const tiles=j.path.filter(k=>!roads.has(k)),bridge=tiles.filter(k=>cells[k].water).length;
 return tiles.length>0&&tiles.length<=12&&tiles.length===j.tiles.length&&tiles.every((k,i)=>k===j.tiles[i]&&v10CorridorBuildable(t,k))&&
  j.wood===tiles.length+bridge*3&&j.money===tiles.length*1.5+bridge*3&&j.labor===tiles.length+bridge*2;
}
function v10RoadProjectWork(p,t,j){
 if(!v10RoadProjectValid(t,j))return false;
 let targets;
 if(j.kind==='signal10')targets=[j.tile];
 else if(j.kind==='repair10'&&j.clearance!=null){
  targets=[j.a,j.b].filter(k=>!cells[k].bridge); // Approach from dry ground, not through the broken span.
 }else if(j.kind==='rule10'||j.kind==='repair10')targets=[j.a,j.b];
 else{
  const tasks=j.tiles.flatMap(i=>cells[i]?.water?[i,i,i]:[i]),tile=tasks[j.used];
  targets=cells[tile]?.water?[tile-1,tile+1]:[tile];
 }
 targets=[...new Set(targets)].filter(k=>cells[k]&&!cells[k].water);
 const start=tileKey(p.x,p.y);
 if(targets.includes(start))return true;
 const routes=targets.map(k=>({k,path:travelPath(start,k,0)})).filter(x=>x.path.length).sort((a,b)=>a.path.length-b.path.length);
 if(routes.length){
  const c=cells[routes[0].k];moveToward(p,c.x,c.y,3,'walk');p.last='前往交通工程工地';
  if(j.clearance!=null&&tileKey(p.x,p.y)!==start)v10ClearanceDispatch(t,j,p,'已步行前往受阻路段');
 }
 return false;
}
function v10RoadProjectFinish(t,j){
 if(!v10RoadProjectValid(t,j)||j.used!==j.labor||!j.escrow||j.escrow.wood<j.wood||Math.abs(j.escrow.money)>1e-7||totalOf(Object.values(j.workers),n=>n)!==j.labor)return false;
 const state=v10RoadBook();
 if(j.kind==='signal10'){state.signals[j.tile]={day,town:t.id};state.signalsBuilt++;}
 else if(j.kind==='repair10'){
  const key=roadWorksKey(j.a,j.b);
  // Repair the particular recorded obstruction, not a test closure, rule or disconnected site.
  if(j.clearance!=null){
   delete state.obstructions[key];
   state.clearances=(state.clearances||0)+1;
   state.lastClearance={key,town:t.id,proposal:j.id,closed:j.clearance,day};
   const a=cells[j.a],b=cells[j.b];
   civilizationEvent('道路复通',t.name+' 已验收 '+a.x+','+a.y+' ↔ '+b.x+','+b.y+' 的清障工程（'+j.used+' 班，'+j.wood+' 木材）；原地等待的运单仍要按实际路线送达。');
   animatePaving([j.a,j.b]);
  }
  (state.condition??={})[key]=1;state.repairs=(state.repairs||0)+1;
 }
 else if(j.kind==='rule10'){
  const key=roadWorksKey(j.a,j.b),rule=state.rules[key]??={};
  if(j.rule==='oneWay')rule.oneWay=j.a+'>'+j.b;
  if(j.rule==='truckBan')rule.freightBan=true;
  if(j.rule==='restore')delete state.rules[key];
 }else{
  state.bridges+=j.tiles.filter(k=>cells[k].water).length;for(const i of j.tiles)pavement(i);
  state.projects++;animatePaving(j.tiles);
 }
 v10RoadChanged();
 worldTrace('交通',{subject:t.name,action:govLabel(j.kind)+'验收',reason:j.why,delta:{wood:j.wood,money:j.money,labor:j.labor},links:{town:t.id,proposal:j.id}});
 return true;
}
const V10_ROAD_KINDS=['signal10','rule10','corridor10','repair10'];

function v10ObserveDirectionalQueues(){
 const state=v10RoadBook(),history=state.directional??={};
 for(const [key,rows] of Object.entries(history)){
  history[key]=rows.filter(r=>day-r.day<21);if(!history[key].length)delete history[key];
 }
 const capacity=transport.capacity;if(capacity?.day!==day)return;
 for(const row of Object.values(capacity.edges)){
  if(row.kind==='rail')continue;
  const n=(capacity.queues[row.key]||[]).length;if(n<1)continue;
  const key=row.a+'>'+row.b,list=history[key]??=[];
  if(list.at(-1)?.day!==day)list.push({day,n});
 }
}
function v10AutoDirectionOffer(t){
 if(!t.knowledge.includes('machinery')||v9Policy(t)!=='traffic')return null;
 const state=economy.roadNetwork10;
 const candidates=Object.entries(state?.directional||{}).filter(([key,list])=>list.length>=4)
  .sort((a,b)=>totalOf(b[1],r=>r.n)-totalOf(a[1],r=>r.n));
 for(const [key,list] of candidates.slice(0,10)){
  const [a,b]=key.split('>').map(Number),reverse=state.directional[b+'>'+a]||[];
  if(state.rules[roadWorksKey(a,b)]?.oneWay||trafficCapacityRoadLevel(roadWorksKey(a,b))<2)continue;
  if(totalOf(list,r=>r.n)<3*Math.max(1,totalOf(reverse,r=>r.n)))continue;
  const offer=v10RuleOffer(t,a,b,'oneWay');if(offer)return offer;
 }
 return null;
}
function v10RoadCondition(a,b){return economy.roadNetwork10?.condition?.[roadWorksKey(a,b)]??1;}
function v10WearRoads(){
 const state=v10RoadBook(),capacity=transport.capacity;if(capacity?.day!==day||state.wearDay===day)return;
 state.wearDay=day;const condition=state.condition??={},use=new Map();
 for(const row of Object.values(capacity.edges))if(row.kind!=='rail'&&row.used>0){
  const key=roadWorksKey(row.a,row.b);use.set(key,(use.get(key)||0)+row.used);
 }
 for(const [key,n] of use){
  const edge=roadWorksEdge(key);if(!edge)continue;
  const bridge=cells[edge.a]?.bridge||cells[edge.b]?.bridge;
  const level=trafficCapacityRoadLevel(key);
  const wear=n*(bridge?.0008:.0005)*(1+(level===0?.35:0)+(frost>0?.35:0));
  condition[key]=Math.max(.20,(condition[key]??1)-wear);
 }
}
// Physical blockage overlays existing pavement. Its state survives a world save;
 // it removes an actual network edge and is separate from queues and lab closures.
function v10RoadObstruction(a,b){
 if(a==null||b==null||a===b)return null;
 return economy.roadNetwork10?.obstructions?.[roadWorksKey(a,b)]||null;
}
function v10ClearanceDispatch(t,j,p,action){
 if(j.firstDispatch!=null)return;
 j.firstDispatch=day;
 civilizationEvent('清障出工',t.name+' 的 '+p.name+action+'；工日和班薪须到场才结算。');
}
function v10RoadWeather(){
 const state=economy.roadNetwork10;
 if(!state||state.obstructionDay===day)return;
 state.obstructionDay=day;
 const wet=roots11().moist,obs=state.obstructions??={},latest=state.lastWashout??={};
 const usedTowns=new Set();
 let changed=false;
 for(const [key,x] of Object.entries(obs)){
  const e=roadWorksPhysicalEdge(key);
  if(!e){delete obs[key];continue;} // A missing footprint is not automatically reconstructed.
  const owner=roadWorksTown(e),project=owner&&economy.civicProjects?.open?.[owner.id];
  const reach=ecoSiteReach(cells[e.a]),rain=ecologyWeather(ecoBook().seed,day,reach.river*ECO_REACHES+reach.reach).rain;
  const drying=day-x.since>=4&&(wet<=.60||rain<.40);
  x.drying=drying?(x.drying||0)+1:0;
  if(x.drying>=3){
   delete obs[key];changed=true;
   (state.condition??={})[key]=Math.min(state.condition[key]??1,.62);
   const a=cells[e.a],b=cells[e.b],name=owner?.name||'未归属路段';
   civilizationEvent('积水退去',name+' · '+a.x+','+a.y+' ↔ '+b.x+','+b.y+' 连续干燥后恢复通行，未记作人工清障。');
  }else if(owner)usedTowns.add(owner.id);
 }
 // Weather watches road edges about to be used by a real vehicle, not quiet roads or hypothetical demand.
 const active=new Set();
 if(wet>=.71)for(const j of transport.loads.concat(Object.values(transport.parcelCarts||{}))){
  if(j.mode==='train'||j.blocked||!j.path?.length)continue;
  const at=j.voyage?.leg||0;
  for(let i=at;i<Math.min(at+4,j.path.length-1);i++)active.add(roadWorksKey(j.path[i],j.path[i+1]));
 }
 for(const key of [...active].sort()){
  const e=roadWorksPhysicalEdge(key);
  if(!e||obs[key]||trialClosedEdge(e.a,e.b)||railways.has(e.a)&&railways.has(e.b))continue;
  const a=cells[e.a],b=cells[e.b];
  if(a.bridge&&b.bridge||!(a.bridge||b.bridge||a.terrain==='wetland'||b.terrain==='wetland'))continue;
  const t=roadWorksTown(e);
  if(!t||usedTowns.has(t.id)||day-(latest[t.id]??-1000)<24)continue;
  const local=ecoSiteReach(a),n=local.river*ECO_REACHES+local.reach;
  const seed=ecoBook().seed,rain=ecologyWeather(seed,day,n).rain,prior=ecologyWeather(seed,day-1,n).rain;
  if(rain<.87||prior<.82)continue;
  obs[key]={since:day,initialTown:t.id,rain,wet,waiting:0,waitDays:0,observed:null};
  latest[t.id]=day;usedTowns.add(t.id);changed=true;
  civilizationEvent('暴雨淤堵',t.name+' 的 '+a.x+','+a.y+' ↔ '+b.x+','+b.y+' 因连续强雨淤堵，不能通行。');
  worldTrace('交通',{subject:t.name,action:'暴雨淤堵',reason:'连续强雨且地面饱湿，有货运将走的桥头或湿地道路暂不可通行。无货被计作到达。',links:{town:t.id,edge:key}});
 }
 if(changed)networkChanged();
}
function v10ObserveClearance(){
 const book=economy.roadNetwork10?.obstructions;
 if(!book||!Object.keys(book).length)return;
 const waiting={};
 for(const j of [...transport.loads,...(economy.valley?.orders||[])]){
  if(j.blocked&&book[j.blockedRoad])waiting[j.blockedRoad]=(waiting[j.blockedRoad]||0)+1;
 }
 for(const [key,x] of Object.entries(book)){
  if(x.observed===day)continue;
  const n=waiting[key]||0;
  x.waitDays=n?(x.observed===day-1?x.waitDays+1:1):0;
  x.waiting=n;x.observed=day;
 }
}
function v10RepairOffer(t){
 const state=economy.roadNetwork10;
 const repairs=Object.entries(state?.obstructions||{}).filter(([key,x])=>{
  const e=roadWorksPhysicalEdge(key);
  return e&&roadWorksTown(e)?.id===t.id&&x.waiting>0&&x.waitDays>=2&&x.observed>=day-1&&!trialClosedEdge(e.a,e.b);
 }).sort((a,b)=>b[1].waiting-a[1].waiting||a[1].since-b[1].since||a[0].localeCompare(b[0]));
 if(repairs.length){
  const [key,x]=repairs[0],{a,b}=roadWorksPhysicalEdge(key);
  return {kind:'repair10',a,b,clearance:x.since,wood:4,money:6,labor:3,
   why:'暴雨淤堵持续拦住 '+x.waiting+' 批实际运单，申请工人清障恢复原道路'};
 }
 const entries=Object.entries(state?.condition||{}).filter(([key,n])=>{const e=roadWorksEdge(key);return n<.72&&e&&roadWorksTown(e)?.id===t.id;}).sort((a,b)=>a[1]-b[1]);
 for(const [key,n] of entries){
  const e=roadWorksEdge(key);if(!e)continue;
  return {kind:'repair10',a:e.a,b:e.b,wood:4,money:6,labor:3,why:'路段长期使用，路面完好度降至 '+Math.round(n*100)+'%，需要公共养护恢复容量'};
 }
 return null;
}
