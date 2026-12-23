'use strict';
const v9Plans={
 balanced:{name:'均衡发展',desc:'沿用当地现行政策，兼顾各项需求'},
 housing:{name:'安居与就业',desc:'优先审议实际缺房及工坊需求'},
 traffic:{name:'路网与交通',desc:'优先接通缺路设施、扩大持续拥堵路段'},
 food:{name:'粮食安全',desc:'优先审议粮仓、水利和粮食救助'},
 education:{name:'教育与医疗',desc:'鼓励实际教学与医疗设施建设'},
 industry:{name:'产业与商贸',desc:'提高用品加工意愿，优先解决工坊缺口'}
};
function v9Policy(t){return t?.cityPlan?.active||'balanced';}
function v9Planning(){
 return economy.cityPlanning9??={requests:0,approved:0,rejected:0,projects:0,townHistory:{},treaties:[],nextTreaty:0};
}
function v9PlanTrace(t,action,reason,delta={}){
 const book=v9Planning(),list=book.townHistory[t.id]??=[];
 list.unshift({day,action,reason,delta});if(list.length>50)list.pop();
 worldTrace('城市规划',{subject:t.name,action,reason,delta,links:{town:t.id}});
}
function v9Suggest(t,plan){
 if(!polityCanGovern24(t)||!v9Plans[plan]||v9Policy(t)===plan||t.cityPlan?.pending||day<(t.cityPlan?.next||0))return false;
 const state=t.cityPlan??={active:'balanced'};
 state.pending={plan,at:day+4};state.next=day+32;v9Planning().requests++;
 v9PlanTrace(t,'居民议程','提交 '+v9Plans[plan].name+'，第 '+state.pending.at+' 天按当地制度表决');
 return true;
}
function v9PlanVote(t,plan){
 const m=livingMembers(t),adults=m.filter(p=>p.age>=30);
 const demands=urbanLandDemand(t),traffic=trafficCapacityStatus();
 const badRoads=traffic.hottest.filter(e=>e.queued>0&&roadWorksTown(roadWorksEdge(roadWorksKey(e.a,e.b))||{a:e.a,b:e.b})?.id===t.id).length;
 let yes=0,total=0;
 for(const p of adults){
  const w=voteWeight(t,p);total+=w;let score=p.trust*.35+p.kind*.24;
  if(plan==='balanced')score+=.33;
  if(plan==='housing')score+=(demands.cramped.length||demands.housing.length?.32:0)+(p.children?.length?.18:0);
  if(plan==='traffic')score+=(badRoads?.35:0)+(p.commute?.status==='blocked'?.3:0)+(p.finance?.job?.18:0);
  if(plan==='food')score+=(p.food<4?.35:0)+(p.hardship>1?.22:0)+(p.role===0?.18:0);
  if(plan==='education')score+=p.curiosity*.3+(p.children?.length?.22:0)+(p.health<80?.15:0);
  if(plan==='industry')score+=(p.finance?.owner?.36:0)+(p.finance?.search>0?.25:0)+(p.role===2?.2:0);
  if(score>=.61)yes+=w;
 }
 return {yes,total};
}
function v9PlanDay(){
 for(const t of activeTribes()){
  const s=t.cityPlan,p=s?.pending;
  if(polityCanGovern24(t)&&p&&day>=p.at){
   const vote=v9PlanVote(t,p.plan),passed=vote.total>0&&vote.yes*2>vote.total;
   if(passed){s.active=p.plan;v9Planning().approved++;}
   else v9Planning().rejected++;
   s.result={...vote,plan:p.plan,passed,day};delete s.pending;
   v9PlanTrace(t,passed?'规划通过':'规划否决',v9Plans[p.plan].name+'，票权 '+vote.yes+'/'+vote.total,vote);
  }
 }
}
function v9PriorityOffer(t,options){
 const policy=v9Policy(t),byKind=Object.fromEntries(options.filter(Boolean).map(o=>[o.kind,o]));
 const orders={
  housing:['urbanHome','urbanWorkshop','roadLink'],
  traffic:['roadWiden','roadLink'],
  food:['maintenance','dryMaintenance','canal','dryStore'],
  industry:['urbanWorkshop','roadLink','roadWiden']
 };
 for(const kind of orders[policy]||[])if(byKind[kind])return byKind[kind];
 return null;
}
function v9RoadLinkOffer(t,onlySites=null){
 if(day<12||!roads.size||!t.knowledge.includes('woodcraft'))return null;
 const blocked=reservedSites();
 const allowed=key=>{
  const c=cells[key];return !!c&&!c.building&&!c.water&&!blocked.has(key)&&(!cellTribe(c)||cellTribe(c).id===t.id);
 };
 const sites=buildings.filter(b=>b.type!=='wall'&&(!onlySites||onlySites.has(b.id))&&v9SiteTown(b)===t.id&&!streetEntrances(b).some(i=>roads.has(i)));
 sites.sort((a,b)=>Number(b.type==='house')-Number(a.type==='house')||dist(a,t)-dist(b,t));
 for(const b of sites.slice(0,10)){
  const path=streetSearch(streetEntrances(b).filter(allowed),i=>roads.has(i),allowed);
  const tiles=path.filter(i=>!roads.has(i));
  if(tiles.length&&tiles.length<=8)return {kind:'roadLink',tiles,site:b.id,wood:tiles.length,money:tiles.length*1.5,labor:tiles.length,food:0,
   why:'设施 '+buildingName(b)+' #'+b.id+' 无道路入口，需新铺 '+tiles.length+' 格连通支路'};
 }
 return null;
}
// A documented missing source/warehouse connection is different from a queued vehicle.
function v9FreightMissingLinkOffer(t){
 if(!roads.size||!t.knowledge.includes('woodcraft'))return null;
 const publicStock=ensureStock(t);
 const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='food'&&f.stock>=1&&
   (f.dispatchNoRouteDays||[]).filter(d=>day-d<=18).length>=2)
   .sort((a,b)=>b.stock-a.stock||a.id-b.id);
 for(const f of firms.slice(0,4)){
  if(streetFreightPlan(f,t))continue;
  const siteIds=new Set([cellAt(f.x,f.y)?.building,cellAt(t.x,t.y)?.building].filter(Boolean));
  const offer=v10CorridorCandidate(t,f,t)||(siteIds.size?v9RoadLinkOffer(t,siteIds):null);
  if(!offer||publicStock.wood<offer.wood||publicStock.money<offer.money)continue;
  return {...offer,food:0,why:f.name+' 至公库反复无货运路径，粮未出库；按实际工日修接道路'};
 }
 return null;
}
function v9RoadLinkValid(t,j){
 if(!j.tiles?.length||!Array.isArray(j.tiles)||new Set(j.tiles).size!==j.tiles.length||j.tiles.length!==j.labor||j.wood!==j.tiles.length||j.money!==j.tiles.length*1.5)return false;
 const b=buildings.find(b=>b.id===j.site);
 if(!b||v9SiteTown(b)!==t.id||!streetEntrances(b).includes(j.tiles[0]))return false;
 if(!j.tiles.every((i,n)=>cells[i]&&!cells[i].water&&!cells[i].building&&!roads.has(i)&&
   (!cellTribe(cells[i])||cellTribe(cells[i]).id===t.id)&&(!n||connections[j.tiles[n-1]]?.includes(i))))return false;
 if(j.freightAnchor160!=null){
  const a=cells[j.freightAnchor160];
  return b.type==='workshop'&&!!a&&!a.water&&!a.bridge&&cellTribe(a)?.id===t.id&&j.tiles.every(k=>cellTribe(cells[k])?.id===t.id)&&
   roads.has(j.freightAnchor160)&&connections[j.tiles.at(-1)]?.includes(j.freightAnchor160)&&v10Allowed(j.tiles.at(-1),j.freightAnchor160,'road');
 }
 return connections[j.tiles.at(-1)]?.some(i=>roads.has(i));
}
function v9RoadLinkWork(p,t,j){
 if(!v9RoadLinkValid(t,j))return false;
 const c=cells[j.tiles[Math.min(j.used,j.tiles.length-1)]];
 if(tileKey(p.x,p.y)===tileKey(c.x,c.y))return true;
 moveToward(p,c.x,c.y,3,'walk');p.last='前往支路施工点';return false;
}
function v9RoadLinkFinish(t,j){
 if(!v9RoadLinkValid(t,j)||j.used!==j.labor||j.escrow?.wood<j.wood||Math.abs(j.escrow.money)>1e-6)return false;
 for(const i of j.tiles)pavement(i);
 networkChanged();animatePaving(j.tiles);v9Planning().projects++;
 v9PlanTrace(t,'支路验收','所有工日和材料齐备，接通原本缺路的设施',{tiles:j.tiles.length,money:j.money,wood:j.wood});
 return true;
}
// 双边协议由双方分别通过，不产生凭空同化、货币或物资。
function v9TreatyDay(){
 const state=v9Planning();
 if(day%10)return;
 const towns=activeTribes();
 for(let i=0;i<towns.length;i++)for(let k=i+1;k<towns.length;k++){
  const a=towns[i],b=towns[k],r=relationOf(a.id,b.id);
  let pact=state.treaties.find(p=>p.a===a.id&&p.b===b.id&&p.end>=day);
  if(pact){
   if(r.state==='战争'||r.tension>65){pact.end=day-1;v9PlanTrace(a,'商路协议中止','与 '+b.name+' 的交往受战争或紧张局势影响');}
   else if(r.contactDay&&day-r.contactDay<30){r.tension=Math.max(0,r.tension-1);changeDiplomacy(a.id,b.id,.35,'商路协议');}
   continue;
  }
  if(!polityCanExpand24(a)||!polityCanExpand24(b)||!a.knowledge.includes('trade')||!b.knowledge.includes('trade')||r.state==='战争'||r.score<58||r.tension>36||!r.contactDay||day-r.contactDay>30)continue;
  if(!streetFreight(a,b).length)continue;
  const vote=t=>{const adults=livingMembers(t).filter(p=>p.age>=30);return {yes:adults.filter(p=>p.trust*.55+p.kind*.45+(p.finance?.owner?.16:0)>.54).length,all:adults.length};};
  const av=vote(a),bv=vote(b);
  if(av.yes*2<=av.all||bv.yes*2<=bv.all)continue;
  pact={id:++state.nextTreaty,a:a.id,b:b.id,start:day,end:day+60,av,bv};
  state.treaties.push(pact);if(state.treaties.length>100)state.treaties.shift();
  r.truce=Math.max(r.truce||0,25);
  v9PlanTrace(a,'商路协议',b.name+' 双方居民表决通过六十天商路合作，停战保证二十五天');
  v9PlanTrace(b,'商路协议',a.name+' 双方分别获得多数票');
 }
}


/* Route complaints require real counterparties, existing sellable goods and credible purchasing. */
function tradeRoadSignal158(from,to,fromPoint,toPoint,kind){
 const a=typeof from==='object'?from?.id:from,b=typeof to==='object'?to?.id:to;
 if(!Number.isInteger(a)||!Number.isInteger(b)||a===b||!fromPoint||!toPoint||!allowedTrade14(a,b)||
   relationOf(a,b).state==='敌对'||!cellAt(fromPoint.x,fromPoint.y)||!cellAt(toPoint.x,toPoint.y)||
   dist(fromPoint,toPoint)>26)return false;
 const q=economy.tradeRoad158??={},key=a+':'+b+':'+kind;
 let r=q[key];
 if(!r)r=q[key]={a,b,kind,days:[],from:null,to:null};
 r.from={x:fromPoint.x,y:fromPoint.y,id:fromPoint.id??null};
 r.to={x:toPoint.x,y:toPoint.y,id:toPoint.id??null};
 r.days=r.days.filter(d=>day-d<=16);
 if(!r.days.includes(day))r.days.push(day);
 const stale=Object.keys(q);
 if(stale.length>40)for(const k of stale.filter(k=>day-(q[k].days.at(-1)??-100)>16).slice(0,18))delete q[k];
 return true;
}
function tradeRoadNeeds158(t=null){
 return Object.values(economy.tradeRoad158||{}).filter(r=>(!t||t.id===r.a||t.id===r.b)&&
  r.days.filter(d=>day-d<=16).length>=2&&allowedTrade14(r.a,r.b)&&relationOf(r.a,r.b).state!=='敌对')
  .sort((a,b)=>b.days.length-a.days.length||b.days.at(-1)-a.days.at(-1)).slice(0,8);
}
function tradeRoadOffer158(t){
 if(!roads.size||!t.knowledge.includes('woodcraft')||!economy.tradeRoad158)return null;
 const s=ensureStock(t);
 if(s.wood<1||s.money<1.5)return null;
 for(const r of tradeRoadNeeds158(t).slice(0,3)){
  if(streetFreightPlan(r.from,r.to))continue;
  const local=r.a===t.id?r.from:r.to, ids=new Set([cellAt(local.x,local.y)?.building].filter(Boolean));
  const offer=v10CorridorCandidate(t,r.from,r.to)||(ids.size?v9RoadLinkOffer(t,ids):null);
  if(!offer||s.wood<offer.wood||researchBudgetAvailable146(t,offer,s)<offer.money)continue;
  return {...offer,food:0,why:r.kind+' 有买卖双方，近16天多次无可用货路；按真实预算和工日修接'};
 }
 return null;
}
