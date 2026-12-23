'use strict';

function gridSponsor163(t,pay,parts=false,slot='grid'){
 // One civilian station/industry wage and one coal-mining wage; both use the same real cash floor.
 const marker=slot==='coal'?'coalPayDay168':'gridDay163';
 if(!t.knowledge.includes('power'))return null;
 return economy.firms.filter(f=>f.tribe===t.id&&!f.loan&&(f[marker]??-1)!==day&&
  f.money>=Math.max(24,10*f.wage)+pay&&(parts?!f.rig164?.uses&&['food','wood'].includes(f.sector):(f.powerDelivered10||0)<2))
  .sort((x,y)=>y.money-x.money)[0];
}
function gridPayroll163(t,p,pay,firm,slot='grid'){
 const paid=moveCash(firm||ensureStock(t),p,pay);
 if(firm){
  firm[slot==='coal'?'coalPayDay168':'gridDay163']=day;firm.cost+=paid;
  firm.gridInvestment163=(firm.gridInvestment163||0)+paid;
  metric16(t,'privateGridPay',paid);
 }
 return paid;
}
function shiftFunding162(t,job){
 const pay=job.kind==='mine'?1:1.4;
 if(cashFree15(t)>=pay)return {pay,grain:0};
 if((job.kind==='build'||job.kind==='repair')&&['distribution','turbine','wind','converter','machine'].includes(job.key)||
    job.kind==='mine'&&job.key==='carbon'&&siteActive16(state16(t),'turbine')||
    siteActive16(state16(t),'machine')&&(job.kind==='mine'&&job.key==='rare'||
    job.kind==='produce'&&recipes16[job.key]?.[0]==='machine')){
  const slot=job.kind==='mine'&&job.key==='carbon'?'coal':'grid';
  const firm=gridSponsor163(t,pay,job.key==='rare'||job.kind==='produce',slot);
  if(firm)return {pay,grain:0,firm,slot};
 }
 if(!['mine','smelt','build','produce','repair'].includes(job.kind))return null;
 const a=recovery162(t);
 if(a.grainDay===day)return null;
 const m=livingMembers(t);
 if(m.some(p=>p.hunger>=2))return null;
 const grain=Math.ceil(10*pay/Math.max(.5,quote(t,'food')))/10;
 const reserve=Math.max(academyReserve28(t,m),totalOf(m,p=>foodNeed(p))*3);
 return ensureStock(t).food>=reserve+grain?{pay:0,grain}:null;
}
function recovery162(t){
 return t.recovery162??={rebuilt:0,delivered:0,paid:0,imports:0,work:0,assisted:0};
}
function researchLot162(q,law){
 const own=civilPowerDemand22(q);
 const reserve=Math.max(.16,vehicleMetal28(q),own&&own!=='vehicle28'?materialNeed28(q,own):0);
 return (q.stock?.metal||0)>=reserve+principles[law][5]-1e-9;
}
function bridgeFunding162(t,wage){
 const s=ensureStock(t);
 if(s.money>=academyTreasuryFloor145(t)+wage)return {account:s,town:t.id};
 const privatePay=researchFirm15(t,wage);
 if(privatePay)return privatePay;
 // One short shift with provisions. Keep the ordinary payroll floor for longer contracts.
 if(s.money>=2+wage&&s.food>=academyReserve28(t)+.6)return {account:s,town:t.id};
 return null;
}
function recoveryDay162(t){
 const a=recovery162(t),s=ensureStock(t);
 const labs=buildings.filter(b=>b.type==='academy'&&academyOwnSite150(t,b));
 a.labs=labs.length;supplyOffice163(t,a,s);
 if(labs.length)a.hadLab=true;
 const industrial=t.knowledge.includes('machinery');
 const pending=t.research?.machinery>0||industrial||a.hadLab||t.knowledge.includes("craft")&&t.knowledge.includes("woodcraft");
 if(!pending&&!t.knowledge.includes('metal')&&!a.order)return;
 if(!labs.length&&pending&&day>=(a.review||0)){
  a.review=day+12;
  const plan=cells.filter(c=>!c.water&&!c.building&&cellTribe(c)?.id===t.id&&dist(c,t)<14)
   .sort((x,y)=>dist(x,t)-dist(y,t)).find(c=>urbanSiteLegal(t,{type:'academy',x:c.x,y:c.y})&&Number.isFinite(urbanRoadWalk(t,c)));
  a.plot=plan?{type:'academy',x:plan.x,y:plan.y}:null;
 }
 if(labs.length){a.plot=null;a.progress=0;}
 if(!a.order&&s.metal<metalTarget164(t)&&day>=(a.mineReview||0)&&t.knowledge.includes('metal')){
  a.mineReview=day+7;
  const firm=economy.firms.find(f=>f.tribe===t.id&&f.money>=.22);
  const sites=buildings.filter(b=>(b.type==='mine'||a.demand>=12&&['workshop','academy','house'].includes(b.type))&&academyOwnSite150(t,b));
  if(!sites.length){a.status='缺交割场地';return;}
  if(!firm&&a.demand<12)return;
  const barter=s.money<.63;
  if(barter&&!(s.food>=a.floor+1)){a.status='缺采购资金和余粮';return;}
  const veins=cells.filter(c=>civilPowerSource22(t,c)&&(c.reserve11??c.ore*24)>=.25);
  const {mine,vein}=sites.flatMap(mine=>veins.map(vein=>({mine,vein,score:dist(mine,vein)+(mine.type==='mine'?0:4)})))
   .sort((x,y)=>x.score-y.score).find(r=>civilPowerRoute22(r.vein,r.mine,32))||{};
  if(!vein){a.status='未找到可达矿源';return;}
  const o={mine:mine.id,firm:barter?null:firm?.id,barter,vein:tileKey(vein.x,vein.y),money:0,start:day,load:0};
  a.status=o.firm?'民企承采':'国营采运队';
  if(!o.firm)a.publicMine??={opened:day,shifts:0,delivered:0};
  if(!barter){moveCash(s,o,.45);fiscalNote161(t,'矿料采购托管',-.45);}a.order=o;
 }
 const o=a.order;
 if(!o)return;
 const carrier=registry.get(o.worker);
 if(!o.load&&o.worker!=null&&(!civilPowerReadiness22(carrier)||carrier.tribeId!==t.id))delete o.worker;
 if(day-o.start>30||o.firm!=null&&!business(o.firm)||!buildings.some(b=>b.id===o.mine&&academyOwnSite150(t,b))||
   o.worker!=null&&(!carrier?.alive||carrier.tribeId!==t.id)){
  if(o.load)stranded12('民用金属',o.load,o.at,t.id,'采运中断');
  fiscalNote161(t,'矿料采购退回',moveCash(o,s,o.money));delete a.order;
 }
}
function recoveryChoices162(p,t,choices){
 const a=t?.recovery162;
 if(!a)return;
 const carrying=a.order?.load&&a.order.worker===p.id;
 if(carrying?!civilFieldWorker147(p)||p.hunger>=2:!civilPowerReadiness22(p))return;
 const s=ensureStock(t);
 localExchange163(p,t,a,s,choices);
 if(a.plot&&a.last!==day&&s.wood>=1&&s.money>=.6&&dist(p,a.plot)<=18){
  const site=a.plot;
  choices.push({name:'重建研究院',score:13,reason:'失去本地研究场所，分班重建',perform:()=>{
   if(buildings.some(b=>b.type==='academy'&&academyOwnSite150(t,b))||!urbanSiteLegal(t,site)){a.plot=null;a.review=day+1;return false;}
   if(dist(p,site)>1){moveToward(p,site.x,site.y,3,'walk');return false;}
   if((a.progress||0)===5&&!makeBuilding('academy',site.x,site.y))return false;
   s.wood--;a.progress=(a.progress||0)+1;a.last=day;
   const pay=moveCash(s,p,.3);recordCash(p,pay,'书院重建');finance(p).paid+=pay;finance(p).earned+=pay;
   fiscalNote161(t,'书院重建',-pay);p.energy-=.1;p.last='书院重建 '+a.progress+'/6';
   if(a.progress===6){a.rebuilt++;a.plot=null;a.progress=0;note16(t,'书院重建','本地研究院完成六班施工');}
   return true;
  }});
 }
 const o=a.order;
 if(!o||o.worker!=null&&o.worker!==p.id)return;
 const mine=buildings.find(b=>b.id===o.mine),vein=cells[o.vein],f=business(o.firm);
 if(!mine||!vein||o.firm!=null&&!f||!o.load&&(p.wood<.25&&s.wood<.25||f&&f.money<.22||o.barter&&s.food<a.floor+1||!civilPowerSource22(t,vein)))return;
 choices.push({name:'矿企采运',score:o.load?18:12,reason:'矿场委托，到场采矿后送回交割',perform:()=>{
  if(a.order!==o)return false;
  o.worker=p.id;
  const target=o.load?mine:vein;
  if(tileKey(p.x,p.y)!==tileKey(target.x,target.y)){
   moveToward(p,target.x,target.y,3,'walk');if(o.load)o.at=tileKey(p.x,p.y);return false;
  }
  if(!o.load){
   const left=vein.reserve11??vein.ore*24;
   if(left<.25)return false;
   o.worker=p.id;o.load=.25;o.at=o.vein;vein.reserve11=left-o.load;(p.wood>=.25?p:s).wood-=.25;p.energy-=.12;
   if(!f)a.publicMine.shifts++;
   if(o.barter){s.food--;p.food++;fiscalGrain161(t,'矿料承采工粮',-1);metric16(t,'grainPay',1);}else{
   const pay=moveCash(f||o,p,.22);if(f)f.cost+=pay;recordCash(p,pay,'采矿班薪');finance(p).paid+=pay;finance(p).earned+=pay;
   }p.last='开采金属，运回矿场';return true;
  }
  s.metal=(s.metal||0)+o.load;if(f)f.sales+=moveCash(o,f,o.money);
  else{a.publicMine.delivered+=o.load;fiscalNote161(t,'采运结余',moveCash(o,s,o.money));}
  a.status='已交付';a.delivered+=o.load;
  note16(t,'矿场签收',(f?.name||'国营采运队')+' 交付 '+o.load+' 金属');delete a.order;return true;
 }});
}
function recoveryPanel162(t){
 const a=t.recovery162||{},s=t.stock||{},x=t.modern16?.totals||{};
 const tech=id=>t.knowledge.includes(id)?'已掌握':fmt15(t.research?.[id]||0)+' / '+technology.find(k=>k.id===id).cost;
 return '<h3>工业起步 · 科研与交付</h3>'+table15(['本地研究院','机械动力','合金与精炼','公库金属','矿企交付','首批生产日','货车交付'],[[a.labs,tech('machinery'),tech('materials16'),s.metal||0,a.delivered,a.firstBatch,economy.industry15?.regions?.[t.id]?.trucks||0]])+
 '<h3>产业运行记录</h3>'+table15(['累计国营交付','企业电力与设备出资','煤藏余量','累计火电','工业受电','钢材产量','芯片产量','网络流量'],[[
 a.publicMine?.delivered||0,x.privateGridPay||0,t.modern16?.deposits?.carbon?.left??'未勘探',x.turbineKwh||0,x.industrialSupply||0,x.steel||0,x.chip||0,x.traffic||0]])+
 '<p>'+escapeHTML([a.status,a.labs?'':a.plot?'研究院重建中 '+(a.progress||0)+'/6':'缺本地研究院',t.civilMetalTrade158?.status,t.academyOffice?.idle].filter(Boolean).join(' · '))+'</p>';
}