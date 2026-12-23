'use strict';
// A funded food job can cover a short commute and a purchase at the shop.
// Travel and production remain separate actions. No advance pay or inventory.
const household218=(()=>{
 const prior=socialChoice;
 function raw(f,minimum){
  const radius=f.rig164?.uses>0?8:6;
  let n=0;
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
   const c=cellAt(f.x+i,f.y+j);
   if(c&&!c.water&&c.food>0)n+=c.food;
   if(n>=minimum)return true;
  }
  return false;
 }
 function contract(p,f){
  if(!f||f.sector!=='food'||f.maintenance||p.tribeId!==f.tribe||p.role!==0||
     p.age<30||p.hunger||p.energy<.32||p.transit10||lineageInTransit(p)||campaignAssignment(p)||
     publicDutyOf156(p)||!crossBorderEmployer142(p,f)||!shiftAvailable17(p,f))return false;
  const t=tribeOf(p),cost=t&&quote(t,'food');
  if(!(cost>0)||p.money+f.wage<cost||p.food+1e-8<foodNeed(p)||p.food>=3)return false;
  const here=commuteOnSite(p,f),remaining=2-(p.todayActions?.length||0);
  if(!here){
   if(remaining<1||dist(p,f)>3*remaining)return false;
   const path=travelPath(tileKey(p.x,p.y),tileKey(f.x,f.y),t.knowledge.includes('craft')?1:0);
   if(!path.length||path.length>3*remaining+1)return false;
  }
  // A single shift should be able to cover at least its quoted payroll.
  return raw(f,Math.max(1,f.wage/cost));
 }
 function perform(p,f){
  if(!contract(p,f))return false;
  const cash=p.money,produced=f.output||0;
  shift(p,f);
  if(!commuteOnSite(p,f)||p.money<=cash||!(f.output>produced)||p.commute?.status!=='working')return false;
  const offer=onsiteFoodOffer28(p,tribeOf(p));
  if(!offer||offer.f!==f)return false;
  const note=p.last;
  if(!retailCheckout(p,'food',1,p.money,offer))return false;
  const s=economy.workerMeals218??={sales:0,paid:0};
  s.sales++;s.paid+=offer.cost;
  p.last=note+'，在本店实付 '+moneyText(offer.cost)+' 币购粮一份';
  return true;
 }
 socialChoice=function(p,choices){
  const r=prior.apply(this,arguments),work=choices.find(c=>c.name==='上班');
  if(!work)return r;
  const f=business(p.finance?.job);
  if(!contract(p,f))return r;
  // Remove the ordinary low-provision commute deduction only if the paid
  // shift can fund a real meal. Compare with the resident's own food option.
  work.score+=5;
  if(p.food<2*foodNeed(p))work.score=Math.max(work.score,16+Math.min(5,debt28(p))+.1);
  work.reason='能赶上粮社班次，完成生产并领薪后可在本店购粮';
  work.perform=()=>perform(p,f);
  return r;
 };
 return {contract,perform};
})();
