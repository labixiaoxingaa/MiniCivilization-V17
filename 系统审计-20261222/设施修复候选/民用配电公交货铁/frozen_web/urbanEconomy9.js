'use strict';
// V9 本地产业和学校共用真实居民、工资、原料与建筑坐标。
function urbanEconomy9(){
 return economy.urbanEconomy9??={goods:{},schools:{},history:[],produced:0,sold:0,schoolGoods:0,expired:0,lessons:0,schoolShifts:0,wages:0};
}
function v9Business(f){
 const state=urbanEconomy9();
 return state.goods[f.id]??={firm:f.id,stock:0,produced:0,sold:0,school:0,cash:0,shifts:0};
}
function v9School(site){
 return urbanEconomy9().schools[site.id]??={site:site.id,supply:0,teacher:null,teacherDay:-1,students:[],lessons:0,spent:0};
}
function v9SiteTown(site){
 return cellTribe(cellAt(site.x,site.y))?.id||activeTribes().filter(t=>dist(t,site)<12).sort((a,b)=>dist(a,site)-dist(b,site))[0]?.id;
}
function v9SchoolSites(t){
 return buildings.filter(b=>b.type==='school'&&v9SiteTown(b)===t.id);
}
function v9Workshops(t){
 return economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&buildings.some(b=>b.type==='workshop'&&b.id===cellAt(f.x,f.y)?.building));
}
function v9Price(t){return Math.max(2.2,Math.round((quote(t,'wood')+quote(t,'tools')*.5+.8)*100)/100);}
function v9Record(t,action,why,delta={},links={}){
 worldTrace('城市生活',{subject:t.name,action,reason:why,delta,links:{town:t.id,...links}});
}
function v9Education(p,site,t){
 const s=v9School(site);
 if(!commuteOnSite(p,site)){moveToward(p,site.x,site.y,3,'walk');p.last='步行前往学堂';return;}
 if(p.age<30){
  if(!s.students.includes(p.id))s.students.push(p.id);
  p.last='到学堂等候课程';return;
 }
 const pay=v9Policy(t)==='education'?1.25:.85,stock=ensureStock(t);
 if(s.teacherDay===day||stock.money<pay)return;
 s.teacher=p.id;s.teacherDay=day;
 moveCash(stock,p,pay);recordCash(p,pay,'学堂班薪');finance(p).paid+=pay;finance(p).earned+=pay;
 s.spent+=pay;const state=urbanEconomy9();state.schoolShifts++;state.wages+=pay;
 p.last='学堂到岗，准备教授识字与实务';
}
function v9PurchaseSchool(p,f,site,t){
 if(!commuteOnSite(p,f)){moveToward(p,f.x,f.y,3,'walk');p.last='前往工坊采购教学用品';return;}
 const source=v9Business(f),s=v9School(site),price=v9Price(t);
 if(source.stock<1||ensureStock(t).money<price||s.supply>0||p.schoolCargo)return;
 const paid=moveCash(ensureStock(t),f,price);
 f.sales+=paid;source.stock--;source.school++;source.cash+=paid;trades++;
 p.schoolCargo={site:site.id,town:t.id,amount:1};
 p.last='已领取教学用品，下一回合送往学堂';
}
function v9Delivery(p,site,t){
 if(!commuteOnSite(p,site)){moveToward(p,site.x,site.y,3,'walk');p.last='运送教学用品';return;}
 const s=v9School(site),n=p.schoolCargo.amount;
 s.supply+=n;delete p.schoolCargo;urbanEconomy9().schoolGoods+=n;p.last='教学用品入库';
 v9Record(t,'学堂收到用品','采购人员实际抵达学校',{goods:n},{person:p.id,site:site.id});
}
function v9Produce(p,f,t){
 if(!commuteOnSite(p,f)){moveToward(p,f.x,f.y,3,'walk');p.last='前往工坊准备用品生产';return;}
 const g=v9Business(f),wage=f.wage;
 if(g.stock>=6||f.stock<1||f.money<wage||refusesShift(p,f))return;
 if(f.inputs<1&&p.wood>=1&&f.money>=wage+1){p.wood--;f.inputs++;f.cost+=moveCash(f,p,1);recordCash(p,1,'出售加工木料');}
 if(f.inputs<1)return;
 f.stock--;f.inputs--;
 const n=t.knowledge.includes('automation')?4:3;g.stock+=n;g.produced+=n;g.shifts++;
 const paid=moveCash(f,p,wage);f.cost+=paid;f.shifts++;finance(p).paid+=paid;finance(p).earned+=paid;recordCash(p,paid,'用品加工班薪');
 if(typeof contractPay==='function')contractPay(f,paid);
 urbanEconomy9().produced+=n;p.last='1 件工具和 1 份木料加工为 '+n+' 份生活用品';p.skill+=.04;
 if(t.laws?.shopRig)recordCivilWorkshopBatch11(t,p,buildings.find(b=>b.id===cellAt(f.x,f.y)?.building),n);
 v9Record(t,'工坊加工',p.last,{tools:-1,wood:-1,goods:n,wage:paid},{person:p.id,firm:f.id});
}
function v9Consume(p,f,t){
 if(!commuteOnSite(p,f)){moveToward(p,f.x,f.y,3,'walk');p.last='前往工坊采购家用物品';return;}
 const g=v9Business(f),price=v9Price(t);
 if(g.stock<1||p.money<price+3||day<(p.nextHouseGoods||0))return;
 const paid=moveCash(p,f,price);recordCash(p,-paid,'生活用品');f.sales+=paid;g.stock--;g.sold++;g.cash+=paid;trades++;
 p.nextHouseGoods=day+20;p.houseGoodsUntil=day+12;
 p.energy=Math.min(1,p.energy+.13);p.social=Math.min(1,p.social+.10);
 urbanEconomy9().sold++;p.last='购入生活用品，改善未来十二天的生活条件';
 v9Record(t,'家庭消费','留足基本现金后的自愿购买',{goods:1,money:paid},{person:p.id,firm:f.id});
}
function v9CityChoices(p,choices){
 const t=tribeOf(p);
 if(!t||p.hunger||p.food<2||p.health<45||p.energy<.25||campaignAssignment(p))return;
 const schools=v9SchoolSites(t),site=schools.slice().sort((a,b)=>dist(p,a)-dist(p,b))[0];
 if(p.schoolCargo){
  const target=buildings.find(b=>b.id===p.schoolCargo.site&&b.type==='school');
  if(target&&v9SiteTown(target)===t.id){
   choices.push({name:'校用补给',score:10.8,reason:'已付款并领取，需送达学堂',perform:()=>v9Delivery(p,target,t)});return;
  }
 }
 if(site&&t.knowledge.includes('education')){
  const state=v9School(site);
  if(p.age<30&&p.age>=6&&day%3===p.id%3&&dist(p,site)<20)
   choices.push({name:'上学',score:8.5+p.curiosity,reason:'用一天时间学习实务与识字',perform:()=>v9Education(p,site,t)});
  if(p.age>=30&&day%3!==0&&(p.role===6||p.skill>=.6||p.curiosity>.76)&&state.teacherDay!==day&&
     ensureStock(t).money>=1.25&&dist(p,site)<15&&livingMembers(t).some(q=>q.age>=6&&q.age<30))
    choices.push({name:'学校值班',score:7.9+p.curiosity*1.6+(v9Policy(t)==='education'?1.6:0),reason:'有预算和校舍的教学班次',perform:()=>v9Education(p,site,t)});
  if(p.age>=30&&state.supply===0&&(p.role===6||p.curiosity>.72)&&ensureStock(t).money>=v9Price(t)+2){
   const f=v9Workshops(t).filter(f=>(urbanEconomy9().goods[f.id]?.stock||0)>0).sort((a,b)=>dist(p,a)-dist(p,b))[0];
   if(f)choices.push({name:'采办校具',score:7.5+(v9Policy(t)==='education'?1:0),reason:'学堂缺少用品，需现场采购并交付',perform:()=>v9PurchaseSchool(p,f,site,t)});
  }
 }
 if(p.age<30)return;
 const f=business(p.finance?.job);
 if(f&&f.sector==='tools'&&v9Workshops(t).some(x=>x===f)&&v9Business(f).stock<6&&f.stock>=1&&(f.inputs>=1||p.wood>=1&&f.money>=f.wage+1)&&f.money>=f.wage&&!refusesShift(p,f))
  choices.push({name:'用品加工',score:10.2+(v9Policy(t)==='industry'?1.25:0),reason:'有工具、木料与现金，完成后支付班薪',perform:()=>v9Produce(p,f,t)});
 if(p.money>=v9Price(t)+4&&p.food>=5&&day>=(p.nextHouseGoods||0)){
  const shop=v9Workshops(t).filter(f=>(urbanEconomy9().goods[f.id]?.stock||0)>0&&dist(p,f)<15).sort((a,b)=>dist(p,a)-dist(p,b))[0];
  if(shop)choices.push({name:'家庭采购',score:7.6+p.kind+p.ambition*.2,reason:'购买耐用用品改善生活',perform:()=>v9Consume(p,shop,t)});
 }
}
function v9CityClose(){
 const state=urbanEconomy9();
 for(const [id,g] of Object.entries(state.goods)){
  if(!business(+id)&&g.stock>0){state.expired+=g.stock;g.stock=0;}
 }
 for(const p of people){
  if(p.houseGoodsUntil>=day)p.energy=Math.min(1,p.energy+.022);
  if(p.schoolCargo&&!buildings.some(b=>b.id===p.schoolCargo.site&&b.type==='school')){
   state.expired+=p.schoolCargo.amount;delete p.schoolCargo;
  }
 }
 for(const s of Object.values(state.schools)){
  const site=buildings.find(b=>b.id===s.site&&b.type==='school'),teacher=registry.get(s.teacher);
  if(!site){state.expired+=s.supply;s.supply=0;s.students=[];continue;}
  if(s.teacherDay===day&&teacher?.alive&&commuteOnSite(teacher,site)){
   const pupils=[...new Set(s.students)].map(id=>registry.get(id)).filter(p=>p?.alive&&p.age<30&&commuteOnSite(p,site)&&p.tribeId===teacher.tribeId).slice(0,4);
   const material=pupils.length&&s.supply>=1;
   if(material){s.supply--;state.expired++;}
   for(const p of pupils){
    p.educationDays=(p.educationDays||0)+1;p.skill+=material?.18:.09;p.curiosity=Math.min(1,p.curiosity+.002);
    s.lessons++;state.lessons++;p.last='完成实际课堂 '+p.educationDays+' 次';
   }
   if(pupils.length&&tribeOf(teacher))v9Record(tribeOf(teacher),'教学完成','教师与学生在同一校舍',{students:pupils.length,material:material?1:0},{site:site.id,teacher:teacher.id});
  }
  s.students=[];
 }
}
function v9IndustrySummary(t){
 const state=economy.urbanEconomy9||{goods:{},schools:{}};
 const firms=t?v9Workshops(t):economy.firms.filter(f=>f.sector==='tools');
 const schools=buildings.filter(b=>b.type==='school'&&(!t||v9SiteTown(b)===t.id));
 return {firms:firms.map(f=>({f,g:state.goods[f.id]})),schools:schools.map(b=>({b,s:state.schools[b.id]})),stock:totalOf(firms,f=>state.goods[f.id]?.stock||0),
  lessons:totalOf(schools,b=>state.schools[b.id]?.lessons||0)};
}
function v9OrderFactoryWood(f,t){
 if(!t||transport.loads.some(j=>j.factoryFirm===f.id))return false;
 const candidates=economy.firms.filter(a=>a!==f&&a.sector==='wood'&&a.stock>=2&&allowedTrade14(t.id,a.tribe))
  .sort((a,b)=>dist(f,a)-dist(f,b));
 for(const seller of candidates){
  const price=quote(tribes.find(x=>x.id===seller.tribe),'wood');
  const n=Math.min(4,Math.floor(seller.stock),Math.floor(Math.max(0,f.money-f.wage)/price));
  if(n<2)continue;
  const direct=commuteOnSite(f,seller);
  if(!direct&&!dispatchCargo(seller,f,t,'wood',n,seller.name,f.name+' 原料仓',{factoryFirm:f.id}))continue;
  seller.stock-=n;seller.sales+=moveCash(f,seller,n*price);f.cost+=n*price;trades++;
  if(direct)f.inputs+=n;
  observeDemand182(tribes.find(q=>q.id===seller.tribe),seller.sector,sectors[f.sector],seller);
  if(closeInput182(t,'wood',null,f.id))flow11('millRequestsPaid182',1);
  v9Record(t,'工业采购',direct?'工坊同址领取木料':'实际在途，未到货不能投入生产',{wood:n},{firm:f.id});
  return true;
 }
 if(f.inputs<2+workshopReserve28(f,t)&&f.money-f.wage>=2*quote(t,'wood')&&!economy.industry15?.timber?.[f.id])
  requestInput182(t,'wood',null,f.id,null,2);
 return false;
}
function v9ReceiveFactorySupply(job,t){
 const f=business(job.factoryFirm),at=cells[job.toSite];
 if(!f||f.tribe!==t.id||!at||!commuteOnSite(at,f)){
  const state=urbanEconomy9();state.unclaimedWood=(state.unclaimedWood||0)+job.amount;
  v9Record(t,'工业货物待领','原工坊已经消失或迁址',{wood:job.amount},{order:job.id,firm:job.factoryFirm});
  return 'unclaimed';
 }
 f.inputs+=job.amount;
 v9Record(t,'原料到厂','货运通过真实道路后入仓',{wood:job.amount},{order:job.id,firm:f.id});
 return 'received';
}
