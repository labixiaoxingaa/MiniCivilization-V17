'use strict';
function tradeBook12(){
 return economy.trade12??={ledger:[],issued:0,barters:0,logSerial:0,stores:{},stranded:[],flows:{},history:[],inUse:[],sources:0,waste:0,converted:0,delivered:0,fulfilled:0};
}
function movement12(type,from,to,item,units,amount=0,link=''){
 const s=tradeBook12();
 s.ledger.unshift({day,type,from,to,item,units,amount,link});
 if(s.ledger.length>160)s.ledger.length=160;
 s.flows[type]=(s.flows[type]||0)+units;
}
function shellSeed12(){
 const s=tradeBook12();
 for(const c of cells){
  if(c.water||c.building||c.bridge)continue;
  const river=waterways().some(x=>Math.abs(x-c.x)<=2);
  const density=river||c.terrain==='wetland'?14:c.terrain==='hill'||c.terrain==='mine'?9:3;
  c.shell12=Math.floor(density*ecoHash(ecoBook().seed,tileKey(c.x,c.y)+820000));
  s.sources+=c.shell12;
 }
}
function swapNotice12(p,q,n,key,cost,give){
 const s=tradeBook12();s.barters++;
 movement12('交换',q.name,p.name,goods[key],n);movement12('交换',p.name,q.name,goods[give],cost);
 for(const t of new Set([tribeOf(p),tribeOf(q)])){
  if(!t)continue;
  const a=t.exchange12??={count:0,participants:{}};
  a.count++;a.participants[p.id]=a.participants[q.id]=day;
 }
}
function acceptShell12(t,m){
 if(t.shell12)return;
 const a=t.exchange12||{participants:{},count:0},participants=m.filter(p=>a.participants[p.id]!=null||p.practice11?.market>=1);
 const holders=m.filter(p=>p.shell12>0);
 const market=buildings.some(b=>b.type==='market'&&cellTribe(cellAt(b.x,b.y))===t);
 if(holders.length<2||!(participants.length>=3&&a.count>=3||market&&holders.length>=3||t.knowledge.includes('trade')))return;
 t.shell12={day,reason:market?'市场出现了共同计价需求':t.knowledge.includes('trade')?'掌握商贸制度':'多户反复以物易物'};
 trace11(t,'计价',t.shell12.reason+'，已有 '+holders.length+' 名居民持有贝石','使用本地采得的贝石结算，保留以物易物','shell');
}
function exchangeShell12(p){
 const s=tradeBook12(),t=tribeOf(p);
 if(!t?.shell12||!p.shell12)return;
 const n=p.shell12;p.shell12=0;p.money+=n;s.issued+=n;
 movement12('折币',p.name,'流通', '贝石',n);recordCash(p,n,'贝石转为通用货币');
}
function shellChoice12(p,choices){
 if(p.age<18||p.food<3||p.energy<.24||p.money+(p.shell12||0)>=17)return;
 const t=tribeOf(p);if(!t||!t.shell12&&!(t.exchange12?.count||t.knowledge.includes('farming')||t.knowledge.includes('woodcraft')))return;
 let best,merit=0;
 for(let y=Math.max(0,p.y-5);y<=Math.min(H-1,p.y+5);y++)for(let x=Math.max(0,p.x-5);x<=Math.min(W-1,p.x+5);x++){
  const c=cellAt(x,y);if(!c.shell12||c.building||c.water||roads.has(tileKey(x,y)))continue;
  const score=Math.min(c.shell12,5)/(dist(p,c)+1);
  if(score>merit){best=c;merit=score;}
 }
 if(!best)return;
 choices.push({name:'采集贝壳',score:(t.shell12?6.2:4.6)+p.ambition+(p.money<3?.7:0),reason:t.shell12?'采集能用于支付的贝石':'积攒交换用的天然贝石',perform:()=>{
  if(dist(best,p)>1)moveToward(p,best.x,best.y,2);
  if(dist(best,p)>1){p.last='前往贝石产地';return;}
  const n=Math.min(5,best.shell12);best.shell12-=n;p.shell12=(p.shell12||0)+n;
  movement12('开采',best.x+','+best.y,p.name,'贝石',n);
  p.last='采得 '+n+' 枚贝石';exchangeShell12(p);
 }});
}
function cargoSite12(id){return buildings.find(b=>b.id===id&&b.type==='market');}
function outputSite12(f){return buildings.find(b=>b.x===f.x&&b.y===f.y&&b.type==='workshop');}
function stockRoom12(f){
 return f.plant12??={raw:0,boards:0,furniture:0,workDay:-1,reason:'等待订单',made:0};
}
function store12(b){
 return tradeBook12().stores[b.id]??={site:b.id,stock:[],sold:0,agent:null,duty:-1};
}
function stranded12(item,n,site,owner,why){
 if(!n)return;
 const s=tradeBook12(),i=s.stranded.find(x=>x.item===item&&x.site===site&&x.owner===owner&&x.why===why);
 if(i)i.n+=n;else s.stranded.push({day,item,n,site,owner,why});
 movement12('待认领',String(site),'封存',item,n);
}
function liquidate12(f){
 const b=f.plant12;if(!b)return;
 for(const [key,label] of [['raw','原木'],['boards','木板'],['furniture','家具']]){
  stranded12(label,b[key],f.x+','+f.y,f.owner,'工坊清算');b[key]=0;
 }
}
function homeDemand12(t){
 const homes=new Set();
 for(const p of livingMembers(t))if(p.home&&p.food>=3&&p.money>=6&&!tradeBook12().inUse.some(x=>x.home===p.home))homes.add(p.home);
 return homes.size;
}
function send12(f,t,dest,kind,n){
 const s=tradeBook12(),source=kind==='logs12'?dest:f,target=kind==='logs12'?f:dest;
 const id='批'+(++s.logSerial),item=kind==='logs12'?'原木':'家具';
 if(!dispatchCargo(source,target,t,kind,n,source.name||'工坊',kind==='logs12'?f.name:'市场 '+target.id,{lot12:id,plant12:f.id,market12:target.id,vendor12:f.owner}))return false;
 movement12('装运',source.name||'工坊','在途',item,n,0,id);return true;
}
function receive12(job,t){
 const s=tradeBook12(),raw=job.resource==='logs12',f=business(job.plant12),b=cargoSite12(job.market12);
 const site=raw?f:b,name=raw?'原木':'家具';
 if(!site||tileKey(site.x,site.y)!==job.toSite||raw&&(!outputSite12(f)||f.tribe!==t.id)){
  stranded12(name,job.amount,job.toSite,job.vendor12,'收货点失效');return 'unclaimed';
 }
 if(raw)stockRoom12(f).raw+=job.amount;
 else{
  store12(b).stock.push({n:job.amount,firm:job.plant12,owner:job.vendor12,id:job.lot12});
  s.delivered+=job.amount;
 }
 movement12('签收','在途',raw?f.name:'市场 '+b.id,name,job.amount,0,job.lot12);return 'received';
}
function scheduleSupply12(t,m){
 const buyers=homeDemand12(t),markets=buildings.filter(b=>b.type==='market'&&cellTribe(cellAt(b.x,b.y))===t);
 const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&outputSite12(f));
 const local=markets.reduce((n,b)=>n+store12(b).stock.reduce((k,j)=>k+j.n,0),0);
 let demand=buyers-local-transport.loads.filter(j=>j.tribe===t.id&&j.resource==='furniture12').reduce((n,j)=>n+j.amount,0);
 for(const f of firms){
  const plant=stockRoom12(f);
  plant.orders=0;
  if(!markets.length||!t.knowledge.includes('craft')){plant.reason='需要市场和工艺';continue;}
  if(plant.furniture){
   plant.reason='成品等待货路';
   for(const b of markets.slice().sort((a,b)=>dist(a,f)-dist(b,f))){
    if(!send12(f,t,b,'furniture12',plant.furniture))continue;
    demand-=plant.furniture;plant.furniture=0;plant.reason='成品在途';break;
   }
  }
  if(demand<=0||plant.furniture>=2){if(!plant.furniture)plant.reason='等待家户需求';continue;}
  plant.orders=Math.min(2,demand);demand-=plant.orders;
  if(plant.boards>=2||plant.raw>=2){plant.reason=f.money<f.wage?'缺少班薪':'等待工人';continue;}
  if(transport.loads.some(j=>j.plant12===f.id&&j.resource==='logs12')){plant.reason='原木在途';continue;}
  plant.reason='等待原木或货路';
  for(const seller of economy.firms.filter(g=>g.sector==='wood'&&g.stock>=2&&relationOf(g.tribe,t.id)?.state!=='战争').sort((a,b)=>dist(a,f)-dist(b,f))){
   const base=2*quote(tribes.find(x=>x.id===seller.tribe),'wood'),tax=duties12(t,seller,base),price=base+tax;
   if(!Number.isFinite(tax)){plant.reason='边境禁运';continue;}
   if(f.money<price+2*f.wage){plant.reason='采购后不足两班工资';continue;}
   if(!send12(f,t,seller,'logs12',2))continue;
   seller.stock-=2;seller.sales+=moveCash(f,seller,base);f.cost+=price;
   if(tax){moveCash(f,ensureStock(t),tax);movement12('关税',f.name,t.name,'原木',2,tax);}
   if(seller.tribe!==t.id){const r=relationOf(t.id,seller.tribe);r.contactDay=day;r.score=clamp(r.score+.25,0,100);}
   tradeBook12().converted+=2;plant.reason='原木在途';break;
  }
 }
}
function craft12(p,f){
 const a=stockRoom12(f);if(!commuteOnSite(p,f)){commute12(p,f);p.last='前往加工间';return;}
 if(f.money<f.wage||a.workDay===day||refusesShift(p,f))return;
 if(a.boards>=2){
  a.boards-=2;a.furniture++;a.made++;p.last='把两份木板装配成一件家具';
  movement12('装配',p.name,f.name,'家具',1);
 }else if(a.raw>=2){
  a.raw-=2;a.boards+=2;p.last='锯开两份原木，得到两份木板';
  movement12('锯切',p.name,f.name,'木板',2);
 }else return;
 a.workDay=day;practice11(p,'tools');f.shifts++;p.skill+=.06;
 const wage=moveCash(f,p,f.wage);contractPay(f,wage);f.cost+=wage;finance(p).paid+=wage;finance(p).earned+=wage;recordCash(p,wage,'木作班薪');
}
function furniturePrice12(t,s){
 const n=s.stock.reduce((a,j)=>a+j.n,0);
 return Math.round(clamp(2*quote(t,'wood')+4+Math.min(3,homeDemand12(t)/Math.max(1,n)*.45),5,12)*10)/10;
}
function supplyChoices12(p,choices){
 const t=tribeOf(p);if(!t||p.age<30||p.food<2||p.energy<.2)return;
 if(p.carry12){homeDelivery12(p,choices);return;}
 handBack12(p,choices);
 const f=business(p.finance?.job),a=f?.plant12;
 if(a?.orders&&a.workDay!==day&&f.money>=f.wage&&(a.raw>=2||a.boards>=2)&&!refusesShift(p,f))
  choices.push({name:a.boards>=2?'制作家具':'加工木板',score:11.4,reason:'有实际订单、原料和班薪',perform:()=>craft12(p,f)});
 const s=tradeBook12(),near=Object.values(s.stores).filter(x=>x.stock.length).map(x=>cargoSite12(x.site)).filter(b=>b&&cellTribe(cellAt(b.x,b.y))===t&&dist(b,p)<16).sort((a,b)=>dist(a,p)-dist(b,p))[0];
 if(!near)return;
 const shop=store12(near);
 if(shop.duty!==day&&(!f||p.role===8)){
  choices.push({name:'经营货摊',score:6.8+p.outgoing+(p.role===8?2:0)-dist(near,p)*.12,reason:'有寄售家具，成交才有佣金',perform:()=>{
   if(!commuteOnSite(p,near)){moveToward(p,near.x,near.y,3,'walk');p.last='赶往集市';return;}
   shop.agent=p.id;shop.duty=day;p.last='照看寄售家具';practice11(p,'market');
  }});
 }
 const price=furniturePrice12(t,shop);
 if(p.home&&!p.carry12&&!people.some(q=>q.carry12?.home===p.home)&&p.money>=price+2&&!s.inUse.some(x=>x.home===p.home)&&p.food>=4)
  choices.push({name:'购置家具',score:7.8+p.kind,reason:'住宅缺少家具，市价 '+price,perform:()=>{
   if(!commuteOnSite(p,near)){moveToward(p,near.x,near.y,3,'walk');p.last='前往集市看家具';return;}
   const agent=registry.get(shop.agent);
   if(shop.duty!==day||!agent?.alive||agent===p||!commuteOnSite(agent,near)){p.last='等待摊主开市';return;}
   const lot=shop.stock[0],firm=business(lot.firm),owner=registry.get(lot.owner);
   const receiver=firm||(owner?.alive?owner:ensureStock(t));
   const pay=moveCash(p,receiver,price*.9),fee=moveCash(p,agent,price*.1);
   if(firm)firm.sales+=pay;
   recordCash(p,-pay-fee,'家具');recordCash(agent,fee,'寄售佣金');
   if(--lot.n<=0)shop.stock.shift();shop.sold++;s.fulfilled++;trades++;
   p.carry12={home:p.home,wear:0,lot:lot.id};p.last='买入家具，准备搬回住所';
   movement12('零售','市场 '+near.id,p.name,'家具',1,pay+fee,lot.id);
  }});
}
function materialsClose12(){
 const s=tradeBook12();
 for(const t of activeTribes()){
  const m=livingMembers(t);acceptShell12(t,m);
  for(const p of m)exchangeShell12(p);
  scheduleSupply12(t,m);
 }
 for(const [id,x] of Object.entries(s.stores))if(!cargoSite12(+id)){
  for(const lot of x.stock)stranded12('家具',lot.n,id,lot.owner,'市场关闭');delete s.stores[id];
 }
 const homes=householdGroups();
 s.inUse=s.inUse.filter(i=>{
  const m=homes.get(i.home)||[];
  for(const p of m)if(cellAt(p.x,p.y)?.building===i.home){p.energy=Math.min(1,p.energy+.04);i.wear++;}
  if(i.wear<300&&buildings.some(b=>b.id===i.home))return true;
  s.waste+=2;movement12('报废','家户 '+i.home,'废料','木材当量',2,0,i.lot);return false;
 });
 provisionClose12(s);const ledger=materialBalance12();
 s.history.push({day,...ledger,flows:s.flows});s.flows={};if(s.history.length>120)s.history.shift();
}
function materialBalance12(){
 const s=tradeBook12(),weight=k=>k==='家具'||k==='furniture12'?2:1;
 const plant=economy.firms.reduce((n,f)=>n+(f.plant12?f.plant12.raw+f.plant12.boards+2*f.plant12.furniture:0),0);
 const freight=people.filter(p=>p.carry12).length*2+transport.loads.reduce((n,j)=>n+(j.lot12?weight(j.resource)*j.amount:0),0);
 const market=Object.values(s.stores).reduce((n,x)=>n+2*x.stock.reduce((k,j)=>k+j.n,0),0);
 const sealed=s.stranded.reduce((n,x)=>n+weight(x.item)*x.n,0),home=s.inUse.length*2;
 return {plant,freight,market,sealed,home,waste:s.waste,input:s.converted,difference:s.converted-plant-freight-market-sealed-home-s.waste};
}

function homeDelivery12(p,choices){
 if(!p.carry12)return;
 const b=buildings.find(x=>x.id===p.carry12.home&&x.type==='house');
 if(!b||p.home!==b.id){
  stranded12('家具',1,p.x+','+p.y,p.id,'迁居或失去住所');delete p.carry12;return;
 }
 choices.push({name:'搬运家具',score:11.6,reason:'已经付款，亲自把家具搬到住所',perform:()=>{
  if(!commuteOnSite(p,b)){moveToward(p,b.x,b.y,2,'walk');p.last='搬运家具回家';return;}
  const s=tradeBook12();s.inUse.push(p.carry12);
  movement12('入户',p.name,'家户 '+p.home,'家具',1,0,p.carry12.lot);
  delete p.carry12;p.last='将家具安放在家中';
 }});
}
function duties12(t,seller,base){
 if(t.id===seller.tribe)return 0;
 const r=relationOf(t.id,seller.tribe);
 if(r.state==='战争'||r.tension>=85)return Infinity;
 const treaty=economy.cityPlanning9?.treaties?.some(x=>x.end>=day&&((x.a===t.id&&x.b===seller.tribe)||(x.b===t.id&&x.a===seller.tribe)));
 return treaty?0:Math.round(base*Math.min(.35,.05+(r.tension||0)*.003)*100)/100;
}
function supplyCampaign12(p,c,home){
 const t=tribeOf(p),s=ensureStock(t),near=dist(p,home)<=3||dist(p,t)<=3;
 if(p.food>=2.5&&(!militaryEra(t)||p.gear12>=1||s.metal<1))return null;
 if(near&&(s.food>=1||s.metal>=1&&militaryEra(t)&&!(p.gear12>=1))){
  return {name:'领取补给',reason:'抵达集结点，领取可用军粮与装备',score:17,perform:()=>{
   const n=Math.min(Math.max(0,5-p.food),Math.max(0,s.food));s.food-=n;p.food+=n;
   if(n)movement12('军需',t.name,p.name,'粮食',n);
   if(militaryEra(t)&&s.metal>=1&&!(p.gear12>=1)){
    s.metal--;p.gear12=1;movement12('军需',t.name,p.name,'金属',1);
   }
   p.last='在集结点领取 '+n.toFixed(1)+' 份军粮';p.energy=Math.min(1,p.energy+.12);
  }};
 }
 if(p.food<1.7)return {name:'就地补给',score:18,reason:'军粮不足，暂停行军',perform:()=>foodAction(p,nearbyResidents(p,6),config())};
 if(!near&&p.food<2.5&&s.food>2)return {name:'回营补给',score:17,reason:'随身口粮将尽，回营取粮',perform:()=>{moveToward(p,home.x,home.y,3);p.last='向集结点返回';}};
 return null;
}
function dutyPay12(p,c,task){
 if(!task)return task;
 const original=task.perform;
 task.perform=()=>{
  original();const t=tribeOf(p);if(!t||!p.alive||p.serviceDay12===day)return;
  p.serviceDay12=day;p.serviceTown164=t.id;
  // The treasury clears one attendance roll after all turns.
  p.serviceDue164=t.shell12?.25:0;
 };return task;
}

function provisionSnapshot12(){
 const stock={carried:0,house:0,seed:0,offices:0,firms:0,freight:0,escrow:0};
 for(const p of people)stock.carried+=p.food;
 for(const h of Object.values(economy.valley?.houses||{})){stock.house+=(h.store||0)+(h.animalFood||0);stock.seed+=h.seed||0;}
 for(const t of tribes)stock.offices+=(t.stock?.food||0)+(t.commons?.grain||0);
 for(const f of economy.firms)if(f.sector==='food')stock.firms+=f.stock;
 for(const j of transport.loads)if(j.resource==='food')stock.freight+=j.amount;
 for(const j of economy.valley?.orders||[])if(j.key==='food')stock.freight+=j.n;
 for(const j of Object.values(economy.civicProjects?.open||{}))stock.escrow+=j.escrow?.food||0;
 stock.total=Object.values(stock).reduce((a,n)=>a+n,0);return stock;
}
function provisionClose12(s){
 const after=provisionSnapshot12(),opening=s.open12?.total??after.total,x=roots11().today;
 const sources=(x.farmPastureFood||0)+(x.externalArrivalFood27||0)+(x.food||0)+(x.game||0)+(x.firmfood||0)+(x.crop||0);
 const uses=(x.farmPastureEaten||0)+(x.farmPastureSpoil||0)+(x.eaten||0)+(x.sown12||0)+(x.spoil12||0)+(x.war12||0)+(x.study12||0)+(x.works12||0);
 // Residual is visible. Never change world resources to make the report balance.
 s.grain12={after,opening,sources,uses,other:after.total-opening-sources+uses};
}
function provisionView12(s){
 const g=s.grain12;if(!g)return '<p>第一天结算后显示粮食流向。</p>';
 const a=g.after;
 return `<section><h3>全境粮食 · 第 ${day} 天</h3>
 <div class="woodFlow12">${[['随身',a.carried],['家仓及种粮',a.house+a.seed],['公库和共仓',a.offices],['企业',a.firms],['在途',a.freight],['工程托管',a.escrow]].map(([k,n])=>`<div><small>${k}</small><strong>${num12(n)}</strong></div>`).join('')}</div>
 <p>期初 ${num12(g.opening)}　生产与采集 +${num12(g.sources)}　已记消耗 −${num12(g.uses)}　其他净变动 ${num12(g.other)}　期末 ${num12(a.total)}</p>
 <small>不含未采集资源和在田作物。其他净变动包含尚未单列的用途、库存范围变化及可能的账差，不会自动补平。</small></section>`;
}
function handBack12(p,choices){
 const t=tribeOf(p);if(!t||p.age<18||p.food<3||p.energy<.3)return;
 const s=economy.trade12;if(!s?.stranded.length)return;
 const job=s.stranded.find(j=>j.n>=1&&j.owner===p.id&&j.item==='家具'&&Number.isInteger(j.site)&&cells[j.site]&&dist(p,cells[j.site])<8);
 if(!job||p.carry12||!p.home||s.inUse.some(x=>x.home===p.home))return;
 choices.push({name:'认领货物',score:7,reason:'原收货点失效，前往领取封存物品',perform:()=>{
  const c=cells[job.site];
  if(dist(p,c)>1){moveToward(p,c.x,c.y,3,'walk');p.last='赶往封存点';return;}
  job.n--;p.carry12={home:p.home,wear:0,lot:'领回'};
  movement12('领回','封存',p.name,job.item,1);p.last='领回一件家具';
  if(job.n===0)s.stranded.splice(s.stranded.indexOf(job),1);
 }});
}
