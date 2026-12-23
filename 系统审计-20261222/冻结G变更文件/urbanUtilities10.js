'use strict';
const V10_UTILITIES={
 well:{name:'净水站',wood:5,money:8,labor:4,radius:15,capacity:12,tech:'farming',color:'#69b9d6'},
 sewage:{name:'污水处理站',wood:8,money:11,labor:6,radius:18,capacity:14,tech:'sanitation',color:'#91a6be'},
 substation:{name:'配电站',wood:8,money:13,labor:6,radius:20,capacity:18,tech:'power',color:'#e3cb77'},
 waste:{name:'卫生站',wood:6,money:9,labor:5,radius:16,capacity:10,tech:'census',color:'#91cc88'},
 firehouse:{name:'消防站',wood:8,money:12,labor:6,radius:20,capacity:1,tech:'metal',color:'#e57e64'}
};
V10_UTILITIES.plant16_distribution={...V10_UTILITIES.substation,name:'小型配电站',capacity:9};
function distributionSite163(b){
 return b.type==='substation'||b.type==='plant16_distribution'&&!!plantState16(b)?.uses;
}
function v10UtilityBook(){
 return economy.utilities10??={sites:{},houses:{},fires:{},history:[],waterDelivered:0,wasteHandled:0,sewageHandled:0,powerDelivered:0,wages:0,materials:0,extinguished:0,fireDamage:0};
}
function v10UtilitySite(b){
 const type=V10_UTILITIES[b.type],state=v10UtilityBook();
 return state.sites[b.id]??={id:b.id,type:b.type,tank:0,used:0,day:-1,staff:null,shifts:0,wages:0,maint:0,condition:1};
}
function v10UtilityHome(id){
 return v10UtilityBook().houses[id]??={water:0,need:0,waste:0,sewage:0,power:0,powerNeed:0,served:0,lastWater:-1,land:0};
}
let v10UtilitySiteCache={key:null,rows:new Map()};
function v10UtilityProjectSite(t,kind){
 const cacheKey=archiveId+':'+day+':'+networkRevision;if(v10UtilitySiteCache.key!==cacheKey)v10UtilitySiteCache={key:cacheKey,rows:new Map()};
 const key=t.id+':'+kind;if(v10UtilitySiteCache.rows.has(key))return v10UtilitySiteCache.rows.get(key);
 const homes=buildings.filter(b=>b.type==='house'&&v9SiteTown(b)===t.id),center=homes.length?homes.reduce((a,b)=>({x:a.x+b.x/homes.length,y:a.y+b.y/homes.length}),{x:0,y:0}):t;
 const options=[];
 for(let y=Math.max(0,Math.floor(center.y-8));y<Math.min(H,center.y+8);y++)for(let x=Math.max(0,Math.floor(center.x-8));x<Math.min(W,center.x+8);x++){
  const point={type:kind,x,y};
  if(!urbanSiteLegal(t,point))continue;
  const footprint=urbanLandFootprint(kind,point);
  const distance=homes.reduce((n,b)=>n+dist(b,point),0)/Math.max(1,homes.length);
  const road=nearestRoad(point),accessRoad=road==null?12:dist(point,cells[road]);
  const penalty=footprint.reduce((n,c)=>n+c.foodCap*.09+c.woodCap*.03,0);
  const water=kind==='well'?Math.min(...waterways().map(r=>Math.abs(r-x)))*.18:0;
  options.push({type:kind,x,y,score:distance+accessRoad*1.5+penalty+water});
 }
 const chosen=options.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x)[0]||null;v10UtilitySiteCache.rows.set(key,chosen);return chosen;
}
function v10UtilityOffer(t){
 const members=livingMembers(t);
 if(members.length<12||day<20)return null;
 const local=buildings.filter(b=>v9SiteTown(b)===t.id),book=economy.utilities10;
 const homes=local.filter(b=>b.type==='house'),water=homes.reduce((n,h)=>n+(book?.houses[h.id]?.need||0),0);
 const waste=homes.reduce((n,h)=>n+(book?.houses[h.id]?.waste||0),0);
 const sewage=homes.reduce((n,h)=>n+(book?.houses[h.id]?.sewage||0),0);
 const requirements=[
  ['well',water>4||members.length>=18],
  ['waste',waste>=8||members.length>=24],
  ['sewage',sewage>=8||t.knowledge.includes('sanitation')&&members.length>=22],
  ['substation',t.knowledge.includes('power')&&((t.grid?.kwh||0)>0||siteActive16(state16(t),'turbine'))],
  ['firehouse',(t.urban||0)>=3]
 ];
 for(const [kind,need] of requirements){
  const def=V10_UTILITIES[kind];
  if(!need||!t.knowledge.includes(def.tech))continue;
  const count=local.filter(b=>kind==='substation'?distributionSite163(b):b.type===kind).length;
  const demand=kind==='well'?water:kind==='waste'?waste/3:kind==='sewage'?sewage/3:kind==='substation'?(t.grid?.demand||0):0;
  if(count>0&&demand<=count*def.capacity*1.5||count>=Math.max(1,Math.ceil(members.length/35)))continue;
  const site=v10UtilityProjectSite(t,kind);if(!site)continue;
  return {kind:'utility10',utility:site,wood:def.wood,money:def.money,labor:def.labor,
   why:def.name+'规划：当前 '+members.length+' 名居民，按覆盖距离、道路和土地机会成本选择 '+site.x+','+site.y};
 }
 return null;
}
function v10UtilityProjectValid(t,j){
 const q=j.utility,def=V10_UTILITIES[q?.type];
 return !!def&&t.knowledge.includes(def.tech)&&j.wood===def.wood&&j.money===def.money&&j.labor===def.labor&&urbanSiteLegal(t,q,j.id);
}
function v10UtilityProjectWork(p,t,j){
 if(!v10UtilityProjectValid(t,j))return false;
 const q=j.utility;
 if(tileKey(p.x,p.y)===tileKey(q.x,q.y))return true;
 moveToward(p,q.x,q.y,3,'walk');p.last='前往'+V10_UTILITIES[q.type].name+'工地';return false;
}
function v10UtilityProjectFinish(t,j){
 if(!v10UtilityProjectValid(t,j)||j.used!==j.labor||j.escrow.wood<j.wood||Math.abs(j.escrow.money)>1e-7||totalOf(Object.values(j.workers),n=>n)!==j.labor)return false;
 const q=j.utility,b=makeBuilding(q.type,q.x,q.y);
 if(!b)return false;
 b.stage=Math.max(1,Math.min(4,t.urban||1));b.utilityTown=t.id;
 const s=v10UtilitySite(b);s.tank=0;s.condition=1;
 networkChanged();worldTrace('市政',{subject:t.name,action:V10_UTILITIES[q.type].name+'验收',reason:'工日、预算和材料齐备，实际设施已建成，仍须有值班人员',links:{town:t.id,site:b.id,proposal:j.id}});
 return true;
}
let v10UtilityConnectionCache={};
function v10ConnectedUtility(site,home,radius){
 const tag=archiveId+':'+networkRevision+':'+(economy.roadNetwork10?.rev||0);
 if(v10UtilityConnectionCache.tag!==tag)v10UtilityConnectionCache={tag,rows:new Map()};
 const key=site.id+':'+home.id+':'+radius,row=v10UtilityConnectionCache.rows;
 if(row.has(key))return row.get(key);
 let length=Infinity;
 if(dist(site,home)<=radius){
  if(transportLocalReachable(site,home,4))length=dist(site,home);
  else{
   const route=streetFreightPlan(site,home);
   if(route&&route.score<=radius)length=route.score;
  }
 }
 row.set(key,length);return length;
}
function v10UtilityBegin(){
 const book=v10UtilityBook(),groups=householdGroups();
 for(const [id,m] of groups){
  const h=v10UtilityHome(id);
  h.need=m.length*.55;h.sewage=Math.max(0,(h.sewage||0)*.96+(h.water||0)*.78);h.water=0;h.served=0;h.powerNeed=m.length*.25;h.power=0;const home=buildings.find(b=>b.id===id),town=home&&tribes.find(t=>t.id===v9SiteTown(home));
  h.waste=Math.max(0,h.waste*((town?.urban||0)<2?.88:.96)+m.length*.22);
 }
 for(const b of buildings){
  const def=V10_UTILITIES[b.type];if(!def)continue;
  const s=v10UtilitySite(b);s.used=0;s.staff=null;
  if(distributionSite163(b))gridProvisions168(b,s);
  if(b.type==='well'){
   // A local source refills up to a finite storage capacity. Dry weather cuts recharge.
   const river=Math.min(...waterways().map(x=>Math.abs(x-b.x)));
   const recharge=(river<10?8:5)*(drought?.30:1);
   s.tank=Math.min(28,s.tank+recharge);
  }
 }
 // Small fires arise only in dense, developed settlements, with higher dry-weather risk.
 if(day%8===0){
  for(const t of activeTribes()){
   if((t.urban||0)<3)continue;
   const local=buildings.filter(b=>v9SiteTown(b)===t.id&&['house','workshop','market'].includes(b.type));
   if(local.length<6||random()>(drought?.22:.045))continue;
   const b=local[Math.floor(random()*local.length)];
   if(book.fires[b.id])continue;
   book.fires[b.id]={site:b.id,town:t.id,start:day,severity:2,lastDay:day,damaged:0};
   worldTrace('市政',{subject:t.name,action:'火情报警',reason:'密集建筑与干旱形成的火灾风险',links:{town:t.id,site:b.id}});
  }
 }
}
function v10UtilityShift(p,b,t){
 const book=v10UtilityBook(),s=v10UtilitySite(b),def=V10_UTILITIES[b.type];
 const local=['well','waste','sewage'].includes(b.type);
 if(local&&(book.closed182===day||p.utilityDuty182?.day===day))return;
 if(s.day===day)return;
 if(!commuteOnSite(p,b)){moveToward(p,b.x,b.y,3,'walk');p.last='前往'+def.name+'值班';return;}
 const treasury=ensureStock(t),pay=1.1;
 const sponsor=distributionSite163(b)&&treasury.money<pay?gridSponsor163(t,pay):null;
 if(!sponsor&&treasury.money<pay||s.maint>=6&&treasury.wood<1)return;
 if(s.maint>=6){treasury.wood--;s.maint=0;book.materials++;}
 const n=gridPayroll163(t,p,pay,sponsor);if(!sponsor)fiscalNote161(t,'市政值班',-n);recordCash(p,n,def.name+'班薪');finance(p).paid+=n;finance(p).earned+=n;
 s.day=day;s.staff=p.id;s.operator182=p.id;s.shifts++;s.maint++;s.wages+=n;book.wages+=n;p.last=def.name+'实际到岗';
 if(local)p.utilityDuty182={day,site:b.id};
}
function v10FireDuty(p,b,station,t){
 const f=v10UtilityBook().fires[b.id],s=v10UtilitySite(station),treasury=ensureStock(t);
 if(!f||s.day===day||treasury.money<1.8||treasury.wood<1)return;
 if(!commuteOnSite(p,b)){moveToward(p,b.x,b.y,3,'walk');p.last='前往火情现场';return;}
 // Response uses a finite supply from a working local well or a real wood-funded bucket cache.
 const wells=buildings.filter(x=>x.type==='well'&&v9SiteTown(x)===t.id&&v10ConnectedUtility(x,b,20)<Infinity);
 const well=wells.map(v10UtilitySite).find(x=>x.tank>=2);
 if(well)well.tank-=2;
 else if(treasury.wood<2)return;
 treasury.wood--;if(!well)treasury.wood--;
 const pay=moveCash(treasury,p,1.8);recordCash(p,pay,'消防出勤');finance(p).paid+=pay;finance(p).earned+=pay;
 s.day=day;s.staff=p.id;s.shifts++;s.wages+=pay;v10UtilityBook().wages+=pay;
 f.severity=Math.max(0,f.severity-3);p.last='现场灭火，消耗实际运营储备';
 if(f.severity===0){delete v10UtilityBook().fires[b.id];v10UtilityBook().extinguished++;worldTrace('市政',{subject:t.name,action:'扑灭火情',reason:'消防员实际到场并使用储备',links:{town:t.id,site:b.id,person:p.id}});}
}

const GRID_SHIFT_PAY165=1.1;
let gridDutyMemo165={key:null,towns:new Map()};
function gridDutyReady165(p){
 return p?.alive&&p.age>=30&&!p.hunger&&p.food>=Math.max(.65,foodNeed(p))&&p.energy>=.25&&p.health>=55&&!campaignAssignment(p);
}
function gridProvisions168(b,s){
 const t=activeTribes().find(x=>x.id===v9SiteTown(b));
 let order=s.foodOrder168;
 if(order&&order.town!==t?.id){
  stranded12('food',order.n,order.path[order.voyage?.leg||0],order.town,'配电站移交，值班粮在原运输路段待领');
  delete s.foodOrder168;order=null;
 }
 if(!t?.knowledge.includes('power'))return;
 if(order){
  if(!shipProgress(order,'walk'))return;
  s.stockFood168=(s.stockFood168||0)+order.n;s.foodDelivered168=(s.foodDelivered168||0)+order.n;
  worldTrace('运输',{subject:t.name,action:'配电站值班粮到货',reason:'配电站收货后才能领用',delta:{food:order.n},links:{site:b.id,town:t.id,order:order.id}});
  delete s.foodOrder168;
 }
 if((s.stockFood168||0)>=1.6||(s.foodSearch168??-4)>day-3)return;
 const stock=ensureStock(t);
 if(stock.food>=publicProvision153(t).keep+2)return;
 s.foodSearch168=day;
 const sponsor=gridSponsor163(t,1.1);
 if(!sponsor)return;
 const sellers=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='food'&&f.stock>=9&&dist(f,b)<=24)
  .sort((a,z)=>dist(a,b)-dist(z,b)||a.id-z.id);
 for(const f of sellers){
  const route=retailRoute(f,b);
  if(!route.length||route.length>32||!route.slice(1).every((k,i)=>shipCanStep(route[i],k,'walk',route[0],route.at(-1))))continue;
  const n=Math.min(4,Math.floor(f.stock-5)),price=f===sponsor?0:n*quote(t,'food');
  if(sponsor.money-price<Math.max(24,10*sponsor.wage))continue;
  const paid=price>0?moveCash(sponsor,f,price):0;
  if(paid){f.sales+=paid;sponsor.cost+=paid;trades++;}
  f.stock-=n;
  s.foodOrder168={id:'grid-food:'+b.id+':'+day,town:t.id,n,path:route,depart:day,eta:day+Math.max(1,Math.ceil((route.length-1)/7))};
  s.foodOrdered168=(s.foodOrdered168||0)+n;
  worldTrace('运输',{subject:f.name,action:'配电站值班粮发货',reason:'企业从真实库存发货，沿可达路线配送',delta:{food:n,cash:paid},links:{site:b.id,town:t.id,order:s.foodOrder168.id}});
  return;
 }
}
function gridDutyRation167(t,p,b,s,apply=false){
 if(!commuteOnSite(p,b)||s.rationDay167===day)return 0;
 const stock=ensureStock(t),floor=publicProvision153(t).keep;
 const station=Math.max(0,s.stockFood168||0);
 const n=Math.min(.8,Math.max(0,foodNeed(p)*2-p.food),station+Math.max(0,stock.food-floor));
 if(!apply||n<.15)return n>=.15?n:0;
 const own=Math.min(station,n),publicGrain=n-own;s.stockFood168=station-own;
 stock.food-=publicGrain;p.food+=n;s.rationDay167=day;s.rations167=(s.rations167||0)+n;
 if(publicGrain)fiscalGrain161(t,'配电站到岗口粮',-publicGrain);
 worldTrace('municipal',{subject:p.name,action:'配电值班员到站领口粮',reason:'只使用公仓保底外的余粮',delta:{food:n},links:{town:t.id,site:b.id,person:p.id}});
 return n;
}
function gridDutyEligible167(p,t,b,s){
 if(gridDutyReady165(p))return true;
 return p?.alive&&p.age>=30&&!p.hunger&&p.energy>=.25&&p.health>=55&&!campaignAssignment(p)&&
  p.food+gridDutyRation167(t,p,b,s)>=Math.max(.65,foodNeed(p));
}
function gridDutyPaid165(t,s){
 const treasury=ensureStock(t);
 return !(s.maint>=6&&treasury.wood<1)&&(treasury.money>=GRID_SHIFT_PAY165||!!gridSponsor163(t,GRID_SHIFT_PAY165));
}
function gridDutyPath165(p,b,t){
 if(commuteOnSite(p,b))return 0;
 if(dist(p,b)>12)return Infinity;
 const a=tileKey(p.x,p.y),z=tileKey(b.x,b.y);
 const level=t.knowledge.includes('machinery')||t.knowledge.includes('craft')?1:0;
 const path=travelPath(a,z,level);
 return path.length>1?path.length-1:Infinity;
}
function gridDutyRoster165(t){
 const key=archiveId+':'+day;
 if(gridDutyMemo165.key!==key||gridDutyMemo165.world!==economy)gridDutyMemo165={key,world:economy,towns:new Map()};
 if(gridDutyMemo165.towns.has(t.id))return gridDutyMemo165.towns.get(t.id);
 const out=new Map();gridDutyMemo165.towns.set(t.id,out);
 if(!t.knowledge.includes('power'))return out;
 const stations=buildings.filter(b=>distributionSite163(b)&&v9SiteTown(b)===t.id).sort((a,b)=>a.id-b.id);
 if(!stations.length)return out;
 const members=livingMembers(t),reserved=new Set();
 for(const b of stations){
  const s=v10UtilitySite(b);
  if(s.day===day){if(s.staff!=null)reserved.add(s.staff);continue;}
  let d=s.duty165,p=d&&registry.get(d.resident);
  if(p&&(!p.alive||p.tribeId!==t.id||p.health<55||campaignAssignment(p)||reserved.has(p.id)||day-(d.lastProgress??d.assigned)>3)){delete s.duty165;p=null;}
  if(p&&day-(d.lastWorked??-50)>1&&!Number.isFinite(gridDutyPath165(p,b,t))){delete s.duty165;p=null;s.dutyStatus165='route';}
  if(!p&&gridDutyPaid165(t,s)){
   const nearby=members.filter(p=>!reserved.has(p.id)&&p.id!==t.modern16?.coalDuty165?.resident&&gridDutyEligible167(p,t,b,s)&&dist(p,b)<=12)
    .sort((a,c)=>dist(a,b)-dist(c,b)||Number(!!a.finance?.job)-Number(!!c.finance?.job)||a.id-c.id).slice(0,10)
    .map(p=>({p,steps:gridDutyPath165(p,b,t)})).filter(x=>Number.isFinite(x.steps))
    .sort((a,c)=>a.steps-c.steps||Number(!!a.p.finance?.job)-Number(!!c.p.finance?.job)||a.p.id-c.p.id);
   p=nearby[0]?.p;
   if(p){d=s.duty165={resident:p.id,assigned:day,lastProgress:day};s.dutyStatus165='assigned';}
   else s.dutyStatus165='noCandidate';
  }else if(!p)s.dutyStatus165='unfunded';
  if(p){
   reserved.add(p.id);out.set(p.id,b);
   s.cover165=null;
   if((!gridDutyEligible167(p,t,b,s)||!commuteOnSite(p,b))&&gridDutyPaid165(t,s)){
    const relief=members.filter(x=>!reserved.has(x.id)&&x.id!==t.modern16?.coalDuty165?.resident&&
      gridDutyEligible167(x,t,b,s)&&dist(x,b)<=3).map(q=>({q,steps:gridDutyPath165(q,b,t)}))
      .filter(x=>x.steps<=3).sort((a,c)=>a.steps-c.steps||c.q.energy-a.q.energy||c.q.food-a.q.food||a.q.id-c.q.id)[0]?.q;
    if(relief){s.cover165={day,resident:relief.id};reserved.add(relief.id);out.set(relief.id,b);}
   }
  }
 }
 return out;
}
function gridDutyChoice165(p,t,choices){
 const b=gridDutyRoster165(t).get(p.id);if(!b)return;
 const s=v10UtilitySite(b),d=s.duty165;
 const relief=s.cover165?.day===day&&s.cover165.resident===p.id;
 if(!d||(!relief&&d.resident!==p.id)||s.day===day)return;
 if(!gridDutyEligible167(p,t,b,s)){s.dutyStatus165='rest';return;}
 if(!gridDutyPaid165(t,s)){s.dutyStatus165='unfunded';return;}
 choices.push({name:'配电值班',score:16,reason:'配电站已排班，到岗后验收',perform:()=>{
  if(s.day===day||(!relief&&s.duty165?.resident!==p.id))return;
  if(!commuteOnSite(p,b)){
   const x=p.x,y=p.y;
   commute12(p,{...b,id:'grid:'+b.id,name:'配电站',tribe:t.id,wage:GRID_SHIFT_PAY165});
   if(p.x!==x||p.y!==y)d.lastProgress=day;
   s.dutyStatus165='enRoute';
   if(!commuteOnSite(p,b)){p.last='前往小型配电站值班';return;}
  }
  if(!gridDutyPaid165(t,s)||p.health<55||p.energy<.16||p.hunger||p.food+gridDutyRation167(t,p,b,s)<Math.max(.65,foodNeed(p)))return;
  gridDutyRation167(t,p,b,s,true);
  v10UtilityShift(p,b,t);
  if(s.day===day&&s.staff===p.id){if(!relief){d.lastProgress=day;d.lastWorked=day;}else s.reliefShifts167=(s.reliefShifts167||0)+1;s.dutyStatus165=relief?'reliefWorked':'worked';}
  else s.dutyStatus165='unfunded';
 }});
}

let utilityRoster182=null;
function utilityDutyOffers182(t,local){
 if(utilityRoster182?.world!==economy||utilityRoster182.day!==day)utilityRoster182={world:economy,day,towns:new Map()};
 if(utilityRoster182.towns.has(t.id))return utilityRoster182.towns.get(t.id);
 const offers=new Map(),reserved=new Set(),stock=ensureStock(t);
 const workers=livingMembers(t).filter(p=>gridDutyReady165(p)&&p.food>=2&&!p.transit10&&!lineageInTransit(p));
 for(const b of local){
  if(!['well','waste','sewage'].includes(b.type))continue;
  const s=v10UtilitySite(b);
  if(s.day===day||s.maint>=6&&stock.wood<1||b.type==='well'&&s.tank<=0)continue;
  const pool=workers.filter(p=>!reserved.has(p.id)&&dist(p,b)<=12&&
    (p.role===0||p.role===1||p.kind>.52||!p.finance?.job))
   .sort((a,c)=>Number(c.id===s.operator182)-Number(a.id===s.operator182)||dist(a,b)-dist(c,b)||a.id-c.id)
   .slice(0,8).map(p=>({p,steps:gridDutyPath165(p,b,t)})).filter(x=>Number.isFinite(x.steps));
  const lead=pool.find(({p})=>p.id===s.operator182)||pool.sort((a,c)=>a.steps-c.steps||a.p.id-c.p.id)[0];
  if(!lead)continue;
  reserved.add(lead.p.id);offers.set(lead.p.id,b);
 }
 utilityRoster182.towns.set(t.id,offers);return offers;
}
function v10UtilityChoices(p,choices){
 const t=tribeOf(p);
 if(t&&p.age>=30)gridDutyChoice165(p,t,choices);
 if(!t||p.age<30||p.hunger||p.food<2||p.energy<.25||p.health<55||campaignAssignment(p))return;
 const local=buildings.filter(b=>V10_UTILITIES[b.type]&&v9SiteTown(b)===t.id);
 if(!local.length)return;
 if(ensureStock(t).money<1.1)return;
 const fire=Object.values(economy.utilities10?.fires||{}).find(e=>e.town===t.id),station=local.find(b=>b.type==='firehouse');
 const site=fire&&buildings.find(b=>b.id===fire.site);
 if(site&&station&&v10UtilitySite(station).day!==day&&dist(p,site)<=18&&ensureStock(t).money>=1.8&&ensureStock(t).wood>=1)
  choices.push({name:'消防出勤',score:10.5+p.kind,reason:'实际火情，现场服务并消耗储备',perform:()=>v10FireDuty(p,site,station,t)});
 const b=utilityDutyOffers182(t,local).get(p.id),s=b&&v10UtilitySite(b);
 if(b&&s.day!==day&&(s.maint<6||ensureStock(t).wood>=1)){
  choices.push({name:'市政服务',score:8.1+p.kind*.5-(p.finance?.job?.7:0)+(b.type==='well'&&t.modern16?.metro17?.month.water<.5?2:0),reason:'承接可到岗且有预算的市政班次',perform:()=>v10UtilityShift(p,b,t)});
 }
}
// Observe the original metered tariff and protections, with no new taxes/charges.
// Existing accounts still pay only after delivery, at most once per household/day.
function settleDeliveredWater210(t,h,m){
 if(!t||!h||!(h.water>0)||h.billed17===day||(t.urban||0)<2||!t.knowledge.includes('trade'))return 0;
 h.billed17=day;
 const fee=Math.min(.6,h.water*.10);
 const payer=m.filter(p=>p.age>=30&&!p.loan&&!p.hunger&&p.food>=3&&p.money>=6+fee)
  .sort((a,b)=>b.money-a.money)[0];
 const paid=payer?moveCash(payer,ensureStock(t),fee):0;
 if(paid){recordCash(payer,-paid,'按实际供水量缴费');fiscalNote161(t,'居民供水实收',paid);metric16(t,'waterFees17',paid);}
 const open=t.fiscal161?.open;
 if(open?.day===day){
  const w=open.meteredWater210??={homes:0,nominal:0,paid:0};
  w.homes++;w.nominal+=fee;w.paid+=paid;
 }
 return paid;
}
function v10UtilityClose(){
 const book=v10UtilityBook();
 if(book.closed182===day)return;
 book.closed182=day;
 const groups=householdGroups();
 for(const b of buildings){
  const def=V10_UTILITIES[b.type];if(!def||b.type==='firehouse'||b.type==='substation'||b.type==='plant16_distribution')continue;
  const s=v10UtilitySite(b),staff=registry.get(s.staff),t=v9SiteTown(b);
  if(s.day!==day||!staff?.alive||!commuteOnSite(staff,b))continue;
  const candidates=[...groups].map(([id,m])=>({home:buildings.find(h=>h.id===id),m,h:v10UtilityHome(id)}))
   .filter(o=>o.home&&v9SiteTown(o.home)===t).map(o=>({...o,d:v10ConnectedUtility(b,o.home,def.radius)}))
   .filter(o=>Number.isFinite(o.d)).sort((a,c)=>a.d-c.d||a.home.id-c.home.id);
  let remaining=def.capacity;
  if(b.type==='well')remaining=Math.min(remaining,s.tank);
  for(const {h} of candidates){
   if(remaining<=0)break;
   if(b.type==='well'){
    const n=Math.min(remaining,Math.max(0,h.need-h.water));h.water+=n;s.tank-=n;remaining-=n;s.used+=n;book.waterDelivered+=n;if(n)h.lastWater=day;
   }else if(b.type==='sewage'){
    const n=Math.min(h.sewage||0,remaining);h.sewage-=n;remaining-=n;s.used+=n;book.sewageHandled=(book.sewageHandled||0)+n;
   }else{
    const n=Math.min(h.waste,remaining);h.waste-=n;h.served+=n;remaining-=n;s.used+=n;book.wasteHandled+=n;
   }
  }
 }
 for(const [id,m] of groups){
  const home=buildings.find(b=>b.id===id),t=home&&tribes.find(t=>t.id===v9SiteTown(home)),h=v10UtilityHome(id);
  if(!t||(t.urban||0)<2)continue;
  // Pre-urban households can still fetch water naturally. Dense towns require
  // service capacity to avoid persistent pollution and disease exposure.
  const pressure=Math.min(.9,(h.waste+(h.sewage||0)*.65)/Math.max(12,m.length*8));
  const deficit=h.need?1-Math.min(1,h.water/h.need):0;
  h.pollution=pressure;h.access=h.need?Math.min(1,h.water/h.need):0;
   settleDeliveredWater210(t,h,m);
  for(const p of m){
   if(deficit>.75&&pressure>.4){p.health=Math.max(1,p.health-(deficit+pressure)*.25);p.energy=Math.max(0,p.energy-.025);}
   else if(h.water>=h.need*.7)p.health=Math.min(100,p.health+.12);
  }
 }
 for(const f of Object.values(book.fires)){
  const b=buildings.find(b=>b.id===f.site);
  if(!b){delete book.fires[f.site];continue;}
  if(f.lastDay===day)continue;
  f.lastDay=day;f.severity=Math.min(8,f.severity+.75);
  for(const p of people.filter(p=>commuteOnSite(p,b)))p.health=Math.max(1,p.health-f.severity*.5);
  if(f.severity>=6){
   f.damaged++;book.fireDamage++;
   const s=book.houses[b.id];if(s)s.waste+=2;
   const h=lifeBook().houses[b.id];if(h){const n=Math.min(h.store,Math.ceil(f.severity));h.store-=n;book.burnedGrain=(book.burnedGrain||0)+n;}
   if(f.damaged>=3){delete book.fires[f.site];worldTrace('市政',{subject:'建筑 #'+b.id,action:'火情自行衰竭',reason:'现场连续受损，未将自然熄灭计作消防服务',links:{site:b.id}});}
  }
 }
}
function v10UtilitySummary(t=null){
 const book=economy.utilities10,local=new Set(buildings.filter(b=>!t||v9SiteTown(b)===t.id).map(b=>b.id));
 const homes=Object.entries(book?.houses||{}).filter(([id])=>!t||local.has(+id));
 const rows=Object.values(book?.sites||{}).filter(s=>local.has(s.id));
 return {water:totalOf(homes,([,h])=>h.water),need:totalOf(homes,([,h])=>h.need),waste:totalOf(homes,([,h])=>h.waste),sewage:totalOf(homes,([,h])=>h.sewage||0),power:totalOf(homes,([,h])=>h.power||0),powerNeed:totalOf(homes,([,h])=>h.powerNeed||0),
  wells:rows.filter(s=>s.type==='well').length,stations:rows.filter(s=>s.type==='waste').length,firehouses:rows.filter(s=>s.type==='firehouse').length,sewageStations:rows.filter(s=>s.type==='sewage').length,substations:rows.filter(s=>['substation','plant16_distribution'].includes(s.type)).length,
  staffed:rows.filter(s=>s.day===day).length,fires:Object.values(book?.fires||{}).filter(f=>!t||f.town===t.id).length};
}
function v10CityPriority(t,offers){
 const by=Object.fromEntries(offers.filter(Boolean).map(o=>[o.kind,o]));
 if(v9Policy(t)==='traffic')return by.repair10||by.corridor10||by.signal10||by.roadWiden||by.rule10||by.transit10||by.roadLink;
 if(v9Policy(t)==='education'||v9Policy(t)==='housing')return by.utility10||by.urbanHome;
 const stock=ensureStock(t);const affordable=o=>o&&stock.wood>=(o.wood||0)&&stock.money>=(o.money||0)&&stock.food>=(o.food||0);
 const u=v10UtilitySummary(t),demand=u.need>0&&u.water<u.need*.4||u.waste>10||u.sewage>10;
 if(affordable(by.repair10))return by.repair10;
 if(demand&&affordable(by.utility10))return by.utility10;
 if(affordable(by.transit10)&&day%2===t.id%2)return by.transit10;
 if(affordable(by.corridor10))return by.corridor10;
 return null;
}
function v10ProjectSupport(p,t,j){
 const base=p.kind*.35+p.trust*.3;
 if(j.kind==='utility10')return base+(p.home?.19:.04)+(p.health<80?.14:0);
 if(j.kind==='repair10'&&j.clearance!=null)return base+.32+Math.min(.19,(economy.roadNetwork10?.obstructions?.[roadWorksKey(j.a,j.b)]?.waitDays||0)*.025)+(p.finance?.job?.12:0);
 if(j.kind==='transit10')return base+.10+Math.min(.23,(j.line?.people||0)*.07)+(p.finance?.job?.18:0)+(p.commuteExposure?.blockedStreak?.12:0);
 return base+(p.finance?.job?.17:0)+(p.commuteExposure?.blockedStreak?.19:0)+.08;
}
function settleGridBenefits17(t,homes){
 const g=t.grid;
 if(g.benefitsDay===day)return;
 g.benefitsDay=day;
 t.construction+=g.deliveryRatio;
 for(const {h,m} of homes){
  if(!(h.powerNeed>0&&h.power>0))continue;
  const coverage=Math.min(1,h.power/h.powerNeed);
  for(const p of m)p.mood=clamp(p.mood+.025*coverage,0,1);
 }
}
function v10AllocatePower(){
 balanceGrid16();
 const book=v10UtilityBook();
 for(const f of economy.firms)f.powerDelivered10=0;
 for(const t of activeTribes()){
  if(!t.grid||!t.knowledge.includes('power'))continue;
  let energy=Math.max(0,t.grid.kwh||0),delivered=0;
  const plants=buildings.filter(b=>v9SiteTown(b)===t.id&&(b.type==='waterwheel'||b.facility16&&['wind','turbine','reactor','solar'].includes(b.facility16.key)&&plantState16(b)?.last===day));
  const stations=buildings.filter(b=>distributionSite163(b)&&v9SiteTown(b)===t.id);
  const homeGroups=householdGroups(),homes=[...homeGroups].map(([id,m])=>({b:buildings.find(b=>b.id===id),m,h:v10UtilityHome(id)})).filter(o=>o.b&&v9SiteTown(o.b)===t.id);
  const factories=economy.firms.filter(f=>f.tribe===t.id).map(f=>({f,b:buildings.find(b=>b.id===cellAt(f.x,f.y)?.building)})).filter(o=>o.b);
  const spareStations=[];
  // Reserve one feasible industrial shift only when a connected plant needs it.
  const productionLoads=recipes16.filter(([key,input,out,kw,water,,cap])=>
   kw>0&&siteActive16(state16(t),key)&&state16(t).water>=water&&
   Object.keys(out).some(k=>amount16(t,k)<cap)&&enough16(t,input));
  let shiftBooked=false;
  for(const station of stations){
   const s=v10UtilitySite(station),staff=registry.get(s.staff);
   if(!staff?.alive||s.day!==day||!(typeof infraGridOnSite212==="function"?infraGridOnSite212(staff,station,s):commuteOnSite(staff,station))||!plants.some(b=>v10ConnectedUtility(station,b,22)<Infinity))continue;
   let budget=Math.min(V10_UTILITIES[station.type].capacity,energy);
   const reserve=shiftBooked?0:Math.min(budget*.2,Math.max(0,...productionLoads.map(([key,,,kw])=>{
    const plant=buildings.find(b=>b.id===t.modern16.sites[key].id);
    return plant&&Number.isFinite(v10ConnectedUtility(station,plant,22))?kw:0;
   })));
   if(reserve)shiftBooked=true;
   budget-=reserve;energy-=reserve;
   const consumers=homes.map(o=>({...o,type:'home',distance:v10ConnectedUtility(station,o.b,20)}))
    .concat(factories.map(o=>({...o,type:'firm',distance:v10ConnectedUtility(station,o.b,20)})))
    .filter(o=>Number.isFinite(o.distance)).sort((a,b)=>a.distance-b.distance);
   for(const o of consumers){
    if(budget<=0)break;
    const need=o.type==='home'?Math.max(0,o.h.powerNeed-o.h.power):Math.max(0,2-(o.f.powerDelivered10||0));
    const n=Math.min(need,budget);budget-=n;energy-=n;delivered+=n;s.used+=n;
    if(o.type==='home')o.h.power+=n;else o.f.powerDelivered10+=n;
   }
   if(budget+reserve>0)spareStations.push({station,s,budget,reserve});
  }
  // Original consumers have completed allocation at every station. Farm
  // charging may consume only the residual station AND town generation.
  const farmPowered=typeof farmIndustrialGate22==='function'&&farmIndustrialGate22(t);
  if(farmPowered)t.farmPowerSpare22={day,kwh:Math.min(energy,totalOf(spareStations,a=>a.budget)),stations:spareStations.filter(a=>a.budget>=FARM_POWER_COST22).map(a=>a.station.id)};
  if(farmPowered&&energy>0&&spareStations.length&&t.farmPowerDistributionDay22!==day){
   t.farmPowerDistributionDay22=day;let farmCharged=0;
   for(const entry of spareStations){
    const {station,s,budget}=entry;
    let spare=budget;
    for(const o of homes){
     if(energy<=0||spare<=0)break;
     const h=economy.valley?.houses?.[o.b.id];
     if(!h?.land?.farmRig22||!Number.isFinite(v10ConnectedUtility(station,o.b,20)))continue;
     const n=farmCharge22(h,t,Math.min(spare,energy));
     energy-=n;spare-=n;entry.budget=spare;farmCharged+=n;s.used+=n;
    }
   }
   t.grid.farmCharged22=farmCharged;
  }
  energy-=powerCivic16(t,spareStations,energy);
  for(const row of spareStations){row.budget+=row.reserve;energy+=row.reserve;}
  residual16(t,energy,spareStations);
  districtFeed16(t,spareStations.map(o=>o.station));
  t.grid.deliveryRatio=t.grid.demand?Math.min(1,delivered/t.grid.demand):0;
  t.grid.delivered=delivered;book.powerDelivered=(book.powerDelivered||0)+delivered;
  settleGridBenefits17(t,homes);
 }
}
function v10PowerForFirm(f){
 const t=tribeOf(registry.get(f.owner))||tribes.find(t=>t.id===f.tribe);
 if(!t?.knowledge.includes('power'))return 0;
 return Math.min(1,(f.powerDelivered10||0)/2);
}
function v10BuildingPower(b,t){
 if(localPower16(b,t))return true;
 if(!t?.knowledge.includes('power'))return false;
 const h=economy.utilities10?.houses[b.id];
 if(h?.powerNeed)return h.power>=h.powerNeed*.5;
 return economy.firms.some(f=>f.tribe===t.id&&cellAt(f.x,f.y)?.building===b.id&&f.powerDelivered10>=1);
}
