'use strict';
// Start looking before the last day of rations in depleted catchments.
// Only actions already offered by G may be selected. No reserves are promised.
const household218=(()=>{
 const plan=householdChoices28;
 function hasLocalMeal(p,demand){
  if(routesDirty)networkChanged();
  const start=tileKey(p.x,p.y),origin=cells[start];
  if(!origin||origin.water||groundHeight(p.x,p.y)>.45)return false;
  const amount=Math.max(1,demand),seen=new Set([start]),q=[[start,0]];
  for(let i=0;i<q.length;i++){
   const [key,steps]=q[i],c=cells[key];
   if(c.food+1e-8>=amount)return true;
   if(steps>=6||c.building&&c.building!==origin.building)continue;
   for(const e of walkingEdges[key]||[]){
    if(seen.has(e.key)||cells[e.key].water)continue;
    seen.add(e.key);q.push([e.key,steps+1]);
   }
  }
  return false;
 }
 function startEarly(p,choices){
  const n=foodNeed(p);
  if(p.food<2*n||p.food>=3*n||!p.alive||p.energy<.22||p.transit10||lineageInTransit(p)||campaignAssignment(p))return false;
  const forage=choices.find(o=>o.name==='觅食');
  if(!forage||hasLocalMeal(p,n)||onsiteFoodOffer28(p,tribeOf(p)))return false;
  const store=lifeBook().houses[p.home],home=store?.store>=n&&lineageDwelling(p.home);
  if(home&&transportLocalReachable(p,home,6))return false;
  forage.score=Math.max(forage.score,16);forage.fixedScore=true;
  forage.reason='附近两趟脚程内缺少可采口粮，趁还有两餐提前出发';
  return true;
 }
 householdChoices28=function(p,choices,partner){
  plan.apply(this,arguments);
  startEarly(p,choices);
 };
 return {startEarly,hasLocalMeal};
})();
