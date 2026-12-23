'use strict';

// Capital projects and workshops share one local materials account.
const goods16={iron:'铁矿',copper:'铜矿',carbon:'煤',oil:'原油',sand:'石英',lithium:'锂矿',rare:'稀金属',
 steel:'钢材',wire:'电缆',fuel:'燃料',plastic:'聚合物',silicon:'电子硅',cell:'电池',part:'精密件',
 chip:'芯片',terminal:'终端',server:'服务器',panel:'光伏板',motor:'动力总成',wood:'木材',metal:'金属',scrap:'回收料'};
const lines16={
 furnace:['钢铁厂','materials16',{wood:2,metal:.5}],
 mill:['电缆厂','materials16',{wood:1,steel:1}],
 refinery:['炼油与化工','petroleum16',{steel:2,wire:1}],
 turbine:['燃煤机组','power',{steel:1,wire:1}],
 wind:['风力机组','grid16',{steel:2,wire:2}],
 battery:['储能站','grid16',{cell:2,wire:1}],
 converter:['高压变电','grid16',{wire:3,steel:1}],
 machine:['精密机械','machinery',{steel:2,wire:1}],
 auto:['汽车与维修','engine14',{steel:2,part:1}],
 wafer:['半导体厂','chip16',{part:1,wire:2,steel:1}],
 electronics:['电子制造','chip16',{part:1,wire:1}],
 control:['数控设备','chip16',{chip:1,part:1}],
 solar:['光伏电站','solar16',{panel:2,wire:2}],
 radio:['通信基站','fiber16',{chip:1,wire:2}],
 center:['数据中心','cloud16',{server:2,wire:2,cell:1}],
 robot:['自动化车间','robot16',{part:3,chip:3,cell:1}],
 recovery:['资源回收中心','recycle16',{steel:1,wire:1}],
 ground:['卫星地面站','satellite',{terminal:1,wire:2}],
 reactor:['民用核电机组','grid16',{steel:6,part:3,chip:2}]
};
// input, output, electricity, cooling water, emissions, target inventory
const recipes16=[
 ['furnace',{iron:2,carbon:1},{steel:3},0,0,1.6,9],
 ['mill',{copper:1},{wire:3},0,0,.25,10],
 ['machine',{steel:1,rare:1},{part:3},.5,0,.4,8],
 ['refinery',{oil:2},{fuel:6,plastic:3},.5,.3,1.1,12],
 ['auto',{steel:1,part:1},{motor:2},.5,0,.1,4],
 ['mill',{lithium:1,copper:1},{cell:2},.6,0,.2,6],
 ['wafer',{sand:2,carbon:1},{silicon:4},1,.5,.5,8],
 ['wafer',{silicon:1,rare:1},{chip:3},1.5,1,.2,10],
 ['electronics',{chip:1,wire:1},{terminal:2},1,0,.1,6],
 ['electronics',{chip:2,part:1},{server:2},1.2,0,.1,6],
 ['electronics',{silicon:1,wire:1},{panel:2},1,0,.1,4],
 ['recovery',{scrap:3},{steel:1,wire:1},.5,0,0,20]
];
function stock16(t,key){
 if(key==='wood'||key==='metal')return ensureStock(t);
 return state16(t).inventory;
}
function amount16(t,key){return stock16(t,key)[key]||0;}
function enough16(t,parts){
 return Object.entries(parts).every(([k,n])=>amount16(t,k)>=n);
}
function goodsMove16(t,parts,sign){
 for(const [k,n] of Object.entries(parts)){
  const stock=stock16(t,k);
  stock[k]=(stock[k]||0)+sign*n;
  if(sign>0)metric16(t,k,n);
 }
}
function hosts16(t){
 return (districtIndex16().towns.get(t.id)||[]).filter(b=>(b.facility16||['workshop','mine','market','academy','waterwheel','substation','spaceport','reactor'].includes(b.type))&&internetOwn148(t,b));
}
function deposits16(t,a){
 const kinds=['iron','carbon','copper','sand','oil','rare','lithium'];
 const local=cells.filter(c=>!c.water&&!c.building&&cellTribe(c)?.id===t.id&&dist(c,t)<=18);
 local.sort((x,y)=>dist(x,t)-dist(y,t));
 for(const [i,k] of kinds.entries()){
  const old=a.deposits[k];
  if(old&&old.left<=0){
   // Secondary seams are fixed geographical sites, claimed once per world.
   const claimed=economy.seams163??={};
   claimed[old.key]=true;
   const next=local.find(c=>{
    const key=tileKey(c.x,c.y),hash=Math.imul(key+37,2654435761)>>>0;
    return hash%17===i&&!claimed[key]&&!roads.has(key)&&
     !tribes.some(q=>Object.values(q.modern16?.deposits||{}).some(d=>d.key===key))&&
     Number.isFinite(urbanRoadWalk(t,c));
   });
   if(next){
    const key=tileKey(next.x,next.y);
    claimed[key]=true;
    a.deposits[k]={key,left:36+(key%19)*3,grade:2,secondary:true};
    note16(t,'补充勘探',goods16[k]+' · '+next.x+','+next.y);
   }
   continue;
  }
  if(old?.secondary)continue;
  if(old&&cells[old.key]&&!cells[old.key].building&&cellTribe(cells[old.key])?.id===t.id)continue;
  const options=local.filter(c=>!Object.values(a.deposits).some(d=>d.key===tileKey(c.x,c.y)));
  if(!options.length)break;
  const c=options[(t.id*13+i*17)%Math.min(options.length,54)];
  const key=tileKey(c.x,c.y);
  const richness=((Math.imul(key+21,1103515245)>>>0)%101);
  a.deposits[k]={key,left:old?.left??(50+richness*3),grade:richness>60?3:2};
 }
}
function siteActive16(a,key){
 const s=a.sites[key];
 return !!s&&s.uses>0;
}
function siteWork16(t,a,key){
 const s=a.sites[key];if(!s)return;
 s.last=day;s.uses=Math.max(0,s.uses-1);
 if(!s.uses){goodsMove16(t,{scrap:1},1);note16(t,'设备停机',lines16[key][0]+' 等待检修');}
}
function tasks16(t,a,hosts){
 const tasks=[];
 const primary=hosts.find(b=>b.type==='workshop')||hosts.find(b=>b.facility16);
 if(!primary)return tasks;
 const push=(kind,key,site,label,score)=>{if(site)tasks.push({kind,key,site:site.id,x:site.x,y:site.y,label,score});};
 for(const [key,s] of Object.entries(a.sites)){
  const host=hosts.find(b=>b.id===s.id);
  if(!host){delete a.sites[key];goodsMove16(t,{scrap:1},1);continue;}
  if(!s.uses&&amount16(t,'steel')>=1)push('repair',key,host,'检修'+lines16[key][0],14);
 }
 const missing=new Set();
 if(t.knowledge.includes('metal')&&amount16(t,'metal')<metalTarget164(t)&&a.sites.furnace){
  if(amount16(t,'iron')<2)missing.add('iron');
  if(amount16(t,'carbon')<1)missing.add('carbon');
  if(enough16(t,{iron:2,carbon:1}))push('smelt','metal',primary,'补充实验与通信金属',13);
 }
 for(const [key,[name,tech,parts]] of Object.entries(lines16)){
  if(a.sites[key]||!t.knowledge.includes(tech))continue;
  if(key==='reactor'&&t.civilAtomic159?.earned==null)continue;
  if(key==='furnace'&&amount16(t,'metal')<metalTarget164(t)){
   if(amount16(t,'iron')<2)missing.add('iron');
   if(amount16(t,'carbon')<1)missing.add('carbon');
   if(enough16(t,{iron:2,carbon:1}))push('smelt','metal',primary,'小炉冶炼启动金属',13);
  }
  if(!enough16(t,parts)){
   for(const [k,n] of Object.entries(parts))if(amount16(t,k)<n)missing.add(k);
   continue;
  }
 }
 plantConstruction16(t,a,primary,tasks,missing);
  for(const [i,[key,input,out,energy,water,,cap]] of recipes16.entries()){
  if(!siteActive16(a,key))continue;
  if(Object.keys(out).every(k=>amount16(t,k)>=cap))continue;
  if(!enough16(t,input)){
   for(const [k,n] of Object.entries(input))if(amount16(t,k)<n)missing.add(k);
   continue;
  }
  const grid=a.power>=energy&&a.water>=water&&(!energy||plantPowered16(a,key));
  if(!grid){
   // Hand-operated machining is slower and less productive than the electrified line.
   // A run still needs the normal batch materials, two paid on-site shifts and a real tool-frame.
   if(key==='machine'&&t.knowledge.includes('machinery')&&amount16(t,'wood')>=.5&&amount16(t,'part')<cap)
    push('produce',i,hosts.find(b=>b.id===a.sites[key].id),'机床手动加工精密件（两班）',14);
   continue;
  }
  const host=hosts.find(b=>b.id===a.sites[key].id);
  push('produce',i,host,'生产'+goods16[Object.keys(out)[0]],Object.keys(out).some(k=>missing.has(k))?13:9);
 }
 if(siteActive16(a,'turbine')&&amount16(t,'carbon')<3)missing.add('carbon');
 for(const k of missing){
  const d=a.deposits[k],c=d&&cells[d.key];
  if(!c||!d.left||c.building||cellTribe(c)?.id!==t.id)continue;
  push('mine',k,c,'开采'+goods16[k],11);
 }
 a.missing=[...missing];
 if(siteActive16(a,'center')&&plantPowered16(a,'center')&&a.network.online&&a.power>=1&&a.water>=.5&&a.compute<12)
  push('compute','center',hosts.find(b=>b.id===a.sites.center.id),'运行计算集群',12);
 if(siteActive16(a,'ground')&&plantPowered16(a,'ground')&&a.orbits.length&&a.power>=.5&&!(a.orbitUntil>=day))
  push('uplink','ground',hosts.find(b=>b.id===a.sites.ground.id),'地面站值班',12);
 for(const v of Object.values(transport.civilFreight?.vehicles||{})){
  if(v.town===t.id&&v.service16&&amount16(t,'part')>=1)push('truck',v.id,a.sites.garage||a.sites.auto||primary,'检修货车',15);
 }
 addServices16(t,a,tasks);
 return tasks;
}
function shift16(p,t,job){
 const a=state16(t),s=ensureStock(t);
 if(!a.jobs.includes(job)||p.work16===day)return false;
 const payment=shiftFunding162(t,job);
 if(!payment)return false;
 if(tileKey(p.x,p.y)!==tileKey(job.x,job.y)){
  moveToward(p,job.x,job.y,3,'walk');p.last='前往'+job.label;return false;
 }
 if(job.kind!=='mine'&&!buildings.some(b=>b.id===job.site&&internetOwn148(t,b)))return false;
 const key=job.key;
 const beforeI=ProductionI.capture(t,a,p,job,payment);
 if(job.kind==='service'){
  if(!serviceShift16(t,a,job,p))return false;
 }else if(job.kind==='mine'){
  const d=a.deposits[key],n=Math.min(d.left,d.grade+Number(a.surveyBonus>=day));
  if(!n||cellTribe(cells[d.key])?.id!==t.id)return false;
  d.left-=n;goodsMove16(t,{[key]:n},1);a.air+=.15;
 }else if(job.kind==='smelt'){
  if(!enough16(t,{iron:2,carbon:1}))return false;
  goodsMove16(t,{iron:2,carbon:1},-1);goodsMove16(t,{metal:1},1);a.air+=.8;
 }else if(job.kind==='build'){
  if(!constructionShift16(t,a,job,p))return false;
 }else if(job.kind==='repair'){
  if(amount16(t,'steel')<1||!a.sites[key])return false;
  goodsMove16(t,{steel:1},-1);a.sites[key].uses=60;a.sites[key].repairs++;a.sites[key].repaired16=day;
 }else if(job.kind==='produce'){
  const [line,input,out,kwh,water,pollution]=recipes16[key];
  if(!siteActive16(a,line)||!enough16(t,input))return false;
  const grid=a.power>=kwh&&a.water>=water&&(!kwh||plantPowered16(a,line));
  if(!grid){
   if(line!=='machine'||!t.knowledge.includes('machinery')||amount16(t,'wood')<.5||amount16(t,'part')>=recipes16[key][6])return false;
   const site=a.sites[line];
   if(site.manualDay1604===day)return false;
   site.manualDay1604=day;site.manualShifts1604=(site.manualShifts1604||0)+1;
   metric16(t,'manualMachineShifts1604');
   if(site.manualShifts1604>=2){
    const physical={...input,wood:.5};
    goodsMove16(t,physical,-1);const batch=batchOutput16(t,a,line,{part:1},p);goodsMove16(t,batch,1);
    facilityLedger16(a,line,physical,batch,0,0);siteWork16(t,a,line);
    site.manualShifts1604=0;metric16(t,'industrialValue',2);
    recovery162(t).firstBatch??=day;
   }
  }else{
   if(line==='machine')a.sites[line].manualShifts1604=0;
   recovery162(t).firstBatch??=day;
   a.power-=kwh;a.water-=water;goodsMove16(t,input,-1);const batch=batchOutput16(t,a,line,out,p);
   goodsMove16(t,batch,1);facilityLedger16(a,line,input,batch,kwh,water);
   a.air+=pollution;a.waste+=pollution*.3;siteWork16(t,a,line);
   metric16(t,'industrialValue',totalOf(Object.values(batch),n=>n)*2);
  }
 }else if(job.kind==='compute'){
  if(a.power<1||a.water<.5||!siteActive16(a,key))return false;
  a.power--;a.water-=.5;
  if(!a.sites.center.accelerator&&amount16(t,'aiChip')>=1){goodsMove16(t,{aiChip:1},-1);a.sites.center.accelerator=true;}
  a.compute+=a.sites.center.accelerator?12:6;siteWork16(t,a,key);
  if(t.knowledge.includes('learning16')&&a.network.online){
   a.compute-=2;a.model=Math.min(100,a.model+2);
  }
 }else if(job.kind==='uplink'){
  if(a.power<.5)return false;
  a.power-=.5;a.orbitUntil=day+14;siteWork16(t,a,key);
 }else if(job.kind==='truck'){
  const v=transport.civilFreight?.vehicles?.[key];
  if(!v?.service16||amount16(t,'part')<1)return false;
  goodsMove16(t,{part:1},-1);v.service16=false;v.sinceService16=0;
  sitePulse16(t,a.sites.garage?'garage':'auto','车辆维修',v.id);
 }
 const wage=gridPayroll163(t,p,payment.pay,payment.firm,payment.slot);
 if(payment.grain){
  s.food-=payment.grain;p.food+=payment.grain;fiscalGrain161(t,'工业实到班工粮',-payment.grain);recovery162(t).grainDay=day;
  metric16(t,'grainPay',payment.grain);metric16(t,'grainLabor',payment.grain);
  worldTrace('产业',{subject:t.name,action:job.label,reason:'公仓结余支付工粮',delta:{grain:payment.grain},links:{person:p.id,town:t.id}});
 }
 ProductionI.finish(beforeI,t,a,p,job,payment,wage);
 recordCash(p,wage,job.label);finance(p).earned+=wage;finance(p).paid+=wage;
 if(!payment.firm)fiscalNote161(t,'工业与信息服务班薪',-wage);
 stampFacility16(t,a,job,p,wage,payment.grain);metric16(t,'shifts');p.work16=day;p.skill+=.04;p.energy=Math.max(0,p.energy-.09);
 a.jobs.splice(a.jobs.indexOf(job),1);p.last=job.label+' · '+(payment.grain?'工粮 '+payment.grain:'收入 '+moneyText(wage));
 return true;
}

function coalDutyReady165(p){
 return p?.alive&&p.age>=30&&!p.hunger&&p.food>=Math.max(.65,foodNeed(p))&&p.energy>=.26&&p.health>=55&&!p.transit10&&!campaignAssignment(p)&&!(p.strikeUntil>=day);
}
function coalDutySteps165(p,j,t){
 const at=tileKey(p.x,p.y),end=tileKey(j.x,j.y);
 if(at===end)return 0;
 if(dist(p,j)>22)return Infinity;
 const level=t.knowledge.includes('machinery')||t.knowledge.includes('craft')?1:0;
 const route=travelPath(at,end,level);
 return route.length>1?route.length-1:Infinity;
}
function coalDutyUnavailable168(p,t){
 if(!p?.alive||p.tribeId!==t.id||p.age<30)return '负责人离开';
 if(campaignAssignment(p)||lineageInTransit(p)||p.urbanMove||p.transit10)return '已有不可兼任行程，改派煤矿班';
 if(p.health<55||p.strikeUntil>=day)return '无法承担煤矿班，待恢复';
 return null;
}
function coalDutyUpdate165(t,a){
 if(a.coalDispatchDay165===day)return;
 a.coalDispatchDay165=day;
 const j=a.jobs.find(j=>j.kind==='mine'&&j.key==='carbon'),mine=a.deposits.carbon;
 let d=a.coalDuty165,p=d&&registry.get(d.resident);
 const site=mine&&cells[mine.key];
 const validMine=site&&!site.water&&!site.building&&mine.left>0&&cellTribe(site)?.id===t.id;
 const reason=!d?null:!validMine||d.mine!==mine.key?'矿点失效':
  coalDutyUnavailable168(p,t)||(j&&!Number.isFinite(coalDutySteps165(p,j,t))?'矿点路线不可达':
   day-d.lastProgress>6?'连续六天未推进':null);
 if(reason){
  a.coalLast165={day,resident:d.resident,status:'released',reason};
  worldTrace('产业',{subject:t.name,action:'煤矿派班交接',reason,links:{town:t.id,person:d.resident}});
  delete a.coalDuty165;d=null;p=null;
 }
 if(!d&&j&&validMine&&shiftFunding162(t,j)){
  const utility=gridDutyRoster165(t);
  const pool=livingMembers(t).filter(p=>!utility.has(p.id)&&a.machineDuty1604?.person!==p.id&&
   !coalDutyUnavailable168(p,t)&&coalDutyReady165(p)&&dist(p,j)<=22)
   .sort((a,b)=>dist(a,j)-dist(b,j)||a.id-b.id).slice(0,14)
   .map(p=>({p,steps:coalDutySteps165(p,j,t)})).filter(c=>Number.isFinite(c.steps))
   .sort((a,b)=>a.steps-b.steps||a.p.id-b.p.id);
  if(pool.length)a.coalDuty165={resident:pool[0].p.id,mine:mine.key,assigned:day,lastProgress:day,state:'assigned'};
 }
}
function coalDutyChoice165(p,t,a,choices){
 coalDutyUpdate165(t,a);
 const d=a.coalDuty165;
 if(!d||d.resident!==p.id)return;
 const target=a.deposits.carbon;
 const j=a.jobs.find(j=>j.kind==='mine'&&j.key==='carbon'&&tileKey(j.x,j.y)===d.mine);
 if(!j||!target?.left){d.state='waitingOrder';return;}
 if(!coalDutyReady165(p)){d.state='rest';return;}
 if(!shiftFunding162(t,j)){d.state='unfunded';return;}
 choices.push({name:j.label,score:15.4,reason:'煤矿任务已派工，完成前保留负责人',perform:()=>{
  if(a.coalDuty165!==d||!a.jobs.includes(j)||p.work16===day||d.lastAction168===day)return;
  if(coalDutyUnavailable168(p,t)||!coalDutyReady165(p)){d.state='rest';return;}
  const site=cells[d.mine];
  if(!site||site.water||site.building||cellTribe(site)?.id!==t.id||a.deposits.carbon!==target||target.key!==d.mine){d.state='waitingOrder';return;}
  if(!shiftFunding162(t,j)){d.state='unfunded';return;}
  d.lastAction168=day;
  if(tileKey(p.x,p.y)!==d.mine){
   const x=p.x,y=p.y;
   moveToward(p,j.x,j.y,3,'walk');
   if(p.x!==x||p.y!==y)d.lastProgress=day;
   d.state='enRoute';
   if(tileKey(p.x,p.y)!==d.mine){p.last='前往'+j.label;return;}
  }
  const prior=target.left,inventory=amount16(t,'carbon');
  if(!shift16(p,t,j)){d.state='waitingOrder';return;}
  const mined=prior-target.left;
  a.coalDone165=(a.coalDone165||0)+mined;
  a.coalLast165={day,resident:p.id,mine:d.mine,assigned:d.assigned,cargo:mined,inventoryBefore:inventory,inventoryAfter:amount16(t,'carbon'),status:'complete'};
  delete a.coalDuty165;
 }});
}

function machineDuty1604(p,t,a,choices){
 const job=()=>a.jobs.find(j=>j.kind==='produce'&&recipes16[j.key]?.[0]==='machine');
 let task=job(),d=a.machineDuty1604;
 const skilled=x=>x.role===2||x.skill>=2||educationOf(x)>=1;
 if(a.machineDispatch1604!==day){
  a.machineDispatch1604=day;
  const worker=d&&registry.get(d.person);
  if(d&&(!worker?.alive||worker.tribeId!==t.id||!task||d.site!==task.site||day-d.progress>6)){delete a.machineDuty1604;d=null;}
  if(!d&&task&&shiftFunding162(t,task)){
   const utility=gridDutyRoster165(t);
   const candidates=livingMembers(t).filter(x=>coalDutyReady165(x)&&skilled(x)&&!utility.has(x.id)&&
    a.coalDuty165?.resident!==x.id&&!publicDutyOf156(x)&&dist(x,task)<=14)
    .sort((x,y)=>dist(x,task)-dist(y,task)||x.id-y.id).slice(0,10);
   const pick=candidates.find(x=>farmMachineRoute1604(t,x,task));
   if(pick)a.machineDuty1604=d={person:pick.id,site:task.site,progress:day,assigned:day};
  }
 }
 if(!d||d.person!==p.id||!task||!coalDutyReady165(p)||p.work16===day)return;
 choices.push({name:task.label,score:15.8,fixedScore:true,reason:'机床批次由专人领取，实际到岗才支付班薪',perform:()=>{
  if(a.machineDuty1604!==d||!a.jobs.includes(task)||!coalDutyReady165(p)||!shiftFunding162(t,task))return false;
  if(tileKey(p.x,p.y)!==tileKey(task.x,task.y)){
   const path=farmMachineRoute1604(t,p,task);
   if(!path?.[1])return false;
   const c=cells[path[1]],at=tileKey(p.x,p.y);
   moveToward(p,c.x,c.y,2,'walk');
   if(tileKey(p.x,p.y)!==at)d.progress=day;
   if(tileKey(p.x,p.y)!==tileKey(task.x,task.y)){p.last='前往'+task.label;return false;}
  }
  const parts=amount16(t,'part');
  if(!shift16(p,t,task))return false;
  d.progress=day;
  if(amount16(t,'part')>parts)delete a.machineDuty1604;
  return true;
 }});
}

function choices16(p,choices){
 const t=tribeOf(p),a=t?.modern16;
 const dedicatedCoal=!!a?.sites?.turbine;
 if(dedicatedCoal&&p.age>=30)coalDutyChoice165(p,t,a,choices);
 if(a?.sites?.machine&&p.age>=30)machineDuty1604(p,t,a,choices);
 if(!a||p.age<30||p.hunger||p.food<2.5||p.energy<.32||p.transit10||p.health<45||campaignAssignment(p)||p.strikeUntil>=day)return;
 const skilled=p.role===2||p.skill>=2||educationOf(p)>=1;
 let best=null,score=0;
 for(const j of a.jobs){
  if(dedicatedCoal&&j.kind==='mine'&&j.key==='carbon')continue;
  if(!skilled&&!['mine','repair'].includes(j.kind))continue;
  const d=dist(p,j),n=j.score-d*.23+(p.money<3?1:0);
  if(d>22||n<=score||!shiftFunding162(t,j))continue;
  if(j.kind==='build'&&buildings.find(b=>b.id===j.site)?.facility16?.last===day)continue;
  best=j;score=n;
 }
 if(best)choices.push({name:best.label,score,reason:'实际到场并消耗原料，当班付薪',perform:()=>shift16(p,t,best)});
 workerOffer16(p,t,a,choices);
 remoteChoice16(p,t,a,choices);
}
