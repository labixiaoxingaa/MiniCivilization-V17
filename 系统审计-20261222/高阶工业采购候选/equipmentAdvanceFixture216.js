variant=>{
 const yes=variant!=='baseline',interrupt=variant==='interrupted',ok=(v,m)=>{if(!v)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-7;
 const t=provinceAdministrationTown25(2),a=t.modern16,stock=ensureStock(t),h=buildings.find(b=>b.id===a.sites.wafer.id),st=buildings.find(b=>b.id===223),vs=v10UtilitySite(st),turb=buildings.find(b=>b.id===a.sites.turbine.id),shop=buildings.find(b=>b.id===40);
 const sourcePath=v10ConnectedUtility(turb,st,22),sitePath=v10ConnectedUtility(st,h,22);ok(Number.isFinite(sourcePath)&&Number.isFinite(sitePath),'physical operating source, station and commissioned factory');
 const m=livingMembers(t).filter(p=>p.alive&&p.age>=30),crew=registry.get(14),labor=m.find(p=>p.id!==crew.id&&p.id!==3),maint=m.find(p=>p.id!==crew.id&&p.id!==labor.id&&p.id!==3);
 const existingBasic=6.64168,inside=(p,k)=>Object.assign(p,{x:k.x,y:k.y});
 // Matched operating preconditions: physically repair the worn turbine. A single spare
 // maintenance steel is an explicit controlled input, not revenue or generated electricity.
 day++;const repairSteelBefore=amount16(t,'steel');a.inventory.steel=repairSteelBefore+1;const j={kind:'repair',key:'turbine',site:turb.id,x:turb.x,y:turb.y,label:'实地修复电源',score:15};inside(maint,turb);a.jobs=[j];ok(shift16(maint,t,j)&&amount16(t,'steel')===repairSteelBefore&&a.sites.turbine.uses===60,'one real maintenance shift and one controlled repair steel');
 const originalBuyerCount=economy.firms.filter(v=>v.tribe===t.id&&v.sector==='tools'&&v.money>=12&&v.salesAvg>0).length;
 const firm={id:2999216,owner:m.find(p=>p.id!==14&&p.id!==labor.id).id,tribe:t.id,name:'受控有销售的工具企业',sector:'tools',x:shop.x,y:shop.y,money:35,salesAvg:3,wage:2,stock:0,cost:0};
 ok(internetOwn148(t,shop)&&shop.type==='workshop'&&farmMachineRoute1604(t,h,firm),'real authorized local equipment delivery path');economy.firms.push(firm);
 const total=values16.part+values16.chip;stock.money=fiscalCushion161(t,livingMembers(t));stock.food=0; // isolate lack of both public wage sources
 const initialPart=amount16(t,'part'),initialSi=amount16(t,'silicon'),initialChip=amount16(t,'chip'),initialWater=a.water;
 ok(initialPart>=1&&initialSi===0&&initialChip===0&&amount16(t,'sand')>=2&&amount16(t,'rare')>=1&&amount16(t,'carbon')>=3,'actual checkpoint silicon chain inputs');
 const bills=[],setupCash=stock.money,person0=labor.money,buyer0=firm.money;
 function grid(kw){
  day++;inside(crew,st);vs.staff=null;vs.used=0;const beforeWood=stock.wood;
  v10UtilityShift(crew,st,t);ok(vs.staff===crew.id&&vs.day===day,'actual funded physical station duty');
  const coal0=amount16(t,'carbon'),kwh=gridProduction16(t,0);ok(kwh>=existingBasic+kw&&coal0-amount16(t,'carbon')===1&&a.sites.turbine.last===day,'real fueled generation, no free electricity');
  const capacity=V10_UTILITIES[st.type].capacity;ok(existingBasic+kw<=capacity,'no double allocation of baseline ordinary demand');
  residual16(t,kw,[{station:st,s:vs,budget:kw}]);districtFeed16(t,[st]);
  ok(near(a.power,kw)&&plantPowered16(a,'wafer'),'actual feeder and metered industrial slice');
  bills.push({day,generated:kwh,fuelBurnt:1,station:st.id,stationOnSite:crew.id,ordinaryKwhKeptOutOfIndustrialPool:existingBasic,facilityBudget:kw,stationCapacity:capacity,maintenanceWood:beforeWood-stock.wood});
 }
 grid(1);const firstKey=recipes16.findIndex(v=>v[2].silicon),secondKey=recipes16.findIndex(v=>v[2].chip);
 const native=shiftFunding162(t,{kind:'produce',key:firstKey});ok(!native,'native treasury and grain payroll unavailable');
 const nativeFirms=originalBuyerCount;
 const controls={};if(yes){
  const reserve=firm.money;firm.money=2;controls.poorBuyer=!equipmentAdvance216.start(t,a);firm.money=reserve;
  firm.salesAvg=0;controls.noSales=!equipmentAdvance216.start(t,a);firm.salesAvg=3;
  firm.loan={left:1};controls.debtor=!equipmentAdvance216.start(t,a);delete firm.loan;
  const kwh=a.power;a.power=0;controls.noUsablePower=!equipmentAdvance216.start(t,a);a.power=kwh;
  ok(Object.values(controls).every(Boolean),'opening negatives');
 }
 const treasBeforeContract=stock.money;
 if(yes)equipmentAdvance216.start(t,a);else reinvest16(t,a);
 let escrow=a.order216;ok(yes?escrow&&near(escrow.money,total)&&near(buyer0-firm.money,total)&&near(firm.cost,0)&&near(stock.money,treasBeforeContract):!escrow,'advance is escrow, not treasury revenue or expense');
 if(yes){
  ok(!equipmentAdvance216.start(t,a),'no duplicate on one order');escrow.until=day-1;equipmentAdvance216.advance(t,a);
  controls.unworkedCancelRefund=near(firm.money,buyer0)&&near(firm.cost,0)&&near(stock.money,treasBeforeContract)&&amount16(t,'part')===initialPart;
  ok(controls.unworkedCancelRefund,'unused private advance and reserved public part fully returned');
  escrow=equipmentAdvance216.start(t,a);ok(escrow,'order reopens after complete refund');
 }
 const beforeStock={sand:amount16(t,'sand'),coal:amount16(t,'carbon'),rare:amount16(t,'rare'),water:a.water};
 const run=(code)=>{
  plantBook16(a).review=day+1000;a.jobs=tasks16(t,a,hosts16(t));
  const j=a.jobs.find(v=>v.key===code&&(yes?v.contract216:v.kind==='produce'&&!v.contract216));if(!j)return false;
  inside(labor,h);return shift16(labor,t,j);
 };
 const ran=run(firstKey);ok(ran===yes,'public shortage vs secured real first silicon wage');
 if(!yes)return {nativeBuyerCount:nativeFirms,publicFunding:native,sourcePath,sitePath,plant:h.id,firstShift:false,stockSi:amount16(t,'silicon'),treasuryChangeForProduction:0,buyerBalance:firm.money,bills};
 const firstPay=labor.money-person0;ok(near(firstPay,1.4)&&near(stock.money,treasBeforeContract)&&near(escrow.money,total-1.4)&&escrow.si===1&&amount16(t,'silicon')===initialSi+3&&near(beforeStock.water-a.water,.5)&&a.power===0,'silicon real wages/mass/electric/water ledger');
 if(interrupt){
  escrow.until=day-1;equipmentAdvance216.advance(t,a);
  const c=a.wipClaims216.at(-1);
  controls.interruptedRefundAndTitle=!a.order216&&near(buyer0-firm.money,1.4)&&near(firm.cost,1.4)&&c.silicon===1&&c.site===h.id&&near(c.wagesAlreadyPaid,1.4)&&amount16(t,'part')===initialPart&&!firm.capital16&&near(stock.money,treasBeforeContract);
  ok(controls.interruptedRefundAndTitle,'refund unspent; first wage and real named-site silicon preserved');
 }
 const beforeTreasDay2=stock.money;grid(1.5);
 if(interrupt){escrow=equipmentAdvance216.start(t,a);ok(escrow.stage==='chip'&&escrow.si===1&&near(escrow.money,total-1.4)&&near(escrow.paid,1.4)&&a.wipClaims216.length===0,'restart at same factory uses paid work and does not charge first wage twice');}const afterStation=stock.money;ok(!shiftFunding162(t,{kind:'produce',key:secondKey}),'ordinary second wage still fails');
 ok(run(secondKey)&&escrow.chip===1&&escrow.stage==='dispatch'&&near(escrow.paid,2.8)&&near(a.power,0)&&near(stock.money,afterStation),'chip real yield, second wage charged to order only');
 equipmentAdvance216.advance(t,a);ok(escrow.stage==='shipping'&&!firm.capital16&&near(escrow.money,total-2.8)&&near(stock.money,afterStation),'no sale before the cargo arrives');
 for(let i=0;a.order216&&i<26;i++){day++;equipmentAdvance216.advance(t,a);}
 ok(!a.order216&&firm.capital16?.uses===30&&a.lastOrder216.status==='signed','real route and installation');
 const receipt=stock.money-afterStation;ok(near(receipt,total-2.8)&&near(firm.cost,total)&&near(buyer0-firm.money,total)&&near(labor.money-person0,2.8),'private debit equals payroll plus delivered treasury cash');
 return {nativeBuyerCount:nativeFirms,buyerIsControlled:true,publicFunding:native,privateCost:firm.cost,prepaid:total,setupRepairInput:1,setupRepairWage:1.4,stationWagesPaidSeparately:setupCash-treasBeforeContract+beforeTreasDay2-afterStation,workerCashGained:labor.money-person0,treasuryWagesForIndustrialContract:0,signedReceipt:receipt,realFirmCapitalUses:firm.capital16.uses,sourcePath,sitePath,materialUse:{sand:beforeStock.sand-amount16(t,'sand'),rare:beforeStock.rare-amount16(t,'rare'),part:initialPart-amount16(t,'part'),processCoal:beforeStock.coal-amount16(t,'carbon')-1,cooling:initialWater-a.water},bills,firstShift:true,manufacturedSi:4,physicalOrderReceived:1,negativeGuards:controls};
}