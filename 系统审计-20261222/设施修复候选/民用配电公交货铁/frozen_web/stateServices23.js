'use strict';

// Domestic executive work is a coordination ledger, not a second budget or a second freight system.
function stateServicesBook23(){
 return economy.stateServices23??={next:1,begin:-1,close:-1,open:{},totals:{},last:{},retry:{},events:[]};
}
function stateServicesActor23(t,role){
 const present=p=>!!p?.alive&&p.tribeId===t.id&&p.age>=30&&!p.transit10&&!lineageInTransit(p);
 const leader=registry.get(t.leader);
 const office=(t.officers||[]).find(o=>o.title===role&&o.funded&&present(registry.get(o.id)));
 const p=office?registry.get(office.id):present(leader)?leader:null;
 if(!p)return null;
 return {id:p.id,name:p.name,role:office?role:'领袖',leader:present(leader)?leader.id:null,
  leaderName:present(leader)?leader.name:null,term:t.lastElection??null};
}
function stateServicesEvent23(t,c,status,reason,delta={},historic=false){
 const b=stateServicesBook23();
 c.status=status;c.updated=day;c.reason=reason;
 const row={...c};
 b.last[t.id+':'+c.kind]=row;
 b.events.unshift(row);if(b.events.length>100)b.events.length=100;
 const action=(c.kind==='road'?'道路政务':'应急粮运')+' · '+status;
 const name=c.actor?.name?'（'+c.actor.role+' '+c.actor.name+'）':'';
 worldTrace('政务',{subject:t.name,action,reason:name+reason,delta,links:{town:t.id,
  ...(c.id!=null?{case:c.id}:{}),...(c.project!=null?{proposal:c.project}:{}),...(c.order!=null?{order:'h:'+c.order}:{}),
  ...(c.actor?.id!=null?{person:c.actor.id}:{})}});
 if(historic)civilizationEvent('国内政务',t.name+name+' · '+action+'：'+reason);
}
function stateServicesBlocked23(t,kind,reason,actor=null,need=null){
 const b=stateServicesBook23(),row=b.last[t.id+':'+kind];
 if(row?.status==='未能受理'&&row.reason===reason&&day-row.updated<8)return;
 stateServicesEvent23(t,{town:t.id,kind,actor,need},'未能受理',reason);
}
function stateServicesCredited23(t,c,amount){
 const b=stateServicesBook23(),n=b.totals[t.id]??={roads:0,relief:0,grain:0,failed:0,officers:{}};
 const a=n.officers[c.actor.id]??={id:c.actor.id,name:c.actor.name,roads:0,relief:0,grain:0};
 if(c.kind==='road'){n.roads++;a.roads++;}
 else{n.relief++;a.relief++;a.grain+=amount;n.grain+=amount;}
}
function stateServicesFailure23(t,c,reason){
 const b=stateServicesBook23();
 const n=b.totals[t.id]??={roads:0,relief:0,grain:0,failed:0,officers:{}};
 n.failed++;
 stateServicesEvent23(t,c,'未完成',reason,{},true);
 delete b.open[t.id+':'+c.kind];
}
function stateServicesRoad23(t){
 const b=stateServicesBook23(),key=t.id+':road';
 if(!polityCanGovern24(t)||b.open[key])return;
 // No civil intervention for mere queues, old road wear, missing geometry or experiment toggles.
 if(!Object.values(economy.roadNetwork10?.obstructions||{}).some(o=>o.waiting>0&&o.waitDays>=2&&o.observed>=day-1))return;
 const offer=v10RepairOffer(t);
 if(offer?.clearance==null)return;
 const edge=roadWorksKey(offer.a,offer.b),o=economy.roadNetwork10.obstructions[edge];
 const need={edge,from:cells[offer.a].x+','+cells[offer.a].y,to:cells[offer.b].x+','+cells[offer.b].y,loads:o.waiting,days:o.waitDays};
 const actor=stateServicesActor23(t,'工务'),board=civicProjects(),stock=ensureStock(t);
 if(board.open[t.id])return stateServicesBlocked23(t,'road','已有工程依法审议或施工，未另占本期议案名额。',actor,need);
 if(day<(board.after[t.id]||0))return stateServicesBlocked23(t,'road','当前处于既有议事冷却，继续观察道路受阻。',actor,need);
 if(livingMembers(t).filter(p=>p.age>=30).length<3)return stateServicesBlocked23(t,'road','现有人口不足以发起既有公共工程表决。',actor,need);
 if(!actor)return stateServicesBlocked23(t,'road','没有可在岗的工务官或现任领袖。',null,need);
 if(stock.wood+1e-8<offer.wood||stock.money+1e-8<offer.money)
  return stateServicesBlocked23(t,'road','公库未备齐原制度要求的木材及班薪，不发起并占用工程名额。',actor,need);
 if(!govPropose(t,offer,registry.get(actor.id)))return stateServicesBlocked23(t,'road','已复核需求，但现行工程合法性检查未通过。',actor,need);
 const j=board.open[t.id],c={id:b.next++,town:t.id,kind:'road',actor,need,project:j.id,opened:day,deadline:j.deadline};
 b.open[key]=c;
 stateServicesEvent23(t,c,'已提议','核实 '+need.loads+' 批在途货停滞后将清障提交原议事会，仍要表决、拨款和现场出工。',{},true);
}
function stateServicesBegin23(){
 const b=stateServicesBook23();
 if(b.begin===day)return;
 b.begin=day;
 for(const t of activeTribes().slice().sort((a,z)=>a.id-z.id))stateServicesRoad23(t);
}
function stateServicesWatch23(b,t,c){
 if(c.kind==='road'){
  const g=economy.civicProjects,j=g?.open?.[t.id];
  if(j?.id===c.project){
   const state=!polityCanGovern24(t)?'人口不足，工程暂停':j.phase==='work'?'正在施工':j.phase==='funding'?(j.waited?'预算未到位':'已通过表决'):'已提议';
   if(state!==c.status)stateServicesEvent23(t,c,state,state==='人口不足，工程暂停'?'既有材料和班薪保持托管，不投票、不安排新工日；按原期限处理。':state==='正在施工'?'班薪与材料已托管，完成现场工日和验收前不记成果。':
    state==='预算未到位'?'议事通过，尚未凑齐真实公库资产。':'仍沿用原治理流程。');
   c.shifts=j.used;c.workers=Object.keys(j.workers||{}).map(Number);
   return;
  }
  const entry=g?.ledger?.find(e=>e.id===c.project&&e.town===t.id);
  if(entry?.state==='执行'){
   const edge=roadWorksEdge(c.need.edge);
   if(!edge||economy.roadNetwork10?.obstructions?.[c.need.edge])
    return stateServicesFailure23(t,c,'议案虽已结束，未核对到目标路段实际复通，不能计为道路政绩。');
   c.shifts=entry.delta?.laborDone||0;c.workerCount=entry.delta?.workerCount||0;
   stateServicesCredited23(t,c,1);
   stateServicesEvent23(t,c,'验收复通',c.need.from+' ↔ '+c.need.to+' 实际恢复通行，货物还须继续真实运输。',{roads:1,shifts:c.shifts},true);
   delete b.open[t.id+':road'];return;
  }
  if(entry||day>c.deadline)return stateServicesFailure23(t,c,entry?entry.state+'：'+entry.reason:'没有可核验的工程完成记录。');
  return;
 }
 const v=lifeBook(),receipt=c.receipt180||(v.trafficReceipts||[]).find(r=>r.id===c.order&&r.key==='food');
 if(receipt&&Math.abs(receipt.amount-c.units)<1e-8&&receipt.to===c.home+' 号院'){
  stateServicesCredited23(t,c,receipt.amount);
  stateServicesEvent23(t,c,'已签收',c.home+' 号院实际收到 '+receipt.amount+' 份粮；不将签收等同于已消除饥饿。',{grain:receipt.amount},true);
  delete b.open[t.id+':food'];return;
 }
 const order=v.orders.find(o=>o.id===c.order&&o.rescue&&o.home===c.home);
 if(!order)return stateServicesFailure23(t,c,'没有核对到原院签收；失效或去向未明的旧运单不计政绩。');
 const status=order.blocked?'运单受阻':'已发运';
 if(status!==c.status)stateServicesEvent23(t,c,status,order.blocked?(order.blockReason||'实际路线不通，货未签收。'):'实际走通，继续按原运单配送。');
}

function seasonGrainRisk180(){
 return drought>0||calendarDay()>=calendarGate169(84);
}
function seasonGrainNeed180(id,m,h,forecast){
 const need=totalOf(m,foodNeed);
 if(!(need>0)||!h)return null;
 const covered=Math.max(0,h.store||0)+totalOf(m,p=>Math.min(Math.max(0,p.food||0),2*foodNeed(p)));
 const low=m.filter(p=>p.food+1e-8<foodNeed(p)*(p.age<30?2:1));
 const urgent=low.length>0&&covered+1e-8<totalOf(m,p=>foodNeed(p)*(p.age<30?2:1));
 const early=forecast&&covered+1e-8<need*1.35;
 if(!urgent&&!early)return null;
 return {id,people:Math.max(1,low.length),hunger:Math.max(0,...m.map(debt28)),deficit:Math.max(0,2*need-covered),early:!urgent,covered,need};
}
function seasonGrainPublic180(t,need,group,actor,b,daily){
 const v=lifeBook(),c=commons(t),site=buildings.find(b=>b.id===need.id&&b.type==='house');
 const from=buildings.find(b=>b.id===t.hall)||t;
 const keep=Math.max(0,daily*(need.early?.9:.35));
 const n=Math.min(6,Math.max(1,need.deficit),Math.max(0,c.grain-keep));
 if(!site||n<.5||v.orders.some(o=>o.home===site.id&&o.key==='food'))return false;
 const path=retailRoute(from,site);
 if(!path.length||path.length>31||!path.slice(1).every((k,i)=>shipCanStep(path[i],k,'walk',path[0],path.at(-1))))return false;
 const p=group.slice().sort((a,z)=>debt28(z)-debt28(a)||a.food-z.food)[0];
 const o={id:++v.serial,rescue:true,who:p.id,home:site.id,key:'food',n,from:t.name+' 互助仓',depart:day,eta:day+Math.max(1,Math.ceil((path.length-1)/10)),path,amount:0,seasonGrain180:'commons'};
 c.grain-=n;v.orders.push(o);
 flow11('seasonGrainCommonsSent180',n);
 seasonGrainCase180(t,need,actor,b,o);
 return true;
}
function seasonGrainCase180(t,need,actor,b,o){
 const c={id:b.next++,town:t.id,kind:'food',actor,opened:day,home:o.home,need,units:o.n,money:o.amount,order:o.id};
 b.open[t.id+':food']=c;b.retry[t.id+':food']=day+1;
 stateServicesEvent23(t,c,'已发运',(need.early?'预防性配粮：':'')+o.from+' 发出 '+o.n.toFixed(2)+' 份，尚未到户。',{inTransit:o.n,cash:o.amount},true);
}
function stateServicesFood23(t,b,groups){
 const key=t.id+':food';
 if(!polityCanGovern24(t)||b.open[key]||day<(b.retry[key]||0)||commons(t).policy==='private')return;
 const v=lifeBook(),local=new Map();
 for(const [id,m] of groups){if(localCouncil(m)?.id===t.id)local.set(id,m);}
 if(!local.size)return;
 const pending=new Set(v.orders.filter(o=>o.key==='food'&&!o.custodyWaiting).map(o=>o.home));
 const forecast=seasonGrainRisk180();
 const needs=[...local].filter(([id])=>!pending.has(id)).map(([id,m])=>seasonGrainNeed180(id,m,v.houses[id],forecast)).filter(Boolean);
 needs.sort((a,z)=>Number(a.early)-Number(z.early)||z.hunger-a.hunger||z.deficit-a.deficit||a.id-z.id);
 if(!needs.length)return;
 const actor=stateServicesActor23(t,'财政'),s=ensureStock(t),daily=[...local.values()].reduce((n,m)=>n+totalOf(m,foodNeed),0);
 if(!actor)return stateServicesBlocked23(t,'food','已核实口粮不足，但没有可在岗的财政官或现任领袖。',null,needs[0]);
 for(const need of needs.slice(0,6)){
  const m=local.get(need.id),home=buildings.find(b=>b.id===need.id&&b.type==='house');
  if(seasonGrainPublic180(t,need,m,actor,b,daily))return;
  if(!need.early&&publicGrain28(t,need,m,actor,b))return;
  const p=m.slice().sort((a,z)=>debt28(z)-debt28(a)||a.food-z.food)[0],floor=need.early?4:Math.min(4,Math.max(.5,daily*.12));
  const offer=rescueMarketOffer157(t,p,home,{reserve:floor,forecast:true});
  if(!offer)continue;
  const unit=offer.cost/offer.n,n=Math.min(offer.n,Math.max(1,Math.ceil(need.deficit)),Math.floor((s.money-floor)/unit+1e-8));
  if(!(n>0)||!rescueMarketShip157(need.id,{...offer,n,cost:n*unit},true))continue;
  const o=v.orders.at(-1);o.seasonGrain180='market';
  seasonGrainCase180(t,need,actor,b,o);return;
 }
 stateServicesBlocked23(t,'food','可调公粮不足，或没有预算承受、三天内可送达的在售余粮；未动种粮或供方口粮。',actor,needs[0]);
}
function stateServicesClose23(){
 const b=stateServicesBook23();
 if(b.close===day)return;
 b.close=day;
 for(const c of Object.values(b.open)){
  const t=tribes.find(x=>x.id===c.town)||{id:c.town,name:'原聚落 #'+c.town};
  stateServicesWatch23(b,t,c);
 }
 const groups=householdGroups();
 for(const t of activeTribes().slice().sort((a,z)=>a.id-z.id))stateServicesFood23(t,b,groups);
}
function stateServicesStatus23(t=null){
 const b=economy.stateServices23,id=typeof t==='number'?t:t?.id,filter=row=>id==null||row.town===id;
 const totals=id==null?Object.values(b?.totals||{}):[b?.totals?.[id]||{}];
 const officers=totals.flatMap(x=>Object.values(x.officers||{})).sort((a,z)=>z.roads+z.relief-a.roads-a.relief||a.id-z.id);
 const open=Object.values(b?.open||{}).filter(filter);
 return {roads:totalOf(totals,x=>x.roads||0),relief:totalOf(totals,x=>x.relief||0),grain:totalOf(totals,x=>x.grain||0),
  failed:totalOf(totals,x=>x.failed||0),open,latest:Object.values(b?.last||{}).filter(filter).sort((a,z)=>z.updated-a.updated),
  officers,events:(b?.events||[]).filter(filter).slice(0,12)};
}


function stateServicesSummary23(t=null){
 const s=stateServicesStatus23(t);
 return {roads:s.roads,relief:s.relief,grain:s.grain,failed:s.failed,open:s.open.length};
}
function stateServicesPanel23(t){
 const s=stateServicesStatus23(t),rows=s.latest.slice(0,t?4:8);
 return '<section class="wd12block" data-state-services23><h3>国内政务</h3><p>实际复通 '+s.roads+' 段 · 救济签收 '+s.relief+' 批（'+moneyText(s.grain)+' 份粮） · 未完成 '+s.failed+' 项</p>'+
  (rows.length?rows.map(c=>'<p><b>'+escapeHTML(c.kind==='road'?'道路清障':'应急粮运')+' · '+escapeHTML(c.status)+'</b> · '+escapeHTML(c.actor?c.actor.role+' '+c.actor.name:'尚无人可受理')+
   ' · 第 '+c.updated+' 天 · '+escapeHTML(c.reason)+'</p>').join(''):'<p>还没有满足条件的断路或连续缺餐政务。手续和发车不计作成果。</p>')+'</section>';
}

