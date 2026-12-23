'use strict';
// Extension of G's owner-operated plots. A road is access, never free freight.
const homestead218=(()=>{
 function road(t,home,c){
  if(!t||!home||!c)return false;
  const man=Math.abs(home.x-c.x)+Math.abs(home.y-c.y);
  if(man<=5||man>12||!transportLocalReachable(home,c,12))return false;
  const path=travelPath(tileKey(home.x,home.y),tileKey(c.x,c.y),1);
  if(path.length<2||path.length>13)return false;
  let paved=0;
  for(let i=0;i<path.length;i++){
   const at=cells[path[i]];
   if(!at||at.water||cellTribe(at)?.id!==t.id)return false;
   if(i&&streetEdges[path[i-1]]?.includes(path[i]))paved++;
  }
  return paved>=Math.max(2,Math.ceil((path.length-1)/3));
 }
 // Use the holder's food only against that holder's own reserve. Require real
 // food in the home after packing and protect three baseline days per person.
 function issue(p,h,need){
  if(!p?.alive||!h||p.home!==h.id||h.owner!==p.id||h.tenancy?.active||
     !Number.isFinite(need)||need<0||!(h.store>=need))return false;
  const family=residentsAtHome182(h.id);
  if(!family.includes(p))return false;
  const reserve=totalOf(family,q=>Math.max(0,3*baselineFoodNeed(q)-Math.max(0,q.food)-(q===p?need:0)));
  return h.store-need+1e-8>=reserve;
 }
 function remote(home,c){return Math.abs(c.x-home.x)+Math.abs(c.y-home.y)>5;}
 function ahead(p,h,home,c){
  if(!h||!home||!c||h.owner!==p.id||p.home!==h.id||h.tenancy?.active)return false;
  if(!remote(home,c))return true;
  const t=tribeOf(p);
  return road(t,home,c)&&!!t.modern16?.metro17?.rows?.slice(-civilYearDays169()).some(r=>r.hungry>0);
 }
 return {road,issue,remote,ahead};
})();
