'use strict';
// Civilian infrastructure candidate. Optional overlay; never counts a plan as electricity,
// a recorded commute as a passenger, or a freight receipt as a completed railway.
(()=>{
  const deps=[v10UtilityProjectSite,v10TransitObserve,railStation210,railManage210,routeWork12];
  const [originalSite,originalObserve,originalStation,originalRail,originalWork]=deps;
  const knownSource=(t,b)=>v9SiteTown(b)===t.id&&(b.type==='waterwheel'||b.facility16?.open!=null&&['wind','solar','turbine','reactor'].includes(b.facility16.key)&&siteActive16(state16(t),b.facility16.key));
  function sourceAndLoad(t){const plants=buildings.filter(b=>knownSource(t,b)), groups=householdGroups();
    const load=buildings.filter(b=>v9SiteTown(b)===t.id&&(groups.has(b.id)||economy.firms.some(f=>f.tribe===t.id&&cellAt(f.x,f.y)?.building===b.id)));
    return {plants,load};}
  function feasible(p,sets){return sets.plants.some(b=>Number.isFinite(v10ConnectedUtility(p,b,22)))&&sets.load.some(b=>Number.isFinite(v10ConnectedUtility(p,b,20)));}
  let cache={tag:null,answers:new Map()};
  v10UtilityProjectSite=function(t,kind){
    if(kind!=='substation')return originalSite(t,kind);
    const tag=archiveId+':'+day+':'+networkRevision+':'+cityRevision;
    if(cache.tag!==tag||cache.world!==economy)cache={tag,world:economy,answers:new Map()};
    if(cache.answers.has(t.id))return cache.answers.get(t.id);
    const sets=sourceAndLoad(t),old=originalSite(t,kind);if(!old||!sets.plants.length||!sets.load.length){cache.answers.set(t.id,null);return null;}
    const label=q=>({...q,id:'candidate-substation:'+t.id+':'+q.x+':'+q.y,w:buildingTypes.substation.w,h:buildingTypes.substation.h});
    if(feasible(label(old),sets)){cache.answers.set(t.id,old);return old;}
    const homes=buildings.filter(b=>b.type==='house'&&v9SiteTown(b)===t.id),center=homes.length?homes.reduce((s,b)=>({x:s.x+b.x/homes.length,y:s.y+b.y/homes.length}),{x:0,y:0}):t;
    const rows=[];
    for(let y=Math.max(0,Math.floor(center.y-8));y<Math.min(H,center.y+8);y++)for(let x=Math.max(0,Math.floor(center.x-8));x<Math.min(W,center.x+8);x++){
      const q={type:kind,x,y};if(!urbanSiteLegal(t,q))continue;const rd=nearestRoad(q),fp=urbanLandFootprint(kind,q);
      const score=totalOf(homes,b=>dist(q,b))/Math.max(1,homes.length)+(rd==null?12:dist(q,cells[rd]))*1.5+totalOf(fp,c=>c.foodCap*.09+c.woodCap*.03);rows.push({...q,score});}
    const best=rows.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x).find(q=>feasible(label(q),sets))||null;cache.answers.set(t.id,best);return best;
  };
  // Keep the original test of real endpoints and current employment. A person with yesterday's
  // queue or a speculative route is not evidence. This adds no passengers, wages or money.
  v10TransitObserve=function(){
    originalObserve();const book=v10TransitBook();
    for(const p of people){const c=p.commute,t=tribeOf(p),f=business(p.finance?.job);
      if(!p.alive||c?.day!==day||c.status!=='waiting'||!f||c.firm!==f.id||!t||!v10TransitMode(t))continue;
      const w=p.transitWait142,l=w&&book.lines[w.line],physicallyWaiting=w?.day===day&&l&&l.active!==false&&l.stops.includes(w.stop)&&
        tileKey(p.x,p.y)===w.stop&&(l.waiting142?.[p.id]?.day===day||l.requests17?.some(r=>r.id===p.id&&r.stop===w.stop));
      const arrived=p.lastTransit10?.day===day&&p.lastTransit10.outcome==='抵达车站',aboard=p.transit10?.boardDay===day;
      if(!physicallyWaiting&&!arrived&&!aboard)continue;
      const pair=v10TransitEndpoint(p,f);if(!pair)continue;
      const k=t.id+':'+Math.min(pair.a,pair.b)+'~'+Math.max(pair.a,pair.b),r=book.demand[k]??={town:t.id,a:pair.a,b:pair.b,records:[]};
      if(!r.records.some(q=>q.day===day&&q.person===p.id)){r.records.push({day,person:p.id,status:'confirmedTransit',actual:physicallyWaiting?'wait':arrived?'arrival':'boarding'});book.confirmedDemand211=(book.confirmedDemand211||0)+1;}
    }
  };
  const platform=(t,k,s)=>{if(!s||s.town!==t.id||s.tile!==k||s.done!==2||!railRoad210(t,k,true)||cells[k]?.bridge)return false;
    const b=buildings.find(b=>b.id===s.host);return !!b&&railFootprint210(t,b)&&freightTerminalChoices(s.site).some(e=>e.key===k)&&railCargoSite210(t,s.site,k)===s.siteKey;};
  railStation210=function(t,k,passenger=false){const existing=originalStation(t,k,passenger);if(existing||passenger)return existing;
    const s=t.cargoPlatforms211?.[k];return platform(t,k,s)?'freight-platform:'+s.host+':'+k:null;};
  function ends(t,r){const pa=r.path;if(!railPath210(t,pa))return null;
    const nodes=[[pa[0],r.from],[pa.at(-1),r.to]].map(([tile,site])=>{if(!railRoad210(t,tile,true)||cells[tile].bridge)return null;
      const siteKey=railCargoSite210(t,site,tile),b=buildings.find(x=>x.id===cells[site]?.building);
      if(!siteKey||!b||!railFootprint210(t,b)||!freightTerminalChoices(site).some(e=>e.key===tile))return null;
      return {tile,site,siteKey,host:b.id,town:t.id,done:0};});
    return nodes.every(Boolean)&&nodes[0].host!==nodes[1].host?nodes:null;}
  function nextJob(t){if(!t.knowledge.includes('rail'))return null;const groups=new Map();
    for(const r of railRecent210(t)){if(!r.path||r.kind==='train'||!['cart','truck','porter'].includes(r.kind)||!(r.n>0)||!r.id)continue;
      const k=r.from+'>'+r.to+':'+r.path.join('.');(groups.get(k)||groups.set(k,[]).get(k)).push(r);}
    for(const g of groups.values()){if(new Set(g.map(r=>r.id)).size<2||new Set(g.map(r=>r.day)).size<2||totalOf(g,r=>r.n)<6)continue;
      const r=g.at(-1),nos=r.path.filter(k=>!railways.has(k)),nodes=ends(t,r);if(!nodes||!nos.length||nos.length>RAIL_SCOPE210.maxGap)continue;
      const build=nodes.filter(s=>!railStation210(t,s.tile));if(!build.length)continue;
      const n=2*build.length,all=n+nos.length;if(!railAffordable210(t,all))continue;
      if(!livingMembers(t).some(p=>railWorker210(p,t)&&dist(p,cells[build[0].tile])<=20&&transportLocalReachable(p,cells[build[0].tile],20)))continue;
      return {r:{...r,path:r.path.slice()},nodes:build,receipts:g.map(x=>x.id),used:0,n,last:day,owner:t.id,escrow:{wood:n,metal:.5*n,money:0}};}
    return null;}
  function close(t,j){const s=ensureStock(t);s.wood+=j.escrow.wood;s.metal+=j.escrow.metal;const n=moveCash(j.escrow,s,j.escrow.money);
    if(n)fiscalNote161(t,'货运站台退回未用工薪',n);delete t.cargoPlatformWork211;}
  function valid(t,j){if(!t.knowledge.includes('rail')||j.owner!==t.id||day-j.last>24||day-j.r.day>=RAIL_SCOPE210.age||!railPath210(t,j.r.path))return false;
    const nodes=ends(t,j.r);return !!nodes&&j.nodes.every(s=>nodes.some(x=>x.tile===s.tile&&x.site===s.site&&x.host===s.host))&&
      j.receipts.filter(id=>railRecent210(t).some(r=>r.id===id)).length>=2;}
  railManage210=function(t,j=null){
    let pending=t.cargoPlatformWork211;
    if(pending){if(!valid(t,pending))close(t,pending);else if(!j)return;}
    const result=originalRail(t,j);
    if(j||t.route12||t.cargoPlatformWork211)return result;
    const work=nextJob(t);if(!work)return result;const stock=ensureStock(t),wage=work.n*.8;
    const n=moveCash(stock,work.escrow,wage);if(n+1e-8<wage){moveCash(work.escrow,stock,n);return result;}
    stock.wood-=work.escrow.wood;stock.metal-=work.escrow.metal;fiscalNote161(t,'货运换装站台锁定工薪',-n);
    t.cargoPlatformWork211=work;return result;
  };
  routeWork12=function(p,choices){
    originalWork(p,choices);const t=tribeOf(p),j=t?.cargoPlatformWork211;if(!j||t.route12||!railWorker210(p,t))return;
    const q=j.nodes.find(s=>s.done<2),cell=q&&cells[q.tile];if(!cell||dist(p,cell)>20||!transportLocalReachable(p,cell,20))return;
    choices.push({name:'修建货运换装站台',score:12.5+p.kind-Math.min(3,dist(p,cell)*.12),reason:'两日以上实签货运已有端点，先花实际材料和工钱修建装卸站台，不把道路当成铁路。',perform:()=>{
      if(t.cargoPlatformWork211!==j||!valid(t,j)||!railWorker210(p,t)||q.done>=2)return false;
      if(tileKey(p.x,p.y)!==q.tile){moveToward(p,cell.x,cell.y,3,'walk');p.last='前往货运站台工地';return false;}
      const e=j.escrow;if(e.wood<1||e.metal<.5||e.money+1e-8<.8)return false;
      const paid=moveCash(e,p,.8);if(paid+1e-8<.8){moveCash(p,e,paid);return false;}
      recordCash(p,paid,'货运站台施工工资');e.wood--;e.metal-=.5;q.done++;j.used++;j.last=day;p.railShift210=day;
      (j.shifts??=[]).push({day,person:p.id,site:q.tile,wood:1,metal:.5,paid});
      if(q.done===2){(t.cargoPlatforms211??={})[q.tile]={...q,opened:day,receipts:j.receipts.slice(),shifts:j.shifts.filter(s=>s.site===q.tile)};cityRevision++;}
      if(j.used===j.n)close(t,j);return true;
    }});
  };
})();