'use strict';

// Scope: municipal houses and small workshops, not a general speculative land market.
// A plan competes for a real footprint and stock, then actual residents work on site.
const URBAN_DV=Object.freeze({urbanHome:{type:'house',wood:5,money:8,labor:4},urbanWorkshop:{type:'workshop',wood:8,money:12,labor:6}});
const URBAN_ADULT=30, URBAN_HORIZON=18;
const URBAN_APARTMENTS142={48:{type:'house',wood:20,money:24,labor:11},64:{type:'house',wood:26,money:34,labor:14},24:{type:'house',wood:10,money:12,labor:6},32:{type:'house',wood:14,money:18,labor:8}};
function urbanApartmentCap142(t){
 if(!t.knowledge.includes('machinery')||!t.knowledge.includes('masonry'))return 0;
 if(t.grid?.deliveryRatio>.5&&t.knowledge.includes('sanitation')){
  if(era16(t)>=9)return 64;
  if(era16(t)>=7)return 48;
 }
 return t.knowledge.includes('power')&&t.grid?.delivered>0?32:24;
}
function attainableRooms16(t){
 const cap=urbanApartmentCap142(t);
 const stock=ensureStock(t);
 for(const size of [64,48,32,24]){
  const terms=URBAN_APARTMENTS142[size];
  if(size<=cap&&stock.wood>=terms.wood&&stock.money>=terms.money)return size;
 }
 return 0;
}
function urbanTerms142(kind,rooms){
 if(rooms)return kind==='urbanHome'?URBAN_APARTMENTS142[rooms]:null;
 return URBAN_DV[kind];
}
function urbanLandBook(){return economy.urbanLand??={requests:{},projects:{},leases:{},waiting:{},moves:{},serial:0,landSpent:0,rent:0,settled:0,regions:{}};}
function urbanLandCity(b,t){
 const town=cellTribe(cellAt(b.x,b.y));
 return (town?.id??null)===t.id;
}
function urbanLandFootprint(type,p){
 const d=buildingTypes[type],out=[];
 if(!d||!Number.isInteger(p.x)||!Number.isInteger(p.y))return out;
 for(let y=p.y;y<p.y+d.h;y++)for(let x=p.x;x<p.x+d.w;x++){
  const c=cellAt(x,y);if(!c)return [];out.push(c);
 }
 return out;
}
function urbanLandOverlap(a,b){
 const x=buildingTypes[a.type],y=buildingTypes[b.type];
 return x&&y&&a.x<b.x+y.w&&a.x+x.w>b.x&&a.y<b.y+y.h&&a.y+x.h>b.y;
}
function urbanLandClaimed(t,p,except=null){
 for(const q of tribes)for(const rule of [q.project,...(q.orders||[])]){
  if(rule&&urbanLandOverlap(p,rule))return true;
 }
 for(const rule of Object.values(economy.civicProjects?.open||{})){
  if(rule.id!==except&&((rule.land&&urbanLandOverlap(p,rule.land))||(rule.utility&&urbanLandOverlap(p,rule.utility))))return true;
 }
 return tribes.some(q=>q.outpost&&urbanLandOverlap(p,{...q.outpost,type:'farm'}));
}
function urbanSiteLegal(t,p,except=null){
 if(!p||!tileFree(p.type,p.x,p.y)||urbanLandClaimed(t,p,except))return false;
 const plot=urbanLandFootprint(p.type,p);
 return !!plot.length&&plot.every(c=>territory[tileKey(c.x,c.y)]===t.id&&groundHeight(c.x,c.y)<.45);
}
function urbanRoadWalk(a,b){
 const x=cellAt(a?.x,a?.y),y=cellAt(b?.x,b?.y);
 if(!x||!y||x.water||y.water)return Infinity;
 if(a.x===b.x&&a.y===b.y)return 0;
 const p=travelPath(tileKey(a.x,a.y),tileKey(b.x,b.y),1);
 return p.length?p.length-1:Infinity;
}
function urbanHousingGroup(p,t){
 const adult=p.age>=URBAN_ADULT;
 if(!adult&&members(p).some(q=>q.alive&&q.age>=URBAN_ADULT&&!q.home&&q.tribeId===t.id))return [];
 if(adult&&p.partner&&p.partner<p.id){
  const partner=registry.get(p.partner);
  if(partner?.alive&&!partner.home&&partner.tribeId===t.id)return [];
 }
 const selected=[p];
 if(adult){
  const partner=registry.get(p.partner);
  if(partner?.alive&&!partner.home&&partner.tribeId===t.id&&!lineageInTransit(partner))selected.push(partner);
  const children=new Set(selected.flatMap(q=>q.children||[]));
  for(const id of children){
   const q=registry.get(id);
   if(q?.alive&&q.age<URBAN_ADULT&&!q.home&&q.tribeId===t.id&&!lineageInTransit(q))selected.push(q);
  }
 }
 return selected;
}
function urbanBeds(b,exclude=0){
 const moves=Object.values(economy.urbanLand?.moves||{});
 return moves.filter(x=>x.house===b.id&&x.id!==exclude).reduce((n,q)=>n+q.people.length+(q.roomMargin142||0),0);
}
function urbanRentOffer(b,m,t){
 if(!b.urban)return {fee:0,payer:m.find(p=>p.age>=URBAN_ADULT)||m[0]};
 if(b.urban.town!==t.id)return null;
 const fee=b.urban.fee;
 const payer=m.filter(p=>p.age>=URBAN_ADULT&&p.money>=fee+2.5&&p.food>=2&&!p.loan)
  .sort((a,b)=>b.money-a.money||a.id-b.id)[0];
 return payer?{fee,payer}:null;
}
function urbanFreeHousing(t,m){
 return buildings.filter(b=>b.type==='house'&&urbanLandCity(b,t)&&lineageVacancy(b)>=m.length&&(!b.urban||b.urban.town===t.id));
}
function urbanHousingStock(t,m){
 return urbanFreeHousing(t,m)
  .filter(b=>(!b.urban||b.urban.town===t.id)&&urbanRentOffer(b,m,t));
}
function urbanNearbyJobs(t,m){
 const by=new Map();
 for(const p of m){
  const f=economy.firms.find(f=>f.id===p.finance?.job&&f.tribe===t.id&&f.money>=f.wage);
  if(f)by.set(f.id,{weight:(by.get(f.id)?.weight||0)+1,f});
 }
 return [...by.values()].sort((a,b)=>b.weight-a.weight||a.f.id-b.f.id).slice(0,2).map(x=>({x:x.f.x,y:x.f.y,weight:Math.min(4,x.weight),use:'实际岗位'}));
}
function urbanFamilyTown24(a,b){
 if(!a||!b||!a.home||a.home!==b.home)return null;
 if(a.tribeId===b.tribeId)return tribeOf(a);
 const local=crossKinTownAtHome24(a.home);
 if(!local||!crossKinOrigins24(a,b).includes(local.id)||relationOf(a.tribeId,b.tribeId).state==='战争')return null;
 return local;
}
function urbanMixedRoomGroup24(t,m,origin){
 const adults=m.filter(p=>p?.alive&&p.age>=URBAN_ADULT&&p.home===origin);
 for(const a of adults){
  const b=adults.find(p=>p.id===a.partner&&p.partner===a.id);
  if(!b||a.tribeId===b.tribeId||urbanFamilyTown24(a,b)?.id!==t.id)continue;
  if(m.every(p=>p?.alive&&p.home===origin&&(p===a||p===b||p.age<URBAN_ADULT&&
    p.parents?.some(id=>id===a.id||id===b.id)&&!p.parents.some(id=>{
     const q=registry.get(id);return q!==a&&q!==b&&q?.alive&&q.age>=URBAN_ADULT&&q.home===origin;
    }))))return true;
 }
 return false;
}
function urbanFamilyRoomNeed(a,b){
 const t=urbanFamilyTown24(a,b);
 if(!t)return;
 const n=urbanLandBook();(n.requests??={})['family:'+a.id]={town:t.id,day,a:a.id,b:b.id,home:a.home};
}
function urbanOriginGroup(R,t){
 const a=registry.get(R.a),b=registry.get(R.b);
 if(!a?.alive||!b?.alive||a.home!==R.home||b.home!==R.home||a.partner!==b.id||b.partner!==a.id||
  urbanFamilyTown24(a,b)?.id!==t.id||![a,b].every(p=>!p.urbanMove&&!lineageInTransit(p)&&p.food>=2))return [];
 const children=new Set([...(a.children||[]),...(b.children||[])]);
 const group=[a,b,...[...children].map(i=>registry.get(i)).filter(p=>p?.alive&&p.age<URBAN_ADULT&&p.home===a.home)];
 if(group.some(p=>p.urbanMove||lineageInTransit(p))||group.some(p=>p.age<URBAN_ADULT&&(p.parents||[]).some(id=>{const q=registry.get(id);return q?.alive&&q.home===R.home&&!group.includes(q);}))||lifeBook().houses[a.home]?.crop>0||
    group.some(p=>p.tribeId!==t.id)&&!urbanMixedRoomGroup24(t,group,R.home))return [];
 const all=residentsAtHome182(a.home);
 if(lineageVacancy(lineageDwelling(R.home))>0||!all.length)return [];
 return group;
}
function urbanLandDemand(t){
 const m=livingMembers(t).filter(p=>p.alive&&!lineageInTransit(p)),seen=new Set();
 const housing=[];
 for(const p of m){
  if(p.home||p.urbanMove||seen.has(p.id))continue;
  const group=urbanHousingGroup(p,t).filter(q=>!seen.has(q.id)&&!q.urbanMove);
  if(!group.length)continue;
  group.forEach(q=>seen.add(q.id));housing.push(group);
 }
 const cramped=Object.values(economy.urbanLand?.requests||{}).filter(x=>x.town===t.id&&day-x.day<=18).sort((a,b)=>a.a-b.a)
  .map(x=>urbanOriginGroup(x,t)).filter(x=>x.length);
 const waiting=housing.flat();
 const paidJobs=urbanNearbyJobs(t,m);
 const firm=economy.firms.filter(f=>{
  const users=m.filter(p=>p.finance?.job===f.id);
  return f.tribe===t.id&&f.sector==='tools'&&!f.urbanSite&&f.age>=5&&users.length>0&&
   (f.salesAvg>0||f.output>0||f.shifts>0)&&f.money>=f.wage&&
   !buildings.some(b=>b.type==='workshop'&&commuteOnSite(f,b));
 }).sort((a,b)=>(b.salesAvg||0)-(a.salesAvg||0)||a.id-b.id)[0]||null;
 return {people:m,housing,cramped,waiting,paidJobs,firm};
}
function urbanLandCandidates(t,kind,demand,limit=14){
 const terms=URBAN_DV[kind];if(!terms)return [];
 const res=kind==='urbanHome';
 const workforce=res?[...demand.waiting,...demand.cramped.flat()]:demand.people.filter(p=>p.finance?.job===demand.firm?.id);
 const laborAnchors=[...workforce].sort((a,b)=>b.age-a.age||a.id-b.id).slice(0,3)
  .map(p=>({x:p.x,y:p.y,weight:1,use:res?'待安置居民':'实际员工'}));
 if(!laborAnchors.length)return [];
 const jobs=res?demand.paidJobs:[],clinic=res?buildings.filter(b=>b.type==='clinic'&&urbanLandCity(b,t)).sort((a,b)=>dist(a,t)-dist(b,t)||a.id-b.id)[0]:null;
 const anchors=[...laborAnchors,...jobs,...(clinic?[{x:clinic.x,y:clinic.y,weight:.5,use:'当前医馆地点（不保证营业）'}]:[])];
 if(!res){
  const market=buildings.filter(b=>b.type==='market'&&urbanLandCity(b,t)).sort((a,b)=>dist(a,t)-dist(b,t)||a.id-b.id)[0];
  if(market)anchors.push({x:market.x,y:market.y,weight:1,use:'交易地点'});
 }
 const a=[...anchors],sites=[],radius=Math.min(24,9+Math.floor(Math.sqrt(demand.people.length)/3));
 for(let y=Math.max(0,t.y-radius);y<=Math.min(H-1,t.y+radius);y++)for(let x=Math.max(0,t.x-radius);x<=Math.min(W-1,t.x+radius);x++){
  const q={type:terms.type,x,y};
  if(!urbanSiteLegal(t,q))continue;
  const plot=urbanLandFootprint(q.type,q);
  const foodPotential=plot.reduce((n,c)=>n+c.foodCap,0);
  const capital=plot.reduce((n,c)=>n+c.woodCap,0);
  const opportunity=.14*foodPotential+.05*capital+v10LandPenalty(t,q,q.type);
  const approx=a.reduce((n,i)=>n+dist(i,q)*i.weight,0)/a.reduce((n,i)=>n+i.weight,0)+opportunity;
  sites.push({...q,approx,foodPotential,woodPotential:capital,opportunity});
 }
 return sites.sort((a,b)=>a.approx-b.approx||a.y-b.y||a.x-b.x).slice(0,limit*2).map(q=>{
  const access=a.map(o=>({type:o.use,steps:urbanRoadWalk(q,o),weight:o.weight}));
  if(access.slice(0,laborAnchors.length).some(k=>!Number.isFinite(k.steps))||
   access.slice(laborAnchors.length).some(k=>k.type==='实际岗位'&&!Number.isFinite(k.steps)))return null;
  const steps=access.reduce((n,i)=>n+Math.min(36,i.steps)*i.weight,0)/a.reduce((n,i)=>n+i.weight,0);
  return {...q,access:access.map(x=>({type:x.type,steps:Number.isFinite(x.steps)?x.steps:null})),steps,score:steps+q.opportunity};
 }).filter(Boolean).sort((a,b)=>a.score-b.score||a.foodPotential-b.foodPotential||a.y-b.y||a.x-b.x);
}
function urbanLandOffer(t){
 const d=urbanLandDemand(t),b=urbanLandBook();
 if(day<8||b.regions[t.id]?.retry>day)return null;
 const request=(kind,n,why,target,rooms=0)=>{
  const q=urbanLandCandidates(t,kind,d);
  if(!q.length)return null;
  const best=q[0],terms=urbanTerms142(kind,rooms);
  return {kind,...terms,food:0,land:{...best,rooms142:rooms,comparison:q.at(1)?{x:q[1].x,y:q[1].y,score:q[1].score,steps:q[1].steps,foodPotential:q[1].foodPotential}:null,requests:n,firm:target??null},
   why:why+'；选 '+best.x+','+best.y+'，实际步行评分 '+best.steps.toFixed(1)+'，占用原粮食产能 '+best.foodPotential.toFixed(1)};
 };
 // Available, reachable stock must be tried before more construction is proposed.
 const waiting=d.housing.filter(g=>!urbanHousingStock(t,g).some(b=>g.every(p=>urbanRoadWalk(p,b)<=28)));
 if(waiting.length){
  const shortage=waiting.reduce((n,g)=>n+g.length,0),rooms=shortage>=8?attainableRooms16(t):0;
  const offer=request('urbanHome',shortage,rooms?'本地缺少 '+shortage+' 个可住床位，拟建 '+rooms+' 床公寓':'待安置居民无法使用现有本地床位',null,rooms);
  if(offer)return offer;
 }
 if(d.cramped.length){
  const capacity=attainableRooms16(t),normal=wilderness()&&t.urban>=2?9:8;
  const constrained=d.cramped.filter(g=>g.length<(capacity||normal)&&!urbanHousingStock(t,g).some(b=>b.id!==g[0].home&&lineageVacancy(b)>g.length&&g.every(p=>urbanRoadWalk(p,b)<=28)));
  if(constrained.length){
   const rooms=capacity&&(constrained.length>=3||constrained.some(g=>g.length>=normal))?capacity:0;
   const offer=request('urbanHome',constrained.length,rooms?'拥挤家庭缺可整户入住的住房，拟建 '+rooms+' 床公寓':'已有家庭因满员无法增加一个床位，且找不到可整户移动的余量',null,rooms);
   if(offer)return offer;
  }
 }
 // Reserve growth housing through the ordinary site, treasury, vote and construction checks.
 if(day%3===t.id%3&&ensureStock(t).money>=12&&ensureStock(t).wood>=5){
  const gap=metroHousingNeed17(t,d);
  if(gap>0){
   d.waiting=d.people.filter(p=>p.age>=30&&p.health>=50).slice(0,3);
   const offer=request('urbanHome',gap,'稳定供粮但缺少可出租整户床位，预留迁入住房',null,attainableRooms16(t));
   if(offer)return offer;
  }
 }
 return d.firm&&siteReady('workshop',t)?request('urbanWorkshop',companyJobs(d.firm).length,'已有营业和雇员的工具作坊没有实际用房',d.firm.id):null;
}
function urbanGovAccept(t,j,o){
 const p=o.land,c=urbanTerms142(j.kind,p?.rooms142);
 if(!c||!p||p.rooms142>urbanApartmentCap142(t)||c.type!==p.type||j.wood!==c.wood||j.money!==c.money||j.labor!==c.labor||j.food!==0||!urbanSiteLegal(t,p))return false;
 if(j.kind==='urbanWorkshop'&&!economy.firms.some(f=>f.id===p.firm&&f.tribe===t.id&&f.sector==='tools'&&!f.urbanSite))return false;
 j.land=p;
 const b=urbanLandBook();
 b.regions[t.id]={retry:day+20,last:j.id};
 worldTrace('用地',{subject:t.name,action:'地块进入竞选程序',reason:o.why,delta:{foodCapacity:p.foodPotential,walking:p.steps},links:{town:t.id,proposal:j.id}});
 return true;
}
function urbanGovValid(t,j){
 return !!j.land&&(!j.land.rooms142||!!urbanTerms142(j.kind,j.land.rooms142))&&urbanSiteLegal(t,j.land,j.id)&&
   (j.kind!=='urbanWorkshop'||economy.firms.some(f=>f.id===j.land.firm&&f.tribe===t.id&&f.sector==='tools'&&!f.urbanSite));
}
function urbanGovOnsite(p,t,j){
 if(!urbanGovValid(t,j))return false;
 const q=j.land;
 if(p.x>=q.x&&p.x<q.x+buildingTypes[q.type].w&&p.y>=q.y&&p.y<q.y+buildingTypes[q.type].h)return true;
 if(urbanRoadWalk(p,q)<Infinity){
  moveToward(p,q.x,q.y,3,'walk');p.last='步行前往 '+q.x+','+q.y+' 工地';
 }
 return false;
}
function urbanGovFinish(t,j){
 const p=j.land,c=urbanTerms142(j.kind,p?.rooms142);
 if(!c||j.phase!=='work'||j.used!==c.labor||j.escrow?.wood!==c.wood||Math.abs(j.escrow.money)>1e-8||!urbanGovValid(t,j))return false;
 if(Object.values(j.workers).reduce((s,k)=>s+k,0)!==c.labor)return false;
 const book=urbanLandBook();
 if(book.projects[j.id])return false;
 const b=makeBuilding(c.type,p.x,p.y);
 if(!b)return false;
 b.stage=p.rooms142?(p.rooms142>=48?7:p.rooms142===32?6:5):Math.min(2,t.urban||0);
 b.urban={town:t.id,proposal:j.id,opened:day,fee:(j.kind==='urbanHome'?.6:0)};
 if(p.rooms142)b.apartment142={beds:p.rooms142,project:j.id};
 if(j.kind==='urbanWorkshop'){
  const f=economy.firms.find(f=>f.id===p.firm);
  f.x=b.x;f.y=b.y;f.urbanSite=b.id;
 }
 book.projects[j.id]={day,town:t.id,id:j.id,site:b.id,type:c.type,rooms142:p.rooms142||0,x:p.x,y:p.y,labor:j.used,wood:j.wood,paid:j.money,foodPotential:p.foodPotential,steps:p.steps,access:p.access,comparison:p.comparison};
 book.landSpent+=p.foodPotential;
 worldTrace('用地',{subject:t.name,action:j.kind==='urbanHome'?'新住房验收，尚需居民实际入住':'真实工坊启用，原企业迁入',reason:'实际财政与木料已支出，施工班都在地块；没有自动增发工资、库存或岗位。',delta:{wood:j.wood,labor:j.used,money:j.money,landFoodPotential:p.foodPotential},links:{town:t.id,proposal:j.id,site:b.id}});
 return true;
}
function urbanApplyHousing(t,m,home,origin=null){
 const b=urbanLandBook(),want=urbanRentOffer(home,m,t);
 if(!want||!m.length||home.id===origin||urbanPendingHome(m,origin)||m.some(p=>!p.alive||(p.home||null)!==origin||p.urbanMove||lineageInTransit(p))||
 (m.some(p=>p.tribeId!==t.id)&&!(origin!=null&&urbanMixedRoomGroup24(t,m,origin)))||
 (!urbanHousingStock(t,m).includes(home)||lineageVacancy(home)<m.length+Number(origin!=null))||m.some(p=>urbanRoadWalk(p,home)>28))return false;
 const id=++b.serial;
 b.moves[id]={id,town:t.id,house:home.id,people:m.map(p=>p.id),payer:want.payer.id,fee:want.fee,origin,roomMargin142:Number(origin!=null),hold:day+URBAN_HORIZON};
 for(const p of m)p.urbanMove=id;
 worldTrace('住房',{subject:t.name,action:'保留真实床位',reason:'符合可达性、空位与费用要求；不完成实际到场则不收费。',delta:{beds:m.length,rent:want.fee},links:{town:t.id,site:home.id,person:want.payer.id}});
 return true;
}
function urbanPendingHome(group,home){
 const ids=new Set(group.map(p=>p.id));
 // Personal prepaid orders have durable custody and forward to the same
 // living buyer after moving. Household relief remains tied to its address.
 return lifeBook().orders.some(o=>{
  if(o.rescue)return ids.has(o.who)||!!home&&o.home===home;
  if(!ids.has(o.who))return false;
  const original=o.pickupSite??o.path?.at(-1);
  return !(registry.get(o.who)?.alive&&cells[original]&&!cells[original].water&&
   (o.amount>0||o.custodyWaiting)&&o.path?.length);
 });
}
function urbanMoveChoice(p,choices){
 if(!p.urbanMove)return;
 const j=economy.urbanLand?.moves[p.urbanMove],b=buildings.find(x=>x.id===j?.house);
 if(!b||(p.home||null)!==j.origin||p.hunger||p.food<1.5||commuteOnSite(p,b))return;
 choices.push({name:'前往保留的住所',score:9.3+(p.age<URBAN_ADULT?1:0),reason:'有真实空位，所有登记成员到场后才开始居住与计费。',perform:()=>{
  moveToward(p,b.x,b.y,4,'walk');p.last='步行前往住所 · '+b.x+','+b.y;
 }});
}
function urbanHousingAdvance(){
 const book=urbanLandBook(),blockers=book.blockers??={};
 for(const [key,r] of Object.entries(book.requests))if(day-r.day>18)delete book.requests[key];
 for(const j of Object.values(book.moves)){
  const home=buildings.find(x=>x.id===j.house),t=tribes.find(x=>x.id===j.town),m=j.people.map(id=>registry.get(id));
  const valid=home&&t&&urbanLandCity(home,t)&&day<=j.hold&&m.every(p=>p?.alive&&(p.home||null)===j.origin&&!lineageInTransit(p))&&
   (m.every(p=>p.tribeId===t.id)||j.origin!=null&&urbanMixedRoomGroup24(t,m,j.origin));
  const done=valid&&m.every(p=>commuteOnSite(p,home)),s=valid?ensureStock(t):null,payer=registry.get(j.payer);
  if(valid&&(!done||urbanPendingHome(m,j.origin)||(j.fee>0&&payer?.money<j.fee+2.5)||lineageVacancy(home,0,j.id)<m.length+(j.roomMargin142||0)))continue;
  if(done){
   if(j.fee>0){
    const paid=moveCash(payer,s,j.fee);recordCash(payer,-paid,'住房使用费');book.rent+=paid;
    book.leases[j.id]={...j,due:day+10,unpaid:0};
   }
   for(const p of m)p.home=home.id;
   book.settled+=m.length;
   worldTrace('住房',{subject:t.name,action:'实际落户',reason:'家庭成员已真实到场才更新入住，费用进入当地公库。',delta:{residents:m.length,money:j.fee},links:{town:t.id,site:home.id,person:payer?.id}});
  }
  for(const p of m)if(p?.urbanMove===j.id)delete p.urbanMove;
  delete book.moves[j.id];
 }
 for(const [key,j] of Object.entries(book.leases)){
  const t=tribes.find(t=>t.id===j.town),home=buildings.find(b=>b.id===j.house),peopleHere=j.people.map(id=>registry.get(id)).filter(p=>p?.alive&&p.home===j.house);
  if(!t||!home||!peopleHere.length||!urbanLandCity(home,t)){delete book.leases[key];continue;}
  if(day<j.due)continue;
  j.due=day+10;
  const payer=peopleHere.filter(p=>p.age>=URBAN_ADULT&&p.money>=j.fee+2.5).sort((a,b)=>b.money-a.money||a.id-b.id)[0];
  if(!payer){j.unpaid++;continue;} // Explicit hardship waiver, not a manufactured balance or eviction.
  const fee=t.rentLaw==='ceiling'?Math.min(j.fee,home.urban?.fee??j.fee):clamp(home.urban?.fee??j.fee,j.fee*.95,j.fee*1.05);
  if(payer.money<fee+2.5){j.unpaid++;continue;}
  j.fee=fee;const paid=rent14(t,home,payer,fee);recordCash(payer,-paid,'住房使用费');book.rent+=paid;
 }
 for(const t of activeTribes()){
  if(day%4!==t.id%4)continue;
  const stats=blockers[t.id]={day,none:0,price:0,route:0,pendingGoods:0};
  const need=urbanLandDemand(t),groups=[...need.housing.map(people=>({people,origin:null})),...need.cramped.map(people=>({people,origin:people[0].home}))];
  for(const {people:group,origin} of groups){
   const options=urbanHousingStock(t,group).filter(b=>b.id!==origin&&(!origin||lineageVacancy(b)>group.length)).map(b=>({b,path:group.map(p=>urbanRoadWalk(p,b))})).filter(x=>x.path.every(d=>d<=28));
   options.sort((a,b)=>Math.max(...a.path)-Math.max(...b.path)+(a.b.urban?.fee||0)-(b.b.urban?.fee||0)||a.b.id-b.b.id);
   if(options.length){
    if(!urbanApplyHousing(t,group,options[0].b,origin)&&urbanPendingHome(group,origin))stats.pendingGoods+=group.length;
    continue;
   }
   const places=urbanFreeHousing(t,group).filter(b=>b.id!==origin&&(!origin||lineageVacancy(b)>group.length));
   if(!places.length)stats.none+=group.length;
   else if(!places.some(b=>urbanRentOffer(b,group,t)))stats.price+=group.length;
   else stats.route+=group.length;
  }
 }
}
function urbanLandDestroyed(b){
 for(const f of economy.firms.filter(f=>f.urbanSite===b.id))closeFirm(f,registry.get(f.owner));
}
function urbanLandSummary(){
 const b=economy.urbanLand||{},project=Object.values(b.projects||{}),recent=Object.values(b.blockers||{}).filter(v=>day-v.day<=3);
 return {homes:project.filter(j=>j.type==='house').length,apartments:project.filter(j=>j.rooms142&&buildings.some(b=>b.id===j.site)).length,apartmentBeds:totalOf(buildings.filter(b=>b.apartment142&&b.type==='house'),b=>homeSize(b)),shops:project.filter(j=>j.type==='workshop').length,settled:b.settled||0,
  pending:Object.keys(b.moves||{}).length,noBed:totalOf(recent,x=>x.none),unaffordable:totalOf(recent,x=>x.price),noPath:totalOf(recent,x=>x.route),goodsPending:totalOf(recent,x=>x.pendingGoods),leases:Object.keys(b.leases||{}).length,rent:b.rent||0,foodPotential:b.landSpent||0,
  homeless:people.filter(p=>p.alive&&!p.home&&!lineageInTransit(p)).length,projects:project.slice(-5).reverse()};
}

