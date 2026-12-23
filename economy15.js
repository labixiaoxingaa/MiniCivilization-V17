'use strict';

function researchFirm15(t,wage){
 if(!t?.knowledge.includes('trade'))return null;
 const f=economy.firms.find(x=>x.tribe===t.id&&x.sector==='tools'&&!x.loan&&x.salesAvg>0&&
  x.money>=Math.max(8,4*x.wage)+wage&&(x.researchUntil15||0)<=day);
 return f?{account:f,town:t.id,industry:true}:null;
}
function researchPaid15(t,funding,p,paid){
 if(!paid)return;
 const r=region15(t);r.research++;
 if(!funding?.industry){
  const source=provinceAdministrationTown25(funding?.town??t.id);
  if(source)fiscalNote161(source,source===t?'书院班薪':'友邦科研支援',-paid);
  return;
 }
 const f=funding.account;
 f.cost+=paid;f.researchUntil15=day+4;f.studies15=(f.studies15||0)+1;
 r.privatePay+=paid;
 event15(t,'工坊委托研究',f.name+' · '+p.name+' 完成现场研究',null,{paid});
}
// A process improvement requires real shop output, training and metered power.
function industrialEquipment15(f,t,p){
 if(!t?.knowledge.includes('machinery')||!t.knowledge.includes('power')||v10PowerForFirm(f)<=.5)return 0;
 if(!f.equipment15){
  if(f.stock<3||p.skill<3||!(f.studies15>=2||t.knowledge.includes('automation')))return 0;
  f.stock-=3;f.equipment15={installed:day,uses:12,runs:0,repairs:0};
  movement12('设备投资',f.name,'加工设备','工具',3);
  event15(t,'安装加工设备',f.name+' · 三件成品投入生产线');
  return 0;
 }
 const rig=f.equipment15;
 if(!rig.uses){
  if(f.stock>=1&&p.skill>=3){
   f.stock--;rig.uses=12;rig.repairs++;
   movement12('检修',f.name,'加工设备','工具',1);
  }
  return 0;
 }
 rig.uses--;rig.runs++;return 1;
}
function farmOrder15(p,h){
 const rig=h.land?.farmRig22;
 if(rig?.uses>0||p.home!==h.id||p.hunger||p.food<2*foodNeed(p)||p.money<=5||day<(h.nextParts15||0)||farmVacancy(h)<2)return;
 const need=rig?.uses===0?.5:3, timber=rig?1:2;
 if(!rig&&(h.crop<5||calendarDay()>calendarEnd169(48)))return;
 const t=tribeOf(p),site=buildingById182(h.id);
 if(!site||!t||!farmIndustrialGate22(t)||!(p.role===2||p.skill>=3||p.practice11?.field>=4))return;
 if(!rig&&!farmSparePower182(t,site))return;
 const providers=farmProviders182(p,h,site,need,timber);
 const missing=Math.ceil(need-totalOf(providers,q=>q.tools));
 if(missing<=0||totalOf(providers,q=>q.wood)<timber||lifeBook().orders.some(o=>o.home===h.id&&o.key==='tools'))return;
 const before=p.money,limit=Math.min(before-5,discretionaryCash148(p));
 if(limit<=0)return;
 h.nextParts15=day+5;
 if(retailBuy(p,t,'tools',missing,limit,null,rig?'农机维修':'农机装配')){
  region15(t).parts++;
  event15(t,rig?'采购维修件':'采购农机部件',p.name+' · 田院 #'+h.id,null,{paid:before-p.money});
 }
}
function farmUse15(p,h,mode,extra=0){
 const t=tribeOf(p),r=region15(t);
 if(mode==='work'){r.runs++;r.extra+=extra;}
 else{
  if(mode==='install')r.installs++;else r.repairs++;
  event15(t,mode==='install'?'农机装配':'农机检修',p.name+' · 田院 #'+h.id);
 }
 if(mode==='work'&&!industry15().activeFarms.includes(h.id))industry15().activeFarms.push(h.id);
}
function provincialBudget15(t){
 const control=provinceAdministrationControl25(t);
 if(!control?.central||control.host===t.id)return;
 const host=provinceAdministrationTown25(control.host);
 if(!host||!livingMembers(host).length)return;
 const need=fiscalCushion161(t,livingMembers(t))-ensureStock(t).money;
 if(need<=0)return;
 const grant=moveCash(ensureStock(host),t.stock,Math.min(need,cashFree15(host)*.15,3));
 if(!grant)return;
 fiscalNote161(host,'省辖拨款',-grant);fiscalNote161(t,'上级补助',grant);
 region15(t).grants+=grant;
 event15(t,'省辖财政补助',host.name+' → '+t.name,null,{grant});
}
function industryOpen15(){
 const book=industry15();
 if(book.open===day)return;
 book.open=day;book.activeFarms=[];
 for(const f of economy.firms){
  if(f.serviceDue15){f.sales+=f.serviceDue15;f.serviceDue15=0;}
 }
 supplyDay15(book);
 for(const o of Object.values(book.orders))contractAdvance15(o);
 for(const t of activeTribes()){
  if((day+t.id)%30===0)provincialBudget15(t);
  if(civilFreightTech(t))contractTry15(t);
 }
}
function distribution15(values){
 values.sort((a,b)=>a-b);
 const at=q=>values[Math.floor((values.length-1)*q)]||0;
 return {n:values.length,p10:at(.1),median:at(.5),p90:at(.9),total:totalOf(values,x=>x)};
}
function accountPopulation15(m){
 const adults=m.filter(p=>p.age>=30);
 return {n:m.length,young:m.length-adults.length,senior:m.filter(p=>p.age>=120).length,
  employed:adults.filter(p=>p.finance?.job||p.finance?.owner).length,
  seeking:adults.filter(p=>!p.finance?.job&&!p.finance?.owner&&p.finance?.search>0).length,
  hungry:m.filter(p=>p.hunger>0).length,homeless:m.filter(p=>!p.home).length,
  cash:distribution15(m.map(p=>p.money)),savings:distribution15(m.map(p=>p.finance?.deposit||0)),
  wages:distribution15(m.map(p=>p.finance?.paid||0))};
}
function industryDeath15(cause){
 const deathsByCause=industry15().deaths;
 deathsByCause[cause]=(deathsByCause[cause]||0)+1;
}
function industryRegion15(t,m){
 const firms=economy.firms.filter(f=>f.tribe===t.id),r=region15(t);
 const production=key=>totalOf(firms.filter(f=>f.sector===key),f=>f.output||0);
 const row={day,n:m.length,food:production('food'),wood:production('wood'),tools:production('tools'),
  firms:firms.length,sales:totalOf(firms,f=>f.sales||0),cost:totalOf(firms,f=>f.cost||0),
  treasury:t.stock?.money||0,grain:t.stock?.food||0,metal:t.stock?.metal||0,
  shifts:totalOf(firms,f=>f.shifts||0),research:r.research,shipments:r.freight,
  tech:t.knowledge.length,missing:m.filter(p=>p.hunger>0).length};
 r.log.push(row);if(r.log.length>30)r.log.shift();
 if(day%5===0||!r.people){
  r.people=accountPopulation15(m);
  r.jobs=regionalJobs15(t,m);
 }
}
const runtime15={frames:[],days:[],last:0,start:0};
function sample15(list,value){
 list.push(value);if(list.length>180)list.shift();
}
function frame15(ms){
 if(runtime15.last&&running&&!document.hidden)sample15(runtime15.frames,ms-runtime15.last);
 runtime15.last=document.hidden?0:ms;
}
function industryClose15(){
 const b=industry15();
 if(b.closed===day)return;
 b.closed=day;
 const groups=new Map();
 for(const p of people){
  if(!groups.has(p.tribeId))groups.set(p.tribeId,[]);
  groups.get(p.tribeId).push(p);
 }
 for(const t of tribes){
  const m=groups.get(t.id)||[];
  if(m.length||b.regions[t.id]?.log.at(-1)?.n)industryRegion15(t,m);
 }
 const bank=bankSheet();
 const last=b.baseline;
 const row={day,n:people.length,births,deaths,net:people.length-births+deaths,
  cash:economy.bank.money,deposits:bank.deposits,principal:bank.principal,equity:bank.equity,
  loss:economy.bank.loss||0,fees:economy.bank.fees||0,boarded:economy.transit10?.boarded||0,
  completed:economy.transit10?.completed||0,tech:totalOf(tribes,t=>t.knowledge.length),
  trucks:Object.keys(transport.civilFreight?.vehicles||{}).length};
 b.baseline??=row;
 if(day%30===0||!last){
  b.history.push(row);if(b.history.length>720)b.history.shift();
  const known=new Set(tribes.map(t=>t.id));
  b.residents=accountPopulation15(people.filter(p=>known.has(p.tribeId)));
  b.outside=accountPopulation15(people.filter(p=>!known.has(p.tribeId)));
 }
 bankAudit15(b,row);
 populationLedger15(b,row);
 b.latest=row;
 sample15(runtime15.days,performance.now()-runtime15.start);
}
function exportIndustry15(){
 const b=industry15();
 const report={version:'16.0',day,world:archiveId,industry:b,performance:runtime15,
  modernTrade:economy.exports16,development:tribes.map(t=>({id:t.id,name:t.name,modern:t.modern16})), 
  fleet:transport.civilFreight?.vehicles,treasuries:tribes.map(t=>({id:t.id,name:t.name,rows:t.fiscal161?.rows})),
  companies:economy.firms.map(f=>({name:f.name,id:f.id,town:f.tribe,loan:f.loan,money:f.money,
   sales:f.sales,cost:f.cost,stock:f.stock,equipment:f.equipment15}))};
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 a.download='微型文明-V16-发展年鉴-'+day+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
