'use strict';

// A discovery grants the option to adopt a particular public installation, not a production multiplier.
// The grain assigned to dry racks is a subset of the same commons stock, never additional stock.
const STORE_BUILD=Object.freeze({kind:'dryStore',wood:7,money:6,labor:4});
const STORE_MAINT=Object.freeze({kind:'dryMaintenance',wood:3,money:3,labor:2});
function techBook(){return economy.adoption??={version:1,stores:{},decisions:0,years:0};}
function techStore(t){return economy.adoption?.stores[t.id]||null;}
function techDryOffer(t){
 if(!t||day<30||economy.experiment?.noDryInvestment)return null;
 const stored=techStore(t);
 if(stored){
  if(stored.condition>.70||day-stored.lastWork<35||commons(t).grain<3)return null;
  return {...STORE_MAINT,why:'晾粮和料架已磨损；筹资修补可继续保住实际仓粮'};
 }
 if(!t.knowledge.includes('silos'))return null;
 const m=livingMembers(t).filter(p=>p.age>=30&&p.alive);
 if(m.length<4||commons(t).grain<6)return null;
 const past=techBook().stores[t.id];
 if(past)return null;
 return {...STORE_BUILD,why:'掌握粮仓管理，并已有足够公粮；拟建 20 份容量的晾晒货架'};
}
function techFinishStore(t,g){
 const b=techBook();const got=techStore(t),cost=g.kind==='dryStore'?STORE_BUILD:g.kind==='dryMaintenance'?STORE_MAINT:null;
 if(!cost||g.wood<cost.wood||g.money<cost.money||g.used<cost.labor||!t.knowledge.includes('silos'))return false;
 if(g.kind==='dryStore'){
  if(got)return false;
  b.stores[t.id]={town:t.id,condition:1,design:20,planned:g.id,built:day,lastWork:day,lastDay:0,
   stored:0,loaded:0,loss:0,shelteredLoss:0,unshelteredLoss:0,cycles:0};
 }else{
  if(!got||got.condition>.70||day-got.lastWork<35)return false;
  got.condition=Math.min(1,got.condition+.50);got.lastWork=day;
 }
 b.decisions++;
 const q=b.stores[t.id];
 worldTrace('技术采用',{subject:t.name,action:g.kind==='dryStore'?'公共晾粮仓启用':'公共晾粮仓维护完成',
  reason:'完成授权、财政拨款和实际工日后，有限的干燥容量才对入架粮食生效。',
  delta:{capacity:q.design*q.condition,paidWood:g.wood,requiredLabor:g.used},links:{town:t.id,proposal:g.id}});
 return true;
}
function techGrainDay(){
 const b=techBook();
 if(b.lastDay===day)return;
 b.lastDay=day;b.totalLoss??=0;b.protectedLoss??=0;b.lastLoss=0;
 for(const t of activeTribes().slice().sort((a,b)=>a.id-b.id)){
  const c=commons(t),q=techStore(t);
  if(q){
   q.condition=Math.max(.10,q.condition-.0038);
   const old=Math.min(q.stored,c.grain,q.design*q.condition);
   // Drying and rack loading take time. Already sheltered stock remains the first tracked subset.
   const accessible=Math.max(0,c.grain-old);
   q.stored=old+Math.min(2.5,accessible,Math.max(0,q.design*q.condition-old));
   q.loaded+=q.stored-old;q.lastDay=day;
  }
  if(day%10||c.grain<=0)continue;
  const s=q?.stored||0,unprotected=Math.max(0,c.grain-s);
  const ambient=ecologyWeather(ecoBook().seed,day,ecoSiteReach(t).river*3+ecoSiteReach(t).reach).rain;
  const baseRate=.032+.064*ambient;
  const protectRate=baseRate*(1-(q?.condition||0)*.82);
  const chilled=Math.min(unprotected,t.modern16?.coldStock||0);
  const lostProtect=s*protectRate,lostBare=(unprotected-chilled*.85)*baseRate;
  if(chilled)metric16(t,'preserved',chilled*.85*baseRate);
  c.grain-=lostProtect+lostBare;
  b.totalLoss+=lostProtect+lostBare;b.protectedLoss+=lostProtect;b.lastLoss+=lostProtect+lostBare;
  if(q){
   q.stored=Math.max(0,s-lostProtect);
   q.loss+=lostProtect+lostBare;q.shelteredLoss+=lostProtect;q.unshelteredLoss+=lostBare;q.cycles++;
  }
  if(s>=1||lostBare>=.7)worldTrace('储粮',{subject:t.name,action:'仓粮防潮结算',
   reason:s>=1?'只保护已入架的一部分；露放与干燥粮分别扣除损耗。':'尚无已装入干燥仓的粮，雨后按露放损耗。',
   delta:{protected:s,unprotected,lostProtected:lostProtect,lostExposed:lostBare,totalLost:lostProtect+lostBare},links:{town:t.id,...(q?{proposal:q.planned}:{})}});
 }
}
function techReconcileStores(){
 for(const t of activeTribes()){
  const q=techStore(t);if(q)q.stored=Math.min(q.stored,commons(t).grain);
 }
}
function techStorageMetrics(){
 const b=economy.adoption||{stores:{}},q=Object.values(b.stores);
 return {known:activeTribes().filter(t=>t.knowledge.includes('silos')).length,adopted:q.length,
  protected:q.reduce((s,q)=>s+q.stored,0),averageCondition:q.length?q.reduce((s,q)=>s+q.condition,0)/q.length:0,
  loss:b.totalLoss||0,lossToday:b.lastLoss||0,upgrades:b.decisions||0};
}
