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
 // After the main field's spring labour is complete, the mixed-crop
 // sowing window may still be open. The normal autumn window is unchanged.
 function season(h){
  return calendarDay()>calendarEnd169(72)||
   (farmSowDay170('mixed')&&h.crop===18&&farmVacancy(h)===0&&!drought&&!frost);
 }
 function atHome(p,h){
  const b=lineageDwelling(h.id);
  return !!b&&commuteOnSite(p,b);
 }
 function travelDays(home,c){
  const route=travelPath(tileKey(home.x,home.y),tileKey(c.x,c.y),1);
  return route.length?Math.ceil((route.length-1)/2):Infinity;
 }
 function canStart(p,h,home,c){
  if(!ahead(p,h,home,c)||!season(h))return false;
  if(calendarDay()>calendarEnd169(72)||p.annexKit213?.home===h.id)return true;
  const days=travelDays(home,c);
  return calendarDay()+days+2+4<=farmPhenology170('mixed').until;
 }
 // Pay for actual days on foot, clearing and planned sowing out of existing
 // family grain. Carrying food is not sowing. The G action debits seed on site.
 function provisions(p,h,home,c){
  const days=travelDays(home,c),spring=farmSowDay170('mixed');
  if(!Number.isFinite(days))return 0;
  if(!spring)return Math.max(0,4.01-p.food);
  const target=Math.max(4.01,3+(days+2)*baselineFoodNeed(p));
  const full=target+(spring?4*(1+baselineFoodNeed(p)):0);
  for(const amount of [full,target,4.01]){
   const need=Math.max(0,amount-p.food);
   if(!need||issue(p,h,need))return need;
  }
  return Infinity;
 }
 function pack(p,h,tile,g){
  if(!farmSowDay170('mixed'))return;
  const n=Math.min(g,Math.max(0,p.food-3.1));
  p.food-=n;
  p.trip218={home:h.id,tile,grain:n,last:day};
  const a=fieldExtension213.book().audit;
  a.packed218=(a.packed218||0)+n;
 }
 function take(p,amount,kind){
  const trip=p.trip218;if(!trip)return 0;
  const n=Math.min(trip.grain,Math.max(0,amount));if(!n)return 0;
  trip.grain-=n;
  const a=fieldExtension213.book().audit;
  a[kind]=(a[kind]||0)+n;
  return n;
 }
 function seed(p){
  if(p.trip218?.grain>=1)take(p,1,'sown218');else p.food--;
 }
 function release(p){
  const tr=p.trip218;if(!tr)return;
  const kit=p.annexKit213;
  if(kit&&kit.home===tr.home&&kit.tile===tr.tile){
   p.wood+=kit.wood;
   if(kit.wood===2)p.tools+=kit.tool;
   delete p.annexKit213;
  }
  p.food+=take(p,tr.grain,'returned218');
  delete p.trip218;
 }
 function supply(p){
  const tr=p.trip218;if(!tr)return;
  const h=lifeBook().houses[tr.home],x=economy.fieldExpansion213?.plots?.[tr.home];
  if(!p.alive||p.home!==tr.home||h?.owner!==p.id||h.tenancy?.active||!farmSowDay170('mixed')||
     x?.invalid||x&&x.tile!==tr.tile||x?.sown>=4||day-tr.last>5||(!x&&!p.annexKit213)){
   release(p);return;
  }
  p.food+=take(p,3.05-p.food,'rations218');
 }
 const begin=beginFarms,finish=finishNeeds14;
 beginFarms=function(){
  for(const p of people)if(p.trip218)p.food+=take(p,baselineFoodNeed(p)-p.food,'rations218');
  const r=begin.apply(this,arguments);
  for(const p of people)if(p.trip218)supply(p);
  return r;
 };
 finishNeeds14=function(p,demand){
  if(p.trip218&&p.alive&&p.metabolismDay28!==day)p.food+=take(p,demand-p.food,'rations218');
  return finish.apply(this,arguments);
 };
 return {road,issue,remote,ahead,season,atHome,canStart,provisions,pack,seed,release};
})();
