'use strict';

// Structural building stages stay in their original range. Development is local.
const stages16=['原始聚落','采集时代','农耕时代','冶金时代','城邦时代','工业时代','电气时代','电子时代','信息时代','数字时代','智能时代','高度自动化时代'];
const research16=[
 ['materials16','合金与精炼',94,['metal','machinery'],'建设钢材与铜材生产线'],
 ['petroleum16','石油化工',118,['materials16','engine14'],'炼制燃料与聚合物'],
 ['grid16','区域电网',132,['power','materials16'],'储能、风力与区域输电'],
 ['chip16','半导体工程',164,['logic14','materials16'],'制造芯片和计算终端'],
 ['solar16','光伏与储能',128,['chip16','grid16'],'光伏阵列与电池'],
 ['fiber16','光纤通信',158,['chip16','network14'],'城际网络和通信服务'],
 ['cloud16','分布式计算',186,['fiber16','university'],'服务器与计算服务'],
 ['learning16','机器学习',220,['cloud16','automation'],'预测需求与辅助研究'],
 ['robot16','机器人制造',255,['learning16','grid16'],'自动化生产线'],
 ['recycle16','循环工业',104,['sanitation','materials16'],'回收废料与工业净化'],
 ['medicine16','现代公共卫生',135,['university','sanitation','power'],'改善公共照护与健康寿命']
];
for(const [id,name,cost,requires,effect] of research16){
 technology.push({id,name,cost,requires,effect,minAcademy:1});
 branches[1][1]+=' '+id;
 academyTopics11.add(id);academyCivil30.add(id);
}
for(const id of ['logic14','network14'])academyCivil30.add(id);
function state16(t){
 return t.modern16??={era:0,history:[],inventory:{},sites:{},deposits:{},staff:{},network:{links:{}},
  productivity:0,care:0,foodSecurity:1,compute:0,model:0,power:0,battery:0,water:0,air:0,waste:0,soil:0,orbits:[],jobs:[],stats:{},log:[],totals:{},events:[],years:[]};
}
function metric16(t,key,n=1){
 if(!t||!Number.isFinite(n))return;
 const a=state16(t);
 a.stats[key]=(a.stats[key]||0)+n;
 a.totals[key]=(a.totals[key]||0)+n;
}
function note16(t,title,detail){
 const a=state16(t);
 a.events.unshift({day,title,detail});a.events.length=Math.min(64,a.events.length);
 worldTrace('现代化',{subject:t.name,action:title,reason:detail,links:{town:t.id}});
}
function era16(t){
 return t?.modern16?.era??tribeEra(t);
}
function eraLabel16(t){
 const name=stages16[era16(t)];
 return t?.civilAtomic159?.earned!=null||t?.knowledge.includes('nuclear')?name+' · 原子能':name;
}
function worldEra16(){
 const top=activeTribes().sort((a,b)=>era16(b)-era16(a))[0];
 return top?eraLabel16(top):stages16[0];
}
function transition16(t,a){
 const old=a.era;
 let next=Math.max(old,Math.min(5,tribeEra(t)));
 if(t.knowledge.includes('power')&&a.electricDays>=3)next=Math.max(next,6);
 if(next>=6&&a.totals.chip>0)next=Math.max(next,7);
 if(next>=7&&a.totals.queries>=5)next=Math.max(next,8);
 if(next>=8&&a.totals.compute>=8&&a.totals.transfers>0)next=Math.max(next,9);
 if(next>=9&&a.model>=20&&a.totals.predictions>0)next=Math.max(next,10);
 if(next>=10&&a.totals.robotWork>=24)next=11;
 a.era=next;
 if(next===old)return;
 const m=a.population;
 a.history.push({day,era:next,n:m,output:a.output||0,income:a.income||0});
 const title=t.name+' 进入'+stages16[next];
 note16(t,'时代变迁',title);
 civilizationEvent('时代变迁',title+' · 人口 '+m+' · 已掌握 '+t.knowledge.length+' 项技术');
}
function birthInterval16(p){
 const d=tribeOf(p)?.modern16;
 return d?.care>.55&&d.foodSecurity>.85?96:120;
}
function familyGrowth16(p,q){
 const t=tribeOf(p),a=t?.modern16;
 if(!a)return 1;
 const pantry=lifeBook().houses[p.home]?.store||0;
 const reserve=p.food+q.food+Math.min(8,pantry);
 const liquid=p.money+q.money+(p.finance?.deposit||0)+(q.finance?.deposit||0);
 const household=Math.min(1,reserve/12)*.55+Math.min(1,liquid/10)*.45;
 return clamp(.86+household*.52+a.care*.55+a.productivity*.22+a.foodSecurity*.35-a.air*.004,.65,2.9);
}
function healthyDay16(p){
 const a=tribeOf(p)?.modern16;
 if(!a||!p.alive||p.health<=0)return;
 if(a.air>30)p.health=Math.max(0,p.health-(a.air-30)*.0012);
 if(p.hunger||p.health<=0||!p.home||a.care<=0)return;
 const home=economy.utilities10?.houses?.[p.home];
 const service=(home?.served>0||home?.lastWater>=day-2)?1:.4;
 const gain=a.care*service;
 p.health=Math.min(100,p.health+gain*(p.age<30?.15:.08));
 p.healthyDays16=(p.healthyDays16||0)+gain;
 if(p.healthyDays16>=90&&(p.extraLife16||0)<36){
  p.healthyDays16-=90;p.lifespan++;p.extraLife16=(p.extraLife16||0)+1;
 }
}
function cropFactor16(h,site){
 const t=site&&cellTribe(cellAt(site.x,site.y));
 if(!t||!h.crop)return 1;
 const skills=Array.isArray(t.knowledge)?t.knowledge:[];
 const training=Number(skills.includes('rotation'))*.12+Number(skills.includes('silos'))*.07;
 const agronomy=Number(skills.includes('farming'))*.10+Number(skills.includes('irrigation'))*.10+Number(skills.includes('greenhouse'))*.05+Number(skills.includes('biology'))*.15;
 const a=t.modern16;
 if(!a)return clamp(1+training+agronomy,.55,2.4);
 const mechanized=Math.min(1,(h.land?.farmPowered22?.shifts||0)/Math.max(1,h.crop));
 const forecast=(a.forecastUntil||0)>=day?.16:0;
 return clamp((1+training+agronomy+mechanized*(.45+forecast)+forecast)*(1-a.soil*.004),.55,2.4);
}
function wageFactor16(t,f){
 const a=t?.modern16;
 if(!a||!(f.salesAvg>0))return 1;
 const afford=Math.min(1,f.money/Math.max(6,(f.wage||2)*6));
 return 1+Math.min(1.6,a.productivity*.38)*afford;
}
function harvestCapacity16(p,f){
 const a=tribeOf(p)?.modern16;
 if(!a)return 1;
 return 1+Math.min(.55,a.productivity*.2)+(v10PowerForFirm(f)>.5?.65:0);
}
function researchBonus16(t){
 const a=t?.modern16;
 if(!a)return 1;
 const shared=.25*(a.metro17?.research||0)+(a.network.exchangeUntil>=day?.45:0)+(a.orbitStudy>=day?.35:0);
 if(!(a.compute>0))return 1+shared;
 a.compute--;metric16(t,'compute');
 return 1.85+shared+(a.model>=20?.9:0);
}
function production16(t,f,output){
 const a=t?.modern16;
 if(!a||!output||v10PowerForFirm(f)<.5||!siteActive16(a,'control')||!plantPowered16(a,'control'))return output;
 const robot=siteActive16(a,'robot')&&plantPowered16(a,'robot')&&a.model>=20;
 const upgraded=f.capital16?.uses>0;
 const extra=Math.min((robot?3:1)+Number(f.design16>=day)+Number(f.license16?.until>=day)+Number(upgraded),Math.floor(f.inputs),Math.floor(a.power*4));
 if(extra<=0||a.power<extra*.25)return output;
 if(upgraded&&--f.capital16.uses===0)goodsMove16(t,{scrap:1},1);
 a.power-=extra*.25;f.inputs-=extra;siteWork16(t,a,robot?'robot':'control');
 movement12('数控制造',f.name,'工具仓','木料',extra);
 metric16(t,robot?'robotWork':'controlWork',extra);
 return output+extra;
}
function householdGrant16(t,a,m){
 if(!m.length||!t.knowledge.includes('trade'))return;
 const budget=Math.min(cashFree15(t)*.12,(a.taxBase||0)*.15);
 let left=budget;
 const children=m.filter(p=>p.age<30&&p.home&&p.parents?.length);
 const paid=new Set();
 for(const child of children){
  if(left<.1)break;
  const parent=child.parents.map(id=>registry.get(id)).find(p=>p?.alive&&p.home===child.home&&p.tribeId===t.id);
  if(!parent||paid.has(parent.home)||parent.money+(parent.finance?.deposit||0)>6)continue;
  const n=moveCash(ensureStock(t),parent,Math.min(.8,left));
  recordCash(parent,n,'育儿补贴');left-=n;paid.add(parent.home);
 }
 if(left<budget){fiscalNote161(t,'育儿补贴',left-budget);metric16(t,'grants',budget-left);}
}
function economyClose16(t,m,groups=householdGroups()){
 const a=state16(t),r=a.stats;
 if(!a.dailyPay16){a.log=[];a.dailyPay16=true;}
 const firms=economy.firms.filter(f=>f.tribe===t.id);
 const sum=key=>totalOf(firms,f=>f[key]||0);
 const output=totalOf(firms,f=>(f.output||0)*({food:1,wood:1.5,tools:4}[f.sector]||1));
 const income=totalOf(m,p=>p.finance?.paid||0);
 const pop=m.length;
 const tax=(t.report?.day===day?(t.report.tax||0)+(t.report.corporate||0):0);
 socialRecord16(t,a,m);
 const row={day,pop,income,tax,sales:sum('sales'),
  gathered:r.gathered||0,crops:r.crops||0,factory:output,industry:r.industrialValue||0,
  labor:m.filter(p=>p.age>=30).length,mobilized:t.soldiers?.units||0,companies:firms.length,
  digitalSales:r.digitalSales||0,output:output+(r.gathered||0)+(r.crops||0)+(r.industrialValue||0),
  shifts:sum('shifts')+(r.shifts||0),births:r.births||0,deaths:r.deaths||0,tech:t.knowledge.length,
  power:t.grid?.delivered||0,compute:r.compute||0,online:r.queries||0,care:a.care,grainPay:r.grainPay||0,prices:quote(t,'food')};
 a.log.push(row);if(a.log.length>civilYearDays169())a.log.splice(0,a.log.length-civilYearDays169());
 const period=a.log.slice(-30);
 const aggregate=k=>totalOf(period,x=>x[k]);
 a.taxBase=aggregate('tax');a.population=pop;
 a.income=aggregate('income')/Math.max(1,aggregate('pop'));
 a.output=aggregate('output')/Math.max(1,aggregate('pop'));
 a.labor=aggregate('output')/Math.max(1,aggregate('shifts'));
 a.foodSecurity=1-m.filter(p=>p.hunger||debt28(p)>1).length/Math.max(1,pop);
 const supply=t.grid?.deliveryRatio||0;
 a.electricDays=(a.electricDays||0)+Number(row.power>0);
 const clinic=a.clinicUntil>=day;
 a.care=Math.min(1,Number(t.knowledge.includes('medicine'))*.12+Number(t.knowledge.includes('sanitation'))*.2+
  Number(clinic)*.28+Number(clinic&&t.knowledge.includes('medicine16'))*.25+supply*.15);
 const eraNum=Number.isFinite(era16(t))?era16(t):0;
 a.productivity=Number(t.knowledge.includes('machinery'))*.35+supply*.65+
  Number(!!siteActive16(a,'control'))*supply+Number(a.network.online)*.45+Number(a.model>=20)*.55+Number(!!a.sites.robot)*supply+
  Math.min(.8,eraNum*.06);
 metroClose17(t,a,m,row,groups);
 transition16(t,a);
 if(calendarDay()===civilYearDays169()){
  a.years.push({day,era:a.era,pop,births:totalOf(a.log,x=>x.births),deaths:totalOf(a.log,x=>x.deaths),
   output:totalOf(a.log,x=>x.output),income:totalOf(a.log,x=>x.income),tech:t.knowledge.length,
   days:a.log.length,personDays:totalOf(a.log,x=>x.pop),purchasing:totalOf(a.log,x=>x.income/Math.max(.01,x.prices)+(x.grainPay||0))});
  if(a.years.length>200)a.years.shift();
 }
}
