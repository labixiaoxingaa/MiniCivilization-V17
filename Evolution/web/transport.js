'use strict';

// 路网和模拟共享格子编号。所有跨河陆路边都必须经过东西向桥面。
let networkRevision = 0;
let routesDirty = true;
let riverColumns = new Set();
let roadDraft = null, trackedTrip = null, paving = null;
function animatePaving(keys,rail=false){
 if(browserGame&&keys.length)paving={keys,rail,start:performance.now(),duration:clamp(keys.length*82,950,3200)};
}
function worksFront(){
 if(!paving)return null;
 const {keys,rail,start,duration}=paving;
 const phase=(performance.now()-start)/duration;
 if(phase>=1){paving=null;return null;}
 const index=Math.floor(phase*keys.length);
 return {c:cells[keys[index]],trail:keys.slice(Math.max(0,index-5),index+1),rail,phase};
}
function drawPaving(ctx){
 const work=worksFront();
 if(!work)return;
 const {c,trail,rail,phase}=work;
 ctx.save();
 const x=c.x*20+10,y=c.y*20+10;
 for(let i=0;i<trail.length;i++){
  const q=cells[trail[i]];
  ctx.globalAlpha=.74*(i+1)/trail.length;
  ctx.fillStyle=rail?'#ffcb64':'#61f4cc';
  ctx.fillRect(q.x*20+2,q.y*20+3,16,14);
 }
 ctx.globalAlpha=1;
 ctx.translate(x,y);
 for(let i=0;i<6;i++){
  const t=(phase*8+i/6)%1;
  ctx.globalAlpha=1-t;
  dot(ctx,(i%2?1:-1)*t*15,-5-t*16,3,3,c.bridge?'#beebef':'#ffe4af');
 }
 ctx.globalAlpha=1;
 ctx.fillStyle='#443324';ctx.fillRect(-9,-8,18,15);
 ctx.fillStyle='#ffaa37';ctx.fillRect(-8,-7,16,12);
 ctx.fillStyle='#264753';ctx.fillRect(-5,-5,10,5);
 ctx.fillStyle='#f8edcb';ctx.fillRect(-8,2,5,2);ctx.fillRect(3,2,5,2);
 ctx.restore();
}
let transport, transportMessage = '';
let connections = [], streetEdges = [], walkingEdges = [];
let junctions = new Map(), access = new Map();
let streetComponents = [], terminalMemo = new Map(), freightPlanMemo = new Map();
let railService = [], boatService = [];
let routeSearch, routeMemory = new WeakMap();
const modeNames = {porter:'手推车',cart:'马车',truck:'货车',train:'列车',boat:'货船',air:'运输机',bus:'公共汽车',coach:'公共马车',car:'私人汽车'};
const roadDirections = [[1,0],[0,1],[-1,0],[0,-1]];
const footDirections = roadDirections.concat([[1,1],[1,-1],[-1,1],[-1,-1]]);

function reservedSites(){
 const blocked = new Set();
 for(const j of Object.values(economy.civicProjects?.open||{})){if(j.utility){const d=buildingTypes[j.utility.type];for(let y=j.utility.y;y<j.utility.y+d.h;y++)for(let x=j.utility.x;x<j.utility.x+d.w;x++)blocked.add(tileKey(x,y));}}
 for(const t of tribes){
  for(const site of [t.project,t.outpost,...(t.orders||[])]){
   if(!site)continue;
   const {w,h} = site===t.outpost ? {w:6,h:3} : buildingTypes[site.type];
   for(let y=site.y;y<site.y+h;y++)for(let x=site.x;x<site.x+w;x++)blocked.add(tileKey(x,y));
  }
 }
 return blocked;
}
function pathBack(parent,end){
 const path=[];
 for(let key=end;key!==-1;key=parent[key])path.push(key);
 return path.reverse();
}
// 多源搜索用于修复断路、接入楼栋和玩家选线。按坐标检查邻接，防止换行串路。
function streetSearch(starts,goal,passable,edges=connections){
 const parent=new Int32Array(cells.length).fill(-2);
 const queue=[];
 for(const key of starts){
  if(!cells[key]||parent[key]!==-2||!passable(key))continue;
  parent[key]=-1;
  queue.push(key);
 }
 for(let head=0;head<queue.length;head++){
  const key=queue[head];
  if(goal(key))return pathBack(parent,key);
  for(const next of edges[key]||[]){
   if(parent[next]!==-2||!passable(next))continue;
   parent[next]=key;
   queue.push(next);
  }
 }
 return [];
}
function pavement(key,rail=false,finish=null){
 const c=cells[key];
 if(!c||c.building)return;
 const already=roads.has(key);
 roads.add(key);
 // Surface provenance is visual metadata; restoring an existing road cannot repave it.
 if(rail||finish==='street')c.roadFinish18='street';
 else if(!already)c.roadFinish18=finish==='trail'?'trail':'street';
 if(rail)railways.add(key);
 c.bridge=riverColumns.has(c.x);c.ford=false;
 c.water=false;
 c.foodCap=c.woodCap=c.food=c.wood=0;
}
function streetEntrances(b){
 const keys=[];
 for(let x=b.x;x<b.x+b.w;x++){
  for(const y of [b.y+b.h,b.y-1])if(cellAt(x,y))keys.push(tileKey(x,y));
 }
 for(let y=b.y;y<b.y+b.h;y++){
  for(const x of [b.x-1,b.x+b.w])if(cellAt(x,y))keys.push(tileKey(x,y));
 }
 return keys.filter(key=>!cells[key].building&&!riverColumns.has(cells[key].x));
}
function connectStreets(repair=false,limit=Infinity){
 if(!roads.size)return;
 const blocked=reservedSites();
 const canLay=key=>!cells[key].building&&!cells[key].water&&!blocked.has(key);
 if(repair&&roads.size){
  const joined=new Set();
  function join(key){
   joined.add(key);
   const queue=[key];
   for(let i=0;i<queue.length;i++){
    for(const next of connections[queue[i]]){
     if(roads.has(next)&&!joined.has(next)){joined.add(next);queue.push(next);}
    }
   }
  }
  join(roads.values().next().value);
  for(const key of roads){
   if(joined.has(key))continue;
   const path=streetSearch([key],i=>joined.has(i),canLay);
   if(!path.length)continue;
   for(const i of path)pavement(i);
   join(key);
  }
 }
 for(const b of buildings){
  if(b.type==='wall')continue;
  const entrances=streetEntrances(b);
  if(entrances.some(i=>roads.has(i)))continue;
  const path=streetSearch(entrances,i=>roads.has(i),canLay);
for(const i of path.reverse()){if(!roads.has(i)){if(limit<=0)return;pavement(i);limit--;}}
 }
}
function nearestRoad(point,keys=roads){
 let nearest=null,best=Infinity;
 for(const key of keys){
  const c=cells[key];
  const dx=c.x-point.x,dy=c.y-point.y;
  const d=dx*dx+dy*dy;
  if(d<best){best=d;nearest=key;}
 }
 return nearest;
}
// Closed links are an optional reversible experiment in this isolated build.
function trialClosedEdge(a,b){
 const q=transport?.trialClosure;return !!q&&((q.a===a&&q.b===b)||(q.a===b&&q.b===a));
}
function toggleFreightTrial(){
 if(!transport)return false;
 if(transport.trialClosure){delete transport.trialClosure;transportMessage='实验路段已开放，到货仍按实际行程结算。';}
 else{
  const j=transport.loads.find(x=>x.id===trackedTrip)||transport.loads.find(x=>(x.voyage?.leg||0)<x.path.length-1);
  if(!j)return false;
  const i=j.voyage?.leg||0;
  if(i+1>=j.path.length)return false;
  transport.trialClosure={a:j.path[i],b:j.path[i+1],day};
  transportMessage='临时封闭所选货运的下一段路。能绕行的货物将改道；没有替代路线才会待运。';
 }
 networkChanged();if(browserGame){saveWorld(false,true);render();}return true;
}

function rebuildBoatService(){
 boatService=[];
 for(const x of riverColumns){
  let path=[];
  const flush=()=>{
   if(path.length>=2){
    const y=cells[path[0]].y;
    boatService.push({id:'b'+x+(y?'-'+y:''),mode:'boat',from:'内河航线',to:'沿河往返',rate:2,path});
   }
   path=[];
  };
  for(let y=0;y<H;y++){
   const k=tileKey(x,y),c=cells[k];
   if(c&&(c.water||c.bridge))path.push(k);else flush();
  }
  flush();
 }
}

function networkChanged(){
 networkRevision++;
 rebuildBoatService();
 routesDirty=false;
 routeMemory=new WeakMap();
 terminalMemo.clear();freightPlanMemo.clear();walkPaths163.clear();
 groundCache=null;
 access.clear();
 junctions.clear();
 streetEdges=cells.map((c,i)=>roads.has(i)&&!c.water?(connections[i]||[]).filter(key=>roads.has(key)&&!cells[key].water&&!trialClosedEdge(i,key)&&!v10RoadObstruction(i,key)):[]);
 streetComponents=new Int32Array(cells.length).fill(-1);
 let component=0;
 for(const k of roads){
  if(!cells[k]||cells[k].water||streetComponents[k]>=0)continue;
  const queue=[k];streetComponents[k]=component;
  for(let i=0;i<queue.length;i++)for(const next of streetEdges[queue[i]]||[]){
   if(streetComponents[next]<0){streetComponents[next]=component;queue.push(next);}
  }
  component++;
 }
 for(const key of roads){
  const neighbours=streetEdges[key];
  if(neighbours.length>=3)junctions.set(key,neighbours.length);
 }
 for(const b of buildings){
  const entry=streetEntrances(b).find(i=>roads.has(i));
  if(entry!==undefined)access.set(b.id,entry);
 }
 const enclosed=new Set(buildings.filter(b=>!['farm','wood','mine','quarry'].includes(b.type)).map(b=>b.id));
 // Rebuild-local mask: roads, verges, buildings and bridges all affect terrain height.
 // Never reuse it across revisions; the order of walking edges is part of path tie-breaking.
 const steep=new Uint8Array(cells.length);
 for(let i=0;i<cells.length;i++){const c=cells[i];steep[i]=groundHeight(c.x,c.y)>.45?1:0;}
 walkingEdges=cells.map((c,origin)=>{
  if(c.water)return [];
  const edges=[];
  for(const [dx,dy] of footDirections){
   const dest=cellAt(c.x+dx,c.y+dy);
   if(!dest||dest.water||dy&&(c.bridge||dest.bridge||c.ford||dest.ford))continue;
   if(dx&&dy){
    const a=cellAt(c.x+dx,c.y),b=cellAt(c.x,c.y+dy);
    if(a.water||b.water||enclosed.has(a.building)||enclosed.has(b.building)||steep[origin+dx]||steep[origin+dy*W])continue;
   }
   const key=tileKey(dest.x,dest.y);
   if(steep[key]||trialClosedEdge(origin,key)||(!dx||!dy)&&v10RoadObstruction(origin,key))continue;
   edges.push({key,diagonal:!!(dx&&dy),building:enclosed.has(dest.building)?dest.building:0});
  }
  return edges;
 });
 railService=[];
 if(railways.size){
  // 最远的两个轨道端点之间开行往返班车。车厢沿同一折线逐节过弯。
  const seen=new Set();
  function farthest(start){
   const queue=[start],prev=new Map([[start,-1]]);
   for(let n=0;n<queue.length;n++)for(const i of streetEdges[queue[n]]){
    if(railways.has(i)&&!prev.has(i)){queue.push(i);prev.set(i,queue[n]);}
   }
   const path=[];
   for(let i=queue.at(-1);i!==-1;i=prev.get(i)){seen.add(i);path.push(i);}
   for(const i of queue)seen.add(i);
   return path;
  }
  for(const i of railways){
   if(seen.has(i))continue;
   const path=farthest(farthest(i)[0]);
   if(path.length>=5)railService.push({id:'r'+i,mode:'train',path,rate:6,from:'铁路班车',to:'往返运行'});
  }
 }
}
function restoreTransport(saved){
 transport=saved||{serial:0,loads:[],arrivals:[],delivered:0,roadDay:day};
 roadDraft=trackedTrip=paving=null;
 transportMessage='';
 movementStart=-Infinity;unloading=[];
 riverColumns=new Set(waterways());
 connections=cells.map(c=>{
  const keys=[];
  for(const [dx,dy] of roadDirections){
   if(dy&&riverColumns.has(c.x))continue;
   if(cellAt(c.x+dx,c.y+dy))keys.push(tileKey(c.x+dx,c.y+dy));
  }
  return keys;
 });
 // 清除早期版本越界、穿建筑的路，统一河床、两岸引道和桥梁标记。
 for(const i of roads){
  const c=cells[i];
  if(!Number.isInteger(i)||!c||c.building||riverColumns.has(c.x)&&(!roads.has(i-1)||!roads.has(i+1)||cells[i-1].building||cells[i+1].building))roads.delete(i);
 }
 for(const c of cells)if(riverColumns.has(c.x)){
  c.bridge=roads.has(tileKey(c.x,c.y));
  c.food=c.wood=c.foodCap=c.woodCap=0;
  c.ford=!c.bridge&&wilderness()&&c.y===H/2;
  c.water=!c.bridge&&!c.ford;
 }
 // 浅滩两岸的引道地块按河滩低地处理，保证浅滩在任意地形种子下都能上、下岸。
 // A bridge replaces a ford, not its physical low banks. Keep a modern land
 // cell's explicit historical flag only beside the valid centre crossing.
 // Never invent new low terrain from missing flags, or preserve a flag elsewhere.
 const formerBanks183=new Set();
 if(saved?.exactRoads){
  for(const rc of cells)if(rc.y===H/2&&rc.bridge&&riverColumns.has(rc.x)){
   for(const dx of [-1,1])for(const dy of [-1,0,1]){
    const bank=cellAt(rc.x+dx,rc.y+dy);
    if(bank&&!bank.water&&bank.fordBank===true)formerBanks183.add(tileKey(bank.x,bank.y));
   }
  }
 }
 for(const c of cells)c.fordBank=formerBanks183.has(tileKey(c.x,c.y));
 for(const c of cells)if(c.ford){
  for(const dx of [-1,1])for(const dy of [-1,0,1]){
   const b=cellAt(c.x+dx,c.y+dy);if(b&&!b.water)b.fordBank=true;
  }
 }
 for(const key of railways)if(!roads.has(key))railways.delete(key);
 for(const key of roads)pavement(key);
if(saved&&!saved.exactRoads)connectStreets(true,0);
 transport.exactRoads=true;
 routeSearch={prev:new Int32Array(cells.length),cost:new Float64Array(cells.length),visit:new Uint32Array(cells.length),serial:0};
 networkChanged();

 for(const p of people)placeOnLand(p);
}
function placeOnLand(p){
 const x=clamp(Math.round(p.x),0,W-1),y=clamp(Math.round(p.y),0,H-1);
 p.x=cellAt(x,y).water?x-1:x;
 p.y=y;
// 初始化和载档时，将高地上的居民安置到同侧最近可通行低地。
if(groundHeight(p.x,p.y)>.45){const start=tileKey(p.x,p.y),path=streetSearch([start],k=>!cells[k].water&&!cells[k].building&&groundHeight(cells[k].x,cells[k].y)<=.45,k=>k===start||(!cells[k].water&&!cells[k].building));if(path.length){const c=cells[path.at(-1)];p.x=c.x;p.y=c.y;}}
}
function roadInfrastructure(){
 desirePaths12();
 transport.roadDay=day;
}

// A* 用同一套陆地边给农民、通勤者、拓荒队与部队寻路。重复目的地复用剩余行程。
const walkPaths163=new Map();
function travelPath(start,end,level){
 if(routesDirty)networkChanged();
 // Rails can be upgraded without a topology change. Never reuse rail paths.
 if(level>=3)return findWalkPath163(start,end,level);
 const key=(level?1:0)+':'+start+':'+end;
 const hit=walkPaths163.get(key);
 if(hit)return hit.slice();
 const path=findWalkPath163(start,end,level);
 if(walkPaths163.size>=4096)walkPaths163.clear();
 walkPaths163.set(key,path.slice());
 return path;
}
function findWalkPath163(start,end,level){
 if(routesDirty)networkChanged();
 if(start===end||!cells[start]||cells[start].water||!cells[end]||cells[end].water)return [];
 if(groundHeight(cells[start].x,cells[start].y)>.45||groundHeight(cells[end].x,cells[end].y)>.45)return [];
 const minimum=level>=3?.39:level?.61:.81;

 const {prev,cost,visit}=routeSearch,stamp=++routeSearch.serial;
 const dest=cells[end],origin=cells[start];
 const heap=[];
 function push(key,g,parent){
  cost[key]=g;visit[key]=stamp;prev[key]=parent;
  const c=cells[key],dx=Math.abs(c.x-dest.x),dy=Math.abs(c.y-dest.y);
  // Optimistic distance bound must include fast roads/rails. If two
  // cheap orthogonal legs beat a diagonal, Manhattan is the tighter bound.
  const score=g+minimum*Math.max(dx,dy)+Math.min(minimum,1.32-minimum)*Math.min(dx,dy);
  let i=heap.length;
  while(i>0){
   const up=(i-1)>>1;
   if(heap[up].score<=score)break;
   heap[i]=heap[up];i=up;
  }
  heap[i]={key,g,score};
 }
 function pop(){
  const node=heap[0],last=heap.pop();
  if(!heap.length)return node;
  let i=0;
  while(2*i+1<heap.length){
   let j=i*2+1;
   if(j+1<heap.length&&heap[j+1].score<heap[j].score)j++;
   if(last.score<=heap[j].score)break;
   heap[i]=heap[j];i=j;
  }
  heap[i]=last;
  return node;
 }
 push(start,0,-1);
 while(heap.length){
  const {key,g}=pop();
  if(cost[key]!==g)continue;
  if(key===end)return pathBack(prev,key);
  for(const edge of walkingEdges[key]||[]){
   const next=edge.key;
   if(edge.building&&edge.building!==dest.building&&edge.building!==origin.building)continue;
   const road=!edge.diagonal&&!!streetEdges[key]?.includes(next);
   const track=road&&level>=3&&railways.has(key)&&railways.has(next);
   const distance=road?(track?.39:level?.61:.81):edge.diagonal?1.32:1;
   const value=g+distance;
   if(visit[next]!==stamp||value<cost[next])push(next,value,key);
  }
 }
 return [];
}
function moveToward(p,x,y,pace=0,mode=null){
 if(mode!=='vehicle'&&p.trafficQueue)trafficReleaseResident(p);
 x=clamp(Math.round(x),0,W-1);y=clamp(Math.round(y),0,H-1);
 if(routesDirty)networkChanged();
 if(!cellAt(x,y))return;
 if(cellAt(x,y).water){x+=p.x>x?1:-1;if(!cellAt(x,y)||cellAt(x,y).water)return;}
 const start=tileKey(p.x,p.y),end=tileKey(x,y);
 if(start===end){trafficReleaseResident(p);return;}
 const t=tribeOf(p),techLevel=t?.knowledge.includes('rail')?3:t?.knowledge.includes('machinery')?2:t?.knowledge.includes('craft')?1:0;
 const level=mode==='vehicle'?techLevel:Math.min(1,techLevel);
 let route=routeMemory.get(p);
 if(!route||route.end!==end||route.path[route.index]!==start||route.level!==level){
  route={end,level,path:travelPath(start,end,level),index:0};
  routeMemory.set(p,route);
 }
 const base=pace||(hybridMode()?3:1);
 let budget=base;
 while(route.index+1<route.path.length){
  const a=route.path[route.index],b=route.path[route.index+1],c=cells[b];
  if(route.resumeOrigin183!==undefined&&!journeyEdge183(a,b,route.resumeOrigin183,route.end)){routeMemory.delete(p);break;}
  const onRoad=streetEdges[a].includes(b);
  const vehicle=mode==='vehicle'&&onRoad&&level>=2&&v10Allowed(a,b,'passenger');
  // Foot travel gets one fixed road-surface bonus, never an era or rail speed.
  const extra=onRoad?(vehicle?2:.5):0;
  const charge=base/(base+extra);
  if(budget+1e-6<charge)break;
  if(vehicle&&!trafficTryResidentEdge(p,a,b,'passenger'))break;
  budget-=charge;
  const climb=Math.max(0,groundHeight(c.x,c.y)-groundHeight(p.x,p.y));
  p.energy=Math.max(0,p.energy-climb*.025);
  p.x=c.x;p.y=c.y;
  route.index++;
  p.turnRoute?.push([p.x,p.y]);
 }
 if(p.x===x&&p.y===y)trafficReleaseResident(p);
}


const FREIGHT_LOCAL_STEPS = 6;
function transportTile(point){
 if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
 const c=cellAt(Math.round(point.x),Math.round(point.y));
 return c?tileKey(c.x,c.y):null;
}
function transportBank(c){
 let bank=0;for(const x of riverColumns)if(c.x>x)bank++;
 return bank;
}
// Local handling is bounded, must be walkable, and cannot silently move a
// freight terminal to another bank. Rail/road travel across the river happens
// on the main line only. Explicit nearby handoffs use the same foot graph.
function transportLocalWalk(start,limit,bankOnly,allowDestination=null){
 const c=cells[start];
 if(!c||c.water)return new Map();
 const reached=new Map([[start,{parent:-1,depth:0}]]),queue=[start],bank=transportBank(c);
 for(let i=0;i<queue.length;i++){
  const key=queue[i],depth=reached.get(key).depth;
  if(depth>=limit)continue;
  for(const e of walkingEdges[key]||[]){
   const next=e.key,dest=cells[next];
   if(!dest||dest.water||reached.has(next))continue;
   if(bankOnly&&(riverColumns.has(dest.x)||(!riverColumns.has(c.x)&&transportBank(dest)!==bank)))continue;
   if(e.building&&e.building!==c.building&&e.building!==allowDestination)continue;
   reached.set(next,{parent:key,depth:depth+1});queue.push(next);
  }
 }
 return reached;
}
function transportLocalPath(reached,end){
 if(!reached.has(end))return [];
 const path=[];
 for(let key=end;key!==-1;key=reached.get(key).parent)path.push(key);
 return path.reverse();
}
// Reuse scratch space for boolean queries. Never reuse reachability after road edits.
let walkSeen163=new Uint32Array(),walkQueue163=new Uint32Array(),walkStamp163=0;
function transportLocalReachable(from,to,steps=3){
 if(routesDirty)networkChanged();
 const a=transportTile(from),b=transportTile(to);
 if(a==null||b==null||cells[a].water||cells[b].water)return false;
 if(a===b)return true;
 if(!Number.isInteger(steps))return transportLocalWalk(a,steps,false,cells[b].building).has(b);
 if(Math.max(Math.abs(cells[a].x-cells[b].x),Math.abs(cells[a].y-cells[b].y))>steps)return false;
 if(walkSeen163.length<cells.length||walkStamp163===0xffffffff){
  walkSeen163=new Uint32Array(cells.length);walkQueue163=new Uint32Array(cells.length);walkStamp163=0;
 }
 const stamp=++walkStamp163,start=cells[a].building,end=cells[b].building;
 walkQueue163[0]=a;walkSeen163[a]=stamp;
 for(let head=0,tail=1,d=0;head<tail&&d<steps;d++){
  const limit=tail;
  while(head<limit){
   for(const e of walkingEdges[walkQueue163[head++]]||[]){
    if(walkSeen163[e.key]===stamp||cells[e.key].water||e.building&&e.building!==start&&e.building!==end)continue;
    if(e.key===b)return true;
    walkSeen163[e.key]=stamp;walkQueue163[tail++]=e.key;
   }
  }
 }
 return false;
}
function freightTerminalChoices(start){
 if(start==null||!cells[start]||cells[start].water)return [];
 // A site already on a road is its own dock, not a proxy elsewhere.
 if(roads.has(start))return [{key:start,depth:0,local:[start]}];
 let cached=terminalMemo.get(start);
 if(cached)return cached;
 const reached=transportLocalWalk(start,FREIGHT_LOCAL_STEPS,true);
 const found=[];
 for(const [key,r] of reached)if(roads.has(key))found.push({key,depth:r.depth,local:transportLocalPath(reached,key)});
 found.sort((a,b)=>a.depth-b.depth||a.key-b.key);
 terminalMemo.set(start,found);
 return found;
}
function streetStop(p){
 if(routesDirty)networkChanged();
 const k=transportTile(p);
 if(k!=null&&!cells[k].water&&roads.has(k))return k;
 return freightTerminalChoices(k)[0]?.key??null;
}
function streetFreightPlan(from,to,mode='road'){
 if(routesDirty)networkChanged();
 const a=transportTile(from),b=transportTile(to);
 if(a==null||b==null||a===b)return null;
 const tag=a+':'+b+':'+mode+':'+day;
 if(freightPlanMemo.size>1800)freightPlanMemo.clear();
 if(freightPlanMemo.has(tag))return freightPlanMemo.get(tag);
 const ends=new Map(freightTerminalChoices(b).map(x=>[x.key,x]));
 if(roads.has(b)&&!cells[b].water&&!ends.has(b))ends.set(b,{key:b,depth:0,local:[b]});
 const starts=freightTerminalChoices(a).slice();
 if(roads.has(a)&&!cells[a].water&&!starts.some(x=>x.key===a))starts.unshift({key:a,depth:0,local:[a]});
 const destinationComponents=new Set([...ends.keys()].map(k=>streetComponents[k]));
 let selected=null;const checked=new Map();
 for(const start of starts){
  const comp=streetComponents[start.key];
  const known=comp>=0;
  if(known&&!destinationComponents.has(comp))continue;
  if(known&&(checked.get(comp)||0)>=2)continue;
  checked.set(comp,(checked.get(comp)||0)+1);
  if(selected&&start.depth+1>=selected.score)break;
  const path=v10MotorRoute(start.key,k=>k!==start.key&&ends.has(k),mode);
  if(path.length<2)continue;
  const end=ends.get(path.at(-1)),score=path.length-1+start.depth+end.depth;
  if(!selected||score<selected.score)selected={path,score,fromSite:a,toSite:b,
   originAccess:start.local,destinationAccess:end.local.slice().reverse()};
 }
 if(freightPlanMemo.size>1800)freightPlanMemo.clear();
 freightPlanMemo.set(tag,selected);
 return selected;
}
function streetFreight(from,to){return streetFreightPlan(from,to)?.path||[];}
const CIVIL_TRUCK_CAP=24,CIVIL_TRUCK_RATE=6,CIVIL_TRUCK_WOOD=3,CIVIL_TRUCK_METAL_PRICE=4,CIVIL_TRUCK_PAY=2;
function civilFreightBook(){return transport.civilFreight??={next:0,vehicles:{},demand:{},work:{},accounts:{}};}
function civilFreightMainEdge(a,b){
 return !!streetEdges[a]?.includes(b)&&v10Allowed(a,b,'road')&&trafficCapacityRoadLevel(roadWorksKey(a,b))>=1;
}
function civilFreightTrunk(path){
 let start=0,bestStart=0,bestEnd=0;
 for(let i=0;i<path.length-1;i++){
  if(!civilFreightMainEdge(path[i],path[i+1])){start=i+1;continue;}
  if(i+1-start>bestEnd-bestStart){bestStart=start;bestEnd=i+1;}
 }
 return bestEnd-bestStart>=4?{first:path.slice(0,bestStart+1),main:path.slice(bestStart,bestEnd+1),last:path.slice(bestEnd)}:null;
}
function civilFreightRoad(start,end){
 if(start===end)return [start];
 const parent=new Map([[start,null]]),next=[start];
 for(let i=0;i<next.length;i++){
  const a=next[i];
  for(const b of streetEdges[a]||[]){
   if(parent.has(b)||!civilFreightMainEdge(a,b))continue;
   parent.set(b,a);
   if(b===end){
    const path=[];for(let k=b;k!=null;k=parent.get(k))path.push(k);
    return path.reverse();
   }
   next.push(b);
  }
 }
 return [];
}
function civilFreightTech(t){return !!t?.knowledge?.includes('machinery');}
function civilFreightNeed(t,site,amount){
 const book=civilFreightBook(),key=t.id+':'+site;
 const records=(book.demand[key]??=[]);
 while(records.length&&records[0].day<day-30)records.shift();
 if(records.at(-1)?.day===day)records.at(-1).units+=amount;
 else records.push({day,units:amount});
}
function civilFreightOffer(t){
 const contract=economy.industry15?.orders[t.id];
 if(contract)return contract.metal&&contract.last!==day?contract:null;
 const book=transport.civilFreight;
 if(!book||!civilFreightTech(t))return null;
 const towns=Object.values(book.vehicles).filter(v=>v.town===t.id);
 if(towns.length>=Math.max(2,Math.ceil(livingMembers(t).length/25)))return null;
 const existing=book.work[t.id];
 if(existing&&(existing.escrow142||day-existing.day<24)){
  const firm=business(existing.firm),site=cells[existing.site];
  if(firm?.tribe===t.id&&site&&roads.has(existing.site)&&civilFreightPlant(firm,existing.yard??existing.site)&&cellTribe(cellAt(firm.x,firm.y))?.id===t.id){
   if(existing.escrow142)return day-existing.last<=24?existing:null;
   return truckStock28(firm,t)&&firm.money>=CIVIL_TRUCK_PAY+CIVIL_TRUCK_METAL_PRICE&&ensureStock(t).metal>=1?existing:null;
  }
 }
 const confirmed=freightCorridor142(t),demand=Object.entries(book.demand);
 if(confirmed){
  const key=t.id+':'+confirmed.terminal;
  demand.unshift([key,[{day,units:confirmed.total/2},{day:day-1,units:confirmed.total/2}]]);
 }
 for(const [key,rows] of demand){
  const [town,site]=key.split(':').map(Number),recent=rows.filter(x=>x.day>=day-30);
  if(town!==t.id||recent.length<2||totalOf(recent,x=>x.units)<6||towns.some(v=>v.home===site)||!streetEdges[site]?.some(b=>civilFreightMainEdge(site,b)))continue;
  const firms=economy.firms.filter(f=>f.tribe===t.id&&cellTribe(cellAt(f.x,f.y))?.id===t.id&&truckYard28(f,site)!=null&&
   truckStock28(f,t)&&f.money>=CIVIL_TRUCK_PAY*2+CIVIL_TRUCK_METAL_PRICE);
  const firm=firms.sort((a,b)=>b.money-a.money||a.id-b.id)[0];
  if(firm&&ensureStock(t).metal>=1)return {town:t.id,firm:firm.id,site,yard:truckYard28(firm,site),day,shifts:0,last:-1,workers:[]};
 }
 return null;
}
function civilFreightPlant(f,site){
 if(!f||f.sector!=='tools'||!cells[site]||!roads.has(site)||cells[site].water||cells[site].bridge)return false;
 const at=transportTile(f),building=cells[at]?.building;
 return !!buildings.some(b=>b.id===building&&b.type==='workshop')&&dist(cells[at],cells[site])<=4&&freightTerminalChoices(at).some(p=>p.key===site);
}
function civilFreightWork(p,t,offer){
 if(!offer||p.tribeId!==t.id||!p.alive||p.age<30||p.transit10||lineageInTransit(p))return false;
 const now=civilFreightOffer(t);
 if(!now||now.site!==offer.site||now.firm!==offer.firm)return false;
 const firm=business(now.firm),s=ensureStock(t),at=cells[now.yard??now.site];
 if(now.id&&economy.industry15?.orders[t.id]===now)return assemble15(p,t,now);
 if(now.last===day||!now.escrow142&&(firm.money+1e-8<CIVIL_TRUCK_METAL_PRICE+(2-now.shifts)*CIVIL_TRUCK_PAY||
    !truckStock28(firm,t)||!(s.metal>=1)))return false;
 if(tileKey(p.x,p.y)!==(now.yard??now.site)){moveToward(p,at.x,at.y,3,'walk');p.last='步行去工坊车场';return false;}
 const book=civilFreightBook();book.work[t.id]=now;
 if(!now.escrow142){
  const privateWood=Math.min(firm.inputs,CIVIL_TRUCK_WOOD),publicWood=CIVIL_TRUCK_WOOD-privateWood;
  const escrow={money:0,metal:1,privateWood,publicWood};
  moveCash(firm,escrow,CIVIL_TRUCK_METAL_PRICE+(2-now.shifts)*CIVIL_TRUCK_PAY);
  s.metal--;firm.inputs-=privateWood;s.wood-=publicWood;
  now.escrow142=escrow;now.owner142=firm.owner;
  worldTrace('运输',{subject:firm.name,action:'民用货车订单备料',reason:'从实际库存锁定材料和剩余班薪，和铁路、私车分别记账。',delta:{wood:CIVIL_TRUCK_WOOD,metal:1,money:escrow.money},links:{town:t.id,firm:firm.id,site:now.site}});
 }
 const pay=moveCash(now.escrow142,p,CIVIL_TRUCK_PAY);recordCash(p,pay,'民用货车装配');finance(p).paid+=pay;finance(p).earned+=pay;
 now.last=day;now.shifts++;now.workers.push(p.id);
 p.last='装配民用货车 · '+now.shifts+'/2 班';
 if(now.shifts<2)return true;
 moveCash(now.escrow142,s,CIVIL_TRUCK_METAL_PRICE);
 movement12('货车装配',firm.name,'车场','木料',CIVIL_TRUCK_WOOD);
 const id='ct'+(++book.next);
 book.vehicles[id]={id,town:t.id,make:firm.id,built:day,home:now.site,at:now.yard??now.site,state:(now.yard??now.site)===now.site?'idle':'parked'};
 delete book.work[t.id];
 civilizationEvent('民用货车完工',t.name+' 的 '+firm.name+' 实际完成两班装配，交付一辆民用货车。');
 worldTrace('运输',{subject:firm.name,action:'制造民用货车',reason:'车场两班装配后，以真实木料、金属和班薪交付实体车辆。',
  delta:{wood:CIVIL_TRUCK_WOOD,metal:1,wages:2*CIVIL_TRUCK_PAY,boughtMetal:CIVIL_TRUCK_METAL_PRICE},links:{town:t.id,firm:firm.id,truck:id}});
 return true;
}
function civilFreightChoices(p,choices){
 const t=tribeOf(p);
 if(!civilFreightTech(t)||p.age<30||p.health<48||p.food<3||p.hunger||p.energy<.3||p.transit10||campaignAssignment(p)||p.strikeUntil>=day)return;
 const j=civilFreightOffer(t);
 if(!j||j.last===day||dist(p,cells[j.yard??j.site])>12)return;
 const inProgress=j.shifts>0&&j.workers.includes(p.id),near=tileKey(p.x,p.y)===(j.yard??j.site);
 const continuity=inProgress?(near?2.2:.7):0;
 choices.push({name:'装配民用货车',score:8.8+(p.finance?.job===j.firm?.7:0)+continuity-dist(p,cells[j.yard??j.site])*.12,
  reason:'有实际远程运量；工坊付班薪、用木料并买金属',perform:()=>civilFreightWork(p,t,j)});
}
function civilFreightSummary(t=null){
 const f=transport?.civilFreight,vehicles=Object.values(f?.vehicles||{}).filter(v=>!t||v.town===t.id);
 const available=vehicles.filter(v=>v.state==='idle'&&streetEdges[v.at]?.some(b=>civilFreightMainEdge(v.at,b))).length;
 const accounts=t?[f?.accounts?.[t.id]||{}]:Object.values(f?.accounts||{});
 const counts={built:vehicles.length,available,inUse:vehicles.filter(x=>x.state==='booked'||x.state==='hauling').length,
  returning:vehicles.filter(x=>x.state==='returning'||x.state==='parked').length,availableCapacity:available*CIVIL_TRUCK_CAP,
  activeDemand:Object.entries(f?.demand||{}).filter(([k,a])=>(!t||k.startsWith(t.id+':'))&&a.filter(r=>r.day>=day-30).length>=2).length,
  workshops:Object.values(f?.work||{}).filter(j=>(!t||j.town===t.id)&&day-j.day<24).length};
 for(const key of ['truck','relay','cart','porter','train'])for(const v of ['Trips','Units'])counts[key+v]=totalOf(accounts,a=>a[key+v]||0);
 return counts;
}
function civilFreightBookReceipt(job){
 if(job.fleetTruck)freightReceipt15(job);
 const a=civilFreightBook().accounts[job.tribe]??={};
 const log=k=>{a[k+'Trips']=(a[k+'Trips']||0)+1;a[k+'Units']=(a[k+'Units']||0)+job.amount;};
 if(job.fleetTruck){log('truck');if(job.branchFirst||job.branchLast)log('relay');}
 else log(job.mode);
}
function civilFreightPark(job){
 const v=transport.civilFreight?.vehicles?.[job.fleetTruck];
 if(!v||v.booking!==job.id)return;
 v.at=job.path.at(-1);delete v.booking;
 v.state=v.at===v.home?'idle':'parked';
}
function civilFreightReturns(){
 const f=transport.civilFreight;if(!f)return;
 for(const v of Object.values(f.vehicles)){
  if(v.state!=='parked')continue;
  const path=civilFreightRoad(v.at,v.home);
  if(path.length<2)continue;
  const id='l'+(++transport.serial);
  transport.loads.push({id,tribe:v.town,from:'货车 '+v.id,to:'空车返场',resource:'fleetReturn',amount:0,
   mode:'truck',rate:CIVIL_TRUCK_RATE,depart:day,path,fleetEmpty:true,fleetTruck:v.id,freightStage:'return'});
  v.state='returning';v.booking=id;
 }
}
function civilFreightStage(job){
 const stage=job.freightStage;
 if(stage!=='feeder'&&stage!=='trunk')return false;
 if(stage==='trunk')civilFreightPark(job);
 if(stage==='trunk'&&!job.branchLast)return false;
 const v=transport.civilFreight?.vehicles?.[job.fleetTruck];
 job.pathBefore=(job.pathBefore||[]).concat(job.path.slice(job.pathBefore?.length?1:0));
 if(stage==='feeder'){
  if(v?.booking===job.id){v.state='hauling';v.at=job.path.at(-1);}
  job.freightStage='trunk';job.mode='truck';job.rate=job.rate16||CIVIL_TRUCK_RATE;job.path=job.trunkPath;
 }else{
  job.freightStage='last';job.mode=job.branchMode;job.rate=job.mode==='cart'?4:2;job.path=job.branchLast;
 }
 job.voyage={leg:0,credit:0,tick:day};
 trafficReleaseTrip(job);
 return true;
}
function civilFreightDispatch(trunk,plan,t,resource,amount,from,to,meta){
 const book=transport.civilFreight;
 if(!trunk||!book)return amount;
 const first=trunk.first.length>1?trunk.first:null,last=trunk.last.length>1?trunk.last:null;
 const branch=t.knowledge.includes('craft')?'cart':'porter',speed=branch==='cart'?4:2;
 const estimate=(path,rate)=>Math.ceil(path.slice(1).reduce((n,b,i)=>n+v10TravelCost(path[i],b),0)/rate);
 if(resource==='food'&&estimate(trunk.first,speed)+estimate(trunk.main,6)+estimate(trunk.last,speed)>estimate(plan.path,speed))return amount;
 const available=Object.values(book.vehicles).filter(v=>v.town===t.id&&!v.service16&&v.state==='idle'&&v.at===trunk.main[0]);
 let remaining=amount;
 for(const v of available){
  if(!(remaining>0))break;
  const cap=first||last?freightPayloadLimit(branch):CIVIL_TRUCK_CAP,it=first||trunk.main;
  const n=Math.min(cap,remaining),id='l'+(++transport.serial);
  transport.loads.push({id,tribe:t.id,from,to,resource,amount:n,depart:day,rate:first?speed:6,rate16:fleetTrip16(v,trunk.main),
   mode:first?branch:'truck',path:it.slice(),fleetTruck:v.id,freightStage:first?'feeder':'trunk',
   branchFirst:first,branchLast:last,branchMode:branch,trunkPath:trunk.main.slice(),
   fromSite:plan.fromSite,toSite:plan.toSite,originAccess:plan.originAccess,destinationAccess:plan.destinationAccess,...meta});
  if(!first)transport.loads.at(-1).rate=transport.loads.at(-1).rate16||6;
  v.state=first?'booked':'hauling';v.booking=id;remaining-=n;
 }
 return remaining;
}
function freightMode(t,path){
 if(t.knowledge.includes('rail')&&path.every(key=>railways.has(key)))return 'train';
 return t.knowledge.includes('craft')?'cart':'porter';
}
function freightPayloadLimit(mode){return ({porter:6,cart:12,truck:24,train:48})[mode]||6;}
// 发货扣库存，到站入库。相同日期、货物、收发地的批次共用一辆车。
function dispatchCargo(origin,dest,t,resource,amount,from,to,meta=null){
 if(!Number.isFinite(amount)||!(amount>0))return false;
 const serviceSite=Number.isInteger(meta?.serviceSite)?meta.serviceSite:null;
 const factoryFirm=Number.isInteger(meta?.factoryFirm)?meta.factoryFirm:null;
 const tradePeer23=Number.isInteger(meta?.tradePeer23)?meta.tradePeer23:null;const publicGrain168=Number.isInteger(meta?.publicGrain168)?meta.publicGrain168:null;
 const plan=(t.knowledge.includes('rail')?streetFreightPlan(origin,dest,'rail'):null)||streetFreightPlan(origin,dest);
 if(!plan)return false;
 const {path,fromSite,toSite,originAccess,destinationAccess}=plan;
 const mode=freightMode(t,path),cap=freightPayloadLimit(mode);
 const tags={...(meta?.lot12?{lot12:meta.lot12,plant12:meta.plant12,market12:meta.market12,vendor12:meta.vendor12}:{}),
  ...(serviceSite!=null?{serviceSite}:{}),...(factoryFirm!=null?{factoryFirm}:{}),...(tradePeer23!=null?{tradePeer23}:{}),...(meta?.publicTrade182?{publicTrade182:true}:{}),...(publicGrain168!=null?{publicGrain168}:{})};
 recordCorridor28(t,path,amount);
 const trunk=mode!=='train'&&civilFreightTech(t)?civilFreightTrunk(path):null;
 if(trunk)civilFreightNeed(t,trunk.main[0],amount);
 else if(civilFreightTech(t)&&path.length>=5)civilFreightNeed(t,path[0],amount);
 // Each truck/cart/train consumes a physical token. A large order cannot
 // become an unlimited vehicle by sharing an origin and booking date.
 let remaining=civilFreightDispatch(trunk,plan,t,resource,amount,from,to,tags);
 for(const job of transport.loads){
  if(!remaining)break;
  if(job.fleetTruck||meta?.lot12||job.lot12||job.depart!==day||job.tribe!==t.id||job.from!==from||job.to!==to||job.resource!==resource||job.mode!==mode||
    (job.serviceSite??null)!==serviceSite||(job.factoryFirm??null)!==factoryFirm||(job.tradePeer23??null)!==tradePeer23||!!job.publicTrade182!==!!meta?.publicTrade182||(job.publicGrain168??null)!==publicGrain168||job.fromSite!==fromSite||job.toSite!==toSite||job.path[0]!==path[0]||job.path.at(-1)!==path.at(-1)||job.voyage?.leg)continue;
  const n=Math.min(remaining,Math.max(0,cap-job.amount));
  job.amount+=n;remaining-=n;
 }
 const hub=hub14(t,mode==='train'?'铁路站场':'转运仓');
 const handled=hub&&path.some(k=>k===hub.at);
 if(handled)hub.handled+=remaining;
 const rate={porter:2,cart:4,truck:6,train:9}[mode]+(handled?1:0);
 while(remaining>0){
  const n=Math.min(cap,remaining);
  transport.loads.push({id:'l'+(++transport.serial),tribe:t.id,from,to,mode,resource,amount:n,depart:day,rate,path,
   fromSite,toSite,originAccess,destinationAccess,...tags});
  remaining-=n;
 }
 return true;
}
function firmDelivery(f,t,amount,meta=null){
 if(f.sector==='tools')return false;
 return dispatchCargo(f,t,t,f.sector,amount,f.name,t.name+'公库',meta);
}
// 到站效果来自实际结算，在游戏暂停或存读档时不会重复记账。
let unloading=[];
function deliveryEffects(){
 if(!unloading.length)return [];
 const now=performance.now();
 unloading=unloading.filter(a=>now-a.start<1150);
 return unloading.map(a=>({...a,u:(now-a.start)/1150}));
}
function drawUnloading(ctx){
 if(mapLayer!=='traffic'||roadDraft){unloading.length=0;return;}
 ctx.save();
 for(const a of deliveryEffects()){
  const x=20*a.x+10,y=20*a.y+10;
  ctx.globalAlpha=1-a.u*a.u;
  ctx.strokeStyle='#a5ffbf';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(x,y,6+13*a.u,0,Math.PI*2);ctx.stroke();
  ctx.font=`bold ${clamp(W/96/camera.zoom,.5,2)*22}px Microsoft YaHei`;
  ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#132737';ctx.fillStyle='#a5ffbf';
  ctx.strokeText(a.text,x,y-15-30*a.u);ctx.fillText(a.text,x,y-15-30*a.u);
 }
 ctx.restore();
}
// Shipments settle after physically traversing the current graph. Cursor and wait
// state are plain JSON and survive snapshots. Waiting never mints a new shipment.
function shipCanStep(a,b,kind,origin,dest,train=false){
 const ca=cells[a],cb=cells[b];
 if(!ca||!cb||ca.water||cb.water)return false;
 if(kind==='street')return roads.has(a)&&roads.has(b)&&!!streetEdges[a]?.includes(b)&&(train?railways.has(a)&&railways.has(b):v10Allowed(a,b,'road'));
 const e=walkingEdges[a]?.find(e=>e.key===b);
 return !!e&&(!e.building||e.building===cells[origin]?.building||e.building===cells[dest]?.building);
}
function shipStepCost(key,kind,rescue){return kind==='street'||rescue?1:railways.has(key)?.2:roads.has(key)?.45:1;}
function freightAccessValid(j,side){
 const start=side==='source',site=start?j.fromSite:j.toSite;
 if(j.fleetEmpty||start&&j.freightStage==='last'||start&&j.freightStage==='trunk'&&j.branchFirst||
    !start&&j.freightStage==='feeder'||!start&&j.freightStage==='trunk'&&j.branchLast)return true;
 const terminal=start?j.path[0]:j.path.at(-1);
 // Old saved shipments did not model a local handoff.
 if(site==null)return true;
 const reached=transportLocalWalk(site,FREIGHT_LOCAL_STEPS,true);
 const local=transportLocalPath(reached,terminal);
 if(!local.length)return false;
 if(start)j.originAccess=local;
 else j.destinationAccess=local.reverse();
 return true;
}

function freightAlternateTerminal(j,here,train){
 if(j.fleetEmpty||j.freightStage==='trunk'||j.freightStage==='feeder'||j.toSite==null||!cells[here]||!roads.has(here))return [];
 const reachable=transportLocalWalk(j.toSite,FREIGHT_LOCAL_STEPS,true);
 const path=streetSearch([here],k=>k!==here&&reachable.has(k),k=>!!cells[k]&&!cells[k].water&&roads.has(k)&&(!train||railways.has(k)),v10MotorGraph(train?'rail':'road'));
 if(path.length<2)return [];
 j.destinationAccess=transportLocalPath(reachable,path.at(-1)).reverse();
 return path;
}
function freightChangeTerminal(j,path,leg){
 j.path=j.path.slice(0,leg).concat(path);
 worldTrace('运输',{subject:j.from,action:'改换收货站',reason:'原收货站不可达或短驳路中断；从实际所在站改走可抵达的新站',links:{
  ...(j.id!=null?{order:j.id}:{}),...(j.tribe!=null?{town:j.tribe}:{})}});
}
// Render the settled segment, including the last run into a depot.
// Transient frames never enter orders, balances, demand or save data.
let freightFrames17=new Map(),freightWorld17=null,freightDay17=-1;
function freightFrame17(job){
 return freightWorld17===transport&&freightDay17===day?freightFrames17.get(job.id):null;
}
function visualTrips17(){
 const list=trips();
 if(freightWorld17!==transport||freightDay17!==day||!freightFrames17.size||movementPhase()>=1)return list;
 const hide=new Set();
 for(const j of freightFrames17.values()){
  hide.add(j.id);
  if(j.fleetTruck&&j.mode==='truck')hide.add('yard'+j.fleetTruck);
 }
 return list.filter(j=>!hide.has(j.id)).concat([...freightFrames17.values()]);
}
function shipProgress(j,kind){
 if(routesDirty)networkChanged();
 const isFreight=kind==='street',train=isFreight&&j.mode==='train';
 const speed=isFreight?j.rate:j.rescue?10:7;
 const trunk=isFreight&&(j.freightStage==='trunk'||j.fleetEmpty);
 if(!Array.isArray(j.path)||!j.path.length||!(speed>0)){j.blocked=true;return false;}
 const first=j.path[0];let end=j.path.at(-1);
 const allowed=(a,b)=>shipCanStep(a,b,kind,first,end,train)&&(!trunk||civilFreightMainEdge(a,b));
 if(!j.voyage)j.voyage={leg:0,credit:0,tick:Number.isFinite(j.depart)?j.depart:day-1,earliest:isFreight?null:j.eta};
 const v=j.voyage,wasBlocked=!!j.blocked,wasCongested=!!j.congested,firstLeg17=v.leg;
 if(v.tick>=day)return false;
 let budget=speed*(day-v.tick)+v.credit;v.tick=day;v.credit=0;
 j.blocked=false;delete j.blockReason;delete j.blockedRoad;if(isFreight)j.congested=false;
 if(isFreight&&!v.leg&&!freightAccessValid(j,'source')){
  j.blocked=true;j.blockReason='起点无法接入货运道路';
 }
 while(!j.blocked&&v.leg<j.path.length-1){
  const here=j.path[v.leg],next=j.path[v.leg+1];
  if(!allowed(here,next)){
   if(isFreight)trafficReleaseTrip(j);
   // Re-plan from actual last reachable tile, never from the sender.
   const path=trunk?civilFreightRoad(here,end):isFreight?streetSearch([here],k=>k===end,k=>!!cells[k]&&!cells[k].water&&roads.has(k)&&(!train||railways.has(k)),v10MotorGraph(train?'rail':'road')):
     (cells[here]&&!cells[here].water&&cells[end]&&!cells[end].water?travelPath(here,end,1):[]);
   if(path?.length>1&&path[0]===here&&path.at(-1)===end&&path.slice(1).every((k,i)=>shipCanStep(path[i],k,kind,first,end,train))){
    j.path=j.path.slice(0,v.leg).concat(path);
   }else{
    const alternate=isFreight?freightAlternateTerminal(j,here,train):[];
    if(alternate.length>1){freightChangeTerminal(j,alternate,v.leg);end=j.path.at(-1);}
    else{
     j.blocked=true;
     const obstruction=v10RoadObstruction(here,next);
     if(trialClosedEdge(here,next))j.blockReason='实验临时封路，等待实验解除';
     else if(obstruction){
      if(!j.fleetEmpty)j.blockedRoad=roadWorksKey(here,next);
      j.blockReason='暴雨淤堵，暂无替代路线；货物留在现场';
     }else j.blockReason='后续道路无可通行路径';
     break;
    }
   }
  }
  const cost=isFreight?v10TravelCost(j.path[v.leg],j.path[v.leg+1],train?'rail':'road'):shipStepCost(j.path[v.leg+1],kind,j.rescue);
  if(budget+1e-8<cost){v.credit=Math.max(0,budget);break;}
  if(isFreight&&!trafficTryEdge(j,j.path[v.leg],j.path[v.leg+1])){
   const alternate=trafficDetour(j,j.path[v.leg],j.path[v.leg+1]);
   if(alternate.length>1&&(!trunk||alternate.slice(1).every((b,i)=>civilFreightMainEdge(alternate[i],b)))){
    trafficReleaseTrip(j);j.trafficDetourDay=day;j.trafficDetours=(j.trafficDetours||0)+1;
    j.path=j.path.slice(0,v.leg).concat(alternate);
    worldTrace('运输',{subject:j.from,action:'避开排队改道',
     reason:'同一批货已经等过一个回合；当前连通替代路线的预计耗时更短',
     links:{order:j.id,town:j.tribe}});
    continue;
   }
   break;
  }
  budget-=cost;v.leg++;
  if(budget<1e-8)break;
 }
 if((isFreight||j.caravan182)&&v.leg>firstLeg17){
  const frame={...j,voyage:{...v},startLeg17:firstLeg17,animation17:true};
  freightFrames17.set(j.id,frame);
  if(j.mode==='truck'){
   const truck=transport.civilFreight?.vehicles[j.fleetTruck],km=v.leg-firstLeg17;
   if(truck){
    truck.mileage16=(truck.mileage16||0)+km;
    truck.sinceService16=(truck.sinceService16||0)+km;
    if(truck.sinceService16>=300&&provinceAdministrationTown25(truck.town)?.modern16?.sites?.auto)truck.service16=true;
   }
   const trace=transport.truckTrace17??=[];
   trace.unshift({day,id:j.id,truck:j.fleetTruck,empty:!!j.fleetEmpty,resource:j.resource,
    amount:j.amount||0,path:j.path.slice(firstLeg17,v.leg+1)});
   if(trace.length>48)trace.length=48;
  }
 }
 if(isFreight&&!j.blocked&&v.leg===j.path.length-1&&!freightAccessValid(j,'destination')){
  const alternate=freightAlternateTerminal(j,j.path[v.leg],train);
  if(alternate.length>1)freightChangeTerminal(j,alternate,v.leg);
  else{j.blocked=true;j.blockReason='已到站，最后一段接货小路不通';}
 }
 if(!isFreight){
  const remaining=j.path.slice(v.leg+1).reduce((n,k)=>n+shipStepCost(k,kind,j.rescue),0);
  j.eta=Math.max(v.earliest||0,day+(j.blocked?1:Math.ceil(Math.max(0,remaining-v.credit-1e-8)/speed)));
 }
 if(isFreight&&j.blocked)trafficReleaseTrip(j);
 if(isFreight&&!j.blocked&&j.congested!==wasCongested)worldTrace('运输',{
  subject:j.from,action:j.congested?'路段容量耗尽 · 排队':'排队后恢复通行',
  reason:j.congested?'道路仍开放，但本回合没有可用通行名额；车辆留在已抵达格':'已经取得真实路段通行名额',
  links:{order:j.id,town:j.tribe,...(j.trafficQueue?.key?{edge:j.trafficQueue.key}:{})}});
 if(j.blocked!==wasBlocked)worldTrace('运输' ,{subject:j.from,action:j.blocked?'道路受阻':'恢复行运',reason:j.blocked?(j.blockReason||'无有效替代路径')+'，货保留在途':'实际搜索到可达路径',links:{...(j.id!=null?{order:j.id}:{}),...(j.who!=null?{person:j.who}:{}),...(j.tribe!=null?{town:j.tribe}:{})}});
 return !j.blocked&&v.leg===j.path.length-1&&(!v.earliest||day>=v.earliest);
}

// Pooled private parcel carts carry references to already-paid orders, not a second inventory.
const PARCEL_CART_CAP=12,PARCEL_CART_RATE=4;
// Return the same distance budget that shipProgress spends, not straight-line
// distance or a second set of speeds. This is private parcel dispatch only.
function retailParcelEffort(path,mode='walk',after=0){
 let effort=0;
 for(let i=after+1;i<path.length;i++)
  effort+=mode==='road'?v10TravelCost(path[i-1],path[i],'road'):shipStepCost(path[i],'walk',false);
 return effort;
}
function retailParcelDays(path,mode='walk',after=0,credit=0){
 if(!path?.length)return Infinity;
 const rate=mode==='road'?PARCEL_CART_RATE:7;
 return Math.ceil(Math.max(0,retailParcelEffort(path,mode,after)-credit-1e-8)/rate);
}
function parcelCartQuote(o,first,road,last){
 if(!first?.length||!road?.length||!last?.length||road.length<11||road.length>41||
    first.length>7||last.length>7||first[0]!==o.path?.[0]||
    road[0]!==first.at(-1)||road.at(-1)!==last[0]||last.at(-1)!==o.path.at(-1))return null;
 const collectionDays=1,lastDays=retailParcelDays(last);
 // Dispatch only next day; the checked (at most six edges) pickup must fit
 // that first day. The cart starts travelling next day and people walk each
 // parcel separately, after the actual unload, on subsequent days.
 if(retailParcelDays(first)>collectionDays)return null;
 const roadDays=retailParcelDays(road,'road'),days=collectionDays+roadDays+lastDays;
 const direct=retailParcelDays(o.path);
 if(!(days<direct))return null;
 if(!parcelCartWalkValid(first)||!parcelCartWalkValid(last))return null;
 for(let i=1;i<road.length;i++){
  const a=road[i-1],b=road[i];
  if(!shipCanStep(a,b,'street',road[0],road.at(-1))||
     transport.capacity?.queues?.[trafficProfile(a,b,'road').key]?.length)return null;
 }
 return {days,direct};
}
function retailParcelCartPlan(o,f){
 if(o.key==='food'||o.rescue||!o.home||o.n>PARCEL_CART_CAP||o.path.length<13||
    !tribes.find(t=>t.id===f.tribe)?.knowledge.includes('craft'))return null;
 const from=o.path[0],to=o.path.at(-1),source=cells[from],destination=cells[to];
 if(!source||!destination)return null;
 if(routesDirty)networkChanged();
 const valid=(first,road,last)=>{
  const eta=parcelCartQuote(o,first,road,last);
  return eta?{source:f.id,first:first.slice(),road:road.slice(),last:last.slice(),days:eta.days}:null;
 };
 // Prefer an existing same-day shared unloading point if this address can actually walk from it.
 for(const q of economy.valley.orders){
  const plan=q.cartPlan;
  if(q.depart!==day||plan?.source!==f.id||plan.first[0]!==from)continue;
  const reach=transportLocalWalk(to,FREIGHT_LOCAL_STEPS,true);
  const short=transportLocalPath(reach,plan.road.at(-1)).reverse();
  if(short.length){
   const pooled=valid(plan.first,plan.road,short);
   if(pooled)return pooled;
  }
 }
 const p=streetFreightPlan(source,destination);
 return p&&valid(p.originAccess,p.path,p.destinationAccess);
}
function parcelCartWalkValid(path){
 return !!path?.length&&path.every((k,i)=>cells[k]&&!cells[k].water&&
  (!i||shipCanStep(path[i-1],k,'walk',path[0],path.at(-1))));
}
function parcelCartLaunch(orders){
 // Launch at next daybreak; an unmatched order follows its original foot trip with no extra wait.
 const candidates=new Map();
 for(const o of orders){
  const p=o.cartPlan;
  if(!p||o.depart>=day)continue;
  delete o.cartPlan;
  if(o.depart!==day-1||o.cartRide||o.custodyWaiting||o.voyage||o.key==='food'||o.rescue||
     !o.home||!(o.n>0&&o.n<=PARCEL_CART_CAP)||o.path?.at(-1)!==o.pickupSite)continue;
  // Re-quote the transport mode, never re-charge the already-paid parcel. This
  // handles old saves with a stale plan without consuming a walking turn.
  const eta=parcelCartQuote(o,p.first,p.road,p.last);
  if(!eta)continue;
  const key=[p.source,...p.road].join(':');
  const bundles=candidates.get(key)||[];
  let row=bundles.find(r=>r.n+o.n<=PARCEL_CART_CAP);
  if(!row){row={n:0,goods:[]};bundles.push(row);candidates.set(key,bundles);}
  row.n+=o.n;row.goods.push({o,p:{...p,days:eta.days}});
 }
 for(const bundles of candidates.values())for(const row of bundles){
  if(row.goods.length<2)continue;
  const {o:first,p}=row.goods[0],id='pc'+(transport.parcelCartSerial=(transport.parcelCartSerial||0)+1);
  const cart={id,mode:'cart',depart:day,rate:PARCEL_CART_RATE,path:p.road.slice(),
   from:first.from,to:'居民合单落货点',units:row.n,orders:row.goods.map(({o})=>o.id)};
  (transport.parcelCarts??={})[id]=cart;
  for(const {o,p:plan} of row.goods){
   // All already-walked pickup legs have been checked edge-by-edge. At most six foot edges.
   o.cartRide={id,first:plan.first,last:plan.last};o.eta=o.depart+plan.days;
  }
  worldTrace('运输',{subject:first.from,action:'居民小件合单发车',
   reason:row.goods.length+' 张已付款运单共用一辆马车和实际通行位，卸货后分别步行投递。',
   delta:{parcels:row.goods.length,units:row.n},links:{cart:id}});
 }
}
function parcelCartAdvance(orders){
 if(!transport?.parcelCarts&&!orders.some(o=>o.cartPlan))return;
 if(routesDirty)networkChanged();
 parcelCartLaunch(orders);
 const byId=new Map(orders.map(o=>[o.id,o]));
 for(const cart of Object.values(transport.parcelCarts||{}).sort(trafficOrder)){
  const linked=cart.orders.map(id=>byId.get(id)).filter(o=>o?.cartRide?.id===cart.id);
  if(!linked.length){trafficReleaseTrip(cart);delete transport.parcelCarts[cart.id];continue;}
  if(day<=cart.depart)continue;
  const done=shipProgress(cart,'street');
  const at=cart.voyage?.leg||0;
  const left=retailParcelDays(cart.path,'road',at,cart.voyage?.credit||0);
  for(const o of linked){
   if(!done){
    o.blocked=!!cart.blocked;o.congested=!!cart.congested;
    if(cart.blockedRoad)o.blockedRoad=cart.blockedRoad;else delete o.blockedRoad;
    if(cart.blockReason)o.blockReason=cart.blockReason;else delete o.blockReason;
    o.eta=day+Math.max(1,left)+retailParcelDays(o.cartRide.last);
    continue;
   }
   // Unloading moves nothing to a household's stock. Each parcel now starts its own physical last leg.
   o.cartWalked=o.cartRide.first.concat(cart.path.slice(1));
   o.cartUsed=cart.id;
   o.path=o.cartRide.last.slice();
   o.voyage={leg:0,credit:0,tick:day,earliest:day+retailParcelDays(o.path)};
   o.eta=o.voyage.earliest;
   o.blocked=false;o.congested=false;
   delete o.blockReason;delete o.blockedRoad;delete o.cartRide;
  }
  if(done){
   trafficReleaseTrip(cart);delete transport.parcelCarts[cart.id];
   worldTrace('运输',{subject:cart.from,action:'居民合单马车卸货',reason:'马车已到实际落货点；各运单仍需按原地址完成步行末段。',links:{cart:cart.id}});
  }
 }
}
function retailParcelJourney(o){
 const ride=o.cartRide,c=ride&&transport?.parcelCarts?.[ride.id];
 if(c)return {
  path:ride.first.concat(c.path.slice(1),ride.last.slice(1)),leg:ride.first.length-1+(c.voyage?.leg||0),
  mode:'马车合单干线',reason:'同车 '+c.orders.length+' 单 · '+moneyText(c.units)+' / '+PARCEL_CART_CAP+' 份；落货后各自步行投递。'
 };
 if(o.cartUsed)return {path:(o.cartWalked||[]).concat(o.path.slice(1)),leg:Math.max(0,(o.cartWalked?.length||1)-1)+(o.voyage?.leg||0),
  mode:'步行末段',reason:'已经从实际马车落货点分流，仍要走到原投递地址。'};
 return {path:o.path,leg:o.voyage?.leg||0,mode:'步行投递',
  reason:o.rescue?'救急口粮不等合单，实际收货后使用。':'订单已发出，签收前不计作居民库存。'};
}

function reconcileFreightRoute142(){
 if(routesDirty)networkChanged();
 for(const j of transport.loads){
  if(j.remote14||j.caravan182||!j.path?.length)continue;
  const n=j.voyage?.leg||0,remaining=j.path.slice(n);
  const cut=remaining.findIndex((k,i)=>i>0&&!streetEdges[remaining[i-1]]?.includes(k));
  if(cut<0)continue;
  j.voyage??={leg:0,credit:0,tick:Number.isFinite(j.depart)?j.depart:day,earliest:null};
  if(!j.blocked){
   j.blocked=true;j.blockReason='道路在派货后改变，保留当前位置，下一日重新寻路';
   j.blockedRoad=roadWorksKey(remaining[cut-1],remaining[cut]);trafficReleaseTrip(j);
  }
 }
}
function receiveCargo(){
 freightFrames17.clear();freightWorld17=transport;freightDay17=day;
 if(routesDirty)networkChanged();
 civilFreightReturns();
 trafficDayBegin();
 const outstanding=[];
 for(const job of transport.loads.slice().sort(trafficOrder)){
  if(!LedgerI.grainDue(job)){
   if(job.ordersI?.some(k=>WorldI.state().pending[k]?.lots[job.id])){
    job.blocked=true;job.blockReason='公粮运单与签收明细不符';outstanding.push(job);
   }
   continue;
  }
  const owner=tribes.find(t=>t.id===job.tribe);
  if(job.fleetEmpty){
   if(!shipProgress(job,'street')){outstanding.push(job);continue;}
   trafficReleaseTrip(job);civilFreightPark(job);continue;
  }
  if(!owner&&job.blockReason==='原收货方已不存在，留在站上待认领'){outstanding.push(job);continue;}
  if(job.publicTrade182&&(!farmInputsTradeAllowed158(job.tradePeer23,job.tribe)||
      !publicTradeRouteAllowed182(job.path,job.tradePeer23,job.tribe))){
   job.blocked=true;job.blockReason='跨境通行受限，货物留在途中';outstanding.push(job);continue;
  }
  if(!(job.remote14?remoteProgress14(job):shipProgress(job,job.caravan182?'walk':'street'))){outstanding.push(job);continue;}
  if(civilFreightStage(job)){outstanding.push(job);continue;}
  const terminal=cells[job.path.at(-1)];
  if(!owner){
   // The closure of a town is not permission to credit a different town.
   job.blocked=true;job.blockReason='原收货方已不存在，留在站上待认领';
   worldTrace('运输',{subject:job.from,action:'到站货物待认领',reason:job.blockReason,
    links:{order:job.id,town:job.tribe}});
   outstanding.push(job);continue;
  }
  trafficReleaseTrip(job);
  const serviceOutcome=job.lot12?receive12(job,owner):job.factoryFirm!=null?v9ReceiveFactorySupply(job,owner):job.serviceSite!=null&&typeof urbanReceiveSupply==='function'&&urbanReceiveSupply(job,owner);
  const serviceAccepted=!!serviceOutcome,destinationName=serviceAccepted?job.to:owner.name;
  if(!serviceAccepted){
   const stock=ensureStock(owner),beforeI=stock[job.resource]||0;
   stock[job.resource]=beforeI+job.amount;
   LedgerI.grainReceived(job,owner,beforeI);
   if(job.resource==='food')fiscalGrain161(owner,job.publicGrain168!=null?'粮商订单实际收货':job.tradePeer23!=null?'跨政体粮食实际收货':'其他物流粮食实际收货',job.amount);
   worldTrace('运输',{subject:owner.name,action:'公库收货',reason:job.from+' → '+owner.name,delta:{[job.resource]:job.amount},links:{order:job.id,town:owner.id}});
  }
  if(!serviceAccepted||serviceOutcome==='received'){
   transport.delivered+=job.amount;civilFreightBookReceipt(job);railReceipt210(owner,job);
   const supplier=Number.isInteger(job.tradePeer23)?tribes.find(t=>t.id===job.tradePeer23):null;
   if(supplier&&supplier.id!==owner.id&&!serviceAccepted)stateGovernanceTrade23(supplier,owner);
   if(job.publicTrade182&&!serviceAccepted)publicTradeReceipt182(job,owner,supplier);
  }
  if(browserGame){
   const text=`+${moneyText(job.amount)} ${cargoNames[job.resource]}`;
   const followed=trackedTrip===job.id;
   if(followed)transportMessage=serviceOutcome==='unclaimed'?'物资到了原终点，但收货场所已失效，未入库。':`第 ${day} 天 · ${destinationName} 已收到 ${job.from} 的 ${moneyText(job.amount)} 份${cargoNames[job.resource]}。`;
   if(showPane('traffic')){
    unloading.push({x:terminal.x,y:terminal.y,start:performance.now(),text});
    if(unloading.length>9)unloading.shift();
   }
  }
  transport.arrivals.unshift({id:job.id,day,from:job.from,to:destinationName,resource:job.resource,amount:job.amount,
   ...(serviceAccepted?{serviceSite:job.serviceSite,factoryFirm:job.factoryFirm,serviceOutcome}:{}),
   mode:job.fleetTruck?'truck':job.mode,path:job.pathBefore?.length?job.pathBefore.concat(job.path.slice(1)):job.path.slice(),fromSite:job.fromSite,toSite:job.toSite,
   ...(job.fleetTruck?{fleetTruck:job.fleetTruck,freightRelay:!!(job.branchFirst||job.branchLast)}:{}),
   originAccess:job.originAccess?.slice(),destinationAccess:job.destinationAccess?.slice(),depart:job.depart,rate:job.rate,
   trafficWaitDays:job.trafficWaitDays||0,trafficDetours:job.trafficDetours||0});
  if(transport.arrivals.length>12)transport.arrivals.pop();
 }
 transport.loads=outstanding;
}
function orderSupplies(){
 // 优先照顾人均公粮最低的聚落，保留当地企业零售库存。
 const eligible=activeTribes().sort((a,b)=>ensureStock(a).food/livingMembers(a).length-ensureStock(b).food/livingMembers(b).length);
 for(const t of eligible)orderPublicGrain(t,true);
}
function transferConsignment(a,b,before){
 for(const key of ['food','wood','metal']){
  const delta=before[key]-ensureStock(a)[key];
  if(!delta)continue;
  const [supplier,customer]=delta>0?[a,b]:[b,a];
  const n=Math.abs(delta);
  if(dispatchCargo(supplier,customer,customer,key,n,supplier.name,customer.name+'公库',{tradePeer23:supplier.id})){
   ensureStock(customer)[key]-=n;
   if(key==='food')fiscalGrain161(supplier,'跨政体粮食实际发货',-n);
  }
 }
}
const cargoNames={fleetReturn:'空车返场',logs12:'原木',furniture12:'家具',food:'粮食',wood:'木材',metal:'金属'};
let movementStart=-Infinity, movementDuration=500;
function startMovement(){
 if(!browserGame)return;
 if(trackedTrip&&!freightFrames17.has(trackedTrip)&&!trips().some(j=>j.id===trackedTrip))trackedTrip=null;
 movementStart=performance.now();
 movementDuration=Math.min(1200,civilDayPeriod169($('speed').value));
}
function movementPhase(){
 return clamp((performance.now()-movementStart)/movementDuration,0,1);
}
function routePoint(path,step){
 if(!path?.length||!cells[path[0]])return {x:0,y:0,angle:0,visible:false};
 if(path.length===1)return {x:cells[path[0]].x,y:cells[path[0]].y,angle:0};
 const s=clamp(Number.isFinite(step)?step:0,0,path.length-1);
 const i=Math.min(path.length-2,Math.floor(s)),u=s-i;
 const a=cells[path[i]],b=cells[path[i+1]];
 if(!a||!b)return {x:0,y:0,angle:0,visible:false};
 const dx=b.x-a.x,dy=b.y-a.y;
 return {x:a.x+dx*u,y:a.y+dy*u,angle:Math.atan2(dy,dx)};
}
function passengerServices(){
 // Geography may define a route, but only booked cargo or staffed services count as traffic.
 return [];
}
let serviceCache=null;
function trips(){
 if(!serviceCache||serviceCache.day!==day||serviceCache.revision!==networkRevision){
  serviceCache={day,revision:networkRevision,services:passengerServices()};
 }
 return transport.loads.concat(serviceCache.services,Object.values(economy.transit10?.lines||{}).filter(j=>j.active!==false),v10CommuterCars(),parkedFleet28());
}
function vehiclePose(job,phase,offset=0){
 if(job.v10Transit)return v10TransitPose(job,phase,offset);
 const length=(job.path?.length||0)-1;
 if(length<1)return {...routePoint(job.path,0),step:0,height:0,reverse:false,visible:false};
 const plane=job.mode==='air';
 const speed=plane?job.rate/dist(cells[job.path[0]],cells[job.path[1]]):job.rate;
 let step=(day+phase-(job.depart??0))*speed;
 if(job.remote14){step=(job.voyage?.leg||0)+(job.blocked?0:phase*speed);}
 else if(job.resource||job.fleetEmpty){
  const frame=job.animation17?job:freightFrame17(job);
  const end=job.voyage?.leg||0;
  step=frame&&frame.path===job.path?frame.startLeg17+(end-frame.startLeg17)*clamp(phase,0,1):end;
 }
 let reverse=false;
 if(job.depart==null){
  step=(step+length*.5)%(length*2);
  reverse=step>length;
  if(reverse)step=2*length-step;
 }
 let visible=true;
 if(job.mode==='train'&&job.resource&&offset>0){
  // A freight wagon stays behind the head on the actual traveled polyline.
  // Before it enters the map route, callers should not render it overlapping.
  step-=offset*.88;visible=step>=0;
 }
 if(job.mode==='train'&&length>=4&&!job.resource){
  // 双向班车在终点换端，整列车始终留在轨道内。
  step=.89+step*(length-1.78)/length+(1-offset)*.88;
 }
 step=clamp(step,0,length);
 const pos=routePoint(job.path,step);
 // 在弯道中心逐渐转向，位置仍按两段道路的中心线推进。
 if(!plane&&step>0&&step<length){
  const front=routePoint(job.path,step+.28),rear=routePoint(job.path,step-.28);
  pos.angle=Math.atan2(front.y-rear.y,front.x-rear.x);
 }
 if(reverse)pos.angle+=Math.PI;
 pos.reverse=reverse;
 pos.visible=visible&&pos.visible!==false;
 pos.height=plane?1.35+4*Math.sin(Math.PI*step):0;
 pos.step=step;
 return pos;
}
function trackedVehicle(){
 if(!trackedTrip)return null;
 const job=visualTrips17().find(j=>j.id===trackedTrip);
 return job?vehiclePose(job,movementPhase()):null;
}
function focusTrip(id){
 const job=trips().find(j=>j.id===id);
 if(!job)return;
 if(!showPane('traffic'))goTab('traffic');
 if(rocketLaunch)rocketLaunch.replaying=false;
 const pt=vehiclePose(job,movementPhase());
 if(trackedTrip===id){trackedTrip=null;render();return;}
 if(roadDraft)cancelRoute();
 trackedTrip=id;transportMessage='';
 camera.follow=false;
 if(valley3D?.active)valley3D.focus(pt.x,pt.y,job.mode==='air'?18:7.8);
 else focusAt(pt,3);
 render();
}
function isFreightMoving(){
 return transport&&(transport.loads.length>0||freightFrames17.size>0||trips().length>0)&&movementPhase()<1;
}

// 线路规划只改预览。提交时按当前路网重新核价，避免重复扣款或覆盖施工用地。
function cancelRoute(){
 roadDraft=null;
 transportMessage='';
 if(browserGame)$('mapwrap').classList.remove('planning');
}
function beginRoute(rail){
 if(rail&&!activeTribes().some(t=>t.knowledge.includes('rail')))return;
 running=false;
 stopReplay();
 camera.follow=false;trackedTrip=null;
 if(valley3D?.active)valley3D.enable(false);
 selectBuild('inspect');
 document.querySelector('.buildbar').classList.remove('open');
 setLayer('traffic');
 paving=null;
 roadDraft={rail,start:null,end:null,path:[],cost:0};
 $('mapwrap').classList.add('planning');
 transportMessage='点选已有道路作为起点，可拖动和缩放地图。';
 saveWorld(false,true);
 render();
}
function planRoute(end){
 const {start,rail}=roadDraft;
 const c=cells[end],blocked=reservedSites();
 if(!c||c.building||blocked.has(end)||c.water)return {error:'请选择未占用的陆地或已有道路。'};
 if(start===end)return {error:'终点需要和起点分开。'};
 const passable=key=>rail?roads.has(key):!cells[key].building&&!blocked.has(key);
 const path=streetSearch([start],key=>key===end,passable);
 if(!path.length)return {error:rail?'请在已连通的道路上选择终点。':'施工用地或建筑挡住了线路。'};
 const additions=path.filter(i=>!(rail?railways:roads).has(i));
 if(!additions.length)return {error:rail?'这条线路已铺轨。':'沿线已有道路，请选择其他终点。'};
 const bridges=additions.filter(key=>cells[key].water).length;
 const cost=additions.length*(rail?2:1)+bridges*4;
 return {path,end,cost,bridges,count:additions.length};
}
function previewRoute(x,y,lock=false){
 if(!roadDraft||!cellAt(x,y)||roadDraft.end!=null)return;
 const key=tileKey(x,y);
 if(roadDraft.start==null){
  if(!lock)return;
  if(!roads.has(key))transportMessage='起点须接入现有路网，请选择道路或桥梁。';
  else{
   roadDraft.start=key;
   transportMessage='移动指针预览，单击锁定终点。';
  }
 }else{
  if(!lock&&roadDraft.hover===key)return;
  const plan=planRoute(key);
  roadDraft.hover=key;
  roadDraft.path=plan.path||[];
  roadDraft.cost=plan.cost||0;
  if(lock&&plan.path)roadDraft.end=key;
  transportMessage=plan.error||`${lock?'已锁定':'预览'} · ${plan.count} 格${roadDraft.rail?'轨道':'新路'}${plan.bridges?'，含 '+plan.bridges+' 座桥':''} · ${plan.cost} 建设点${plan.cost>buildPoints?'（不足）':''}`;
 }
 renderTransport();
 drawMap();
}
function commitRoute(){
 if(roadDraft?.end==null)return;
 const plan=planRoute(roadDraft.end);
 if(plan.error||plan.cost>buildPoints){
  transportMessage=plan.error||'建设点不足';renderTransport();return;
 }
 const rail=roadDraft.rail;
 animatePaving(plan.path.filter(key=>!(rail?railways:roads).has(key)),rail);
 for(const key of plan.path)pavement(key,rail,'street');
 buildPoints-=plan.cost;
 networkChanged();
 cancelRoute();
 transportMessage=`${rail?'铁路':'道路'}竣工 · 新增 ${plan.count} 格 · 消耗 ${plan.cost} 点`;
 civilizationEvent('交通',transportMessage);
 saveWorld(false,true);
 render();
}
function routeSummary(job){
 const goods=job.parked28?'车场':job.resource?`${cargoNames[job.resource]} ${moneyText(job.amount)} 份`:'定期班次';
 const count=Math.max(1,job.path.length-1);
 const eta=job.parked28?'停放':job.blocked?(job.blockReason||'道路中断')+' · 等待通行':job.congested?'路段容量已满 · 排队':job.depart==null?'往返':`还有 ${Math.max(1,Math.ceil((count-(job.voyage?.leg||0))/job.rate))} 天`;
 const progress=job.depart==null?vehiclePose(job,0).step/count:clamp((job.voyage?.leg||0)/Math.max(1,count),0,1);
 return `<button class="tripLine ${trackedTrip===job.id?'chosen':''}" onclick="focusTrip('${job.id}')">
  <span class="tripMode">${modeNames[job.mode]}</span><b>${escapeHTML(job.from)} → ${escapeHTML(job.to)}</b>
  <span>${goods} · ${eta}</span><strong>${trackedTrip===job.id?'取消跟随':'跟随 ›'}</strong>
  <i><em style="width:${progress*100}%"></em></i></button>`;
}
function renderTransport(){
 if(!showPane('traffic'))return;
 const list=trips();
 const canRail=activeTribes().some(t=>t.knowledge.includes('rail'));
 const bridges=cells.reduce((n,c)=>n+Number(!!c.bridge),0);
 const route=roadDraft;
 const description=route||!trackedTrip?transportMessage||(!roads.size?'营地尚无道路。任一聚落掌握木工与精耕后，居民会架起第一座桥。':'从现有道路接出支路，跨河自动架桥。'):'拖动地图可结束跟随，滚轮可调整观察距离。';
 const active=trackedTrip&&list.find(t=>t.id===trackedTrip);
 const orders=active?[active,...list.filter(t=>t!==active)]:list;
 const planner=route?`<div class="layoutActions">
  <button onclick="beginRoute(roadDraft.rail)">重选</button>
  <button onclick="cancelRoute();render()">取消</button>
  <button id="commitRoute" class="primary" ${route.end==null||route.cost>buildPoints?'disabled':''} onclick="commitRoute()">确认施工</button></div>`:
  `<div class="layoutActions"><button id="planRoad" ${roads.size?"":"disabled"} onclick="beginRoute(false)">修路架桥</button>
  <button id="planRail" ${canRail?'':'disabled'} onclick="beginRoute(true)">${canRail?'升级铁路':'需电力运输'}</button>
  <button onclick="trackedTrip=null;setLayer('traffic');zoomMap(1)">全路网</button></div>`;
 $('routeNow').hidden=!active;
 if(active){
  const remaining=active.depart!=null?Math.ceil((active.path.length-1-(active.voyage?.leg||0))/active.rate):null;
  $('routeNow').innerHTML=`<div><small>${modeNames[active.mode]} · ${active.resource?cargoNames[active.resource]+' '+moneyText(active.amount)+' 份':'定期班次'}</small>
  <b>${escapeHTML(active.from)} → ${escapeHTML(active.to)}</b>
  <small>${active.blocked?escapeHTML(active.blockReason||'道路中断')+' · 原地待运':remaining?`预计第 ${day+remaining} 天到站`:'双向运行'} · ${active.blocked?'未入库':running?'行驶中':'已暂停'}</small></div><button onclick="trackedTrip=null;render()">结束跟随</button>`;
 }
 $('trafficPanel').innerHTML=`<div class="pair"><h2>交通与运输</h2><b class="routeBalance">${buildPoints} 建设点</b></div>
  ${cards([['道路总长',roads.size*metres+' m'],['桥梁',bridges+' 座'],['铁路',railways.size*metres+' m']])}
  <section class="box routePlan">${planner}<p>${escapeHTML(description)}</p><small>每格道路 1 点，桥梁 5 点，铺轨 2 点</small></section>
  <section class="box"><h3>断路实验</h3><p>只封一小段，不封整条河。优先使用正在跟随的公库货运；有替代路线会绕行，无路则待运。乘客班次不能用来选货。</p><button id="freightTrial" onclick="toggleFreightTrial()" ${transport.trialClosure||transport.loads.length?'':'disabled'}>${transport.trialClosure?'恢复路段通行':'临时封下一段货运路'}</button></section>
  <div class="pair"><h3>在途货物与班次</h3><span>${list.length} 条</span></div>
  <div class="tripList">${orders.map(routeSummary).join('')||'<small>等待企业或聚落发货</small>'}</div>
  ${box('到站记录',pair('累计入库',moneyText(transport.delivered)+' 份')+transport.arrivals.slice(0,6).map(j=>`<p>第 ${j.day} 天 · ${escapeHTML(j.to)} 收到 ${moneyText(j.amount)} 份${cargoNames[j.resource]}<small>　${escapeHTML(j.from)}</small></p>`).join(''))}
  ${box('出行条件','<small>工艺解锁马车，机械动力解锁货车。电力运输开通铁路班次，造船和航海技术开辟河运，航天基地提供航空邮运。</small>')}`;
}
function drawTrafficOverlay(ctx){
 if(!roadDraft&&mapLayer!=='traffic'&&!trackedTrip)return;
 ctx.save();
 function line(keys,color,w){
  ctx.beginPath();ctx.lineWidth=w;ctx.strokeStyle=color;
  keys.forEach((i,j)=>{
   const x=cells[i].x*20+10,y=cells[i].y*20+10;
   if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  });
  ctx.stroke();
 }
 ctx.lineJoin=ctx.lineCap='round';
 if(!roadDraft){
  for(const job of visualTrips17()){
   if(trackedTrip&&job.id!==trackedTrip)continue;
   line(job.path,job.id===trackedTrip?'#ffda75':'#4ee8d9',4);
  }
 }else{
  const {start,end,path,cost}=roadDraft;
  line(path,'#0c303b',12);
  line(path,cost>buildPoints?'#ff7f69':'#ffe69c',7);
  for(const key of [start,end]){
   if(key==null)continue;
   const c=cells[key];dot(ctx,c.x*20+10,c.y*20+10,13,13,'#0e3242');
   dot(ctx,c.x*20+10,c.y*20+10,8,8,'#ffe69c');
  }
 }
 ctx.restore();
}

// V17.0 simulation continuation: save optional, validated intent; never grant travel or settlement.
let journeyStampRev183=-1,journeyStampWorld183=null,journeyStamp183='';
function journeyGraph183(){
 if(routesDirty||!walkingEdges?.length)return null;
 if(journeyStampWorld183===cells&&journeyStampRev183===networkRevision)return journeyStamp183;
 // Only an invalidation tag; live edge checks, not this compact tag, authorize every step.
 let a=2166136261,b=0,total=0;
 function mix(v){a=Math.imul(a^(v|0),16777619)>>>0;b=(Math.imul(31,b)+(v|0))>>>0;}
 mix(W);mix(H);
 for(let i=0;i<cells.length;i++){
  mix(i);mix(roads.has(i)?1:0);mix(railways.has(i)?1:0);
  for(const e of walkingEdges[i]||[]){mix(e.key);mix(e.building||0);total++;}
 }
 journeyStampWorld183=cells;journeyStampRev183=networkRevision;
 return journeyStamp183=[a,b,total].join(':');
}
function journeyEdge183(a,b,origin,end){
 const e=walkingEdges[a]?.find(e=>e.key===b);
 return !!e&&!!cells[b]&&!cells[b].water&&(!e.building||e.building===cells[origin]?.building||e.building===cells[end]?.building)&&!trialClosedEdge(a,b)&&(e.diagonal||!v10RoadObstruction(a,b));
}
function journeyRow183(p,r){
 if(!p?.alive||!r||!Number.isInteger(r.level)||r.level<0||r.level>3||!Array.isArray(r.path)||!Number.isInteger(r.index)||r.index<0||r.index>=r.path.length-1)return null;
 const path=r.path.slice(r.index),start=tileKey(p.x,p.y);
 if(!Number.isInteger(start)||start!==path[0]||path.at(-1)!==r.end||path.length>cells.length)return null;
 const seen=new Set();for(let j=0;j<path.length;j++){const k=path[j];if(!Number.isInteger(k)||!cells[k]||seen.has(k)||(j&&!journeyEdge183(path[j-1],k,start,r.end)))return null;seen.add(k);}
 return {id:p.id,from:start,end:r.end,level:r.level,path};
}
function journeySave183(){
 if(typeof settlePendingIncome183==='function')settlePendingIncome183();
 const graph=journeyGraph183(),routes=[],orders=[],cool=[];
 for(const p of people){if(!p?.alive)continue;
  if(graph){const row=journeyRow183(p,routeMemory.get(p));if(row)routes.push(row);}
  const o=marketOrders.get(p);
  if(o&&o.seller===p&&o.buyer?.alive&&marketOrders.get(o.buyer)===o&&o.expires>=day)orders.push([p.id,o.buyer.id,o.market.id,o.key,o.price,o.expires]);
  const d=researchCooldown.get(p);if(Number.isInteger(d)&&d>day&&d<=day+5)cool.push([p.id,d]);
 }
 return {v:1,archive:archiveId,day,w:W,h:H,graph,routes,orders,cool};
}
function journeyRestore183(s){
 if(!s||s.v!==1||s.archive!==archiveId||s.day!==day||s.w!==W||s.h!==H)return;
 if(Array.isArray(s.routes)&&s.routes.length<=people.length&&s.graph&&s.graph===journeyGraph183()){
  const ids=new Set();for(const r of s.routes){
   if(!r||ids.has(r.id)||!Array.isArray(r.path)||r.path.length<2||r.path.length>cells.length||r.path[0]!==r.from)continue;
   const p=registry.get(r.id),row=journeyRow183(p,{path:r.path,index:0,end:r.end,level:r.level});if(!row)continue;
   ids.add(r.id);routeMemory.set(p,{end:row.end,level:row.level,path:row.path,index:0,resumeOrigin183:r.from});
  }
 }
 const used=new Set(),sites=new Map(buildings.map(b=>[b.id,b]));
 if(Array.isArray(s.orders)&&s.orders.length<=people.length/2)for(const row of s.orders){
  if(!Array.isArray(row)||row.length!==6)continue;
  const [sid,bid,site,key,price,expires]=row,seller=registry.get(sid),buyer=registry.get(bid),market=sites.get(site);
  if(!seller?.alive||!buyer?.alive||seller===buyer||used.has(sid)||used.has(bid)||market?.type!=='market'||!['food','wood','tools'].includes(key)||!(Number.isFinite(price)&&price>0)||!Number.isInteger(expires)||expires<day||expires>day+16)continue;
  const o={seller,buyer,market,key,price,expires};marketOrders.set(seller,o);marketOrders.set(buyer,o);
  // The existing marketOrder checks population, owner, holdings, demand and expiry again at use.
  if(marketOrder(seller)){used.add(sid);used.add(bid);}
 }
 if(Array.isArray(s.cool)&&s.cool.length<=people.length)for(const row of s.cool){
  if(!Array.isArray(row)||row.length!==2)continue;const p=registry.get(row[0]),d=row[1];if(p?.alive&&Number.isInteger(d)&&d>day&&d<=day+5)researchCooldown.set(p,d);
 }
}
