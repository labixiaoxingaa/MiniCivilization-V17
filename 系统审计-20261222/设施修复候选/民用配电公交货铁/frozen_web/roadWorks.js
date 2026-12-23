'use strict';

// Local capacity investment reuses the civic treasury, vote and payroll. It never lays a
// new connection, reopens a closed one, touches rails, or changes an order or a stock.
const ROAD_WORKS=Object.freeze({kind:'roadWiden',wood:6,money:9,labor:4,food:0});
const ROAD_PRESSURE_DAYS=18;
function roadWorksBook(){return economy.roadWorks??={levels:{},pressure:{},built:{},lastDay:-1};}
function roadWorksKey(a,b){return 'road:'+Math.min(a,b)+'~'+Math.max(a,b);}
function roadWorksPhysicalEdge(key){
 const m=/^road:(\d+)~(\d+)$/.exec(String(key));
 if(!m)return null;
 const a=+m[1],b=+m[2];
 if(a>=b||!cells[a]||!cells[b]||cells[a].water||cells[b].water||cells[a].building||cells[b].building||
    !roads.has(a)||!roads.has(b)||!connections[a]?.includes(b)||!connections[b]?.includes(a))return null;
 return {key,a,b};
}
function roadWorksEdge(key){
 const e=roadWorksPhysicalEdge(key);
 return e&&streetEdges[e.a]?.includes(e.b)&&streetEdges[e.b]?.includes(e.a)?e:null;
}
function roadWorksTown(e){
 const a=cellTribe(cells[e.a]),b=cellTribe(cells[e.b]);
 // A town cannot fund capacity across a competing town's land by unilateral order.
 if(a&&b&&a.id!==b.id)return null;
 return a||b||null;
}
function roadWorksObserve(){
 const b=roadWorksBook();
 if(b.lastDay===day)return;
 b.lastDay=day;
 const ledger=b.pressure??={};
 for(const [key,days] of Object.entries(ledger)){
  ledger[key]=days.filter(x=>x.day>day-ROAD_PRESSURE_DAYS);
  if(!ledger[key].length)delete ledger[key];
 }
 const summary=trafficCapacityStatus();
 if(summary.day!==day)return;
 const counts=new Map();
 for(const row of summary.hottest||[]){
  if(row.key.startsWith('rail:')||!(row.queued>0))continue;
  const key=roadWorksKey(row.a,row.b),e=roadWorksEdge(key);
  if(e&&roadWorksTown(e)&&trafficCapacityRoadLevel(key)<3)counts.set(key,(counts.get(key)||0)+row.queued);
 }
 for(const [key,n] of counts)(ledger[key]??=[]).push({day,queue:n});
}
function roadWorksOffer(t){
 const b=economy.roadWorks;
 if(!b)return null;
 let best=null;
 for(const [key,days] of Object.entries(b.pressure||{})){
  const recent=days.filter(d=>d.day>day-ROAD_PRESSURE_DAYS);
  if(recent.length<3||trafficCapacityRoadLevel(key)>=3||trafficCapacityRoadLevel(key)>=2&&!t.knowledge.includes('machinery'))continue;
  const e=roadWorksEdge(key);
  if(!e||roadWorksTown(e)?.id!==t.id)continue;
  const total=recent.reduce((n,x)=>n+x.queue,0);
  if(!best||total>best.total||(total===best.total&&key<best.key))best={key,e,total,held:recent.length};
 }
 if(!best)return corridorUpgrade28(t)||arterial14(t)||commuteRoadOffer141(t);
 const a=cells[best.e.a],c=cells[best.e.b];
 return {...ROAD_WORKS,edge:best.key,level:trafficCapacityRoadLevel(best.key)+1,why:'路段 '+a.x+','+a.y+' ↔ '+c.x+','+c.y+' 在近 '+ROAD_PRESSURE_DAYS+' 天有 '+best.held+' 天出现实际容量排队（合计 '+best.total+' 次日末等候）；申请扩容。'};
}
function roadWorksTargets(t,j){
 const e=roadWorksEdge(j.edge);
 if(!e||roadWorksTown(e)?.id!==t.id)return [];
 return [cells[e.a],cells[e.b]];
}
function roadWorksFinish(t,j){
 if(j.kind!==ROAD_WORKS.kind||j.phase!=='work'||j.used<ROAD_WORKS.labor||j.labor!==ROAD_WORKS.labor||
  j.wood!==ROAD_WORKS.wood||j.money!==ROAD_WORKS.money||!j.escrow||
  j.escrow.wood<ROAD_WORKS.wood||Math.abs(j.escrow.money)>1e-8||
  Object.values(j.workers||{}).reduce((n,x)=>n+x,0)!==ROAD_WORKS.labor||
  !roadWorksTargets(t,j).length||trafficCapacityRoadLevel(j.edge)!==(j.level||1)-1)return false;
 if(!trafficCapacitySetImprovement(j.edge,j.level||1))return false;
 delete roadWorksBook().pressure[j.edge];
 const b=roadWorksBook();(b.built??={})[j.edge]={day,town:t.id,proposal:j.id,labor:j.used,money:j.money,wood:j.wood,level:j.level||1};
 worldTrace('交通',{subject:t.name,action:'瓶颈扩容验收',reason:'原路已通；实际用掉木材和公库班薪，只提高这个路段的道路通行量。',delta:{money:j.money,wood:j.wood,labor:j.used},links:{town:t.id,proposal:j.id,edge:j.edge}});
 return true;
}
function roadWorksStatus(edge){
 const b=economy.roadWorks||{},days=(b.pressure?.[edge]||[]).filter(x=>x.day>day-ROAD_PRESSURE_DAYS);
 const project=Object.entries(economy.civicProjects?.open||{}).find(([,x])=>x.kind==='roadWiden'&&x.edge===edge);
 return {
  days:days.length,waiting:days.reduce((n,x)=>n+x.queue,0),built:b.built?.[edge]||null,
  issue:project?{town:+project[0],id:project[1].id,phase:project[1].phase,used:project[1].used,labor:project[1].labor,deadline:project[1].deadline,waited:project[1].waited}:null
 };
}
function roadWorksSummary(){
 return {built:Object.keys(economy.roadWorks?.built||{}).length,
  open:Object.values(economy.civicProjects?.open||{}).filter(x=>x.kind==='roadWiden').length,
  proposals:(economy.roadWorks?.proposals||0)};
}

