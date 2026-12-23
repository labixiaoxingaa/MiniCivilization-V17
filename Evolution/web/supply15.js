'use strict';

// The mill retains ownership in transit. A failed shipment cannot be sold twice.
function woodOrder15(t,f){
 const b=industry15(),lots=b.timber??={};
 if(lots[f.id]||f.inputs>=3||f.money<=4||day<(f.woodReview15||0))return;
 f.woodReview15=day+8;
 const offers=[];
 for(const mill of economy.firms){
  if(mill.sector!=='wood'||mill.stock<5||mill.tribe===t.id||!farmInputsTradeAllowed158(mill.tribe,t.id))continue;
  const town=provinceAdministrationTown25(mill.tribe);
  if(!town)continue;
  const unit=quote(town,'wood')*(1+1/mill.stock);
  offers.push({mill,unit,estimate:unit+dist(mill,f)*.025});
 }
 offers.sort((a,b)=>a.estimate-b.estimate);
 for(const {mill,unit} of offers.slice(0,6)){
  const path=retailRoute(mill,f);
  if(!farmInputsRecordedPath158(path,mill.tribe,t.id))continue;
  const price=Math.ceil((unit+.025*(path.length-1))*300)/100;
  if(!(price>0)||price>f.money-4)continue;
  const o={id:++b.serial,firm:f.id,owner:f.owner,town:t.id,seller:mill.id,source:mill.tribe,
   path,depart:day,eta:day+Math.ceil((path.length-1)/7),money:0,units:3};
  moveCash(f,o,price);mill.stock-=o.units;lots[f.id]=o;
  event15(t,'跨境订木',mill.name+' → '+f.name,o,{price,units:o.units});
  return;
 }
}
function advanceWood15(o){
 const f=business(o.firm),mill=business(o.seller),t=provinceAdministrationTown25(o.town);
 const lots=industry15().timber;
 if(!t)return;
 if(day-o.depart>40||!f||!mill||f.tribe!==o.town||mill.tribe!==o.source||
  tileKey(f.x,f.y)!==o.path.at(-1)||!farmInputsRecordedPath158(o.path,o.source,t.id)){
  const refund=moveCash(o,cashReturn15(o,t,f),o.money);
  if(!o.voyage?.leg&&mill)mill.stock+=o.units;
  else stranded12('木料',o.units,o.path[o.voyage?.leg||0],o.source,'木材合同中断');
  delete lots[o.firm];
  event15(t,'木材合同终止','商路或交易双方失效',o,{refund});return;
 }
 o.fromLeg15=o.voyage?.leg||0;
 if(!shipProgress(o,'walk'))return;
 const price=moveCash(o,mill,o.money);
 mill.sales+=price;f.cost+=price;f.inputs+=o.units;
 delete lots[o.firm];
 movement12('跨境到货',mill.name,f.name,'木料',o.units);
 event15(t,'工坊签收木材',mill.name+' → '+f.name,o,{price,units:o.units});
}
function supplyDay15(book){
 for(const order of Object.values(book.timber||{}))advanceWood15(order);
 for(const f of economy.firms){
  if(f.sector!=='tools'||f.inputs>=3)continue;
  const t=provinceAdministrationTown25(f.tribe);
  if(!t||!t.knowledge.includes('trade'))continue;
  if(f.stock<2||civilFreightTech(t)&&freightCorridor142(t))woodOrder15(t,f);
 }
}
function bankAudit15(b,row){
 const prior=b.latest;
 const records=b.bankLog??=[];
 const movement=prior?row.equity-prior.equity:0;
 const losses=prior?row.loss-prior.loss:0;
 const interest=prior?row.fees-prior.fees:0;
 records.push({day,interest,losses,movement,other:movement-interest+losses});
 if(records.length>30)records.shift();
}
function wealth15(m){
 return distribution15(m.map(p=>p.money+(p.finance?.deposit||0)-(p.loan?.left||0)));
}
function regionalJobs15(t,m){
 const local=economy.firms.filter(f=>f.tribe===t.id);
 const commuters=m.filter(p=>p.finance?.job&&business(p.finance.job)?.tribe!==t.id);
 return {residents:m.length,outbound:commuters.length,positions:totalOf(local,f=>companyJobs(f).length),
  grain:t.commons?.grain||0,wealth:wealth15(m),debt:totalOf(m,p=>p.loan?.left||0)};
}
function populationLedger15(book,row){
 const last=book.latest;
 const delta={day,n:row.n,births:0,deaths:0,migration:0};
 if(last){
  delta.births=row.births-last.births;delta.deaths=row.deaths-last.deaths;
  delta.migration=row.n-last.n-delta.births+delta.deaths;
 }
 const days=book.populationDays??=[];
 days.push(delta);if(days.length>civilYearDays169())days.splice(0,days.length-civilYearDays169());
 const window=book.annual??=[];
 if(calendarDay()===civilYearDays169()){
  window.push({day,n:row.n,births:totalOf(days,d=>d.births),deaths:totalOf(days,d=>d.deaths),
   migration:totalOf(days,d=>d.migration),days:days.length,tech:row.tech,boarded:row.boarded,
   trucks:row.trucks,equity:row.equity});
  if(window.length>200)window.shift();
 }
}
