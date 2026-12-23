'use strict';

// A daily token is one vehicle traversing one directed road/rail segment.
// Amount carried is distinct from vehicle capacity. Walking and loading yards
// use their actual pedestrian paths and are not charged motor/rail slots.
function trafficCapacityBook(){
 return transport.capacity??={day:null,serial:0,queues:{},edges:{},waited:{},recent:[],prior:{},passedTotal:0,waitingTotal:0};
}
function trafficEdgeKey(a,b,mode='road'){return (mode==='train'||mode==='rail'?'rail':'road')+':'+a+'>'+b;}
function trafficParseKey(key){const m=/^(road|rail|passenger):(\d+)[>~](\d+)$/.exec(String(key));return m?{layer:m[1],a:+m[2],b:+m[3]}:null;}
function trafficRoadSegment(a,b){return 'road:'+Math.min(a,b)+'~'+Math.max(a,b);}
function trafficCapacityRoadLevel(key){
 const k=trafficParseKey(key);
 if(!k||k.layer==='rail')return 0;
 return Math.max(0,Math.min(3,Math.trunc(economy.roadWorks?.levels?.[trafficRoadSegment(k.a,k.b)]||0)));
}
function trafficCapacitySetImprovement(key,level){
 const k=trafficParseKey(key);
 if(!k||k.layer!=='road'||!Number.isInteger(level)||level<0||level>3||
    !roads.has(k.a)||!roads.has(k.b)||!connections[k.a]?.includes(k.b)||!connections[k.b]?.includes(k.a))return false;
 const w=typeof roadWorksBook==='function'?roadWorksBook():(economy.roadWorks??={levels:{},pressure:{},built:{},lastDay:-1});
 (w.levels??={})[trafficRoadSegment(k.a,k.b)]=level;
 return true;
}
function trafficProfile(a,b,mode){
 const rail=mode==='train'||mode==='rail',passenger=mode==='passenger',bridge=!!(cells[a]?.bridge||cells[b]?.bridge);
 const roadKey=trafficEdgeKey(a,b,mode),level=rail?0:trafficCapacityRoadLevel(roadKey);
 const dedicated=passenger&&level>=2,key=dedicated?'passenger:'+a+'>'+b:roadKey;
 const direction=economy.roadNetwork10?.rules?.[roadWorksKey(a,b)]?.oneWay;
 const extra=!rail&&direction===a+'>'+b?2:0;
 const nominal=rail?(bridge?1:3):(dedicated?(bridge?2:4)+(level>=3?2:0):(bridge?2:4)+Math.min(level,1)*2+(level>=3?2:0))+extra;
 const capacity=rail?nominal:Math.max(1,Math.round(nominal*(.55+.45*v10RoadCondition(a,b))));
 return {key,a,b,kind:rail?'rail':dedicated?'passenger':'road',bridge,label:rail?(bridge?'轨道桥':'轨道'):dedicated?'客运专用道':(bridge?'桥梁':'道路'),capacity,
  level,from:{x:cells[a]?.x,y:cells[a]?.y},to:{x:cells[b]?.x,y:cells[b]?.y}};
}
function trafficIdentity(job,channel,book){
 if(channel==='resident')return 'p:'+job.id;
 if(job.id!=null)return 'f:'+job.id;
 return job.trafficKey??=('legacy:'+ ++book.serial);
}
function trafficClass(job){return job.mode==='train'||job.mode==='rail'?'train':['passenger','bus','coach','car'].includes(job.mode)?'passenger':'road';}
function trafficReleaseTrip(job){
 const s=transport?.capacity,w=job?.trafficQueue;
 if(s&&w&&s.queues[w.key]){
  const q=s.queues[w.key];
  const n=q.findIndex(x=>x.id===w.id);
  if(n>=0)q.splice(n,1);
  if(!q.length)delete s.queues[w.key];
 }
 if(job){delete job.trafficQueue;job.congested=false;}
}
function trafficReleaseResident(p){trafficReleaseTrip(p);}
function trafficDayBegin(){
 const s=trafficCapacityBook();if(s.day===day)return s;
 if(s.day!=null){
  const prior={};
  const edges=Object.values(s.edges);
  for(const e of edges)if(e.waited)prior[e.key]=e.waited;
  s.recent.push({day:s.day,traversals:edges.reduce((n,e)=>n+e.used,0),
   waited:Object.keys(s.waited).length,queued:Object.values(s.queues).reduce((n,q)=>n+q.length,0)});
  if(s.recent.length>90)s.recent.shift();
  s.prior=prior;
 }
 s.day=day;s.edges={};s.waited={};
 const buses=Object.values(economy.transit10?.lines||{});
 const live=new Map(transport.loads.concat(buses,Object.values(transport.parcelCarts||{})).map(j=>[j.trafficQueue?.id||trafficIdentity(j,'freight',s),j]));
 for(const [key,list] of Object.entries(s.queues)){
  const q=list.filter(w=>{
   const j=live.get(w.id);
   if(j){
    const leg=j.v10Transit?j.index:j.voyage?.leg||0;
    if(j.trafficQueue?.key===key&&j.path?.[leg]===w.a&&j.path?.[leg+1]===w.b)return true;
    delete j.trafficQueue;j.congested=false;return false;
   }
   // Vehicle commuters can opt in. If their itinerary vanished, one day is
   // the hard upper bound before a stale railway/road reservation is discarded.
   if(w.channel==='resident'&&typeof registry!=='undefined'){
    const p=registry.get(w.actor);
    if(p?.alive&&p.trafficQueue?.key===key&&day-w.last<=1)return true;
    if(p){delete p.trafficQueue;p.congested=false;}
   }
   return false;
  });
  if(q.length)s.queues[key]=q;else delete s.queues[key];
 }
 return s;
}
function trafficOrder(a,b){
 const x=a.trafficQueue,y=b.trafficQueue;
 const departure=(Number.isFinite(a.depart)?a.depart:day)-(Number.isFinite(b.depart)?b.depart:day);
 const idA=String(a.id??a.trafficKey??''),idB=String(b.id??b.trafficKey??'');
 const suffix=s=>Number(s.match(/\d+$/)?.[0]??1e12);
 return (x?x.since:1e12)-(y?y.since:1e12)||(x?x.serial:1e12)-(y?y.serial:1e12)||
  departure||suffix(idA)-suffix(idB)||(idA<idB?-1:idA>idB?1:0);
}
function trafficTryEdge(job,a,b,kind='street',channel='freight'){
 if(kind!=='street')return true;
 const s=trafficDayBegin(),profile=trafficProfile(a,b,trafficClass(job)),key=profile.key;
 if(job.trafficQueue&&job.trafficQueue.key!==key)trafficReleaseTrip(job);
 const id=trafficIdentity(job,channel,s);
 const e=s.edges[key]??={...profile,used:0,waited:0};
 e.capacity=profile.capacity;e.level=profile.level;
 const q=s.queues[key]||[];
 const pos=q.findIndex(w=>w.id===id);
 const mode=trafficClass(job),legal=v10Allowed(a,b,mode),crossing=legal&&v10JunctionPermit(job,a,b,mode);
 const ready=crossing&&e.used<profile.capacity&&(!q.length||pos===0);
 const slot=ready?roadClock12(job,profile,id):null;
 if(slot?.commit){
  slot.commit();
  v10JunctionPermit(job,a,b,mode,true);job.v10PreviousTile=a;
  e.used++;s.passedTotal++;
  if(pos===0){q.shift();if(!q.length)delete s.queues[key];}
  delete job.trafficQueue;job.congested=false;
  return true;
 }
 let w=q[pos];
 if(!w){w={id,a,b,since:day,serial:++s.serial,channel,actor:channel==='resident'?job.id:null,last:day};q.push(w);s.queues[key]=q;}
 w.last=day;denial12(job,slot?.reason||(!legal?'道路方向限制':!crossing?'路口冲突配额':q.length&&pos!==0?'前车排队':'车道容量'));job.trafficQueue={id,key,since:w.since,serial:w.serial};job.congested=true;
 const denied=e.waiterIds??={};
 if(!denied[id]){denied[id]=true;e.waited++;}
 if(!s.waited[id]){
  s.waited[id]=key;s.waitingTotal++;
  job.trafficWaitDays=(job.trafficWaitDays||0)+1;
 }
 return false;
}
function trafficTryResidentEdge(p,a,b,mode='road'){
 if(!roads.has(a)||!roads.has(b)||!streetEdges[a]?.includes(b)||!v10Allowed(a,b,mode)||((mode==='rail'||mode==='train')&&(!railways.has(a)||!railways.has(b)))){trafficReleaseTrip(p);return false;}
 // Store no fabricated vehicle entity; a real caller supplies its road/rail leg.
 const previous=p.mode;p.mode=mode;
 try{return trafficTryEdge(p,a,b,'street','resident');}
 finally{if(previous===undefined)delete p.mode;else p.mode=previous;}
}
// Only a vehicle that already lost a full turn may abandon its place in line.
// Search the live graph to the same terminal and prefer the longer alternate
// only when the observed waiting line would cost more simulation movement.
function trafficDetour(job,here,next){
 const wait=job.trafficQueue,s=transport.capacity;
 if(!wait||wait.since>=day||job.trafficDetourDay===day||!s)return [];
 const end=job.path.at(-1),rate=job.rate,leg=job.voyage?.leg||0,mode=trafficClass(job),train=mode==='train';
 if(!(rate>0)||end===here)return [];
 const q=s.queues[wait.key]||[],ahead=q.findIndex(w=>w.id===wait.id);
 if(ahead<0)return [];
 const hot=s.edges[wait.key],profile=trafficProfile(here,next,mode);
 const estimatedTurns=Math.max(1,Math.floor(((hot?.used||0)+ahead)/profile.capacity));
 const oldCost=job.path.length-1-leg+estimatedTurns*rate;
 const maxSteps=Math.min(100,Math.ceil(oldCost)-1);
 const queue=[here],parent=new Map([[here,-1]]),depth=new Map([[here,0]]);
 for(let i=0;i<queue.length;i++){
  const at=queue[i],d=depth.get(at);if(d>=maxSteps)continue;
  for(const b of streetEdges[at]||[]){
   if(at===here&&b===next||parent.has(b)||!shipCanStep(at,b,'street',here,end,train))continue;
   // Do not simply turn into another known full entrance.
   const edge=trafficProfile(at,b,mode),use=s.edges[edge.key];
   if(at===here&&((use?.used||0)>=edge.capacity||(s.queues[edge.key]?.length||0)>0))continue;
   parent.set(b,at);depth.set(b,d+1);
   if(b===end){
    const path=[];
    for(let k=end;k!==-1;k=parent.get(k))path.push(k);
    path.reverse();
    const historical=path.slice(1).reduce((n,k,j)=>n+Math.min(2,s.prior[trafficEdgeKey(path[j],k,mode)]||0)*.35,0);
    return path.length-1+historical<oldCost-.25?path:[];
   }
   queue.push(b);
  }
 }
 return [];
}
function trafficCapacityStatus(){
 const s=transport?.capacity;
 if(!s)return {day,traversals:0,queued:0,waited:0,oldestWait:0,blocked:0,hottest:[],recent:[]};
 const hot=new Map();
 for(const {waiterIds,...e} of Object.values(s.edges))hot.set(e.key,{...e,queued:0,oldestWait:0,priorWait:s.prior[e.key]||0});
 for(const [key,q] of Object.entries(s.queues)){
  if(!q.length)continue;
  const w=q[0],e=hot.get(key)||{...trafficProfile(w.a,w.b,key.startsWith('rail:')?'rail':key.startsWith('passenger:')?'passenger':'road'),used:0,waited:0,priorWait:s.prior[key]||0};
  e.queued=q.length;e.oldestWait=Math.max(0,day-w.since+1);hot.set(key,e);
 }
 const order=[...hot.values()].sort((a,b)=>b.queued-a.queued||b.oldestWait-a.oldestWait||b.used/b.capacity-a.used/a.capacity||a.a-b.a||a.b-b.b);
 return {day:s.day,traversals:Object.values(s.edges).reduce((n,e)=>n+e.used,0),queued:order.reduce((n,e)=>n+e.queued,0),
  waited:Object.keys(s.waited).length,oldestWait:Math.max(0,...order.map(e=>e.oldestWait)),
  blocked:transport.loads.filter(j=>j.blocked).length,hottest:order.slice(0,8),recent:s.recent.slice(-18)};
}

