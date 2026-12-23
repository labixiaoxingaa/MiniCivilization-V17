'use strict';
// Simulation of the civilian grid laboratory and its tiny physical material order.
const civilPowerLaws22=new Set(['circuit','induction','electrostatics']);
function civilPowerDemand22(t){
 if(!t||!t.knowledge.includes('metal'))return null;
 const machine=technology.find(k=>k.id==='machinery');
 // Reuse physical procurement only for the next missing civilian mechanics observation.
 if(!t.laws?.elastic&&!t.knowledge.includes('machinery')&&machine.requires.every(k=>t.knowledge.includes(k))&&missingLaw(t,machine)==='elastic'&&
    livingMembers(t).length>=machine.minPop&&academyCount(t)>=machine.minAcademy)return 'elastic';
 if(t.knowledge.includes('machinery')&&!t.knowledge.includes('rail')){
  const rail=technology.find(k=>k.id==='rail');
  if(rail&&missingLaw(t,rail)==='harmonic')return 'harmonic';
 }
 const supply28=(t.stock?.metal||0)<vehicleMetal28(t);
 if(supply28&&(t.stock?.metal||0)<.5)return 'vehicle28';
 if(t.knowledge.includes('power')||!t.knowledge.includes('education')||!t.knowledge.includes('irrigation'))return supply28?'vehicle28':null;
 const k=technology.find(row=>row.id==='power'),id=k&&missingLaw(t,k);
 return civilPowerLaws22.has(id)?id:supply28?'vehicle28':null;
}
function civilPowerLabSites22(t){
 return buildings.filter(b=>(b.type==='academy'||t.knowledge.includes('machinery')&&b.type==='workshop')&&cellTribe(cellAt(b.x,b.y))?.id===t.id);
}
function civilPowerDeliverySites141(t,law){
 if(law!=='vehicle28')return civilPowerLabSites22(t);
 const sites=buildings.filter(b=>['market','workshop','academy'].includes(b.type)&&cellTribe(cellAt(b.x,b.y))?.id===t.id);
 const center=cellAt(t.x,t.y);
 return center&&!center.water&&cellTribe(center)?.id===t.id?
  [{id:'public:'+t.id,type:'publicStore',x:t.x,y:t.y},...sites]:sites;
}
function civilPowerSource22(t,c,measured=null){
 if(!c||c.water||c.building||!(c.ore>0)||!((c.reserve11??c.ore*24)>0))return false;
 const site=cellTribe(c);
 const known=t.civilPower22?.surveys?.[tileKey(c.x,c.y)];
 const reach=measured??(known?.ore?known.reach159??18:18);
 return (!site||site.id===t.id)&&dist(c,t)<Math.min(30,Math.max(18,reach));
}
function civilPowerReadiness22(p){
 return !!(p?.alive&&p.age>=30&&p.health>=60&&!p.hunger&&p.food>=2.8&&p.energy>=.26&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p));
}
function civilPowerRoute22(a,b,max=26){
 if(tileKey(a.x,a.y)===tileKey(b.x,b.y))return true;
 if(dist(a,b)>max*.8)return false;
 if(routesDirty)networkChanged();
 const path=retailRoute(a,b);
 return path.length>=2&&path.length<=max&&path[0]===tileKey(a.x,a.y)&&path.at(-1)===tileKey(b.x,b.y)&&
  path.slice(1).every((key,i)=>shipCanStep(path[i],key,'walk',path[0],path.at(-1)));
}
function civilFieldWorker147(p){
 return !!(p?.alive&&p.age>=30&&p.health>=60&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p));
}
// Visit a nearby wild/native patch in person, using the ordinary gathering turn.
// Domestic land and unclaimed land are eligible, never a neighbour's stock or farm.
function civilFieldTarget147(p,t,goal,res,radius=7){
 const from=cellAt(p.x,p.y),near=[];
 if(!from||!goal)return null;
 for(let y=Math.max(0,p.y-radius);y<=Math.min(H-1,p.y+radius);y++)for(let x=Math.max(0,p.x-radius);x<=Math.min(W-1,p.x+radius);x++){
  const c=cellAt(x,y);
  if(!c||c.water||c.building||!(c[res]>=1.4))continue;
  const owner=cellTribe(c);if(owner&&owner.id!==t.id)continue;
  const d=dist(p,c);if(d>radius)continue;
  near.push({c,score:d*1.25+dist(c,goal)*.55-Math.min(3,c[res])*.35});
 }
 for(const {c} of near.sort((a,b)=>a.score-b.score||a.c.y-b.c.y||a.c.x-b.c.x).slice(0,16))
  if(civilPowerRoute22(p,c)&&civilPowerRoute22(c,goal,34))return c;
 return null;
}
function civilFieldGather147(p,t,j,resource,c){
 if(!civilFieldWorker147(p)||t.civilPower22?.[j.second155?'sideSurvey155':'job']!==j||!c||c.water||c.building||
  (cellTribe(c)&&cellTribe(c).id!==t.id)||!(c[resource]>=1.4)||!civilPowerRoute22(p,c))return false;
 const from=tileKey(p.x,p.y),before=p[resource];
 if(from!==tileKey(c.x,c.y))moveToward(p,c.x,c.y,3,'walk');
 if(tileKey(p.x,p.y)===tileKey(c.x,c.y))forage(p,resource,true);
 if(resource==='wood'&&p.wood>=1&&j.toolWood147!==1){p.wood-=1;j.toolWood147=1;j.toolAt147=tileKey(p.x,p.y);}
 if(from!==tileKey(p.x,p.y)||p[resource]>before||resource==='wood'&&j.toolWood147){j.progress146=day;return true;}
 return false;
}
const civilPowerPlanMemo22=new WeakMap();
function civilPowerPlan22(t,law,knownOnly=false){
 let cached=civilPowerPlanMemo22.get(t);
 if(!knownOnly&&cached?.day===day&&cached.law===law)return cached.order;
 const s=ensureStock(t),state=t.civilPower22,sites=civilPowerDeliverySites141(t,law);let order=null;
 if((s.money>=.45||s.food>=academyReserve28(t)+2)&&sites.length&&(knownOnly||!state?.job)&&state?.lastArrival!==day){
  // A resource enters procurement only from a survey team's on-site report.
  const reports=Object.entries(state?.surveys||{}).filter(([,entry])=>entry.ore)
    .map(([k])=>cells[+k]).filter(c=>civilPowerSource22(t,c));
  const veinList=reports.sort((a,b)=>dist(a,t)-dist(b,t)).slice(0,18);
  const peopleHere=livingMembers(t).filter(p=>civilPowerReadiness22(p)&&!publicDutyOf156(p,knownOnly?state?.job:null))
   .map(p=>({p,cost:Math.min(...sites.map(c=>dist(p,c)),...veinList.map(c=>dist(p,c)))+(p.wood<1?2:0)-p.energy*8-Math.min(8,p.food)*2}))
   .sort((a,b)=>a.cost-b.cost||b.p.food-a.p.food||a.p.id-b.p.id).slice(0,18).map(x=>x.p);
  outer:for(const p of peopleHere){
   const labs=sites.slice().sort((a,b)=>dist(a,p)-dist(b,p));
   for(const site of labs){
    const sources=veinList.slice().sort((a,b)=>dist(a,p)-dist(b,p));
    for(const vein of sources){
     if(!civilMaterialRoute159(t,vein,site,vein))continue;
     const local=p.wood<1&&civilFieldTarget147(p,t,vein,'wood',8);
     const from=p.wood>=1?p:local||site;
     if(p.wood<1&&!local&&!(s.wood>=2&&civilPowerRoute22(p,site)))continue;
     if(!civilMaterialRoute159(t,from,vein,vein))continue;
     order={person:p.id,site:site.id,vein:tileKey(vein.x,vein.y),need:law,start:day,load:0};
     if(local)order.woodSite147=tileKey(local.x,local.y);
     break outer;
    }
   }
  }
  if(!order&&!knownOnly&&day-(state?.lastSurvey??-100)>=2){
   const surveyed=state?.surveys||{};
   // Survey terrain suitable for reconnaissance, without reading the hidden ore field.
   const reach=Math.max(18,...peopleHere.map(p=>surveyKit159(t,p).range));
   const candidates=cells.filter(c=>!c.water&&!c.building&&!surveyed[tileKey(c.x,c.y)]&&dist(c,t)<reach&&
    (!cellTribe(c)||cellTribe(c)?.id===t.id)&&['mine','hill','rock','mountain'].includes(c.terrain))
    .sort((a,b)=>Number(b.terrain==='mine')-Number(a.terrain==='mine')||dist(a,t)-dist(b,t)).slice(0,26);
   survey:for(const p of peopleHere)for(const c of candidates){
    order=surveyOrder159(t,p,c,sites[0],law);if(order)break survey;
   }
  }
 }
 if(!knownOnly)civilPowerPlanMemo22.set(t,{day,law,order});
 return order;
}
// Refresh the procurement queue before choices, even during days with no fit researchers.
function civilPowerMaintain146(){
 for(const t of tribes){
  civilMetalTry158(t);
  civilSurveyManage155(t);
  const b=t.civilPower22,j=b?.job;if(!j||b.maintained146===day)continue;
  b.maintained146=day;
  const p=registry.get(j.person),assigned=p?.alive&&p.tribeId===t.id;
  const pos=p&&cellAt(p.x,p.y);
  if(j.load>0){
   if(assigned&&day-j.start<=90){
    if(pos)j.cargoAt146=tileKey(p.x,p.y);
    continue;
   }
   // A batch already mined must never be regenerated, credited to stock,
   // or magically returned to the ore seam. Preserve it at the carrier.
   const at=pos?tileKey(p.x,p.y):j.cargoAt146;
   if(at==null||!cells[at])continue;
   stranded12('金属',j.load,at,t.id,'备料任务中断，原地保管');
   j.load=0;delete b.job;b.lastRelease146='实采批次已原地保管';continue;
  }
  const law=civilPowerDemand22(t);
  const needed=law===j.need&&(t.stock?.metal||0)<materialNeed28(t,law);
  const ready=assigned&&civilFieldWorker147(p)&&(!p.hunger||p.food>=1);
  j.unready146=ready?0:(j.unready146||0)+1;
  const replacement=j.type==='survey'&&needed?civilPowerPlan22(t,law,true):null;
  const idle=day-(j.progress146??j.start);
  let reason=!assigned?'原承办人已无资格':!needed?'原批次已不缺料':
   replacement?'改派到已证实且可达的矿点':j.unready146>=2?'原承办人连续两天无法工作':
   idle>=6?'连续六天未推进':day-j.start>40?'空载任务到期':null;
  if(!reason)continue;
  if(j.toolWood147){
   const at=pos?tileKey(p.x,p.y):j.toolAt147;
   if(!cells[at])continue;
   stranded12('木材',j.toolWood147,at,t.id,'备料途中留存的实物木料');j.toolWood147=0;
  }
  delete b.job;civilPowerPlanMemo22.delete(t);b.lastRelease146=reason;
  if(replacement)b.job=replacement;
 }
}
function civilPowerArrive22(p,t,j,site){
 const s=ensureStock(t),b=t.civilPower22;
 if(b?.job!==j||p.id!==j.person||!(j.load>0)||!civilPowerDeliverySites141(t,j.need).some(target=>target.id===site?.id)||!commuteOnSite(p,site))return false;
 const metal=j.load;s.metal=(s.metal||0)+metal;
 const ration=Math.min(Math.max(0,s.food-academyReserve28(t)),Math.max(0,4-p.food),1.2);s.food-=ration;p.food+=ration;
 fiscalGrain161(t,'公共备料到库口粮',-ration);
 const forTransport=j.need==='vehicle28';
 const pay=Math.min(.45,s.money||0);if(pay){moveCash(s,p,pay);fiscalNote161(t,'公共备料班薪',-pay);recordCash(p,pay,forTransport?'公共交通备料工钱':'民用实验备料工钱');}
 flow11('metal',metal);flow11('civilPowerMetalDelivered',metal);
 b.arrivals=(b.arrivals||0)+1;b.delivered=(b.delivered||0)+metal;b.lastArrival=day;
 j.done=day;j.load=0;delete b.job;
 p.last=forTransport?'已将实采金属送至公共收料点':'已把本地矿点的真实材料送到书院';
 worldTrace(forTransport?'交通':'科研',{subject:t.name,action:forTransport?'公共交通备料已到库':'书院实验备料已送达',reason:'实物到指定收料点才入国库；不发放观测、不自动施工。',delta:{metal,money:pay},links:{person:p.id,site:site.id,town:t.id}});
 return true;
}
function civilPowerSurvey22(p,t,j){
 const b=t.civilPower22,s=ensureStock(t),target=cells[j.vein],slot=j.second155?'sideSurvey155':'job';
 if(b?.[slot]!==j||!target||target.water||target.building||day-j.start>28||(cellTribe(target)&&cellTribe(target)?.id!==t.id)){if(b?.[slot]===j)delete b[slot];return false;}
 if(j.second155&&(s.money<.18||b.surveys?.[j.vein])){if(b.surveys?.[j.vein])delete b[slot];return false;}
 const actual=surveyKit159(t,p),rating=j.surveyKit159??0;
 const kit=rating===0?{tier:0,range:18,route:26,radius:1,wear:0,label:'徒步目测'}:actual;
 if(!surveyReach159(t,p,target,kit))return false;
 if(tileKey(p.x,p.y)!==j.vein){
  const before=tileKey(p.x,p.y);moveToward(p,target.x,target.y,3,'walk');
  if(before!==tileKey(p.x,p.y))j.progress146=day;
  if(tileKey(p.x,p.y)!==j.vein)return false;
 }
 const marks=b.surveys??={},seen=surveyObserve159(t,p,target,kit,marks);
 if(!seen.checked)return false;
 if(kit.wear)p.tools=Math.max(0,p.tools-kit.wear);
 const log=b.surveyStats159??={basic:0,instrument:0,optical:0,checked:0,farthest:0,wear:0};
 const tier=kit.tier===2?'optical':kit.tier===1?'instrument':'basic';
 log[tier]++;log.checked+=seen.checked;log.farthest=Math.max(log.farthest,dist(t,target));log.wear+=kit.wear;
 log.latest={day,person:p.id,point:j.vein,checked:seen.checked,confirmed:seen.confirmed,method:kit.label,range:kit.range};
 b.lastSurvey=day;b.surveyShifts=(b.surveyShifts||0)+1;
 const pay=Math.min(.18,s.money||0);
 if(pay){moveCash(s,p,pay);recordCash(p,pay,'公派民用勘探工钱');}
 p.energy=Math.max(0,p.energy-.1);j.done=day;delete b[slot];
 worldTrace('科研',{subject:t.name,action:'矿点实地勘探已记录',reason:marks[j.vein]?.ore?'确认可采；下一单仍须实际采运':'未证实此点可采；只增加观测，不发材料',links:{person:p.id,town:t.id,site:j.vein}});
 return true;
}
function civilPowerWork22(p,t,j){
 if(j.done!=null||!civilFieldWorker147(p)||p.hunger||p.food<1.8||p.energy<(j.load>0?.20:.26)||p.id!==j.person||tribeOf(p)!==t)return false;
 const b=t.civilPower22??={},s=ensureStock(t);
 if(!b.job){if(publicDutyOf156(p,j)||civilPowerDemand22(t)!==j.need||s.metal>=materialNeed28(t,j.need))return false;b.job=j;}
 if(b.job!==j)return false;
 if(j.type==='survey')return civilPowerSurvey22(p,t,j);
 const sites=civilPowerDeliverySites141(t,j.need),site=sites.find(x=>x.id===j.site)||sites[0];
 if(!site)return false;
 if(j.load>0){
  if(!commuteOnSite(p,site)&&civilMaterialRoute159(t,p,site,cells[j.vein]))moveToward(p,site.x,site.y,3,'walk');
  if(cellAt(p.x,p.y))j.cargoAt146=tileKey(p.x,p.y);
  return civilPowerArrive22(p,t,j,site);
 }
 const vein=cells[j.vein];
 if(!civilPowerSource22(t,vein)||day-j.start>40)return false;
 if(!j.toolWood147&&p.wood>=1){p.wood-=1;j.toolWood147=1;j.toolAt147=tileKey(p.x,p.y);}
 if(!j.toolWood147){

  const saved=cells[j.woodSite147],local=saved&&saved.wood>=1.4&&civilPowerRoute22(p,saved)&&(!cellTribe(saved)||cellTribe(saved).id===t.id)?saved:civilFieldTarget147(p,t,vein,'wood',8);
  if(local){j.woodSite147=tileKey(local.x,local.y);return civilFieldGather147(p,t,j,'wood',local);}
  const before=tileKey(p.x,p.y);
  if(!commuteOnSite(p,site)&&civilMaterialRoute159(t,p,site,cells[j.vein]))moveToward(p,site.x,site.y,3,'walk');
  if(before!==tileKey(p.x,p.y))j.progress146=day;
  if(commuteOnSite(p,site)&&s.wood>=2){s.wood-=1;j.toolWood147=1;j.toolAt147=tileKey(p.x,p.y);j.progress146=day;p.last='从书院领到实体采料用木';}
  return false;
 }
 if(tileKey(p.x,p.y)!==j.vein){
  const before=tileKey(p.x,p.y);
  if(civilMaterialRoute159(t,p,vein,vein))moveToward(p,vein.x,vein.y,3,'walk');
  if(before!==tileKey(p.x,p.y))j.progress146=day;
  if(tileKey(p.x,p.y)!==j.vein)return false;
 }
 if(p.energy<.38)return false;
 const ore=vein.reserve11??vein.ore*24,amount=Math.min(.75,ore);
 if(!(amount>0))return false;
 vein.reserve11=ore-amount;j.toolWood147=0;p.energy=Math.max(0,p.energy-.12);j.load=amount;j.cargoAt146=j.vein;j.progress146=day;
 p.last='领有已实采材料，回到书院才可入库';
 return true;
}
function civilPowerVerify22(p,t,site,id){
 if(!civilPowerReadiness22(p)||civilPowerDemand22(t)!==id||site?.type!=='academy'||!civilPowerLabSites22(t).includes(site)||
    !commuteOnSite(p,site)||t.trials?.[id]?.at(-1)?.day===day||(t.stock?.metal||0)<materialNeed28(t,id))return false;
 const before=t.trials?.[id]?.at(-1);conduct(p,t,id);
 if(t.trials?.[id]?.at(-1)===before)return false;
 const b=t.civilPower22??={};b.observed=(b.observed||0)+1;b.lastObservation=day;b.lastLaw=id;
 return true;
}
function civilPowerChoices22(p,choices){
 if(!civilFieldWorker147(p))return;
 const t=tribeOf(p);if(!t)return;
 const id=civilPowerDemand22(t),state=t.civilPower22;
 if(civilSurveySecondChoice155(p,t,choices))return;
 const j=state?.job;
 if(j&&j.person===p.id){
  const goal=j.load>0?(civilPowerDeliverySites141(t,j.need).find(x=>x.id===j.site)||civilPowerDeliverySites141(t,j.need)[0]):cells[j.vein];
  if(p.food<(j.load>0?2.2:2.6)||p.hunger){
   const food=civilFieldTarget147(p,t,goal,'food',7);
   if(food)choices.push({name:'觅食',fixedScore:true,score:22,reason:'为本趟采运就近实际采集途中口粮',perform:()=>civilFieldGather147(p,t,j,'food',food)});
   if(p.food<1.8||p.hunger||food)return;
  }
  const needed=j.load>0?.20:j.type!=='survey'&&tileKey(p.x,p.y)===j.vein?.38:.26;
  if(p.energy<needed){choices.push({name:'休息',fixedScore:true,score:j.load>0?19:17.5,reason:'就地歇工，维持当前采运任务',
    perform:()=>{const c=cellAt(p.x,p.y);if(c&&!c.water&&civilFieldWorker147(p)&&t.civilPower22?.job===j){p.energy=Math.min(1,p.energy+.42);p.last='就地休息，维持原采运任务';j.progress146=day;}}});return;}
  choices.push({name:j.type==='survey'?'执行公派勘探':j.need==='vehicle28'?'配送公共交通备料':'配送书院实验材料',fixedScore:true,score:j.load>0?17.5:14.7,
    reason:'书院民用实验实物订单，到场才记入国库',perform:()=>civilPowerWork22(p,t,j)});
  return;
 }
 if(!id||!civilPowerReadiness22(p))return;
 if((t.stock?.metal||0)<materialNeed28(t,id)){
  if(j)return;
  const plan=civilPowerPlan22(t,id);
  if(plan?.person===p.id)choices.push({name:plan.type==='survey'?'承接公派勘探':id==='vehicle28'?'承接交通金属备料':id==='elastic'||id==='harmonic'?'承接力学备料':'承接电学备料',fixedScore:true,score:14.2,reason:plan.type==='survey'?'缺实验材料且没有可用矿点记录，政府派员实地勘探':'研究所需实物缺货，工钱在实际送达后结算',perform:()=>civilPowerWork22(p,t,plan)});
  return;
 }
 if(id==='vehicle28'||t.trials?.[id]?.at(-1)?.day===day||!(p.role===5||academyRoster30(t.academyOffice).some(r=>r.person===p.id&&r.until>=day)||residentTalent19(p)==='科研'))return;
 const site=civilPowerLabSites22(t).sort((a,b)=>dist(p,a)-dist(p,b)).find(b=>dist(p,b)<=14&&civilPowerRoute22(p,b));
 if(!site)return;
 choices.push({name:id==='harmonic'?'书院振动实验':id==='elastic'?'书院胡克定律复测':'书院电学复测',fixedScore:true,score:11.4+(residentTalent19(p)==='科研'?.5:0),
  reason:'用已交付的实物在书院复测，保留现有样本和误差要求',
  perform:()=>{if(!commuteOnSite(p,site))moveToward(p,site.x,site.y,3,'walk');civilPowerVerify22(p,t,site,id);}});
}
function civilPowerStatus147(t,law,b){
 const j=b?.job;
 if(j?.load>0)return '已实采 '+j.load.toFixed(2)+' 份，尚未运到收料点';
 if(j?.type==='survey')return '勘探人员在途，尚未发现或登记矿料';
 if(j)return j.toolWood147?'木料已带在途中，前往合法矿点':'正在筹集一份实采木料';
 const s=t?.stock||{};
 if((s.money||0)<.45&&!(s.food>=academyReserve28(t)+2))return '缺实验金属；没有可支配备料工钱或公仓余粮';
 const m=livingMembers(t),ready=m.filter(civilPowerReadiness22);
 if(!ready.length)return '缺实验金属；暂无有口粮和体力的采运人员';
 if(!ready.some(p=>p.wood>=1)&&!(s.wood>=2))return '人员有 '+ready.length+' 名，但出发木料尚未落实；查找可达林地';
 if(!Object.entries(b?.surveys||{}).some(([k,r])=>r.ore&&civilPowerSource22(t,cells[+k])))return '没有已证实的有效矿点，需实地勘探';
 return '已有合法矿点；正在匹配有口粮、能到矿点及收料处的人员';
}
function civilPowerSummary22(t){
 const law=civilPowerDemand22(t),b=t?.civilPower22;
 return {law,metal:t?.stock?.metal||0,observations:law?t.trials?.[law]?.length||0:0,arrivals:b?.arrivals||0,
  delivered:b?.delivered||0,surveyShifts:b?.surveyShifts||0,surveyTeams:(b?.job?.type==='survey'?1:0)+Number(!!b?.sideSurvey155),knownSources:Object.entries(b?.surveys||{}).filter(([k,x])=>x.ore&&civilPowerSource22(t,cells[+k])).length,shifts:b?.observed||0,lastLaw:b?.lastLaw??null,carrying:b?.job?.load||0,last:b?.lastObservation??null,
  survey159:surveySummary159(t),
  import158:{...(t?.civilMetalTrade158||{}),inTransit:civilMetalActive158(t)?.n||0,escrow:civilMetalActive158(t)?.money||0},
  status:!law?'暂无待验证的民用物理观测':(t.stock?.metal||0)>=materialNeed28(t,law)?'有材料，等待书院现场复测':civilPowerStatus147(t,law,b)};
}

function civilSurveyManage155(t){
 const b=t.civilPower22,main=b?.job;
 if(!b)return;
 const side=b.sideSurvey155,s=ensureStock(t);
 if(side){
  const p=registry.get(side.person),target=cells[side.vein],need=civilPowerDemand22(t);
  if(!civilFieldWorker147(p)||p.tribeId!==t.id||!target||target.water||target.building||
     need!==side.need||s.metal>=materialNeed28(t,need)||b.surveys?.[side.vein]||day-side.start>(side.surveyKit159?26:16)||day-(side.progress146??side.start)>6){
   delete b.sideSurvey155;return;
  }
 }
 if(side||main?.type!=='survey'||day-(b.lastSide155??-100)<3||s.money<2||
    publicProvision153(t).available<.6)return;
 const workers=livingMembers(t).filter(p=>p.id!==main.person&&civilPowerReadiness22(p)&&!careerCommitment143(p)&&!publicDutyOf156(p)&&p.food>=3.8);
 if(!workers.length)return;
 const reach=Math.max(18,...workers.map(p=>surveyKit159(t,p).range));
 const unknown=cells.filter(c=>!c.water&&!c.building&&dist(t,c)<reach&&
   ['mine','hill','rock','mountain'].includes(c.terrain)&&(!cellTribe(c)||cellTribe(c).id===t.id)&&
   !b.surveys?.[tileKey(c.x,c.y)]&&cells[main.vein]&&dist(c,cells[main.vein])>=4)
  .sort((a,b)=>Number(b.terrain==='mine')-Number(a.terrain==='mine')||dist(a,t)-dist(b,t)).slice(0,18);
 for(const c of unknown){
  const p=workers.slice().sort((a,b)=>dist(a,c)-dist(b,c)||a.id-b.id).find(a=>surveyReach159(t,a,c));
  if(!p)continue;
  const order=surveyOrder159(t,p,c,null,main.need,true);if(!order)continue;
  b.lastSide155=day;b.sideSurvey155=order;
  worldTrace('政府',{subject:t.name,action:'派出第二勘探组',reason:'同一缺料项目并行核查另一个可达点；没有预记矿料或工资',links:{town:t.id,person:p.id,site:b.sideSurvey155.vein}});
  break;
 }
}
function civilSurveySecondChoice155(p,t,choices){
 const j=t.civilPower22?.sideSurvey155,target=j&&cells[j.vein];
 if(!target||j.person!==p.id)return false;
 if(p.hunger||p.food<2.6){
  const patch=civilFieldTarget147(p,t,target,'food',7);
  if(patch)choices.push({name:'觅食',fixedScore:true,score:20,reason:'勘探途中需实际口粮',perform:()=>civilFieldGather147(p,t,j,'food',patch)});
  return true;
 }
 if(p.energy<.26){choices.push({name:'休息',fixedScore:true,score:17.5,reason:'休息后再走勘察路线',perform:()=>{p.energy=Math.min(1,p.energy+.42);p.last='勘探途中就地休息';}});return true;}
 choices.push({name:'执行第二组公派勘探',fixedScore:true,score:14.5,reason:'实际到另一处矿点，观察后才登记并支付现有现金',perform:()=>{
  if(civilFieldWorker147(p)&&t.civilPower22?.sideSurvey155===j)civilPowerSurvey22(p,t,j);
 }});
 return true;
}


/* Expedition capability is bounded by real instruments, lawful reach, and existing transport links. */
function surveyKit159(t,p){
 const tools=p?.tools||0,book=t?.knowledge||[];
 if(tools>=1&&book.includes('education')&&t.laws?.optics)return {tier:2,range:30,route:45,radius:3,wear:.25,label:'光学测绘'};
 if(tools>=1&&(book.includes('census')||book.includes('education'))&&(t.laws?.motion||t.laws?.light))
  return {tier:1,range:24,route:36,radius:2,wear:.15,label:'制式测绘'};
 return {tier:0,range:18,route:26,radius:1,wear:0,label:'徒步目测'};
}
function surveyLegal159(t,point){
 const owner=point&&!point.water?cellTribe(point):null;
 return !!point&&!point.water&&!point.building&&(!owner||owner.id===t.id);
}
function surveyReach159(t,p,target,kit=surveyKit159(t,p),extra=0){
 if(!surveyLegal159(t,target)||dist(t,target)>=kit.range||!civilPowerRoute22(p,target,kit.route+extra))return false;
 if(dist(t,target)<18||dist(p,target)<2)return true;
 if(!kit.tier||p.food<3.4)return false;
 const path=retailRoute(p,target);
 if(path.length<=3)return true;
 return path.slice(1).filter(k=>roads.has(k)).length>=Math.ceil((path.length-1)*.23)&&path.every(k=>{
  const c=cells[k],o=c&&cellTribe(c);
  return !o||o.id===t.id||allowedTrade14(t.id,o.id)&&relationOf(t.id,o.id).state!=='敌对';
 });
}
function surveyOrder159(t,p,c,site,law,second=false){
 const kit=surveyKit159(t,p);
 if(!surveyReach159(t,p,c,kit))return null;
 return {type:'survey',...(second?{second155:true}:{}),person:p.id,vein:tileKey(c.x,c.y),site:site?.id,need:law,start:day,
  surveyKit159:kit.tier,surveyRange159:kit.range};
}
function surveyObserve159(t,p,target,kit,marks){
 let checked=0,confirmed=0;
 for(let y=Math.max(0,p.y-kit.radius);y<=Math.min(H-1,p.y+kit.radius);y++){
  for(let x=Math.max(0,p.x-kit.radius);x<=Math.min(W-1,p.x+kit.radius);x++){
   if(Math.abs(x-p.x)+Math.abs(y-p.y)>kit.radius)continue;
   const c=cellAt(x,y);
   if(!surveyLegal159(t,c)||dist(c,t)>=kit.range||c!==target&&!transportLocalReachable(p,c,3))continue;
   const k=tileKey(x,y),ore=civilPowerSource22(t,c,kit.range);
   marks[k]={day,who:p.id,ore,reach159:kit.range,tier159:kit.tier};checked++;if(ore)confirmed++;
  }
 }
 return {checked,confirmed};
}
function civilMaterialRoute159(t,a,b,vein){
 const row=vein&&t.civilPower22?.surveys?.[tileKey(vein.x,vein.y)];
 const max=row?.tier159===2?45:row?.tier159===1?36:26;
 if(!civilPowerRoute22(a,b,max))return false;
 if(max===26)return true;
 const path=retailRoute(a,b);
 return path.every(k=>{const c=cells[k],o=c&&cellTribe(c);return !o||o.id===t.id||allowedTrade14(t.id,o.id)&&relationOf(t.id,o.id).state!=='敌对';});
}
function surveySummary159(t){
 const s=t?.civilPower22?.surveyStats159;
 return {basic:s?.basic||0,instrument:s?.instrument||0,optical:s?.optical||0,checked:s?.checked||0,farthest:s?.farthest||0,wear:s?.wear||0,latest:s?.latest||null};
}
