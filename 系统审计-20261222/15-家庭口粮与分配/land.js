()=>{
 const rng=random.state(),owners=[],X=fieldExtension213;
 const all=Object.values(lifeBook().houses),sat=all.filter(h=>X.saturated(h));
 for(const h of sat){
  const p=registry.get(h.owner),home=lineageDwelling(h.id);if(!p?.alive||p.home!==h.id||!home)continue;
  const t=tribeOf(p);if(!t)continue;
  let near=0,road=0;
  for(let y=home.y-12;y<=home.y+12;y++)for(let x=home.x-12;x<=home.x+12;x++){
   const c=cellAt(x,y);if(!c)continue;
   const dd=Math.abs(x-home.x)+Math.abs(y-home.y);
   if(dd<=5){if(X.space(t,c,null,home))near++;continue;}
   if(dd>12||c.water||c.building||!['plain','wetland','hill'].includes(c.terrain)||roads.has(tileKey(x,y))||railways.has(tileKey(x,y))||cellTribe(c)?.id!==t.id||
    all.some(u=>u.land?.cropLand?.x===x&&u.land?.cropLand?.y===y)||!transportLocalReachable(home,c,12))continue;
   const path=travelPath(tileKey(home.x,home.y),tileKey(x,y),1);
   if(path.length<2||path.length>13||path.some(k=>cellTribe(cells[k])?.id!==t.id))continue;
   let street=0;for(let i=1;i<path.length;i++)if(streetEdges[path[i-1]]?.includes(path[i]))street++;
   if(street>=Math.max(2,Math.ceil((path.length-1)/3)))road++;
  }
  const need=Math.max(0,4.01-p.food),m=residentsAtHome182(h.id);
  const floor=totalOf(m,q=>Math.max(0,3*baselineFoodNeed(q)-q.food-(p===q?need:0)));
  owners.push({id:h.id,p:p.id,near,road,dist:dist(p,home),own:t.id,home:cellTribe(cellAt(home.x,home.y))?.id,
    food:p.food,store:h.store,wood:p.wood,tools:p.tools,wear:h.land.implement?.uses||0,floor,
    consent:!h.tenancy?.active,canFeed:!need||h.store>=floor+need,kit:farmKit182(p,h,home,(h.land.implement?.uses||0)>=2?0:1,2),
    shortage:t.modern16?.metro17?.rows?.some(r=>r.hungry>0),pack:X.packable(p,h,home),candidate:!!X.candidate(p,h,t)});
 }
 return {day,rng,saturated:sat.length,houses:all.length,owners};
}
