'use strict';
// One in-person exchange before eating. Existing family and child rations go first.
// No new food, extra harvest, remote pickup, public grant or change in appetite.
const household218=(()=>{
 function present(p){
  return p?.alive&&p.health>0&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p);
 }
 function exchangeMeal(p,need){
  const gap=need-p.food;
  if(!(gap>1e-8)||!present(p)||p.lastMeal28?.day===day||p.received218===day)return;
  const town=tribeOf(p),price=town?.knowledge.includes('trade')?quote(town,'food'):0;
  const able=price>0&&p.age>=30&&p.money>=price*gap;
  const options=[];
  for(const q of neighbors14(p,1)){
   if(p===q||q.age<30||q.hunger||debt28(q)>0||q.shared218===day||q.received218===day||
      q.tribeId!==p.tribeId||!present(q)||dist(q,p)>1||!transportLocalReachable(q,p,1))continue;
   const spare=q.food-2*baselineFoodNeed(q);
   if(spare<gap)continue;
   const kin=(p.home!=null&&p.home===q.home)||isFamily(q,p);
   const trust=q.relations[p.id]??q.trust;
   if(!kin&&(!(trust>.35)||!town))continue;
   options.push({q,kin,trust,spare});
  }
  options.sort((a,b)=>Number(b.kin)-Number(a.kin)||b.spare-a.spare||a.q.id-b.q.id);
  const offer=options[0];if(!offer)return;
  const {q,kin,trust}=offer;
  const cost=!kin&&able?price*gap:0;
  if(!cost&&!kin&&random()>=config().coop*q.kind*trust)return;
  const s=economy.meals218??={gifts:0,sales:0,grain:0,cash:0,children:0,receipts:[]};
  if(cost){
   moveCash(p,q,cost);s.sales++;s.cash+=cost;trades++;
   recordCash(p,-cost,'向邻人买当餐口粮');recordCash(q,cost,'出售当餐余粮');
  }else{
   s.gifts++;gifts++;if(kin)familyAids++;
   help12(q,p,gap);
  }
  q.food-=gap;p.food+=gap;q.shared218=p.received218=day;
  s.grain+=gap;if(p.age<30)s.children++;
  s.receipts.push({day,from:q.id,to:p.id,grain:gap,cost,kin});
  if(s.receipts.length>40)s.receipts.shift();
  p.last+=' · '+(cost?'向邻人购粮':'获赠余粮')+' '+gap.toFixed(2)+' 份';
 }
 const original=meal28;
 meal28=function(p,need,travelling=false){
  if(!travelling)exchangeMeal(p,need);
  return original.apply(this,arguments);
 };
 return {exchangeMeal};
})();
