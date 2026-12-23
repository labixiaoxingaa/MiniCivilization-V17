'use strict';
const freightCorridorMemo142=new WeakMap();
function freightCorridor142(t,project=false){
 if(!civilFreightTech(t)||!transport?.civilFreight)return null;
 const cached=freightCorridorMemo142.get(t),f=transport.civilFreight;
 if(!project&&cached?.day===day&&cached.rev===networkRevision)return cached.row;
 const existing=Object.values(f.vehicles||{}).filter(v=>v.town===t.id);
 const row=corridors28(t).flatMap(r=>{
  const trunk=civilFreightTrunk(r.path);if(!trunk)return [];
  const options=[trunk.main[0],trunk.main.at(-1)].filter(k=>cellTribe(cells[k])?.id===t.id&&!existing.some(v=>v.home===k));
  const total=totalOf(r.days.filter(x=>day-x.day<=(project?119:30)),x=>x.units),days=r.days.filter(x=>day-x.day<=(project?119:30)).length;
  return days>=2&&total>=6?options.map(terminal=>({terminal,path:r.path,days,total,trunk:trunk.main.length-1})):[];
 }).sort((a,b)=>b.total-a.total||b.days-a.days||a.path.indexOf(a.terminal)-b.path.indexOf(b.terminal)||a.terminal-b.terminal)[0]||null;
 if(!project)freightCorridorMemo142.set(t,{day,rev:networkRevision,row});return row;
}
function freightWorkshop142(t,terminal){
 return buildings.filter(b=>b.type==='workshop'&&cellTribe(cellAt(b.x,b.y))?.id===t.id)
  .map(b=>[b,truckYard28({...b,sector:'tools'},terminal)]).filter(([,yard])=>yard!=null);
}
function freightWorkshopPlot142(t,terminal){
 const at=cells[terminal],def=buildingTypes.workshop;
 if(!at||!def)return null;
 const occupied=Object.values(economy.civicProjects?.open||{}).flatMap(j=>[j.land,j.utility]).filter(Boolean);
 const candidates=cells.filter(c=>!c.water&&!c.building&&cellTribe(c)?.id===t.id&&dist(c,at)<=16&&!urbanLandClaimed(t,{type:'workshop',x:c.x,y:c.y}))
  .sort((a,b)=>dist(a,at)-dist(b,at)||a.y-b.y||a.x-b.x);
 for(const c of candidates){
  if(!tileFree('workshop',c.x,c.y))continue;
  let own=true;
  for(let y=c.y;y<c.y+def.h&&own;y++)for(let x=c.x;x<c.x+def.w;x++)if(cellTribe(cellAt(x,y))?.id!==t.id){own=false;break;}
  if(!own||occupied.some(b=>urbanLandOverlap({type:'workshop',x:c.x,y:c.y},b)))continue;
  const yard=freightTerminalChoices(tileKey(c.x,c.y)).some(r=>r.key===terminal||civilFreightRoad(r.key,terminal).length>=2);
  if(yard)return {x:c.x,y:c.y};
 }
 return null;
}
function freightOrderStatus142(t){
 const order=economy.industry15?.orders[t.id];
 if(order){
  const route=freightCorridor142(t);
  return {town:t.id,site:order.site,days:route?.days||0,units:route?.total||0,trunk:route?.trunk||0,
   yards:freightWorkshop142(t,order.site).length,firms:1,metal:order.metal,shifts:order.shifts,
   missing:order.cargo?['等待外地金属签收']:[],stage:'合同 #'+order.id+(order.cargo?' 进口在途':' 已备料 · '+order.shifts+'/2 班')};
 }
 const fresh=freightCorridor142(t),f=transport.civilFreight,job=f?.work?.[t.id],access=freightAccess160(t),corridor=fresh||access.corridor;
 if(!corridor&&!job)return null;
 const site=job?.site??corridor.terminal,s=t.stock||{},yards=freightWorkshop142(t,site);
 const firms=economy.firms.filter(x=>x.tribe===t.id&&x.sector==='tools'&&truckYard28(x,site)!=null);
 const ready=firms.some(x=>x.money+1e-8>=CIVIL_TRUCK_METAL_PRICE+2*CIVIL_TRUCK_PAY&&truckStock28(x,t));
 const missing=[];
 if(!yards.length)missing.push(access.reason||'无可接干线的工坊');
 else if(!firms.length)missing.push('有场地，无运营工坊');
 else if(!ready&&!job?.escrow142){if(!firms.some(x=>truckStock28(x,t)))missing.push('工坊缺木料');if(!firms.some(x=>x.money+1e-8>=CIVIL_TRUCK_METAL_PRICE+2*CIVIL_TRUCK_PAY))missing.push('工坊缺购料款或班薪');if(!missing.length)missing.push('没有同时备足木料和班薪的工坊');}
 if(!fresh&&!job)missing.push('保留接入任务，等待近期货运需求回升');
 if((s.metal||0)<1&&!job?.escrow142)missing.push('待实际金属入库');
 return {town:t.id,site,days:corridor?.days||0,units:corridor?.total||0,trunk:corridor?.trunk||0,
  yards:yards.length,firms:firms.length,metal:s.metal||0,shifts:job?.shifts||0,missing,
  stage:job?.escrow142?'已备料，装配中':missing.length?'候料或候工坊':'可接单，等待工人到场'};
}
function freightEscrowClose142(t,job,reason){
 const e=job.escrow142;if(!e)return;
 const f=business(job.firm),s=ensureStock(t),payee=f||registry.get(job.owner142);
 if(e.money>0)moveCash(e,payee?.alive===false||!payee?s:payee,e.money);
 if(f)f.inputs+=e.privateWood;else s.wood+=e.privateWood;
 s.wood+=e.publicWood;s.metal+=e.metal;
 delete job.escrow142;delete civilFreightBook().work[t.id];
 worldTrace('运输',{subject:t.name,action:'货车预留物资退回',reason,links:{town:t.id,firm:job.firm,site:job.site}});
}
function freightOrderMaintain142(){
 for(const [id,j] of Object.entries(transport.civilFreight?.work||{})){
  if(!j.escrow142)continue;
  const t=tribes.find(t=>t.id===+id),f=business(j.firm);
  if(t&&(!f||day-j.last>24||!civilFreightPlant(f,j.yard??j.site)||cellTribe(cellAt(f.x,f.y))?.id!==t.id))
   freightEscrowClose142(t,j,'工坊停业、易手或二十四天无法继续施工，保留已付班薪。');
 }
}

const freightAccessMemo160=new WeakMap();
function freightAccess160(t){
 const cached=freightAccessMemo160.get(t);
 if(cached?.day===day&&cached.rev===networkRevision)return cached.result;
 const corridor=freightCorridor142(t,true),end=corridor?.terminal;
 const result={corridor,offer:null,reason:''};
 freightAccessMemo160.set(t,{day,rev:networkRevision,result});
 if(end==null||freightWorkshop142(t,end).length)return result;
 const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&dist(f,cells[end])<=16&&cellTribe(cellAt(f.x,f.y))?.id===t.id);
 const ranked=[];
 for(const f of firms){
  const b=buildings.find(b=>b.id===cellAt(f.x,f.y)?.building&&b.type==='workshop');
  if(b)ranked.push({f,b});
 }
 if(!ranked.length){result.reason='干线附近没有现有器械工坊';return result;}
 // Dry, owned ground only; never upgrade in a neighbor's territory or bypass a restriction.
 const local=k=>!!cells[k]&&!cells[k].water&&!cells[k].bridge&&!cells[k].building&&cellTribe(cells[k])?.id===t.id;
 const strong=new Set([end]),q=[end];
 for(let i=0;i<q.length;i++)for(const k of streetEdges[q[i]]||[]){
   if(!strong.has(k)&&local(k)&&dist(cells[k],cells[end])<=22&&civilFreightMainEdge(k,q[i])){strong.add(k);q.push(k);}
 }
 const picks=[];
 for(const {f,b} of ranked){
  for(const yard of freightTerminalChoices(transportTile(f))){
   if(!local(yard.key)||!civilFreightPlant(f,yard.key))continue;
   const parent=new Map([[yard.key,null]]),todo=[yard.key];
   let reached=null;
   for(let i=0;i<todo.length&&reached==null;i++){
    const a=todo[i];if(strong.has(a)){reached=a;break;}
    for(const k of streetEdges[a]||[]){
     if(parent.has(k)||!local(k)||dist(cells[k],cells[end])>22||!v10Allowed(a,k,'road'))continue;
     const key=roadWorksKey(a,k),e=roadWorksEdge(key);
     if(!civilFreightMainEdge(a,k)&&(!e||roadWorksTown(e)?.id!==t.id))continue;
     parent.set(k,a);todo.push(k);
    }
   }
   if(reached==null)continue;
   const edges=[];
   for(let k=reached;parent.get(k)!=null;k=parent.get(k)){
    const a=parent.get(k);if(!civilFreightMainEdge(a,k))edges.push(roadWorksKey(a,k));
   }
   if(edges.length)picks.push({rank:edges.length*4,offer:{...ROAD_WORKS,edge:edges[0],level:1,
    why:f.name+' 通往货运干线的支路已铺设，需先加固可达路段'}});
  }
  const blocked=reservedSites();
  const start=streetEntrances(b).filter(k=>local(k)&&!blocked.has(k)&&!roads.has(k)&&dist(f,cells[k])<=4);
  const path=streetSearch(start,k=>strong.has(k),k=>local(k)&&dist(b,cells[k])<=7&&
   (strong.has(k)||!roads.has(k)&&!blocked.has(k)&&groundHeight(cells[k].x,cells[k].y)<.45));
  const tiles=path.slice(0,-1);
  if(tiles.length&&tiles.length<=5&&v10Allowed(tiles.at(-1),path.at(-1),'road')){
   picks.push({rank:tiles.length*5,offer:{kind:'roadLink',tiles,site:b.id,freightAnchor160:path.at(-1),freightFirm160:f.id,
    wood:tiles.length,money:tiles.length*1.5,labor:tiles.length,food:0,
    why:f.name+' 缺直达货运干线的支路，先铺路验收，后按实际路段承重加固'}});
  }
 }
 const best=picks.sort((a,b)=>a.rank-b.rank)[0]?.offer;
 if(!best){result.reason='现有器械工坊无法合法短接干线，需另择工坊地块';return result;}
 const s=t.stock||{};
 if((s.wood||0)<best.wood)result.reason='工坊接路缺公库木料 '+(best.wood-(s.wood||0)).toFixed(1);
 else if(researchBudgetAvailable146(t,best,s)<best.money)result.reason='工坊接路缺可用经费（需 '+best.money.toFixed(1)+'）';
 else result.reason=best.kind==='roadLink'?'待公共支路提案':'待货运支路加固提案';
 result.offer=best;
 return result;
}
function freightAccessOffer160(t){
 if(!t.knowledge.includes('woodcraft'))return null;
 const r=freightAccess160(t),s=t.stock||{},o=r.offer;
 if(!o||(s.wood||0)<o.wood||researchBudgetAvailable146(t,o,s)<o.money)return null;
 return o;
}


// Volunteer agreement: the owner's existing cash supplies the wage account only.
function freightSpurBook161(){return economy.freightSpur161??={pledged:0,refunded:0,paid:0,unclaimed:0,completed:0,failed:0,history:[],claims:{}};}
function freightSpurReserve161(f){
 const wage=Math.max(1.5,Number(f.wage)||0),jobs=companyJobs(f).length;
 const principal=Math.max(0,f.loan?.left||0),due=Math.max(0,f.loan?.instalment||f.loan?.installment||0);
 return Math.ceil((6+Math.max(1,jobs)*wage*3+Math.min(principal,Math.max(due,principal/6)))*100)/100;
}
function freightSpurOffer161(p){
 const t=tribeOf(p),f=business(p.finance?.owner);
 if(!t||!polityCanGovern24(t)||!t.knowledge.includes('woodcraft')||!p.alive||p.age<30||p.hunger||p.food<2||p.energy<.28||p.transit10||lineageInTransit(p)||
    !f||f.owner!==p.id||f.tribe!==t.id||f.sector!=='tools'||f.distress11||f.crisis11>=3||f.spurCompleted161||
    !((f.cashTrend11||0)>0||(f.sales||0)>(f.cost||0))||
    economy.civicProjects?.open?.[t.id]||day<(economy.civicProjects?.after?.[t.id]||0))return null;
 const r=freightAccess160(t),o=r.offer;
 if(o?.kind!=='roadLink'||o.freightFirm160!==f.id||!r.corridor||r.corridor.total<6||r.corridor.days<2||
    !Number.isInteger(o.freightAnchor160)||ensureStock(t).wood+1e-8<o.wood)return null;
 const reserve=freightSpurReserve161(f);
 if(f.money+1e-8<reserve+o.money)return null;
 return {t,f,offer:{...o,freightPledge161:true,why:f.name+' 的业主自愿保留经营款后承诺全额班薪，公库仅供铺路木材；'+o.why},reserve};
}
function freightSpurChoice161(p,choices){
 const q=freightSpurOffer161(p);
 if(!q||dist(p,q.f)>10||(!commuteOnSite(p,q.f)&&!transportLocalReachable(p,q.f,10)))return;
 choices.push({name:'承诺共建公共货运支路',score:9.1-dist(p,q.f)*.14,
  reason:'现有器械工坊确需接通实际货运干线；护住工资和流动资金，只自愿承担工程班薪。',
  perform:()=>{
   const latest=freightSpurOffer161(p);if(!latest)return false;
   if(!commuteOnSite(p,latest.f)){moveToward(p,latest.f.x,latest.f.y,3,'walk');p.last='步行回工坊办理共建意向';return false;}
   if(!govPropose(latest.t,latest.offer,p))return false;
   p.last='签署自愿货运支路出资，等待公共表决';
   return true;
  }});
}
function freightSpurCommit161(t,j,offer,owner){
 const q=freightSpurOffer161(owner),a=q?.offer;
 if(!q||q.t!==t||!commuteOnSite(owner,q.f)||j.kind!=='roadLink'||j.site!==a.site||j.freightAnchor160!==a.freightAnchor160||
   j.money!==a.money||j.wood!==a.wood||j.labor!==a.labor||j.food!==0||j.tiles.length!==a.tiles.length||j.tiles.some((k,i)=>k!==a.tiles[i]))return false;
 const p={firm:q.f.id,owner:owner.id,town:t.id,site:j.site,warehouse:j.freightAnchor160,
  name:q.f.name,amount:j.money,reserve:q.reserve,money:0};
 moveCash(q.f,p,j.money);
 j.firmSpur161=p;
 const b=freightSpurBook161();b.pledged+=p.money;
 worldTrace('交通',{subject:p.name,action:'企业自愿承诺货运支路班薪',
  reason:'原业主实际在工坊签约；余额超过最低工资与经营准备金。公库不支付该项目现金，表决前不施工。',
  delta:{pledged:p.money,reserve:p.reserve},links:{town:t.id,firm:p.firm,person:owner.id,proposal:j.id}});
 return true;
}
function freightSpurStillValid161(t,j){
 const p=j.firmSpur161;if(!p)return true;
 const f=business(p.firm),site=buildings.find(b=>b.id===p.site&&b.type==='workshop');
 const anchor=cells[p.warehouse];
 if(!f||f.tribe!==t.id||!site||f.sector!=='tools'||cellAt(f.x,f.y)?.building!==site.id||!anchor||!roads.has(p.warehouse)||
    cellTribe(anchor)?.id!==t.id||!civilFreightTech(t))return false;
 const reserved=reservedSites();
 if(j.tiles.some(k=>reserved.has(k)))return false;
 // Demand need not fall back into a duplicate condition during work, but the road itself still must be legal.
 return v9RoadLinkValid(t,j);
}
function freightSpurRefund161(t,j,state){
 const p=j.firmSpur161;
 if(!p||p.closed!=null)return null;
 const b=freightSpurBook161(),f=business(p.firm),owner=registry.get(p.owner);
 const balance=(p.money||0)+(j.escrow?.money||0),spent=Math.max(0,p.amount-balance);
 let refunded=0,unclaimed=0;
 if(balance>1e-8){
  // The firm remains the creditor after an ownership change; after liquidation return to the original proprietor if alive.
  const payee=f||((owner?.alive||owner?.deathDay===day)&&owner);
  if(payee){payee.money+=balance;b.refunded+=balance;refunded=balance;}
  else{b.unclaimed+=balance;unclaimed=balance;b.claims[j.id]={town:p.town,firm:p.firm,owner:p.owner,money:balance};}
 }
 p.money=0;if(j.escrow)j.escrow.money=0;
 p.closed=day;b.paid+=spent;
 if(state==='执行'){b.completed++;if(f)f.spurCompleted161=j.id;}
 else b.failed++;
 const record={day,town:t.id,proposal:j.id,firm:p.firm,owner:p.owner,name:p.name,state,
  spent,refunded,unclaimed};
 b.history.unshift(record);if(b.history.length>80)b.history.length=80;
 worldTrace('交通',{subject:p.name,action:state==='执行'?'企业共建支路验收':'企业共建款结清',
  reason:state==='执行'?'实际工日及木料齐备，公共道路验收；没有企业专属通行权。':'未用的企业余额退还原账户或记为待认领，已依法付给实际工人的班薪不倒扣。',
  delta:{enterpriseWages:spent,enterpriseRefund:refunded,enterpriseUnclaimed:unclaimed},links:{town:t.id,firm:p.firm,proposal:j.id}});
 return {enterpriseWages:spent,enterpriseRefund:refunded,enterpriseUnclaimed:unclaimed,firm:p.firm};
}
function freightSpurSummary161(t=null){
 const id=typeof t==='number'?t:t?.id,b=economy.freightSpur161;
 const rows=(b?.history||[]).filter(x=>id==null||x.town===id);
 const pending=Object.entries(economy.civicProjects?.open||{}).filter(([key,j])=>j.firmSpur161&&(id==null||+key===id)).map(([key,j])=>({
  town:+key,proposal:j.id,site:j.site,firm:j.firmSpur161.firm,name:j.firmSpur161.name,phase:j.phase,owner:j.firmSpur161.owner,
  pledged:j.firmSpur161.amount,held:(j.firmSpur161.money||0)+(j.escrow?.money||0),labor:j.labor,used:j.used}));
 const held=totalOf(pending,x=>x.held),inProgressWages=totalOf(pending,x=>x.pledged-x.held);
 if(id==null)return {pledged:b?.pledged||0,paid:(b?.paid||0)+inProgressWages,refunded:b?.refunded||0,unclaimed:b?.unclaimed||0,held,
  completed:b?.completed||0,failed:b?.failed||0,pending,recent:rows.slice(0,8)};
 return {held,inProgressWages,pending,recent:rows.slice(0,8)};
}
