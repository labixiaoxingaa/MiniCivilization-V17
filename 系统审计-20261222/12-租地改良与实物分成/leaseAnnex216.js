'use strict';
// Explicit two-party physical amendment of a live crop-sharing tenancy; never reassign home or title.
(function(){
 const B=()=>economy.landLeaseAnnex216??={agreements:{},signed:0,declined:0,rentAssessed:0,rentCollected:0,rightsExpired:0};
 const X=()=>window.fieldExtension213,loc=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
 const useable=p=>p?.alive&&p.age>=30&&p.energy>=.33&&!p.hunger&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p);
 const entered=(p,h)=>p?.home===h?.id&&p?.id===h?.tenancy?.active?.tenant;
 function pantryCanIssue(p,h,need){
  if(!h||p?.home!==h.id||need<0||!Number.isFinite(need)||(h.store||0)+1e-8<need)return false;
  // Nobody else's holdings are transferred or pledged. Credit a resident's OWN carried food
  // to that resident only, up to three physiological food-days. The family store covers the rest.
  const r=people.filter(q=>q.alive&&q.home===h.id);if(!r.includes(p))return false;
  const remaining=r.reduce((n,q)=>n+Math.max(0,3*foodNeed(q)-Math.max(0,(q.food||0)+(q===p?need:0))),0);
  return (h.store||0)-need+1e-8>=remaining;
 }
 function countryRoad(t,home,c){
  if(!t||!home||!c)return false;const man=Math.abs(home.x-c.x)+Math.abs(home.y-c.y);if(man<=5)return true;if(man>12||!transportLocalReachable(home,c,12))return false;
  const h=lifeBook().houses[home.id],ownedPermit=economy.landLeaseAnnex216?.agreements?.[home.id];if(!h?.tenancy?.active&&!ownedPermit)return false;
  if(routesDirty)networkChanged();const path=travelPath(tileKey(home.x,home.y),tileKey(c.x,c.y),1);if(path.length<2||path.length>13)return false;
  let street=0;for(let i=0;i<path.length;i++){const at=cells[path[i]];if(!at||cellTribe(at)?.id!==t.id)return false;if(i&&streetEdges[path[i-1]]?.includes(path[i]))street++;}
  return street>=Math.max(2,Math.ceil((path.length-1)/3));
 }
 function reserved(tile,home){
   for(const b of Object.values(economy.landLeaseAnnex216?.agreements||{})){
    if(b.house===home||b.tile!==tile||civilYear169()>=b.until)continue;
    const other=lifeBook().houses[b.house],lease=other?.tenancy?.active;if(lease?.id===b.lease&&lease.owner===b.owner&&!lease.review)return true;
   }return false;
 }
 function plan(p,h,why){ const fail=k=>{if(why)why.push(k);return null;};
  const prior=economy.landLeaseAnnex216?.agreements?.[h?.id],existing=economy.fieldExpansion213?.plots?.[h?.id];const c=h?.tenancy?.active,o=registry.get(h?.owner),t=tribeOf(p),home=buildings.find(b=>b.id===h?.id), yr=civilYear169(),d=calendarDay();
  if(!useable(p))return fail('tenant unavailable/low stamina or short meal');if(!entered(p,h))return fail('not named current tenant');if(!useable(o))return fail('landowner unavailable/low stamina or short meal');
  if(!home||o.id===p.id||!t?.knowledge.includes('farming')||c.owner!==h.owner||c.form!=='share'||c.review||!c.rate||c.until<=yr+1||c.from>yr||c.cropYear!==yr)return fail('title/lease/window/technology');
  if(!X().saturated(h))return fail('main plot not previously saturated');
  if(!existing&&!X().packable(p,h,home))return fail('complete in-kind kit or uncommitted family grain missing');
  if(existing&&(!prior||existing.tile!==prior.tile||prior.tenant!==p.id||prior.owner!==o.id||prior.lease===c.id||existing.sown>0))return fail('existing other field or current crop');
  if(!t.modern16?.metro17?.rows?.some(r=>r.hungry>0))return fail('no observed shortage');
  if(cellTribe(cellAt(home.x,home.y))?.id!==t.id)return fail('home on different jurisdiction');if(o.tribeId!==t.id&&relationOf(o.tribeId,t.id)?.state==='战争')return fail('belligerent jurisdictions');
  if((p.relations?.[o.id]??p.trust??.5)<.12||(o.relations?.[p.id]??o.trust??.5)<.12)return fail('party does not trust the other');
  const forecast=Math.floor((h.land.accounts[0]?.gross||0)*4/18),rate=Math.min(c.rate,t.rentLaw==='ceiling'?.12:1),seed=4,peopleHere=people.filter(q=>q.alive&&q.home===h.id).length,levy=Math.ceil(forecast*(t.commons?.policy==='reserve'?.30:t.commons?.policy==='private'?.05:.2));
  const members=people.filter(q=>q.alive&&q.home===h.id),physicalStock=Math.max(0,h.store||0)+members.reduce((a,q)=>a+Math.max(0,q.food||0),0),floorGap=Math.max(0,Math.ceil(peopleHere*3.2-physicalStock));
  const landlord=Math.min(Math.floor(forecast*rate),Math.max(0,forecast-levy-seed-floorGap)),keep=forecast-levy-seed-landlord;
  if(landlord<1||keep<Math.max(4,floorGap))return fail('insufficient mutually viable incremental crop');
  const a=[];for(const limit of [5,12]){
   for(let y=Math.max(0,home.y-limit);y<=Math.min(H-1,home.y+limit);y++)for(let x=Math.max(0,home.x-limit);x<=Math.min(W-1,home.x+limit);x++){
    const tile=cellAt(x,y),d=Math.abs(home.x-x)+Math.abs(home.y-y);if(d>limit||limit===12&&d<=5)continue;if(X().space(t,tile,null,home))a.push(tile);
   }if(a.length)break;
  }
  if(existing&&X().space(t,cells[existing.tile],existing,home))a.splice(0,a.length,cells[existing.tile]);if(!a.length||existing&&a[0]!==cells[existing.tile])return fail('no legally reachable unclaimed parcel');const coord=a.sort((a,b)=>dist(home,a)-dist(home,b)||tileKey(a.x,a.y)-tileKey(b.x,b.y))[0];
  return {house:h.id,tenant:p.id,owner:o.id,lease:c.id,town:t.id,from:yr,until:c.until,tile:tileKey(coord.x,coord.y),rate,forecast,tenantEstimate:keep,ownerEstimate:landlord,signed:day};
 }
 function live(a,p,h,mode){
  if(!a||!p?.alive||p.home!==h?.id||p.id!==a.tenant||mode==='claim'||h.owner!==a.owner)return false;
  const c=h.tenancy?.active,active=c&&c.id===a.lease&&c.owner===a.owner&&c.tenant===a.tenant&&!c.review&&civilYear169()<a.until;
  if(active)return true;
  const x=economy.fieldExpansion213?.plots?.[h.id];
  // Vested grain already harvested is retained by the actual cultivator; never create another planting/lease.
  return !!(x?.leaseTerms216?.lease===a.lease&&['pick','carryTax','tax'].includes(mode));
 }
 function access(p,h,mode='work'){return live(economy.landLeaseAnnex216?.agreements?.[h?.id],p,h,mode);}
 function sign(p,h){
  if(p.annexActionDay213===day)return false;const a=plan(p,h),bs=B();if(!a||bs.agreements[h.id]?.lease===a.lease)return false;
  const o=registry.get(a.owner);if(!loc(o)||!loc(p)||dist(o,p)>1.45||o.annexConsentDay216===day||p.annexConsentDay216===day)return false;
  if(p.rejectAnnex216||o.rejectAnnex216||o.strikeUntil>=day||p.strikeUntil>=day)return false;
  // A real meeting consumes this resident's action; agreement records two named parties, expiry and parcel.
  bs.agreements[h.id]=a;bs.signed++;o.annexConsentDay216=day;p.annexConsentDay216=day;p.annexActionDay213=day;p.energy=Math.max(0,p.energy-.03);return true;
 }
 function after(p,h,x,gross){
  const a=economy.landLeaseAnnex216?.agreements?.[h.id];if(!a||!x||!live(a,p,h,'reap')||x.leaseRentYear216===civilYear169())return;
  const members=people.filter(q=>q.alive&&q.home===h.id),physicalStock=Math.max(0,h.store||0)+members.reduce((a,q)=>a+Math.max(0,q.food||0),0),protect=Math.max(0,Math.ceil(3.2*members.length-physicalStock)),t=tribeOf(p);
  const rate=Math.min(a.rate,t.rentLaw==='ceiling'?.12:1);const due=Math.max(0,Math.min(Math.floor(gross*rate),Math.floor(x.foodBin-protect)));
  x.leaseTerms216={lease:a.lease,owner:a.owner,tenant:a.tenant};x.leaseRentYear216=civilYear169();x.rentBins216??={};x.rentBins216[a.owner]=(x.rentBins216[a.owner]||0)+due;x.foodBin-=due;B().rentAssessed+=due;
 }
 function collect(p,h){
  const x=economy.fieldExpansion213?.plots?.[h.id],owed=x?.rentBins216?.[p.id]||0;if(!x||owed<=0||!useable(p)||p.annexActionDay213===day||!cells[x.tile])return false;
  const at=cells[x.tile];if(p.x!==at.x||p.y!==at.y){if(!transportLocalReachable(p,at,18))return false;moveToward(p,at.x,at.y,2,'walk');p.annexActionDay213=day;return false;}
  const n=Math.min(4,owed);x.rentBins216[p.id]-=n;p.food+=n;p.annexActionDay213=day;B().rentCollected+=n;return true;
 }
 const prev=window.fieldChoice;
 window.fieldChoice=function(p,choices){const r=prev.apply(this,arguments);if(!useable(p)||p.annexActionDay213===day)return r;
  const b=economy.landLeaseAnnex216;
  if(b){for(const a of Object.values(b.agreements))if(a.owner===p.id){const h=lifeBook().houses[a.house],x=economy.fieldExpansion213?.plots?.[a.house];if(h&&x?.rentBins216?.[p.id]>0&&transportLocalReachable(p,cells[x.tile],18))choices.push({name:'到副田领取租粮',score:p.food<4?8:5,reason:'只领取已收成且实存在田头的份额。',perform:()=>collect(p,h)});}}
  const h=lifeBook().houses[p.home];if(!h||b?.agreements?.[h.id]?.lease===h.tenancy?.active?.id||!entered(p,h)||day%7!==p.id%7||calendarDay()<calendarEnd169(55))return r;
  const a=plan(p,h);if(!a)return r;const o=registry.get(a.owner);
  if(dist(p,o)>1.45&&!transportLocalReachable(p,o,18))return r;
  choices.push({name:'商议邻田改良',score:5.8,reason:'本人向现有田主商议附地分成，未答应不动土，不转移产权。',perform:()=>{if(dist(p,o)>1.45){moveToward(p,o.x,o.y,2,'walk');p.annexActionDay213=day;return;}sign(p,h);}});return r;
 };window.leaseAnnex216={countryRoad,pantryCanIssue,plan,access,sign,after,collect,reserved,book:B};
})();
