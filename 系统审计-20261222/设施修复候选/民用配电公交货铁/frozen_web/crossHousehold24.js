'use strict';
// A cross-town marriage is a relationship, not an instant move or change of citizenship.
function crossHouseholdPair24(a,b){return a?.tribeId!=null&&b?.tribeId!=null&&a.tribeId!==b.tribeId;}
function crossHouseholdBook24(){return economy.crossHousehold24??={bonds:{},settled:0,residents:0,history:[]};}
function crossHouseholdKey24(a,b){return a.id<b.id?a.id+':'+b.id:b.id+':'+a.id;}
function crossHouseholdTrace24(j,action,reason,delta={}){
 const r={day,key:j.key,action,reason,home:j.home||null,people:[...j.partners],delta};
 const book=crossHouseholdBook24();book.history.unshift(r);book.history.length=Math.min(100,book.history.length);
 worldTrace('家庭',{subject:j.partners.map(id=>registry.get(id)?.name||id).join('、'),action,reason,delta,links:{house:j.home||null,person:j.partners[0]}});
}
function crossHouseholdBond24(a,b,local=false){
 if(!local&&!crossHouseholdPair24(a,b)||!a.alive||!b.alive||a.age<30||b.age<30||a.partner||b.partner||isFamily(a,b)||isFamily(b,a))return false;
 const key=crossHouseholdKey24(a,b),j={key,partners:[a.id,b.id],formed:day,state:'waiting',home:null,members:[],retry:day};
 a.partner=b.id;b.partner=a.id;a.partners.push(b.id);b.partners.push(a.id);a.relations[b.id]=b.relations[a.id]=.94;marriages++;
 crossHouseholdBook24().bonds[key]=j;
 if(local){
  j.local28=true;
  memory(a,'与 '+b.name+' 结为伴侣');memory(b,'与 '+a.name+' 结为伴侣');
  crossHouseholdTrace24(j,'成立家庭','保留原住址，寻找能共同入住的住所');
  return true;
 }
 memory(a,'和 '+b.name+' 建立跨部落伴侣关系，继续保有原部落身份');
 memory(b,'和 '+a.name+' 建立跨部落伴侣关系，继续保有原部落身份');
 crossHouseholdTrace24(j,'成立跨部落家庭','关系成立；未分配床位前各自保留住所与监护关系');
 return true;
}
function crossHouseholdChildren24(a,b){
 const parents=new Set([a.id,b.id]);
 return [...new Set([...(a.children||[]),...(b.children||[])])].map(id=>registry.get(id))
  .filter(q=>q?.alive&&q.age<30&&(q.parents||[]).some(id=>parents.has(id)))
  .filter(q=>!(q.parents||[]).some(id=>{
   const g=registry.get(id);
   return g?.alive&&g.age>=30&&g.health>0&&!parents.has(id)&&q.home&&g.home===q.home&&!lineageInTransit(g)&&!g.urbanMove;
  })).sort((p,q)=>p.id-q.id);
}
function crossHouseholdBeds24(home,exclude=null){
 return Object.values(economy.crossHousehold24?.bonds||{}).filter(j=>j.key!==exclude&&j.state==='moving'&&j.home===home?.id&&j.hold>=day)
  .reduce((n,j)=>n+j.members.filter(m=>registry.get(m.id)?.alive&&registry.get(m.id)?.home!==home.id).length,0);
}
function crossHouseholdLegal24(home,a,b){
 if(home?.type!=='house')return false;
 const jurisdiction=cellTribe(cellAt(home.x,home.y))?.id;
 if(jurisdiction!==a.tribeId&&jurisdiction!==b.tribeId)return false;
 // Market-rate municipal leases remain governed by the existing housing allocator.
 // A partner already living in the urban home keeps its existing lease; a
 // spouse moving in does not create a second dwelling or a new rent charge.
 if(a.tribeId===b.tribeId){
  if(home.urban){
   if(home.urban.town!==a.tribeId)return false;
   if(home.id===a.home||home.id===b.home)return true;
   return !!urbanRentOffer(home,[a,b],tribeOf(a));
  }
  if(home.id===a.home||home.id===b.home)return true;
  const owner=registry.get(economy.valley?.houses?.[home.id]?.owner);
  if(owner?.alive&&owner!==a&&owner!==b||economy.lineage?.titles?.[home.id])return false;
 }
 return !home.urban;
}
function crossHouseholdBusy24(p){return !!(p.urbanMove||lineageInTransit(p));}
function crossHouseholdPlan24(j,a,b,members){
 if(members.some(crossHouseholdBusy24)||a.hunger||b.hunger||a.food<2||b.food<2)return false;
 const candidates=buildings.filter(h=>crossHouseholdLegal24(h,a,b)&&(h.id===a.home||h.id===b.home||!residentsAtHome182(h.id).length))
  .map(h=>({h,count:members.filter(p=>p.home!==h.id).length,dist:Math.max(...members.map(p=>dist(p,h)))}))
  .filter(x=>x.dist<=25&&lineageVacancy(x.h)>=x.count).sort((x,y)=>Number(lineageVacancy(x.h)===x.count)-Number(lineageVacancy(y.h)===y.count)||x.count-y.count||x.dist-y.dist||x.h.id-y.h.id);
 const best=candidates.slice(0,12).find(({h})=>members.every(p=>commuteOnSite(p,h)||lineagePath(p,h).length>0));
 if(!best)return false;
 j.home=best.h.id;j.members=members.map(p=>({id:p.id,origin:p.home??null}));j.state='moving';j.hold=day+18;
 crossHouseholdTrace24(j,'预留合住房床','双方可依法到达；尚未改变住址',{beds:best.count});
 return true;
}
function crossHouseholdRelease24(j,state,reason){
 if(j.state===state)return;
 crossHouseholdTrace24(j,state==='war'?'战争暂停合住':'释放未入住床位',reason);
 j.state=state;j.home=null;j.members=[];j.retry=day+4;
}
function crossHouseholdEnsure24(book){
 // 分居伴侣可能来自迁居、外来家庭或住房分配后的拆分；没有登记的伴侣关系
 // 永远不会进入合住流程，生育也因 separate 状态被阻断。先为所有实际分居
 // 的伴侣补登记/重开合住，再交给原有床位与通路校验。
 for(const p of people){
  if(!p.alive||p.home==null||p.partner==null||p.id>p.partner)continue;
  const q=registry.get(p.partner);
  if(!q?.alive||q.partner!==p.id||q.home==null||p.home===q.home)continue;
  const key=crossHouseholdKey24(p,q);let j=book.bonds[key];
  if(!j){j=book.bonds[key]={key,partners:[p.id,q.id],formed:day,state:'waiting',home:null,members:[],retry:day,local28:p.tribeId===q.tribeId};continue;}
  if(j.state==='settled'||j.state==='closed'){j.state='waiting';j.home=null;j.members=[];j.retry=day;}
 }
 for(const j of Object.values(book.bonds)){
  if(j.state!=='settled')continue;
  const [a,b]=j.partners.map(id=>registry.get(id));
  if(a?.alive&&b?.alive&&a.partner===b.id&&b.partner===a.id&&a.home!=null&&b.home!=null&&a.home!==b.home){
   j.state='waiting';j.home=null;j.members=[];j.retry=day;
  }
 }
}
function crossHouseholdAdvance24(){
 const book=crossHouseholdBook24();if(!book)return;
 crossHouseholdEnsure24(book);
 for(const j of Object.values(book.bonds)){
  if(j.state==='closed'||j.state==='settled')continue;
  const [a,b]=j.partners.map(id=>registry.get(id));
  if(!a?.alive||!b?.alive||a.partner!==b.id||b.partner!==a.id){crossHouseholdRelease24(j,'closed','原有伴侣关系已自然结束或有人离世');continue;}
  if(crossHouseholdPair24(a,b)&&relationOf(a.tribeId,b.tribeId).state==='战争'){
   crossHouseholdRelease24(j,'war','停止跨部落迁居；伴侣、监护、原住所都不改变');continue;
  }
  const members=[a,b,...crossHouseholdChildren24(a,b)];
  if(j.state==='moving'){
   const home=lineageDwelling(j.home),actual=new Set(members.map(p=>p.id));
   const need=members.filter(p=>p.home!==j.home).length;
   if(!crossHouseholdLegal24(home,a,b)||j.hold<day||actual.size!==j.members.length||j.members.some(x=>
     !actual.has(x.id)||(registry.get(x.id)?.home??null)!==x.origin)||members.some(crossHouseholdBusy24)||
     lineageVacancy(home,0,0,j.key)<need||
     members.some(p=>!commuteOnSite(p,home)&&!lineagePath(p,home).length)){
      crossHouseholdRelease24(j,'waiting','住房、监护、通路或预留时限变化，原住址不改');continue;
   }
   if(!members.every(p=>commuteOnSite(p,home)))continue;
   if(home.urban){
    const town=tribeOf(a),offer=town&&urbanRentOffer(home,[a,b],town);
    if(!offer){crossHouseholdRelease24(j,'waiting','住房使用费暂时不足');continue;}
    const paid=moveCash(offer.payer,ensureStock(town),offer.fee);
    recordCash(offer.payer,-paid,'合住使用费');urbanLandBook().rent+=paid;
   }
   for(const p of members)p.home=home.id;
   j.state='settled';j.settled=day;book.settled++;book.residents+=need;
   crossHouseholdTrace24(j,'家庭实际合住','应迁成员已全到场；父母监护、土地和各自部落身份保留',{residents:need});
   continue;
  }
  if(day>=j.retry){
   if(!crossHouseholdPlan24(j,a,b,members)){j.state='waiting';j.retry=day+4;}
  }
 }
}
function crossHouseholdChoices24(p,choices){
 if(!economy.crossHousehold24||p.hunger||p.food<1.5||crossHouseholdBusy24(p))return;
 const j=Object.values(economy.crossHousehold24.bonds).find(j=>j.state==='moving'&&j.hold>=day&&j.members.some(m=>m.id===p.id&&(p.home??null)===m.origin));
 if(!j)return;
 const a=registry.get(j.partners[0]),b=registry.get(j.partners[1]);
 if(!a?.alive||!b?.alive||crossHouseholdPair24(a,b)&&relationOf(a.tribeId,b.tribeId).state==='战争')return;
 const home=lineageDwelling(j.home);if(!crossHouseholdLegal24(home,a,b))return;
 choices.push({name:'去合住的家',score:11.6,reason:'已有合法床位，成员全部实际到场才办理合住',perform:()=>{
  if(!commuteOnSite(p,home)){moveToward(p,home.x,home.y,3,'walk');p.last='前往拟合住的住所';}
  else p.last='在拟合住处等同行家人';
 }});
}
function crossHouseholdSummary24(){
 const b=economy.crossHousehold24;
 return {settled:b?.settled||0,residents:b?.residents||0,
   bonds:Object.values(b?.bonds||{}).map(j=>({...j,partners:[...j.partners],members:j.members.map(p=>({...p}))}))};
}
