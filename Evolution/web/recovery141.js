'use strict';
// V14.1: shared civilian recovery rules. No rule grants a technology or material.
function parcelHeir141(deceased){
 const visited=new Set();
 for(let p=deceased;p&&!visited.has(p.id);p=registry.get(p.parcelHeir141)){
  visited.add(p.id);
  if(p!==deceased&&p.alive&&p.health>0)return p;
  if(p.parcelHeir141!=null)continue;
  return null;
 }
 return null;
}
function transportIndustryDemand141(t){
 if(!civilFreightTech(t))return 0;
 const roadsNeeded=corridors28(t).length, rides=commuters28(t).length;
 return Math.min(6,roadsNeeded+rides+(t.route12?.kind==='rail'?2:0));
}
function publicCashReserve141(t,m){
 if(!m.some(p=>p.age>=30&&p.alive))return 0;
 const issue=economy.civicProjects?.open?.[t.id];
 if(issue?.phase==='funding'&&['roadWiden','roadLink','repair10','corridor10','transit10','utility10','urbanHome','urbanWorkshop','canal','maintenance'].includes(issue.kind))
  return Math.max(0,issue.money||0);
 const lines=Object.values(economy.transit10?.lines||{}).filter(l=>l.town===t.id&&l.active!==false&&l.path?.length>=2);
 return Math.min(6,lines.reduce((n,l)=>n+(l.mode==='train'?1.8:l.mode==='bus'?1.25:1)*2,0));
}
function commuteRoadOffer141(t){
 if(!civilFreightTech(t))return null;
 for(const row of commuters28(t)){
  const path=v10TransitPath(row.a,row.b,'coach');
  if(!path||path.length<5)continue;
  for(let i=1;i<path.length;i++){
   const key=roadWorksKey(path[i-1],path[i]),edge=roadWorksEdge(key);
   if(edge&&roadWorksTown(edge)?.id===t.id&&trafficCapacityRoadLevel(key)===0)
    return {...ROAD_WORKS,edge:key,level:1,why:'两端已有 '+row.people+' 名实际通勤者，分段加固既有道路。'};
  }
 }
 return null;
}
function roadSupport141(t,issue,p){
 const edge=roadWorksEdge(issue.edge);
 if(!edge)return 0;
 const near=Math.min(dist(p,cells[edge.a]),dist(p,cells[edge.b]))<=8;
 const pressure=(economy.roadWorks?.pressure?.[issue.edge]||[]).filter(x=>day-x.day<ROAD_PRESSURE_DAYS).length;
 const uses=corridors28(t).some(r=>r.path.some((k,i)=>i>0&&roadWorksKey(r.path[i-1],k)===issue.edge));
 return .22*p.kind+.22*p.trust+(p.finance?.job?.1:0)+(near?.13:0)+Math.min(.25,pressure*.07)+(uses?.22:0);
}
function residentChoices141(p,choices,partner){
 // Candidate selection, mutual consent and co-residence are still decided by the existing family rules.
 if(!p.alive||p.age<30||p.age>100||p.hunger||p.food<5||p.energy<.45||p.partner||
    !partner?.alive||partner.age>100||partner.partner||partner.hunger||partner.food<3)return;
 const choice=choices.find(c=>c.name==='结识伴侣'&&c.score>0);
 if(choice&&Math.min(p.relations[partner.id]??.5,partner.relations[p.id]??.5)>=.68)choice.score+=1.2;
}
