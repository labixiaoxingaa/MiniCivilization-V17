'use strict';
// A reservation is committed only after the topology, queue and junction accept the same move.
const slots12=32;
function streetDay12(){
 const s=transport.slots12??={day:-1,history:[],previous:{},park:{},denied:0,delay:0,passed:0};
 if(s.day===day)return s;
 if(s.day>=0){
  s.history.push({day:s.day,delay:s.delay,denied:s.denied,passed:s.passed,turns:s.turns,park:s.parkDenied});
  if(s.history.length>60)s.history.shift();
  s.previous=s.approach;
 }
 Object.assign(s,{day,passes14:0,changes14:0,denied:0,delay:0,passed:0,parkDenied:0,turns:0,lanes:{},cross:{},railCross148:{},approach:{},park:{},why:{},walk:0,car:0,bus:0});
 for(const p of people)if(p.alive&&p.park12&&(p.park12.until>=day||p.car28?.at===p.park12.tile)&&roads.has(p.park12.tile)){
  (s.park[p.park12.tile]??=[]).push(p.id);
 }else delete p.park12;
 return s;
}
function curb12(k){
 if(!roads.has(k)||cells[k]?.bridge||railways.has(k)||(streetEdges[k]?.length||0)>2)return 0;
 return 1+Math.max(0,...(streetEdges[k]||[]).map(i=>trafficCapacityRoadLevel(roadWorksKey(k,i))));
}
function parking12(p,f){
 const s=streetDay12(),end=streetStop(f);
 if(end==null)return null;
 const spots=[end,...(streetEdges[end]||[]),...(streetEdges[end]||[]).flatMap(k=>streetEdges[k]||[])];
 for(const k of new Set(spots)){
  const taken=s.park[k]||[];
  if(curb12(k)>taken.length&&dist(cells[k],f)<=5&&transportLocalReachable(f,cells[k],6))return k;
 }
 return null;
}
function park12(p,k){
 const s=streetDay12();if(p.park12?.tile===k){p.park12.until=day+1;return;}
 if(p.park12){const old=p.park12.tile;s.park[old]=(s.park[old]||[]).filter(id=>id!==p.id);}
 p.park12={tile:k,until:day+1};(s.park[k]??=[]).push(p.id);
}
function commute12(p,f){
 const s=streetDay12(),distance=dist(p,f),t=tribeOf(p);
 if(p.carPlan&&!(s.park[p.carPlan.end]||[]).includes(p.id)){delete p.carPlan;trafficReleaseResident(p);}
 if(p.carPlan&&(p.carPlan.home28||p.carPlan.firm!==f.id)){delete p.carPlan;trafficReleaseResident(p);}
 const at=tileKey(p.x,p.y);
 if(p.carPlan?.path[p.carPlan.index]!==at&&p.carPlan){delete p.carPlan;trafficReleaseResident(p);}
 const canDrive=t?.knowledge.includes('machinery')&&p.car28&&p.money>=.18&&distance>=5;
 const stop=streetStop(f),park=p.carPlan?.end??(canDrive?parking12(p,f):null);
 const line=v10TransitEstimate142(p,f);
 const walk=line?.walkCost??distance/3,car=park==null?Infinity:dist(p,cells[p.car28?.at]||p)/3+distance/7+.18/Math.max(.3,f.wage)+dist(cells[park],f)/4+(p.mind12?.delay||0)*.25;
 const bus=line?.cost??Infinity;
 p.tripChoice12={day,walk,car:Number.isFinite(car)?car:null,bus:Number.isFinite(bus)?bus:null,why:''};
 if(canDrive&&park==null){s.parkDenied++;p.tripChoice12.why='停车位不足';}
 if(!p.carPlan&&bus<walk&&bus<=car&&v10TryCommute(p,f,line)){s.bus++;p.tripChoice12.mode='公交';return;}
 if((p.carPlan||car<walk)&&park!=null&&v10TryCarCommute(p,f,park)){
  if(p.carPlan||tileKey(p.x,p.y)===park)park12(p,park);
  p.tripChoice12.mode='驾车';s.car++;return;
 }
 if(bus<walk&&bus>car&&v10TryCommute(p,f,line)){s.bus++;p.tripChoice12.mode='公交';return;}
 trafficReleaseResident(p);delete p.carPlan;
 p.tripChoice12.mode='步行';s.walk++;moveToward(p,f.x,f.y,3,'walk');
}
// At-grade interlocking only where road and track actually touch. Clock spans
// represent local occupancy, not vehicle mass, braking distance or collisions.
function railCrossEndpoint148(tile,other,track){
 if(!railways.has(tile))return false;
 const neighbors=(streetEdges[tile]||[]).filter(k=>railways.has(k));
 if(!neighbors.length)return false;
 if(track)return true;
 const axis=cells[tile]?.flyover14;
 if((axis===1||axis===W)&&Math.abs(other-tile)===axis&&!railways.has(other)&&
   neighbors.every(k=>Math.abs(k-tile)===(axis===1?W:1))&&
   [tile-axis,tile+axis].every(k=>streetEdges[tile]?.includes(k)&&streetEdges[k]?.includes(tile)&&
    trafficCapacityRoadLevel(roadWorksKey(tile,k))>=3))return false;
 return true;
}
function roadClock12(job,profile,id){
 const s=streetDay12(),{a,b,kind,capacity}=profile;
 const track=kind==='rail',bus=job.mode==='bus'||job.mode==='coach';
 const key=track?'track:'+Math.min(a,b)+'~'+Math.max(a,b):profile.key;
 const lane=s.lanes[key]??={name:profile.label,a,b,slots:[],count:0,wait:0};
 const start=job.clock12?.day===day?job.clock12.end:0;
 const prev=v10JunctionEntry(job,a,b),axis=Math.abs(a-(prev??b))===1?'EW':'NS';
 const turn=prev!=null&&Math.abs(a-prev)!==Math.abs(a-b);
 const grade14=!track&&bridgeAxis14(a,b,prev);
 const junction=!track&&!grade14&&streetEdges[a]?.length>=3;
 const managed=junction&&economy.roadNetwork10?.signals?.[a];
 const hold=track?3:job.mode==='truck'||bus?3:2;
 const travel=Math.ceil(v10TravelCost(a,b,track?'rail':'road')*(track?2:bus||job.mode==='truck'?3:2));
 const head=Math.max(hold,Math.ceil(slots12/Math.max(1,capacity+1)));
 const laneTime=track?Math.max(hold,travel):head;
 const crossing=s.cross[a]??=[],old=s.previous?.[a]||{},approach=s.approach[a]??={EW:0,NS:0};
 const split=clamp(Math.round(8*(1+(old.EW||0))/(2+(old.EW||0)+(old.NS||0))),2,6);
 const green=slot=>!managed||((slot%8<split)===(axis==='EW'));
 const span=turn?2:1;
 const mix=s.railCross148??={},mode=track?'rail':'road';
 const atA=railCrossEndpoint148(a,b,track),atB=railCrossEndpoint148(b,a,track);
 const shared=atA&&atB&&railways.has(a)&&railways.has(b);
 const gate=atA||atB;
 const windows=(i)=>shared?[[a,i,i+travel+1],[b,i,i+travel+1]]:
  [[a,i,i+span+1],[b,Math.max(i,i+travel-1),i+travel+1]].filter(([k])=>k===a?atA:atB);

 if(junction)approach[axis]+=span;
 let reason='车道占用';
 for(let i=start;i+travel<=slots12;i++){
  if(junction&&(!green(i)||!green(i+span-1))){reason='红灯';continue;}
  if(junction&&crossing.some(r=>r.start<i+span&&r.end>i&&(turn||r.turn||axis!==r.axis||b===r.out))){reason='交叉冲突';continue;}
  const protectedSpans=gate?windows(i):null;
  if(protectedSpans?.some(([k,from,to])=>(mix[k]||[]).some(r=>r.mode!==mode&&r.start<to&&r.end>from))){
   reason='铁路道口等待';continue;
  }
  const fast=!track&&profile.level>=3&&!profile.bridge&&!turn&&!bus&&job.mode!=='truck';
  const busy=n=>lane.slots.some(r=>(r.n||0)===n&&r.start<i+laneTime&&r.end>i);
  const n=busy(0)?1:0;
  if(n&&(!fast||busy(1))){reason=track?'单轨会车':'跟车间距';continue;}
  const change=Number(!!job.clock12?.n!==!!n);
  if(change&&i===start)continue;
  return {commit(){
   if(n)s.passes14=(s.passes14||0)+1;
   if(change)s.changes14=(s.changes14||0)+1;
   lane.slots.push({id,n,start:i,end:i+laneTime});lane.count++;lane.wait+=i-start;
   if(junction)crossing.push({id,start:i,end:i+span,turn,axis,out:b});
   if(protectedSpans)for(const [k,from,to] of protectedSpans)(mix[k]??=[]).push({id,mode,start:from,end:to});
   if(turn)s.turns++;s.delay+=i-start;s.passed++;
   job.clock12={day,n,end:i+travel,delay:i-start,lane:key};job.lastRoadWait12=i-start;
  }};
 }
 lane.wait+=Math.max(1,slots12-start);
 return {reason};
}
function denial12(job,why){
 const s=streetDay12();s.denied++;s.why[why]=(s.why[why]||0)+1;
 job.v10WaitReason=why;
}
function motorPenalty12(a,b,mode){
 const s=transport.slots12;if(!s||s.day!==day)return 0;
 const key=mode==='rail'||mode==='train'?'track:'+Math.min(a,b)+'~'+Math.max(a,b):trafficProfile(a,b,mode).key;
 return Math.min(3,(s.lanes[key]?.wait||0)*.045);
}


// RAIL-01a: the railway board can only join two real terminals all the way.
// Completed tracks never belong to this proposal. Only the unspent work fund does.
const RAIL_SCOPE210=Object.freeze({maxGap:12,maxPath:96,age:120,wage:.8});
function railRoad210(t,k,local=false){
 const c=cells[k];if(!Number.isInteger(k)||!c||c.water||c.building||!roads.has(k))return false;
 const claim=claims[k],holder=cellTribe(c)?.id;
 return (claim==null||claim===t.id)&&(holder==null||holder===t.id)&&(!local||claim===t.id||holder===t.id);
}
function railPath210(t,path){
 return Array.isArray(path)&&path.length>=5&&path.length<=RAIL_SCOPE210.maxPath&&new Set(path).size===path.length&&
  path.every((k,i)=>railRoad210(t,k)&&(!i||streetEdges[path[i-1]]?.includes(k)&&streetEdges[k]?.includes(path[i-1])));
}
function railFootprint210(t,b){
 if(!b||!buildings.includes(b)||!(b.w>0&&b.h>0))return false;
 let titled=false;
 for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){
  const c=cellAt(x,y),key=tileKey(x,y),claim=claims[key],holder=c&&cellTribe(c)?.id;
  if(!c||c.water||c.building!==b.id||claim!=null&&claim!==t.id||holder!=null&&holder!==t.id)return false;
  titled||=claim===t.id||holder===t.id;
 }return titled;
}
function railStation210(t,k,passenger=false){
 if(passenger){const registered=passengerStationRef211(t,k);if(registered)return registered;}
 if(!railRoad210(t,k,true)||cells[k].bridge)return null;
 const c=cells[k];
 for(const b of buildings){
  const f=b.facility16;if(!f||f.town!==t.id||f.open==null||f.done<f.need||!(f.need>0)||t.modern16?.sites?.[f.key]?.id!==b.id)continue;
  // The current built railhub is freight-only. A future passenger facility
  // must register a distinct legal platform; road and freight endpoints are never passenger stations.
  if(passenger?(f.key!=='railPassenger' || f.platform!==k):f.key!=='railhub')continue;
  if(c.x<b.x-1||c.x>b.x+b.w||c.y<b.y-1||c.y>b.y+b.h||!streetEntrances(b).includes(k)||!railFootprint210(t,b))continue;
  return (passenger?'passenger:':'freight:')+b.id;
 }
 if(passenger)return null;
 const hub=(t.evo14?.hubs||[]).find(h=>h.kind==='铁路站场'&&h.at===k&&h.built!=null&&h.need>0&&h.used===h.need&&hubSiteValid142(t,h));
 return hub?'yard:'+k+':'+hub.built:null;
}
function railCargoSite210(t,k,at){
 const c=cells[k],edge=cells[at];if(!c||!edge||c.water||Math.max(Math.abs(c.x-edge.x),Math.abs(c.y-edge.y))>FREIGHT_LOCAL_STEPS)return null;
 const holder=cellTribe(c)?.id,claim=claims[k];
 if((holder!=null&&holder!==t.id)||(claim!=null&&claim!==t.id)||!(holder===t.id||claim===t.id))return null;
 const b=buildings.find(o=>o.id===c.building);
 const f=economy.firms.find(o=>o.tribe===t.id&&o.x===c.x&&o.y===c.y&&registry.get(o.owner)?.alive);
 if(b&&railFootprint210(t,b)&&!['house','wall','watchtower','temple','school','academy','clinic'].includes(b.type)&&
    (!b.facility16||b.facility16.open!=null)&&freightTerminalChoices(k).some(end=>end.key===at))return 'site:'+b.id;
 if(f&&b&&railFootprint210(t,b)&&freightTerminalChoices(k).some(end=>end.key===at))return 'firm:'+f.id+':'+b.id;
 return null;
}
function railReceipt210(t,j){
 if(!t?.knowledge.includes('rail')||!j||!['porter','cart','truck','train'].includes(j.fleetTruck?'truck':j.mode)||!(j.amount>0)||
    !Number.isInteger(j.fromSite)||!Number.isInteger(j.toSite)||j.fromSite===j.toSite||!j.id)return;
 const path=j.pathBefore?.length?j.pathBefore.concat(j.path.slice(1)):j.path;
 if(!railPath210(t,path))return;
 const book=transport.railEvidence210??={},rows=(book[t.id]||[]).filter(r=>day-r.day<RAIL_SCOPE210.age);
 if(rows.some(r=>r.id===j.id))return;
 rows.push({id:j.id,day,kind:j.fleetTruck?'truck':j.mode,n:j.amount,from:j.fromSite,to:j.toSite,path:path.slice()});
 book[t.id]=rows.slice(-64);
}
function railRecent210(t){return (transport.railEvidence210?.[t.id]||[]).filter(r=>r.day<=day&&day-r.day<RAIL_SCOPE210.age);}
function railAnchor210(t,k,rows){
 return railways.has(k)&&rows.some(r=>r.kind==='train'&&day-r.day<=45&&r.path.includes(k)&&r.path.every(x=>railways.has(x))&&railPath210(t,r.path));
}
function railEnds210(t,path,from,to,rows){
 const a=path[0],b=path.at(-1),left=railStation210(t,a),right=railStation210(t,b);
 if(left&&right&&left!==right)return [left,right];
 if(railAnchor210(t,a,rows)){
  const target=right||railCargoSite210(t,to,b);
  if(target)return [left||'live-track:'+a,target];
 }
 if(railAnchor210(t,b,rows)){
  const target=left||railCargoSite210(t,from,a);
  if(target)return [target,right||'live-track:'+b];
 }
 return null;
}
let railMemo210=new WeakMap();
function railDemands210(t){
 if(!t?.knowledge.includes('rail')||!transport.railEvidence210?.[t.id]?.length)return [];
 const prior=railMemo210.get(t), tag=day+':'+networkRevision+':'+cityRevision;
 if(prior?.transport===transport&&prior.tag===tag&&prior.data===transport.railEvidence210[t.id])return prior.value;
 const rows=railRecent210(t),groups=new Map(),fits=[];let excessive=0;
 for(const r of rows){
  if(!r.path?.length||r.path.every(k=>railways.has(k)))continue;
  const key=r.from+'>'+r.to+':'+r.path[0]+':'+r.path.at(-1),g=groups.get(key)||[];
  g.push(r);groups.set(key,g);
 }
 for(const group of groups.values()){
  if(new Set(group.map(r=>r.day)).size<2||totalOf(group,r=>r.n)<6)continue;
  const r=group.at(-1),path=r.path;
  if(!railPath210(t,path))continue;
  const terminals=railEnds210(t,path,r.from,r.to,rows),tiles=path.filter(k=>!railways.has(k));
  if(!terminals||!tiles.length)continue;if(tiles.length>RAIL_SCOPE210.maxGap){excessive=excessive?Math.min(excessive,tiles.length):tiles.length;continue;}
  fits.push({path,tiles,from:r.from,to:r.to,terminals,asOf:r.day,receipts:group.map(x=>x.id),volume:totalOf(group,x=>x.n)});
 }
 const value=fits.sort((a,b)=>a.tiles.length-b.tiles.length||b.volume-a.volume||a.path[0]-b.path[0]).slice(0,5);
 railMemo210.set(t,{transport,tag,data:transport.railEvidence210[t.id],value,excessive});return value;
}
// Exact committed physical tasks outrank a new rail shift. A mere delivery order,
// past receipt, resting, or malformed stale route does not bind a worker.
function railHasCustody210(p){
 const school=p.schoolCargo,cargo=p.carry12;
 if(school&&Number.isInteger(school.site)&&Number.isFinite(school.amount)&&school.amount>0)return true;
 if(cargo&&cargo.home!=null&&cargo.lot!=null)return true;
 const move=p.urbanMove!=null?economy.urbanLand?.moves?.[p.urbanMove]:null;
 if(move&&move.hold>=day&&Array.isArray(move.people)&&move.people.includes(p.id)&&(p.home||null)===move.origin&&lineageDwelling(move.house))return true;
 const route=p.carPlan,at=tileKey(p.x,p.y);
 return !!(p.car28?.at===at&&route&&Array.isArray(route.path)&&Number.isInteger(route.index)&&route.index>=0&&
  route.index<route.path.length-1&&route.path[route.index]===at&&route.path.at(-1)===route.end&&roads.has(at));
}
function railWorker210(p,t){
 return !!p?.alive&&p.tribeId===t.id&&p.age>=30&&p.health>=44&&p.food>=3&&p.energy>=.25&&
  !p.hunger&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p)&&!(p.strikeUntil>=day)&&!railHasCustody210(p)&&
  !careerCommitment143(p)&&!publicDutyOf156(p)&&p.railShift210!==day;
}
function railAffordable210(t,n){
 const s=t.stock;return !!s&&n>0&&s.wood>=n&&s.metal>=.5*n&&cashFree15(t)+1e-8>=n*RAIL_SCOPE210.wage;
}
function railReadout210(t,stage,note=null){t.railStatus210={day,stage,note};}
function railOpen210(t,offer,old=null){
 if(!offer||!railPath210(t,offer.path)||offer.path.filter(k=>!railways.has(k)).join(',')!==offer.tiles.join(',')||!railAffordable210(t,offer.tiles.length))return false;
 const ends=offer.passenger211?passengerRailEnds211(t,offer,true):railEnds210(t,offer.path,offer.from,offer.to,railRecent210(t));if(!ends||ends.join('|')!==offer.terminals.join('|'))return false;
 const n=offer.tiles.length,s=ensureStock(t),escrow={money:0,wood:n,metal:n*.5};
 const cash=moveCash(s,escrow,n*RAIL_SCOPE210.wage);
 if(cash+1e-8<n*RAIL_SCOPE210.wage){moveCash(escrow,s,escrow.money);return false;}
 s.wood-=n;s.metal-=n*.5;fiscalNote161(t,'铁路项目锁定工薪',-cash);
 const id='rail:'+t.id+':'+day+':'+offer.path[0]+':'+offer.path.at(-1);
 t.route12={kind:'rail',id,cert210:{...offer,owner:t.id,path:offer.path.slice(),tiles:offer.tiles.slice(),terminals:offer.terminals.slice()},
  tiles:offer.tiles.slice(),used:0,need:n,opened:day,last:day,escrow,previous:old?.used||0,receipts:[]};
 railReadout210(t,'整条线可接，待实际到场铺设',n);
 worldTrace('交通',{subject:t.name,action:'审核完整铁路缺口',reason:offer.terminals.join(' → ')+(offer.passenger211?'；近期实名通勤记录 ':'；近期货物实签 ')+offer.receipts.length+' 条。锁定整段实际材料与工薪，不是已铺或已发车。',delta:{reservedWood:n,reservedMetal:n*.5,reservedMoney:cash},links:{town:t.id,rail:id}});
 return true;
}
function railClose210(t,j,why,done=false){
 if(t.route12!==j)return;
 const e=j.cert210?.owner===t.id?j.escrow:null,s=ensureStock(t);
 if(e){const refund=moveCash(e,s,e.money);s.wood+=e.wood;s.metal+=e.metal;e.wood=e.metal=0;fiscalNote161(t,'铁路退回未用工薪',refund);}
 if(j.cert210){
  const recent=t.railWorks210??=[];recent.unshift({id:j.id,day,done,why,used:j.used,endpoints:j.cert210.terminals.slice(),receipts:j.receipts.slice()});if(recent.length>12)recent.pop();
 }
 delete t.route12;railReadout210(t,why);
}
function railWhy210(t,j){
 const c=j.cert210,e=j.escrow;
 if(!c||c.owner!==t.id||!e)return '旧自动铺轨没有完整双端证据，原轨保留，暂停余格';
 if(!t.knowledge.includes('rail')||!livingMembers(t).length||day-c.asOf>=RAIL_SCOPE210.age)return '合法经营方或近期签收记录已失效，保留原轨';
 if(day-j.last>24)return '长时间无人实际施工，保留已铺并退还余款';
 if(!railPath210(t,c.path))return '路断或土地权属改变；保留已铺、退还余料薪金';
 const endpoints=c.passenger211?passengerRailEnds211(t,c,false):railEnds210(t,c.path,c.from,c.to,railRecent210(t));
 if(!endpoints||endpoints.some((n,i)=>n!==c.terminals[i]))return '原实名站端失效；保留已铺、退还余料薪金';
 const n=j.need-j.used;
 if(n<1||n>RAIL_SCOPE210.maxGap||j.tiles.slice(j.used).some(k=>railways.has(k))||c.path.filter(k=>!railways.has(k)).length!==n)
  return '走廊已有其他铺设或项目不一致，保留原轨并重新勘核';
 if(e.wood<n||e.metal<n*.5||e.money+1e-8<n*RAIL_SCOPE210.wage)return '项目剩余实料或工薪不足';
 return null;
}
function railManage210(t,j=null){
 if(j?.cert210){
  const why=railWhy210(t,j);if(why)railClose210(t,j,why);return;
 }
 const list=[...railDemands210(t),...passengerRailOffers211(t)],pending=j?.tiles?.slice(j.used)||[];
 const same=o=>!j||(o.tiles.length===pending.filter(k=>!railways.has(k)).length&&o.tiles.every(k=>pending.includes(k)));
 const offer=list.find(same);
 if(!offer){if(j)railClose210(t,j,'旧自动铺轨缺实名两端及近期实际签收，原轨保留');else if(list.length||railRecent210(t).length)railReadout210(t,railMemo210.get(t)?.excessive?'完整缺口 '+railMemo210.get(t).excessive+' 格；超过十二格，不先铺一段':'待合法、连续且实名的铁路两端');return;}
 if(!railAffordable210(t,offer.tiles.length)){if(j)railClose210(t,j,'旧铺轨无整段可用余料工薪，原轨保留');else railReadout210(t,'待整段余料和保障外工薪');return;}
 const point=cells[offer.tiles[0]];
 if(!livingMembers(t).some(p=>railWorker210(p,t)&&dist(p,point)<=20&&transportLocalReachable(p,point,20))){
  if(j)railClose210(t,j,'无能到工地的施工人，旧轨保留');else railReadout210(t,'待可到场的实际工人');return;
 }
 railOpen210(t,offer,j);
}
function railOfferShift210(p,t,j,choices){
 if(!j.cert210||!railWorker210(p,t))return;
 const k=j.tiles[j.used],point=cells[k];
 if(!point||railways.has(k)||dist(p,point)>20||!transportLocalReachable(p,point,20))return;
 choices.push({name:'铺设轨道',score:12.5+p.kind-Math.min(3,dist(p,point)*.12),reason:(j.cert210.passenger211?'已核实名通勤与双客站，实际工地 ':'已核真实签收与合法双端，实际工地 ')+point.x+','+point.y,perform:()=>{
  if(t.route12!==j||j.tiles[j.used]!==k||!railWorker210(p,t))return false;
  const why=railWhy210(t,j);if(why){railClose210(t,j,why);return false;}
  if(tileKey(p.x,p.y)!==k){
   const x=p.x,y=p.y;moveToward(p,point.x,point.y,3,'walk');
   if(p.x!==x||p.y!==y)p.last='前往铁路工地，尚未耗料或发薪';
   return false;
  }
  const e=j.escrow,pay=moveCash(e,p,RAIL_SCOPE210.wage);
  if(pay+1e-8<RAIL_SCOPE210.wage){if(pay>0)moveCash(p,e,pay);return false;}
  e.wood--;e.metal-=.5;p.railShift210=day;recordCash(p,pay,'铁路现场施工工资');
  railways.add(k);j.used++;j.last=day;p.last='在场铺轨 '+j.used+'/'+j.need;
  j.receipts.push({day,person:p.id,tile:k,wage:pay,wood:1,metal:.5});
  movement12('路工',t.name,point.x+','+point.y,'木材',1,pay);
  movement12('铺轨',t.name,point.x+','+point.y,'金属',.5);
  routesDirty=true;networkChanged();animatePaving([k],true);
  if(j.used===j.need){
   const complete=j.cert210.path.every(v=>railways.has(v))&&railPath210(t,j.cert210.path);
   railClose210(t,j,complete?'两端实际轨道已接通，列车经营另验':'施工完成但端到端不通，待查路况',complete);
  }
  return true;
 }});
}

// Paths form under repeated foot traffic. A crossing or track still requires on-site work.
function trackFoot12(p){
 if(p.transit10||p.carTripDay===day||p.v10Driver||!p.turnRoute?.length)return;
 const walked=new Set(p.turnRoute.map(([x,y])=>tileKey(x,y)));
 if(walked.size<2)return;
 for(const k of walked){
  const c=cells[k];if(!c||c.water||c.building)continue;
  c.walk12=Math.max(0,(c.walk12||0)-Math.max(0,day-(c.visit12||day))*.15)+1;
  c.visit12=day;
 }
}
function desirePaths12(){
 const blocked=reservedSites(),opened=[];
 for(const c of cells){
  if(!c.walk12||c.visit12!==day||c.walk12<7||c.building||c.water||c.ford||riverColumns.has(c.x))continue;
  const k=tileKey(c.x,c.y);
  if(roads.has(k)||blocked.has(k)||groundHeight(c.x,c.y)>.45)continue;
  pavement(k,false,'trail');opened.push(k);
 }
 if(opened.length){
  economy.trails=true;routesDirty=true;animatePaving(opened);
  trace11(null,'小径',opened.length+' 格地面被居民反复踩踏','形成可通行的小径','footpath');
 }
 if(routesDirty)networkChanged();
 for(const t of activeTribes()){
  if(t.route12?.kind==='rail'){railManage210(t,t.route12);continue;}
  if(!t.knowledge.includes('woodcraft'))continue;
  if(t.route12){
   const j=t.route12;
   if((j.kind!=='rail'&&day-j.last>24)||j.tiles.slice(j.used).some(k=>!cells[k]||cells[k].building||j.kind==='rail'&&(!roads.has(k)||(cellTribe(cells[k])&&cellTribe(cells[k])!==t)))){
    delete t.route12;
    trace11(t,'停建','现场条件变化或长期无人施工','保留已完成部分和已耗材料记录');
   }else continue;
  }
  const ford=[...riverColumns].map(x=>tileKey(x,H/2)).find(i=>cells[i]?.ford&&cells[i].walk12>=4&&
   roads.has(i-1)&&roads.has(i+1)&&dist(cells[i],t)<20&&!activeTribes().some(o=>o.route12?.tiles.includes(i)));
  if(ford!=null){
   t.route12={kind:'bridge',tiles:[ford],used:0,need:3,last:day};
   trace11(t,'架桥','涉水口两岸已有小径，居民反复过河','需三班现场出工，每班消耗一木');continue;
  }
  if(!t.knowledge.includes('rail'))continue;
  railManage210(t);
 }
}
function routeWork12(p,choices){
 const t=tribeOf(p),j=t?.route12;
 if(j?.kind==='rail')return railOfferShift210(p,t,j,choices);
 if(!j||p.age<30||p.food<3||p.energy<.25||p.transit10||campaignAssignment(p)||p.strikeUntil>=day)return;
 const stock=ensureStock(t),rail=j.kind==='rail',k=rail?j.tiles[j.used]:j.tiles[0],c=cells[k];
 if(!c||c.building||stock.wood<1||rail&&stock.metal<.5)return;
 if(rail&&railways.has(k)||!rail&&c.bridge){delete t.route12;return;}
 choices.push({name:rail?'铺设轨道':'架设木桥',score:(rail?12.5:10.5)+p.kind-Math.min(3,dist(p,c)*.12),reason:'连接真实通行需求，工地在 '+c.x+','+c.y,perform:()=>{
  if(t.route12!==j||!p.alive||stock.wood<1||rail&&(stock.metal<.5||!roads.has(k)||railways.has(k)||cellTribe(c)&&cellTribe(c)!==t))return;
  if(tileKey(p.x,p.y)!==k){if(transportLocalReachable(p,c,20))moveToward(p,c.x,c.y,3,'walk');p.last='前往交通工地';return;}
  stock.wood--;if(rail)stock.metal-=.5;
  const pay=moveCash(stock,p,Math.min(.8,stock.money));if(pay)recordCash(p,pay,'交通建设');
  j.used++;j.last=day;p.last=(rail?'铺轨':'架桥')+' · '+j.used+'/'+j.need+' 班';
  movement12('路工',t.name,c.x+','+c.y,'木材',1,pay);
  if(rail){railways.add(k);movement12('铺轨',t.name,c.x+','+c.y,'金属',.5);}
  if(j.used>=j.need){
   if(!rail){pavement(k);v10RoadBook().bridges++;}
   trace11(t,'通车',p.last,rail?'新轨道可用':'涉水口改为木桥');delete t.route12;
  }
  if(rail||c.bridge){routesDirty=true;networkChanged();animatePaving([k],rail);}
 }});
}
function frontier12(t,m){
 if(t.outpost||t.project||!t.knowledge.includes('farming')||!t.knowledge.includes('woodcraft')||m.length<10||t.construction<22||buildPoints<22||ensureStock(t).wood<4)return;
 if(t.survey12?.day&&day-t.survey12.day<12)return;
 const demand=m.filter(p=>!p.home||p.food<3).length;
 if(demand<m.length*.2&&!(t.pressure11?.crowd>.15))return;
 const scouts=m.filter(p=>p.age>=30&&p.health>45&&p.food>4&&p.curiosity>.45&&!campaignAssignment(p)&&!lineageInTransit(p)&&!p.transit10);
 if(scouts.length<3)return;
 const samples=new Set();
 for(const p of scouts)for(const k of p.visited)if(dist(t,cells[k])>=8&&dist(t,cells[k])<=17)samples.add(k);
 const eligible=[...samples].map(k=>cells[k]).filter(c=>c&&!c.water&&(!cellTribe(c)||cellTribe(c)===t)&&validOutpost(c.x,c.y))
  .sort((a,b)=>b.food+b.wood-a.food-a.wood);
 t.survey12={day,demand};
 for(const c of eligible.slice(0,24)){
  let contested=false;
  for(let y=c.y;y<c.y+3;y++)for(let x=c.x;x<c.x+6;x++){
   const cell=cellAt(x,y);
   if(!cell||cell.water||cell.building||claims[tileKey(x,y)]!=null&&claims[tileKey(x,y)]!==t.id)contested=true;
  }
  if(contested)continue;
  if(!travelPath(tileKey(scouts[0].x,scouts[0].y),tileKey(c.x,c.y),0).length)continue;
  if(sendPioneers(t,c.x,c.y)===''){
   t.construction-=22;t.outpost.paid12=22;
   trace11(t,'拓荒',demand+' 名居民面临住房或粮食压力','派出拓荒队，携带四份木材');break;
  }
 }
}
