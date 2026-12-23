variant=>{
 const on=variant==='candidate',ok=(v,s)=>{if(!v)throw Error(s)},near=(x,y)=>Math.abs(x-y)<1e-7;
 const t=provinceAdministrationTown25(2),a=t.modern16,st=buildings.find(b=>b.id===223),src=buildings.find(b=>b.id===a.sites.machine.id),wheel=buildings.find(b=>b.id===142),turb=buildings.find(b=>b.id===a.sites.turbine.id),shop=buildings.find(b=>b.id===40);
 const oldId=src.id,crew=registry.get(14),adults=livingMembers(t).filter(p=>p.alive&&p.age>=30&&p.id!==14),worker=adults[0],w2=adults[1],builder=adults[2],inside=(p,h)=>Object.assign(p,{x:h.x,y:h.y});
 const sf=economy.firms.find(v=>v.sector==='tools'),fb=economy.firms.find(v=>v.tribe===t.id&&v.sector==='food');
 const company={...structuredClone(sf),id:2999217,owner:adults[3].id,tribe:t.id,x:shop.x,y:shop.y,name:'精密机械分公司实验组',sector:'tools',salesAvg:4,money:70,posts:1,wage:2,sales:0,cost:0,profit:0,stock:0,shifts:0,loan:null};
 economy.firms=economy.firms.filter(f=>f.tribe!==t.id);economy.firms.push(company);
 const candidatePlots=()=>buildings.filter(b=>['farm','wood'].includes(b.type)&&internetOwn148(t,b)&&dist(src,b)<36&&farmMachineRoute1604(t,src,b));
 let ready=candidatePlots();const originals=ready.length;
 if(ready.length<24){
  const options=cells.filter(c=>!c.water&&!c.building&&dist(src,c)>=7&&dist(src,c)<29&&dist(st,c)>6&&internetOwn148(t,c)).sort((x,y)=>dist(src,y)-dist(src,x));
  for(const c of options){
   if(ready.length>=24)break;const p={type:'farm',x:c.x,y:c.y};if(!urbanSiteLegal(t,p)||!farmMachineRoute1604(t,src,p))continue;
   const h=makeBuilding('farm',c.x,c.y);if(h)ready.push(h);
  }
 }
 ok(ready.length>=21,'controlled qualified separate real sites: '+ready.length);
 const buyers=ready.slice(0,24).map((h,i)=>({...structuredClone(fb),id:3000217+i,owner:adults[5+i].id,tribe:t.id,x:h.x,y:h.y,name:'设备订户'+i,sector:h.type==='farm'?'food':'wood',salesAvg:5-i*.1,money:30,posts:1,wage:1,sales:0,cost:0,rig164:null,loan:null}));
 economy.firms.push(...buyers);networkChanged();
 // Matched inventory, repair and owner balances are explicit scenario inputs.
 Object.assign(a.inventory,{steel:20,rare:12,wire:3,carbon:20,part:3});ensureStock(t).money=100;plantBook16(a).review=day+1000;
 day++;const repair={kind:'repair',key:'turbine',site:turb.id,x:turb.x,y:turb.y,label:'修复机组',score:14};a.jobs=[repair];inside(builder,turb);ok(shift16(builder,t,repair),'real fueled source repair');
 // Recent *real* customer signatures, not assigned history counters. Avoid starting unrelated manufacturing on housekeeping dates.
 const oldSales=[];
 for(let i=0;i<3;i++){
  while(day%6!==t.id%6)day++;farmMachineOrder1604(t,a);
  const book=a.farmSales1604,o=Object.values(book.pending)[0];ok(o&&o.money===2,'prepaid old-site equipment order '+i);
  for(let j=0;j<22&&book.pending[o.firm];j++){day++;farmMachineAdvance1604(t,a,book,o);}
  ok(!book.pending[o.firm]&&business(o.firm)?.rig164?.order1604===o.id,'real prior receipt #'+o.id);
  oldSales.push([day,o.id,o.firm]);day++;
 }
 const energy=[];
 function grid(){
  const v=v10UtilitySite(st);v.staff=null;v.used=0;inside(crew,st);v10UtilityShift(crew,st,t);
  ok(v.staff===crew.id&&v.day===day,'staff present');
  const coal=amount16(t,'carbon'),gen=gridProduction16(t,0);ok(gen>=8.64168&&coal-amount16(t,'carbon')===1,'real thermal fuel');
  ok(6.64168+2<=V10_UTILITIES[st.type].capacity,'meter not oversold');
  residual16(t,2,[{station:st,s:v,budget:2}]);districtFeed16(t,[st]);energy.push({day,generation:gen,heldOrdinary:6.64168,industrial:2});
 }
 const machineJob=()=>({kind:'produce',key:recipes16.findIndex(r=>r[0]==='machine'),site:src.id,x:src.x,y:src.y,score:14,label:'原厂带薪精密件班'});
 const oldPart=amount16(t,'part');
 for(let i=0;i<3;i++){day++;grid();const j=machineJob();a.jobs=[j];inside(worker,src);ok(shift16(worker,t,j),'actual primary paid production');}
 ok(amount16(t,'part')===oldPart+9,'incumbent three full batches');
 const cash0=company.money,stock0={part:amount16(t,'part'),steel:amount16(t,'steel'),rare:amount16(t,'rare'),wire:amount16(t,'wire')};
 const roll={oldSite:oldId,originalBuyerSites:originals,scenarioEligibleBuyers:buyers.length,oldPaidSales:oldSales,primaryPaidDays:3,incumbentManufactured:9};
 if(!on)return {...roll,registeredPrecisionFactories:1,privateProjectCash:0,branchProduced:0};
 const api=window.districtBranch217,r=a.industryDistrict217,guards={};
 const sd=r.hist.days;r.hist.days=[];guards.idlePrimary=!api.canStart(t,a);r.hist.days=sd;
 const ss=r.hist.sales;r.hist.sales=[];guards.noReceipts=!api.canStart(t,a);r.hist.sales=ss;
 company.money=12;guards.noInvestor=!api.canStart(t,a);company.money=cash0;
 const power=a.power;a.power=.3;guards.noPower=!api.canStart(t,a);a.power=power;
 a.inventory.steel=1;guards.noMaterial=!api.canStart(t,a);a.inventory.steel=stock0.steel;
 a.inventory.part=100;guards.incumbentStockCoversBuyers=!api.canStart(t,a);a.inventory.part=stock0.part;
 ok(Object.values(guards).every(Boolean),'negative gates '+JSON.stringify(guards));
 const b=api.start(t,a);ok(b,'qualified second physical factory starts: '+(!b?JSON.stringify(api.inspect(t,a)):''));const h=buildings.find(h=>h.id===b.id);ok(h&&h.id!==src.id&&dist(h,src)>=4&&h.type==='plant16_machine'&&a.sites.machine.id===oldId,'two physically independent sites, no main overwrite');
 const orders=b.orders.map(o=>o.firm),bid=sum=>Math.round(sum*1e6)/1e6;ok(orders.length===3&&b.orders.every(o=>o.money===2)&&near(cash0-company.money,13.295),'three paid orders plus own construction funds');
 ok(b.inventory.steel===0&&a.inventory.steel===stock0.steel-3&&a.inventory.rare===stock0.rare-1&&a.inventory.wire===stock0.wire-1,'inbound cargo not in inventory on departure');
 const localRoute=v10ConnectedUtility(st,h,22);ok(Number.isFinite(localRoute),'physical station to complete footprint');
 const jobs=()=>{a.jobs=[];api.addJobs(t,a,a.jobs);return a.jobs.find(j=>j.site===b.id);};
 const firstWorkerMoney=builder.money;
 for(let i=0;b.state==='building'&&i<25;i++){day++;api.advance(t,a,b);if(b.inbound)continue;const j=jobs();if(j){inside(builder,h);ok(shift16(builder,t,j),'actual on-site construction');}}
 ok(b.state==='active'&&near(b.constructionCost,9.3)&&near(builder.money-firstWorkerMoney,5.6)&&b.done===4,'four actual paid construction shifts');
 for(let k=0;amount16(t,'part')>=8&&k<25;k++){day++;farmMachineOrder1604(t,a);api.advance(t,a,b);}
 ok(amount16(t,'part')<8,'real incumbent customer dispatches reopened storage room');
 const startUses=a.sites.machine.uses,branchUses=b.uses;day++;grid();a.jobs=tasks16(t,a,hosts16(t));const sj=a.jobs.find(j=>j.kind==='produce'&&recipes16[j.key]?.[0]==='machine');ok(sj,'normal incumbent job really exists');inside(worker,src);ok(shift16(worker,t,sj),'incumbent still produces simultaneously');
 const j=jobs();ok(j?.kind==='branchMake','paid real batch offered on second gauge');inside(worker,h);guards.sameWorker=!shift16(worker,t,j);const savedPower=a.power;a.power=.1;inside(w2,h);guards.noShiftWhenGridLost=!shift16(w2,t,j);a.power=savedPower;
 const p0=w2.money;ok(shift16(w2,t,j)&&near(w2.money-p0,1.4)&&b.inventory.part===3&&b.inventory.steel===0&&b.inventory.rare===0&&a.sites.machine.uses===startUses-1&&b.uses===branchUses-1&&near(a.power,1),'separate workers, distinct inventories and .5+.5 normal meter');
 ok(b.sold===0&&company.sales===0,'no sale or tax before signed physical delivery');
 const operation={primary:src.id,branch:h.id,primaryWorker:worker.id,branchWorker:w2.id,powerEach:.5,branchInventoryAtOutput:3,publicStockAtOutput:amount16(t,'part'),wearEach:1};
 const tax=[];let noBinding=true;
 for(let k=0;k<25&&b.sold<3;k++){
  day++;company.sales=0;company.cost=0;api.advance(t,a,b);
  if(company.sales>0){
   const sales=company.sales,cogs=company.cost,expected=(sales-cogs)*[.03,.08,.12][t.budget??1];const orig=moveCash;let measured=0;
   moveCash=function(x,y,n){const got=orig.apply(this,arguments);if(x===company&&y===ensureStock(t))measured+=got;return got;};
   try{settleSociety();}finally{moveCash=orig;}
   ok(near(measured,expected),'actual normal corporate tax, not simulated double tax');tax.push({day,sales,cogs,expected,paidToTreasury:measured});
  }
 }
 ok(b.sold===3&&near(b.sales,6)&&near(b.cogs,4.15)&&orders.every(id=>business(id)?.rig164?.branch217===h.id),'sold, installed, actual cash/COGS');
 const fields={...roll,registeredPrecisionFactories:2,legacyPrimaryUnchanged:a.sites.machine.id===oldId,branchId:b.id,siteToStation:localRoute,operatorInvestment:cash0-(cash0-13.295),capitalizedConstruction:b.constructionCost,buildShifts:b.done,constructionWages:5.6,inputDeliveredCost:b.purchases,branchPower:b.kwh,electricCashPaid:b.electricPaid,branchProduced:b.manufactured,sales:b.sales,installed:b.sold,costOfGoodsSold:b.cogs,realizedProfit:b.sales-b.cogs,tax,operation,guards};
 // A repair really consumes steel + another paid shift. Exercise a worn checkpoint, not 59 fabricated outputs.
 b.uses=0;b.inventory.steel=0;day++;ok(!jobs(),'no reserve steel => no repair');while(day%6!==t.id%6)day++;
 // Only test the real repair job after tracing one physically paid inbound spare. The artificial wear scenario does not add an accepted sale.
 api.advance(t,a,b);ok(b.orders.some(o=>o.money===2)&&b.inbound?.parts?.steel===1,'repair order and spare: '+JSON.stringify({orders:b.orders.map(o=>[o.firm,o.money,o.state]),inbound:b.inbound?.parts,stock:b.inventory,cash:[b.money,company.money],public:{part:a.inventory.part,steel:a.inventory.steel,rare:a.inventory.rare},diag:api.inspect(t,a)}));for(let k=0;b.inbound&&k<20;k++){day++;api.advance(t,a,b);}ok(b.inventory.steel===1,'spare physically delivered');
 day++;const jr=jobs();ok(jr?.kind==='branchRepair','legitimate repair work');inside(builder,h);ok(shift16(builder,t,jr)&&b.uses===60&&b.inventory.steel===0&&b.maintenance===1,'repair charged paid wage and steel');fields.repair={explicitWearBoundary:true,spareSteelUsed:1,wage:1.4};

 const copy=JSON.parse(JSON.stringify(worldSnapshot()));restoreWorld(copy);running=false;cancelPendingSave();
 const restored=provinceAdministrationTown25(2).modern16,site=buildings.find(v=>v.id===fields.branchId);ok(restored.sites.machine.id===oldId&&plantState16(site)?.sold===3&&plantState16(site).uses===60&&site.id!==oldId,'real save restored separate branch');
 fields.worldSaveReload=true;return fields;
}