'use strict';
// Persistent watershed and field model. The world state lives in economy.ecology;
// these functions depend on neither the renderer nor the social RNG.
const ECOLOGY_VERSION = 1;
const ECO_REACHES = 3;
const ECO_CANAL_BUILD = Object.freeze({kind:'canal',wood:6,money:6,labor:3});
const ECO_CANAL_MAINT = Object.freeze({kind:'maintenance',wood:3,money:3,labor:2});
function ecoRound(v){return Math.round(v*10000)/10000;}
function ecoClamp(x,lo,hi){return Math.min(hi,Math.max(lo,x));}
function ecoNum(x,d=0){return Number.isFinite(x)?x:d;}
function ecoHash(seed,salt){
 let n=(seed^Math.imul((salt|0)+1,0x9e3779b1))>>>0;
 n=(n^(n>>>16))>>>0;n=Math.imul(n,0x7feb352d)>>>0;
 n=(n^(n>>>15))>>>0;n=Math.imul(n,0x846ca68b)>>>0;
 return ((n^(n>>>16))>>>0)/4294967296;
}
function ecoBook(){
 return economy.ecology??={version:ECOLOGY_VERSION,lastDay:0,seed:Number($('seed').value)||0,plots:{},
  works:{},reaches:{},events:[],waterDays:0,dryDays:0,usedTotal:0,releasedTotal:0};
}
function ecologyWeather(seed,n,reach=0){
 const index=Math.max(0,n-1);
 const season=calendarSeason169(n);
 const climate=[.62,.45,.57,.31][season];
 // Correlation across a five-day spell, independent of NPC branch/RNG calls.
 const spell=ecoHash(seed,Math.floor(index/5)+11000);
 const daily=ecoHash(seed,index+22000);
 const local=ecoHash(seed,index*19+reach*101+33000);
 const year=ecoHash(seed,civilYear169(n)-1+44000);
 const rain=ecoClamp(climate+(year-.50)*.34+(spell-.50)*.65+(daily-.50)*.22+(local-.50)*.12,.02,1);
 return {season,rain,discharge:rain*(season===3?.64:1)};
}
function ecoSiteReach(site){
 const wx=waterways();
 let river=0;
 for(let i=1;i<wx.length;i++)if(Math.abs(site.x-wx[i])<Math.abs(site.x-wx[river]))river=i;
 const reach=ecoClamp(Math.floor(site.y*ECO_REACHES/Math.max(1,H)),0,ECO_REACHES-1);
 return {key:river+':'+reach,river,reach,distance:Math.abs(site.x-(wx[river]??W/2))};
}
function ecoPlot(h,site,create=true){
 if(!site||!h||h.id==null)return null;
 const e=ecoBook(),key=String(h.id),q=e.plots[key];
 if(q&&q.x===site.x&&q.y===site.y)return q;
 if(!create)return null;
 const terrain=cellAt(site.x,site.y)?.terrain;
 const capacity=({plain:1,wetland:.94,hill:.83,desert:.68})[terrain]??.90;
 return (e.plots[key]={id:h.id,x:site.x,y:site.y,capacity,soil:capacity,moisture:0.56,
  rain:0,delivery:0,demand:0,adequacy:1,cultivated:0,rested:0,owner:h.owner??null,town:null,lastHarvest:null});
}
function ecoEvent(type,t,detail){
 const e=ecoBook();e.events.push({day,type,town:t?.id??null,...detail});
 if(e.events.length>72)e.events.shift();
 const traces={
  canal:['启用引水权','工程已结算，下一日按本河段容量提水。'],
  maintenance:['完成水渠维护','修复后可用输水容量上升，不额外生成水。'],
  soil:['秋收消耗地力','本次种植与收获消耗田块储存的地力。'],
  fallow:['家户决定休耕','目前口粮够周转，暂不取用种粮，让低地力田块恢复。']
 };
 if(typeof worldTrace==='function'&&traces[type]){
  const [action,reason]=traces[type];
  const delta=Object.fromEntries(Object.entries(detail).filter(([key])=>['before','after','condition','soil','wood','money','labor','food'].includes(key)));
  worldTrace('生态',{subject:t?.name||(detail.field!=null?detail.field+' 号院':''),action,reason,delta,
   links:{town:t?.id??detail.town??undefined,house:detail.field,reach:detail.reach}});
 }

}
/* Canals are provincial public works. Capacity (claim) and usable capacity
   (claim * condition) are distinct. Grants are issued only after settlement by
   governance; this module never pays or grants resources to public officials. */
function ecologyIntake142(t,reach,plot=null){
 const [river,segment]=String(reach).split(':').map(Number),rx=waterways()[river];
 if(!Number.isInteger(rx)||!Number.isInteger(segment)||segment<0||segment>=ECO_REACHES)return null;
 const lower=Math.ceil(segment*H/ECO_REACHES),upper=Math.ceil((segment+1)*H/ECO_REACHES);
 const from=plot||t,banks=[];
 for(let y=lower;y<upper;y++){
  const channel=cellAt(rx,y);if(!channel||(channel.water!==true&&!channel.bridge&&!channel.ford))continue;
  for(const x of [rx-1,rx+1]){
   const c=cellAt(x,y);if(!c||c.water||c.building||Math.abs(from.x-x)>15)continue;
   const owner=cellTribe(c);
   if(owner&&owner.id!==t.id)continue;
   banks.push({x,y});
  }
 }
 return banks.map(c=>({x:c.x,y:c.y,score:Math.abs(from.x-c.x)+Math.abs(from.y-c.y)+(Math.sign(from.x-rx)!==Math.sign(c.x-rx)?8:0)}))
  .sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x)[0]||null;
}
function ecologyProjectValid142(t,j){
 if(j.ecoReach142==null)return true; // Do not invalidate legacy projects already underway.
 const [r,n]=String(j.ecoReach142).split(':').map(Number),rx=waterways()[r];
 const site=j.ecoIntake142,c=site&&cellAt(site.x,site.y),water=site&&cellAt(rx,site.y);
 const w=ecoBook().works[t.id],owner=c&&cellTribe(c);
 return Number.isInteger(rx)&&Number.isInteger(n)&&n>=0&&n<ECO_REACHES&&c&&!c.water&&!c.building&&
  Math.abs(site.x-rx)===1&&Math.floor(site.y*ECO_REACHES/H)===n&&(water?.water||water?.bridge||water?.ford)&&
  (!owner||owner.id===t.id)&&(j.kind==='maintenance'?w?.reach===j.ecoReach142:!w);
}
function ecologyProjectWork142(p,t,j){
 if(!ecologyProjectValid142(t,j))return false;
 const site=j.ecoIntake142,start=tileKey(p.x,p.y),goal=tileKey(site.x,site.y);
 if(start===goal)return true;
 if(routesDirty)networkChanged();
 if(travelPath(start,goal,0).length){moveToward(p,site.x,site.y,3,'walk');p.last='步行前往水渠取水口';}
 return false;
}
function ecologyGovernanceOffer(t){
 if(!t||day<32)return null;
 const e=ecoBook(),work=e.works[t.id];
 if(work){
  if(work.condition>.76||day-work.lastWork<25)return null;
  const intake=work.intake||ecologyIntake142(t,work.reach);
  return {...ECO_CANAL_MAINT,why:'水渠损耗后输水容量下降，需维护恢复',reach:work.reach,
   ...(intake?{ecoReach142:work.reach,ecoIntake142:{x:intake.x,y:intake.y}}:{})};
 }
 const fields=Object.values(e.plots).filter(p=>p.town===t.id&&p.cultivated>=8&&p.lastActive===day&&p.demand>0&&p.dryStreak>=3&&ecoSiteReach(p).distance<=15);
 const groups=new Map();
 for(const p of fields){
  const row=groups.get(p.reach)||{plots:[],severity:0};
  row.plots.push(p);row.severity+=p.demand*(1-p.adequacy);groups.set(p.reach,row);
 }
 for(const [reach,row] of [...groups].sort((a,b)=>b[1].severity-a[1].severity||a[0].localeCompare(b[0]))){
  const plot=row.plots.sort((a,b)=>b.dryStreak-a.dryStreak||a.x-b.x||a.y-b.y)[0],intake=ecologyIntake142(t,reach,plot);
  if(intake)return {...ECO_CANAL_BUILD,why:row.plots.length+' 块实耕田连续缺水，拟在河段 '+reach+' 取水',
   reach,ecoReach142:reach,ecoIntake142:{x:intake.x,y:intake.y}};
 }
 return null;
}
function ecologyIrrigationGrant(t,work){
 if(!t||!work||!ecologyProjectValid142(t,work))return false;
 const e=ecoBook(),original=e.works[t.id],loc=ecoSiteReach(t),reach=work.ecoReach142??original?.reach??loc.key;
 const cost=work.kind==='canal'?ECO_CANAL_BUILD:work.kind==='maintenance'?ECO_CANAL_MAINT:null;
 if(!cost||ecoNum(work.wood)<cost.wood||ecoNum(work.money)<cost.money||ecoNum(work.labor)<cost.labor)return false;
 if(work.kind==='canal'){
  if(original||work.ecoReach142==null&&loc.distance>15)return false;
  e.works[t.id]={condition:1,claim:3.2,reach,lastWork:day,constructed:day,...(work.ecoIntake142?{intake:work.ecoIntake142}:{})};
 }else{
  if(!original||original.condition>.76||day-original.lastWork<25)return false;
  original.condition=Math.min(1,original.condition+.48);original.lastWork=day;
  if(work.ecoIntake142)original.intake=work.ecoIntake142;
 }
 ecoEvent(work.kind,t,{reach,condition:ecoRound(e.works[t.id].condition),wood:work.wood,money:work.money,labor:work.labor});
 return true;
}
/* Each reach receives upstream discharge plus local runoff. A capped group
   claim is split pro-rata among nearby fields, and claims compete pro-rata
   within the same reach. Upstream allocations are absent from downstream inflow. */
function ecologyBeginDay(){
 const e=ecoBook();
 if(e.lastDay===day)return e;
 e.lastDay=day;
 const d=calendarDay(),bds=new Map(buildings.map(site=>[site.id,site]));
 const fields=new Map(),groups=householdGroups(),channelCount=waterways().length;
 const works=e.works;
 for(const w of Object.values(works))w.condition=ecoClamp(w.condition-.0022,.05,1);
 for(const [id,m] of groups){
  const h=homestead(id,m),home=bds.get(id);if(!home)continue;
  const site=typeof farmHydrologySite==='function'?farmHydrologySite(h,home):home;
  const p=ecoPlot(h,site),t=localCouncil(m),loc=ecoSiteReach(site);
  p.town=t?.id??null;p.owner=h.owner??null;p.reach=loc.key;
  p.lastActive=day;
  const rain=ecologyWeather(e.seed,day,loc.river*3+loc.reach).rain;
  const demand=farmGrowth170(h,d)? Math.max(.22, .14*h.crop*(typeof farmCropWaterFactor==='function'?farmCropWaterFactor(h):1)):0;
  const rainWater=rain*1.9;
  const stored=Math.min(p.moisture*.33,Math.max(0,demand-rainWater));
  const deficit=Math.max(0,demand-rainWater-stored);
  const record={p,h,loc,rain,demand,rainWater,stored,deficit,supply:0};
  if(!fields.has(loc.key))fields.set(loc.key,[]);
  fields.get(loc.key).push(record);
 }
 let first=0,withdrawn=0,exits=0,localTotal=0,dry=false;
 for(let river=0;river<channelCount;river++){
  let previous=0;
  for(let r=0;r<ECO_REACHES;r++){
   const key=river+':'+r,weather=ecologyWeather(e.seed,day,river*3+r);
   const head=r===0?1.5+weather.discharge*6:0;
   const local=weather.discharge*1.8;
   const inflow=head+previous+local;
   first+=head;localTotal+=local;
   const records=fields.get(key)||[];
   const claims=new Map();let capTotal=0;
   for(const a of records){
    const w=works[a.p.town];
    if(!w||a.deficit<=0||a.loc.distance>15||w.reach!==key)continue;
    const k=a.p.town;
    if(!claims.has(k))claims.set(k,{w,sum:0,rows:[]});
    const c=claims.get(k);c.sum+=a.deficit;c.rows.push(a);
   }
   let sumNominal=0;
   for(const [townId,c] of claims){
    c.nominal=Math.min(c.sum,c.w.claim*c.w.condition);
    c.cap=commonsWaterCap(townId,key,c.nominal);
    sumNominal+=c.nominal;capTotal+=c.cap;
   }
   // Hold back a small minimum streamflow; it can still reach all downriver reaches.
   const available=Math.max(0,inflow-.20);
   const factor=capTotal>0?Math.min(1,available/capTotal):0;
   let used=0;
   for(const c of claims.values())for(const a of c.rows){
    a.supply=c.cap*factor*a.deficit/c.sum;used+=a.supply;
   }
   const nominalFactor=sumNominal>0?Math.min(1,Math.max(0,inflow-.20-commonsCounterflow(key))/sumNominal):0;
   commonsNoteReach(key,used,sumNominal*nominalFactor,[...claims].map(([town,c])=>({town:Number(town),actual:c.cap*factor,baseline:c.nominal*nominalFactor})));
   previous=Math.max(0,inflow-used);withdrawn+=used;
   if(r===ECO_REACHES-1)exits+=previous;
   e.reaches[key]={id:key,river,reach:r,rain:weather.rain,head,inflow,local,used,outflow:previous};
   for(const a of records){
    const p=a.p;
    p.rain=a.rain;p.delivery=a.supply;p.demand=a.demand;
    p.adequacy=a.demand?ecoClamp((a.rainWater+a.stored+a.supply)/a.demand,0,1):1;
    p.moisture=ecoClamp(p.moisture-a.stored + Math.max(0,a.rainWater-a.demand)*.12 + a.supply*.04 - .045,0,1);
    if(a.demand){
     p.cultivated++;
     p.dryStreak=p.adequacy<.72?(p.dryStreak||0)+1:0;
     if(p.dryStreak>=3)dry=true;
    }else{
     p.soil=Math.min(p.capacity,p.soil+.00085);
     p.rested++;
     p.dryStreak=0;
    }
   }
  }
 }
 // Unoccupied existing houses do not lose their soil identity; they recover while fallow.
 for(const [id,p] of Object.entries(e.plots)){
  if(!bds.has(Number(id))&&!bds.has(id)){delete e.plots[id];continue;}
  if(p.lastActive!==day){p.soil=Math.min(p.capacity,p.soil+.00085);p.rested++;p.dryStreak=0;}
 }
 e.balance={head:first,local:localTotal,used:withdrawn,exits,error:first+localTotal-withdrawn-exits};
 e.waterDays++;e.usedTotal+=withdrawn;e.releasedTotal+=exits;if(dry)e.dryDays++;
 return e;
}
function ecologyFieldPressure(h,site,_t){
 const p=ecoPlot(h,site);
 if(!p||p.lastActive!==day||!p.demand)return 0;
 // Enough water avoids pressure; stable deficits build damage across the growing season.
 return (1-p.adequacy)*1.04;
}
function ecologyYieldFactor(h,site){
 const p=ecoPlot(h,site,false);
 return p ? ecoClamp(.35+.65*p.soil/Math.max(.01,p.capacity),.45,1) : 1;
}
function ecologyRecordHarvest(h,site,gross){
 const p=ecoPlot(h,site,false);
 if(!p||!h.crop)return;
 const before=p.soil;
 // Cropping removes fertility even in a poor year; taking more biomass costs more.
 p.soil=ecoClamp(p.soil-Math.min(.24,.008*h.crop+.0009*Math.max(0,gross)),p.capacity*.26,p.capacity);
 p.lastHarvest={day,gross,soilBefore:ecoRound(before),soilAfter:ecoRound(p.soil),cultivated:p.cultivated};
 p.cultivated=p.rested=0;
 if(before-p.soil>=.095)ecoEvent('soil',null,{field:h.id,owner:p.owner,town:p.town,reach:p.reach,before:ecoRound(before),after:ecoRound(p.soil)});
}
function ecologyMetrics(){
 const e=economy.ecology;
 if(!e)return {day:0,plots:0,soil:0,canals:0,deficient:0,upstream:0,outflow:0,withdrawn:0,rain:0,rows:[],events:[]};
 const p=Object.values(e.plots),r=Object.values(e.reaches),w=Object.values(e.works);
 return {day:e.lastDay,plots:p.length,soil:p.length?ecoRound(p.reduce((a,b)=>a+b.soil/b.capacity,0)/p.length):0,
  canals:w.length,deficient:p.filter(q=>q.lastActive===e.lastDay&&q.demand&&q.adequacy<.72).length,
  upstream:ecoRound(e.balance?.head||0),outflow:ecoRound(e.balance?.exits||0),
  withdrawn:ecoRound(e.balance?.used||0),rain:r.length?ecoRound(r.reduce((a,b)=>a+b.rain,0)/r.length):0,
  dryDays:e.dryDays,rows:r.map(q=>({river:q.river+1,reach:q.reach+1,inflow:ecoRound(q.inflow),used:ecoRound(q.used),outflow:ecoRound(q.outflow)})),
  events:e.events.slice(-8)};
}


// Families with a comfortable buffer can skip planting a badly exhausted plot.
// Their seeds stay stored; low-stock families cannot afford that recovery year.
function ecologySowTarget(h,site,m,_t,target){
 const p=ecoPlot(h,site,false);
 if(!p||target<=0||!m.length)return target;
 const year=civilYear169();
 if(p.planYear!==year){
  p.planYear=year;
  const food=Math.max(0,h.store||0)+m.reduce((s,x)=>s+Math.max(0,x.food||0),0);
  const claim=p.soil/Math.max(.01,p.capacity);
  p.fallowYear=claim<.62&&food>=m.length*14&&!h.crop?year:null;
  if(p.fallowYear)ecoEvent('fallow',_t,{field:h.id,year,soil:ecoRound(claim),food:ecoRound(food)});
 }
 return p.fallowYear===year?0:target;
}

