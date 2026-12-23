'use strict';
// Last outing before the meal. A larger patch beyond the walk budget cannot
// satisfy this meal. Leave harvesting, tools, ownership and travel to forage().
const household218=(()=>{
 const previous=nearbyReachableResource26;
 function sufficient(p,resource,skip){
  const target=previous(p,resource,skip);
  if(resource!=='food'||!target||p.todayActions?.at(-1)?.phase!=='eve'||
     p.transit10||lineageInTransit(p)||p.food+1e-8>=foodNeed(p))return target;
  const gap=Math.max(forageMinimum176(p,'food'),foodNeed(p)-p.food);
  const start=tileKey(p.x,p.y),origin=cells[start];
  const level=tribeOf(p)?.knowledge.some(k=>['rail','machinery','craft'].includes(k))?1:0;
  const reachable=c=>{
   const path=travelPath(start,tileKey(c.x,c.y),level);
   return path.length>1&&path.length<=4;
  };
  if(target.food+1e-8>=gap&&reachable(target))return target;
  const seen=new Set([start]),q=[[start,0]],options=[];
  for(let i=0;i<q.length;i++){
   const [at,n]=q[i];
   for(const e of walkingEdges[at]||[]){
    if(seen.has(e.key))continue;
    seen.add(e.key);
    const c=cells[e.key];
    if(c!==skip&&c!==target&&c.food+1e-8>=gap)options.push({c,n:n+1});
    if(n<2&&(!e.building||e.building===origin.building))q.push([e.key,n+1]);
   }
  }
  const local=options.sort((a,b)=>a.n-b.n||b.c.food-a.c.food).find(o=>reachable(o.c));
  return local?.c||target;
 }
 nearbyReachableResource26=sufficient;
 return {previous,sufficient};
})();
