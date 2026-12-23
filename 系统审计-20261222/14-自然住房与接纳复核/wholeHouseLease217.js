'use strict';
// Optional lawful whole-house lease. No new beds, jobs, food or residents here.
const rentOrigChoice217=homeRoomChoices26,rentOrigHost217=externalHost17,rentOrigStart217=externalStart27,rentOrigArrive217=externalArrive27,rentOrigCash217=rent14;
let rentCache217=null,rentAdmission217=null;
function rentBook217(){return economy.rental217??={offers:{},leases:{},visits:{},events:[],signs:0,arrivals:0,paid:0,private:0,municipal:0};}
function rentLog217(type,data){const b=rentBook217();b.events.unshift({day,type,...data});if(b.events.length>96)b.events.length=96;}
function rentTitle217(b){const h=economy.valley?.houses?.[b?.id],title=economy.lineage?.titles?.[b?.id];if(!h||!Number.isInteger(h.owner)||h.owner!==title||(b.deed14?.owner!=null&&b.deed14.owner!==h.owner))return null;const p=registry.get(h.owner);return p?.alive&&p.health>0?p:null;}
function rentLocal217(t,p){const h=lineageDwelling(p?.home);return !!p&&!!h&&p.tribeId===t.id&&cellTribe(cellAt(h.x,h.y))?.id===t.id;}
function rentEmpty217(t,b,p,permit=null){
 if(!t||!b||b.type!=='house'||b.urban||b.apartment142||b.works||b.roomWork26||!p||p.home===b.id||rentTitle217(b)!==p||!rentLocal217(t,p)||cellTribe(cellAt(b.x,b.y))?.id!==t.id)return false;
 const h=economy.valley.houses[b.id],z=economy.urbanLand;
 if(!t.knowledge.includes('trade')||h.tenancy?.active||economy.landLeaseAnnex216?.agreements?.[b.id]||economy.fieldExpansion213?.plots?.[b.id]||[h.crop,h.seed,h.store,h.work].some(v=>(v||0)>1e-8)||people.some(q=>q.alive&&q.home===b.id))return false;
 if(Object.values(z?.leases||{}).some(j=>j.house===b.id)||Object.values(z?.moves||{}).some(j=>j.house===b.id||j.origin===b.id)||Object.values(economy.lineage?.trips||{}).some(j=>j.destination===b.id||j.origin===b.id)||Object.values(economy.crossHousehold24?.bonds||{}).some(j=>j.state==='moving'&&j.members?.some(x=>x.origin===b.id))||crossHouseholdBeds24(b)>0||economy.valley.orders?.some(o=>o.home===b.id))return false;
 const visiting=externalRoutes17(economy.externalMigration27).filter(j=>j.home===b.id);if(visiting.some(j=>!permit||j.id!==permit.journey))return false;
 return lineageVacancy(b,0,0,null,true)>=3;
}
function rentService217(t,b){if(plague||lifeBook().closed||!economy.externalMigration27?.enabled||!externalTownReady27(t))return false;
 return livingMembers(t).some(q=>q.age>=30&&dist(q,b)<=12)&&buildings.some(g=>['farm','market','workshop'].includes(g.type)&&dist(g,b)<=11&&urbanRoadWalk(b,g)<=20);}
function rentPermit217(t,b){const c=economy.rental217?.offers?.[b?.id],p=c&&registry.get(c.owner);if(!c||c.town!==t?.id||c.occupied||!(day<=c.until||externalRoutes17(economy.externalMigration27).some(j=>j.home===b.id&&j.id===c.journey&&day<=j.due)))return null;
 return rentEmpty217(t,b,p,c)&&rentService217(t,b)?p:null;}
function rentOwn217(p){if(!rentCache217||rentCache217.e!==economy||rentCache217.d!==day){const map=new Map();for(const b of buildings){if(b.type!=='house'||b.urban)continue;const owner=rentTitle217(b);if(owner&&owner.home!==b.id){const a=map.get(owner.id)||[];a.push(b);map.set(owner.id,a);}}rentCache217={e:economy,d:day,map};}return rentCache217.map.get(p.id)||[];}
function rentDuty217(p){return p?.alive&&p.age>=civilParentAgeMin169()&&p.health>=55&&!p.hunger&&p.food>=3&&p.energy>=.30&&!p.urbanMove&&!p.transit10&&!lineageInTransit(p)&&!p.expecting169&&!p.loan&&!campaignAssignment(p)&&!publicDutyOf156(p)&&!p.children?.some(id=>{const c=registry.get(id);return c?.alive&&c.age<30&&c.home===p.home&&(c.hunger||c.food<foodNeed(c));})&&(p.ambition>.35||p.kind>.55);}
function rentProspect217(p,t,b){const o=economy.rental217?.offers?.[b.id];return !(o&&!o.occupied&&o.until>=day)&&rentEmpty217(t,b,p)&&rentService217(t,b)&&urbanRoadWalk(p,b)<=28;}
function rentChoice217(p,choices){const t=tribeOf(p);if(!t||!rentDuty217(p)||!rentLocal217(t,p))return;let v=economy.rental217?.visits?.[p.id];if(v&&(day-v.last>14||v.town!==t.id))v=null;
 // No fixed review weekday: the owner must actually be free, not coincidentally free on an arbitrary modulo.
 const opts=v?[lineageDwelling(v.home)].filter(Boolean):rentOwn217(p);const b=opts.filter(b=>rentProspect217(p,t,b)).sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id)[0];if(!b)return;
 choices.push({name:'空院勘验出租',score:8.1+(v?.8:0)+Math.min(1,p.ambition),fixedScore:true,reason:'产权人亲自勘验空院并签限期住宅出租委托，不动田契和原租户',perform:()=>{
  if(!rentDuty217(p)||!rentProspect217(p,t,b))return;const book=rentBook217();
  if(!homeRoomSite26(p,b)){const x=p.x,y=p.y;moveToward(p,b.x,b.y,3,'walk');if(p.x!==x||p.y!==y){book.visits[p.id]={town:t.id,home:b.id,last:day};p.last='步行去空院勘验租赁条件';}if(!homeRoomSite26(p,b))return;}
  if(!rentEmpty217(t,b,p)||!rentService217(t,b))return;book.offers[b.id]={owner:p.id,town:t.id,home:b.id,day,until:day+72,fee:.6,x:p.x,y:p.y};delete book.visits[p.id];book.signs++;rentLog217('业主到场授权',{owner:p.id,home:b.id,town:t.id,x:p.x,y:p.y});p.last='在自有空院签发限期住宅出租委托';
 }});}
homeRoomChoices26=function(p,c){rentOrigChoice217(p,c);rentChoice217(p,c);};
externalHost17=function(t,b){return rentLocked217(b)?(economy.rental217?.offers?.[b.id]?.occupied?null:rentPermit217(t,b)):(rentOrigHost217(t,b)||rentPermit217(t,b));};
externalStart27=function(book,offer){const owner=offer&&rentPermit217(offer.t,offer.b),ok=rentOrigStart217(book,offer);if(ok&&owner){const c=rentBook217().offers[offer.b.id];c.journey=book.issued;rentLog217('实名家庭实际启程',{home:c.home,owner:owner.id,town:c.town,journey:c.journey});}return ok;};
externalArrive27=function(bb,j,t,b){const c=economy.rental217?.offers?.[b?.id];if(!c||c.journey!==j.id||c.occupied)return rentOrigArrive217(bb,j,t,b);
 const p=rentPermit217(t,b);if(!p||j.at!==j.path.length-1||!externalTownReady27(t))return false;const old=rentAdmission217;
 try{rentAdmission217={c,t,b};const ok=rentOrigArrive217(bb,j,t,b);if(!ok)return false;
 const book=rentBook217(),lease=economy.urbanLand?.leases?.[economy.urbanLand?.serial];
 if(lease?.house!==b.id||lease.people.length!==3)throw Error('住宅出租未生成原生已入住租约');
 c.occupied=true;lease.wholeHouse217=true;lease.owner217=p.id;book.leases[lease.id]={id:lease.id,town:t.id,home:b.id,owner:p.id,journey:j.id,arrived:day,people:lease.people.slice()};book.arrivals++;
 rentLog217('三人抵达、原生租约生效',{town:t.id,home:b.id,owner:p.id,journey:j.id,lease:lease.id});return true;
 }finally{rentAdmission217=old;}};
rent14=function(t,b,payer,fee){const first=rentAdmission217?.b===b?rentAdmission217.c:null,active=!first&&Object.values(economy.urbanLand?.leases||{}).find(j=>j.house===b?.id&&j.wholeHouse217&&j.people.includes(payer.id)),who=first?.owner??active?.owner217;
 if(who==null)return rentOrigCash217(t,b,payer,fee);const owner=rentTitle217(b);if(!owner||owner.id!==who||!rentLocal217(t,owner)||!(fee>0)||owner===payer)return 0;
 const net=moveCash(payer,owner,fee*.8);recordCash(owner,net,'空院住宅租金');const tax=moveCash(payer,ensureStock(t),Math.max(0,fee-net));const ledger=rentBook217();ledger.paid+=net+tax;ledger.private+=net;ledger.municipal+=tax;
 rentLog217('实际租金交割',{town:t.id,home:b.id,payer:payer.id,owner:owner.id,net,tax});return net+tax;};
function rentFunnel217(){const rows=[];for(const b of buildings){if(b.type!=='house'||b.urban||people.some(p=>p.alive&&p.home===b.id))continue;const p=rentTitle217(b),t=cellTribe(cellAt(b.x,b.y));if(!p||!t||p.home===b.id)continue;const basic=rentEmpty217(t,b,p,economy.rental217?.offers?.[b.id]),service=basic&&rentService217(t,b);rows.push({home:b.id,owner:p.id,ownerTown:p.tribeId,siteTown:t.id,ownerHomeTown:cellTribe(lineageDwelling(p.home))?.id??null,physicalEmpty:true,legal:basic,service,canWalk:service&&urbanRoadWalk(p,b)<=28,border:service?externalEntryRoute27(b).length:0});}return rows;}

// Safeguard the actual family's lease against other *incoming* allocations, not its own births/children.
function rentLocked217(b){const c=economy.rental217?.offers?.[b?.id];if(!c)return false;
 if(c.occupied)return Object.values(economy.urbanLand?.leases||{}).some(j=>j.house===b.id&&j.wholeHouse217)||people.some(p=>p.alive&&p.home===b.id);
 return c.journey!=null&&externalRoutes17(economy.externalMigration27).some(j=>j.home===b.id&&j.id===c.journey);}
const rentOrigFree217=urbanFreeHousing,rentOrigTargets217=lineageSettleTargets,rentOrigJourney217=lineageStartJourney,rentOrigReroute217=lineageChangeDestination,rentOrigMixed217=crossHouseholdLegal24;
urbanFreeHousing=function(t,m){return rentOrigFree217(t,m).filter(b=>!rentLocked217(b));};
lineageSettleTargets=function(...args){return rentOrigTargets217(...args).filter(b=>!rentLocked217(b));};
lineageStartJourney=function(m,from,to,b,why){return rentLocked217(b)?false:rentOrigJourney217(m,from,to,b,why);};
lineageChangeDestination=function(j,m,t,b,back){return rentLocked217(b)?false:rentOrigReroute217(j,m,t,b,back);};
crossHouseholdLegal24=function(b,a,c){if(rentLocked217(b)&&a.home!==b.id&&c.home!==b.id)return false;return rentOrigMixed217(b,a,c);};