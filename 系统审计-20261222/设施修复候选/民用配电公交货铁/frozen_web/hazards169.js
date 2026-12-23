'use strict';
// Local deterministic hazards. This layer does not mutate road geometry,
// inventories, social RNG, or global weather. Only affected farms are logged.
function hazardsSummary169(){
 const b=economy.hazards169;
 return {day:b?.day??null,last:b?.rows?.[0]??null,events:(b?.rows||[]).slice(0,12)};
}
function hazardWeather169(seed,k){
 const w=Array.from({length:3},(_,i)=>ecologyWeather(seed,day-i,k).rain);
 return {now:w[0],avg:(w[0]+w[1]+w[2])/3};
}
function hazardHill169(c){
 if(!c||c.terrain!=='hill')return false;
 const h=groundHeight(c.x,c.y);
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const n=cellAt(c.x+dx,c.y+dy);
  if(n&&!n.water&&Math.abs(h-groundHeight(n.x,n.y))>=.07)return true;
 }
 return false;
}
function hazardsDay169(){
 const e=ecoBook(),s=economy.hazards169??={day:-1,seq:0,rows:[],cool:{}};
 if(s.day>=day)return null;
 s.day=day;
 for(const k of Object.keys(s.cool))if(s.cool[k]<day-40)delete s.cool[k];
 if(day<4||calendarDay()>calendarEnd169(60))return null;
 const wet=new Map(),rows=[];
 for(const home of buildings){
  if(home.type!=='house')continue;
  const h=economy.valley?.houses?.[home.id];
  if(!(h?.crop>0))continue;
  const p=farmHydrologySite(h,home),c=cellAt(p.x,p.y);
  if(!c||c.water||!['hill','plain','wetland'].includes(c.terrain))continue;
  const loc=ecoSiteReach(p),k=loc.key;
  if(!wet.has(k))wet.set(k,hazardWeather169(e.seed,loc.river*3+loc.reach));
  const w=wet.get(k);
  const type=c.terrain!=='hill'&&loc.distance<=(c.terrain==='wetland'?5:2)&&w.now>=.82&&w.avg>=.73?'flood':
    w.now>=.86&&w.avg>=.77&&hazardHill169(c)?'quake':null;
  if(!type||(s.cool[type+':'+k]||0)>=day)continue;
  rows.push({h,c,k,w,type});
 }
 if(!rows.length)return null;
 rows.sort((a,b)=>b.w.avg-a.w.avg||b.w.now-a.w.now||a.c.y-b.c.y||a.c.x-b.c.x||a.h.id-b.h.id);
 const first=rows[0],affected=[],damage=first.type==='flood'?6:8;
 let soilLoss=0,stress=0;
 for(const r of rows.filter(r=>r.k===first.k&&r.type===first.type&&Math.abs(r.c.x-first.c.x)+Math.abs(r.c.y-first.c.y)<=3).slice(0,4)){
  const current=Number.isFinite(r.h.stress)?r.h.stress:0,added=Math.min(damage,Math.max(0,54-current));
  if(!(added>0))continue;
  r.h.stress=current+added;stress+=added;affected.push(r.h.id);
  if(first.type==='quake'){
   const plot=e.plots[r.h.id];
   if(plot?.x===r.c.x&&plot.y===r.c.y&&Number.isFinite(plot.soil)){
    const loss=Math.min(.035,Math.max(0,plot.soil-plot.capacity*.26));plot.soil-=loss;soilLoss+=loss;
   }
  }
 }
 if(!affected.length)return null;
 const type=first.type,label=type==='flood'?'河岸局地漫溢':'连续强降水后局地山崩';
 const event={id:++s.seq,day,type,x:first.c.x,y:first.c.y,reach:first.k,fields:affected,stress,soilLoss,label,
  rain:first.w.now,threeDayRain:first.w.avg};
 s.cool[type+':'+first.k]=day+(type==='flood'?23:36);
 s.rows.unshift(event);if(s.rows.length>32)s.rows.length=32;
 worldTrace('自然灾害',{subject:label,action:'实际田块受损',reason:affected.length+' 块邻近田地受影响，未改变道路拓扑',
  delta:{fields:affected.length,stress,soilLoss},links:{house:affected[0],reach:first.k}});
 return event;
}
