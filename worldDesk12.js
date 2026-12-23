'use strict';
let view12='people',person12=null;
function switch12(key,id){
 view12=key;if(id!=null)person12=id;paintLife();
}
function num12(n){return Number.isFinite(n)?n.toFixed(1):'—';}
function profile12(p){
 const a=p.mind12;if(!a?.focus)return '';
 const r=p.tripChoice12;
 return `<div class="goalbox"><span>当前打算 · 第 ${a.since} 天起</span><strong>${escapeHTML(a.focus)}</strong>
 <p>${escapeHTML(a.why||'')} · 饥饿记忆 ${Math.round(a.stress*100)}%</p>
 ${r?`<small>第 ${r.day} 天 · ${r.mode} · 步行 ${num12(r.walk)} / 公交 ${num12(r.bus)} / 驾车 ${num12(r.car)}　${r.why}</small>`:''}</div>`;
}
function residentStory12(t){
 const list=t?livingMembers(t):people,who=list.find(p=>p.id===person12)||list.find(p=>p.id===selected)||list.find(p=>p.mind12?.episodes.length)||list[0];
 if(!who)return '<p>此地已无人居住。历史记录保留在文明脉络中。</p>';
 const a=who.mind12||{},r=a.last;
 const linked=Object.entries(a.ties||{}).sort((a,b)=>b[1].n-a[1].n).slice(0,6);
 const learned=Object.entries(a.learn||{}).sort((a,b)=>b[1].day-a[1].day).slice(0,10);
 return `<div class="originLine"><select onchange="switch12('people',+this.value)" aria-label="选择居民">${list.map(p=>`<option value="${p.id}" ${who===p?'selected':''}>${escapeHTML(p.name)} · ${escapeHTML(p.mind12?.focus||'尚在观察')}</option>`).join('')}</select><button onclick="visitLife(${who.id})">定位居民 ↗</button></div>
 <div class="originGrid"><section><h3>${escapeHTML(who.name)} · ${escapeHTML(who.class11||'居民')} · 倾向：${residentTalent19(who)}</h3>
 ${profile12(who)}${degreeMini145(who)}${crossKinIdentityPanel24(who)}<p>余粮 ${num12(who.food)}　现金 ${num12(who.money)}　贝石 ${who.shell12||0}　负债 ${num12(who.loan?.left||0)}</p>
 <h3>上次考虑的选项</h3>
 ${(who.options||[]).map(([key,value,why],i)=>`<div class="choice12"><b>${i===0?'已选 · ':''}${escapeHTML(key)}</b>　${num12(value)}<small>${escapeHTML(why||'')}</small></div>`).join('')}
 ${r?`<p>第 ${r.day} 天 · ${escapeHTML(r.name)}<br>行动内变动　口粮 ${num12(r.grain)}　现金 ${num12(r.cash)}</p>`:''}
 <small>出行分值综合时间与费用，越低越好。横线代表没有可用方案。</small></section>
 <section><h3>个人经历</h3>${(a.episodes||[]).map(x=>`<p><small>第 ${x.day} 天</small>　${escapeHTML(x.message)}</p>`).join('')||'<p>尚无重大变化</p>'}
 <h3>曾经援助我的人</h3>${linked.map(([id,x])=>`<p>${escapeHTML(registry.get(+id)?.name||'离开的人')} · 最近在第 ${x.day} 天</p>`).join('')||'<small>还没有援助记录</small>'}</section>
 <section><h3>经验如何影响选择</h3><small>根据亲历的行动结果更新，越近期的经历影响越大。</small>
 ${learned.map(([key,l])=>`<div class="originRow"><b>${escapeHTML(key)}</b><span>${l.n} 次</span><span>${num12(l.value)} 分</span></div>`).join('')}</section>
 <section><h3>聚落居民的打算</h3>${Object.keys(ambitions12).map(k=>[k,list.filter(p=>p.mind12?.focus===k).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="originRow"><span>${k}</span><meter min="0" max="${list.length}" value="${n}"></meter><b>${n} 人</b></div>`).join('')}</section></div>`;
}
function passengerAuditRows143(){
 return Object.values(economy.transit10?.lines||{}).map(l=>{
  const r=l.review143,d=v10Primary143(l);
  return {id:l.id,town:tribes.find(t=>t.id===l.town)?.name||'',active:l.active!==false,dormant:!!l.dormant143,covered:r?.covered??null,willing:r?.willing??null,slower:r?.notFaster??null,
  unaffordable:r?.unaffordable??null,drivers:r?.drivers??null,budget:r?.budget??null,lastMove:l.lastMove143??null,boarded:l.boarded||0,completed:l.completed||0,
  status:l.status,term:d?l.primary143.until:null,driver:d?.name||null};});
}
function passengerAuditPanel143(){
 return '<h3>客运运营与停班原因</h3>'+(passengerAuditRows143().map(r=>'<p><b>'+escapeHTML(r.town+' '+r.id)+'</b> · '+escapeHTML(r.dormant?'按需求停班':r.status||'—')+
 ' · 覆盖 '+(r.covered??'—')+' / 划算 '+(r.willing??'—')+' · 不如步行 '+(r.slower??'—')+' · 票费不足 '+(r.unaffordable??'—')+' · 可接班 '+(r.drivers??'—')+' · '+(r.budget==null?'预算待评估':r.budget?'预算够':'预算不足')+
 ' · 上车 '+r.boarded+' / 到站 '+r.completed+(r.driver?' · 主司机 '+escapeHTML(r.driver)+'（到第 '+r.term+' 天）':'')+'</p>').join('')||'<p>暂无已开办客运线路。</p>');
}
function industrialLifeSummary19(){
 const v=economy.valley;
 const g=economy.civicProjects?.open||{},counts=economy.civicProjects?.counts||{},transit=economy.transit10;
 return {life148:modernLifeReadout148(),digital146:digitalSummary146(),internet148:internetSummary148(),publicWorks142:{completed:counts['执行']||0,open:activeTribes().flatMap(t=>{
  const j=g[t.id];if(!j)return [];
  const stock=t.stock||{};
  return [{town:t.id,name:t.name,kind:j.kind,phase:j.phase,shifts:j.used||0,labor:j.labor||0,
   moneyGap:j.phase==='funding'?Math.max(0,j.money-(stock.money||0)):0,woodGap:j.phase==='funding'?Math.max(0,j.wood-(stock.wood||0)):0}];
 })},talentMobility145:talentDeskSummary145(),education146:educationDesk145(),academies146:activeTribes().map(t=>{const a=academyStatus11(t);return {id:t.id,posts:a.publicPosts?.authorized??null,lastPosts:a.lastPublicPosts,lastCheck:a.officeChecked,asOf:a.asOf,enrolled:a.headcount,worked:a.worked,today:a.attendance,reason:a.reason,lastWork:a.lastWork,provision:a.provision,returned:t.academyExchange150?.returned||0};}),crossBorderLabor142:{...(economy.crossBorderLabor142||{shifts:0,wages:0}),contracts:people.filter(p=>{const f=business(p.finance?.job);return p.alive&&f&&f.tribe!==p.tribeId;}).length},passenger142:{boarded:transit?.boarded||0,completed:transit?.completed||0,duties:transit?.duties||0,lines:passengerAuditRows143().map(({driver,...row})=>row)},housing142:urbanLandSummary(),population:{...lineagePopulationSummary(),today142:familyReadinessTrace142()},homeExpansion:homeRoomSummary26(),residency:residencySummary26(),externalMigration:externalMigrationSummary27(),crossKin:crossKinCount24(),supply:{
  householdGrain:people.reduce((n,p)=>n+(p.food||0),0),
  pantryGrain:Object.values(v?.houses||{}).reduce((n,h)=>n+(h.store||0),0),
  sellerGrain:economy.firms.reduce((n,f)=>n+(f.sector==='food'?f.stock||0:0),0),
  hungryToday:people.filter(p=>p.hunger>0).length,missedThisYear:v?.missed||0,
  seasonalGrain:v?.harvest||0,talentShifts:economy.origins11?.totals?.civilTalentStudy||0,forwarded:v?.forwardedOrders19||0,
  relayReceipts:v?.forwardedReceipts19||0,relayGrain:v?.forwardedGrain19||0},
  farming:typeof farmLivelihoodMetrics==='function'?farmLivelihoodMetrics():null,
  freight:typeof civilFreightSummary==='function'?{...civilFreightSummary(),orders142:activeTribes().map(freightOrderStatus142).filter(Boolean)}:null,
  leisure:typeof leisureSummary13==='function'?leisureSummary13():null,
  crops:typeof farmCropRegionalMetrics==='function'?farmCropRegionalMetrics():null,cropResearch:cropResearchSummary20(),soilCycle:farmSoilSummary21(),
  agriculturalPower:typeof farmIndustrialMetrics22==='function'?farmIndustrialMetrics22():null, farmInputs:farmInputsSummary22(),silk157:silkDesk157()};
}
function industryObservationPanel19(){
 const {publicWorks142:gov142,supply:s,population:p,externalMigration:e,crossKin:kin,farming:f,leisure:l,cropResearch:a,crops:z,soilCycle:y,agriculturalPower:m,farmInputs:k}=industrialLifeSummary19();
 const death=p.deathCauses,c=p.childDeathCauses;
 return `<div class="originGrid"><section><h3>口粮真正到了哪里 · 全境</h3>
  <p>人口 ${people.length}　今天仍缺餐 ${s.hungryToday} 人　今年共缺餐 ${s.missedThisYear} 人日</p>
  <p>居民余粮 ${num12(s.householdGrain)}　家仓 ${num12(s.pantryGrain)}　粮社 ${num12(s.sellerGrain)}</p>
  <p>本季田收 ${num12(s.seasonalGrain)}　科研专长实际工班 ${s.talentShifts}　改投 ${s.forwarded} 单／签收 ${s.relayReceipts} 单（粮 ${num12(s.relayGrain)}）</p></section>
  <section><h3>儿童与家庭 · 全境</h3>
  ${demographicPanel28()}
  <p>跨部落伴侣 ${kin.couples} 对，同住 ${kin.cohabiting} 对，分居 ${kin.separate} 对；按新版登记出生 ${kin.newBirths} 人。</p>
  <p>儿童 ${p.children} 人，缺餐 ${p.hungryChildren} 人；家中实粮优先补足 ${p.priorityMeals||0} 餐，另临餐救济 ${p.childMeals} 餐</p>
  <p>${p.since==null?'尚未开始新版人口统计':'自第 '+p.since+' 天记录'}：出生 ${p.births}，饿亡 ${death.hunger||0}，伤病 ${death.health||0}（其中本版记录战死 ${p.battleDeaths17||0}），年老 ${death.age||0}</p>
  ${gov142.open.map(j=>'<p>'+escapeHTML(j.name)+' · '+escapeHTML(govLabel(j.kind))+' · '+(j.phase==='funding'?'待拨款（缺 '+num12(j.moneyGap)+' 币 / '+num12(j.woodGap)+' 木）':j.phase==='work'?'已拨款，现场 '+j.shifts+'/'+j.labor+' 班':'待表决')+'</p>').join('')}
 <p>本日：满足全部条件 ${p.today142.ready} 对；缺本户床位 ${p.today142.beds} 对；未同住 ${p.today142.separate} 对；间隔未到 ${p.today142.interval} 对；口粮、健康或在途不满足 ${p.today142.needs} 对。已就绪也不等于当天生育。</p>
 <p>儿童饿亡 ${c.hunger||0}，伤病 ${c.health||0}；住房不足暂缓 ${p.birthDecisions.housing||0} 次</p>
  ${e.enabled?'<p>外来落户 '+e.people+' 人／'+e.households+' 户。'+(e.traveling?'一家人正在路上：已走 '+e.traveling.steps+' / '+e.traveling.total+' 格，尚未计入人口。':'当前没有外来家庭在途。')+'</p>':'<p>此存档未启用境外家庭迁入。</p>'}</section>
  ${f?`<section><h3>田间与圈养 · 全境</h3><p>实购工具单 ${f.toolOrders||0}，实际投入农具 ${f.implements} 套，多完成 ${f.extraShifts} 班；同地块测算多收 ${num12(f.simpleAdditional||0)} 份；现有畜群 ${num12(f.managedHerd)}。鲜食实际产出 ${num12(f.animalFoodProduced)}，食用 ${num12(f.animalFoodEaten)}，损耗 ${num12(f.animalFoodSpoiled)}。<br><small>鲜食不能作种粮；农具靠现场出工，不是时代加成。</small></p></section>`:''}
  <section><h3>作物与种子 · 全境</h3>
  ${(z||[]).slice(0,8).map(x=>`<p>${escapeHTML(x.label)}：播种 ${num12(x.sown)}　实收 ${num12(x.harvest)}　留种 ${num12(x.kept)}　现存种子 ${num12(x.stock)}</p>`).join('')||'<p>尚无分类后的作物记录。</p>'}<h4>田土与农闲</h4><p>秸秆实收 ${num12(y.collected)}，已还田 ${num12(y.returned)}，待分解 ${num12(y.awaiting)}；已恢复地力 ${y.soil.toFixed(2)} 点。</p>${m?`<h4>农用动力</h4><p>实际装配 ${m.installed} 台，在用 ${m.active} 台；充电 ${num12(m.charged)}、实耗 ${num12(m.used)} 度。累计有效动力班 ${m.shifts}，秋收入账增量 ${num12(m.additionalGrain)} 份。</p>`:''}<h4>农用化工产品</h4><p>实际生产 ${k.made} 箱，售出 ${k.sold}，到田施用 ${k.applied}，失效 ${k.wasted}，库内 ${k.warehouse}，在途 ${k.transit}。</p><h4>书院选育</h4>${a.programs.map(x=>`<p>${escapeHTML(x.town)}：普通稻实收 ${x.years} 个合格季；在院研究 ${x.work} 班；丰选稻初代种 ${x.created} 份，实送邻院 ${x.shared} 份。同田对照 ${x.compared} 次，实收高于普通稻 ${x.positive} 次。</p>`).join('')||'<p>尚无达到书院研究要求的稻田记录。</p>'}</section>
  ${l?`<section><h3>集市演出 · 全境</h3><p>场地 ${l.venues}，实际开场 ${l.sessions} 场，售票 ${l.admissions} 人次；票款 ${num12(l.tickets)}，实发工钱 ${num12(l.wages)}。</p><small>缺口粮、没人到场或场地不通时不会凭空开演。</small></section>`:''}</div>`;
}
function woodPanel12(t){
 const s=economy.trade12;if(!s)return industryObservationPanel19()+'<p>等待居民开始采集。</p>';
 const b=materialBalance12(),firms=economy.firms.filter(f=>f.plant12&&(!t||f.tribe===t.id));
 const rows=[['工坊',b.plant],['在途与手提',b.freight],['市场',b.market],['住户',b.home],['封存',b.sealed],['报废',b.waste]];
 return `${industryObservationPanel19()}${digitalPanel146(t)}${internetPanel148(t)}${provisionView12(s)}<h3>全境木作链 · 按原木当量</h3><div class="woodFlow12">${rows.map(([name,n])=>`<div><small>${name}</small><strong>${n}</strong></div>`).join('')}</div>
 <p>累计投入 ${b.input}　已记录去向 ${b.input-b.difference}　差额 ${b.difference}</p><small>仅含新木作链。两份原木 → 两份木板 → 一件家具。封存与报废仍记入去向。</small>
 <div class="originGrid"><section><h3>本地工坊</h3>${firms.map(f=>`<p>${escapeHTML(f.name)} · ${escapeHTML(f.plant12.reason)}<br>原木 ${f.plant12.raw}　板材 ${f.plant12.boards}　家具 ${f.plant12.furniture}　累计制作 ${f.plant12.made}</p>`).join('')||'<p>尚无工具企业。需要工艺、工坊、资金、木料、市场与买家。</p>'}</section>
 <section><h3>交换与结算</h3><p>${t?.shell12?'第 '+t.shell12.day+' 天 · '+t.shell12.reason:'本地仍以直接交换和互助为主'}</p>
 <p>全境累计交换 ${s.barters} 笔　贝石折币 ${num12(s.issued)}</p>
 <p>当前银行现金 ${num12(economy.bank.money)}　贷款余额 ${num12(bankSheet().principal)}</p><small>银行用可动用资金放贷，储蓄和债权不重复计为现金。</small></section></div>
 <h3>最近物资记录 · 全境</h3>${s.ledger.slice(0,42).map(e=>`<div class="originNote"><small>第 ${e.day} 天 · ${e.type}</small><div>${escapeHTML(String(e.from))} → ${escapeHTML(String(e.to))}　<b>${e.item} × ${num12(e.units)}</b> ${e.amount?' · '+num12(e.amount)+' 币':''} ${e.link}</div></div>`).join('')}`;
}
function streetPanel12(){
 const s=transport.slots12;if(!s)return '<p>等待首次出行。</p>';
 const fleet=typeof civilFreightSummary==='function'?civilFreightSummary():null;
 const lanes=Object.values(s.lanes).sort((a,b)=>b.wait-a.wait||b.count-a.count).slice(0,15);
 return `<div class="originLine"><h3>全境道路 · 第 ${day} 天</h3><button onclick="v9TrafficJump()">交通地图 ↗</button></div>
 ${mobilityPanel28()}<div class="originGrid"><section><h3>通勤选择</h3><p>步行 ${s.walk}　公交与候车 ${s.bus}　驾车 ${s.car}</p><p>已占或预留车位 ${Object.values(s.park).flat().length}　停车受阻 ${s.parkDenied}</p></section>
 <section><h3>路口与路段</h3><p>通过 ${s.passed}　转向 ${s.turns}　受阻 ${s.denied}</p><p>${Object.entries(s.why).map(([k,n])=>k+' '+n).join(' · ')||'暂无阻塞记录'}</p></section></div>
 <h3>时段占用 · 每天 32 格</h3><small>格子表示已预留的通行或安全间距。轨道双向互斥，升级后的客运专道单独排队。</small>
 ${fleet?`<h3>实车货运 · 全境</h3><p>累计制造 ${fleet.built} 辆，空闲 ${fleet.available}，载货途中 ${fleet.inUse}，空返 ${fleet.returning}。已签收：货车 ${fleet.truckTrips} 批 / ${num12(fleet.truckUnits)} 份；马车 ${fleet.cartTrips} 批 / ${num12(fleet.cartUnits)} 份。</p><small>只统计新版实际发运记录；没有合适的车、长途需求或合格干线时，马车和手推车继续服务。</small>`:''}
 ${passengerAuditPanel143()}${activeTribes().map(t=>{const j=freightOrderStatus142(t);return j?'<p>'+escapeHTML(t.name)+' 货车订单 · 近 30 日 '+j.days+' 天 / '+num12(j.units)+' 份 · '+escapeHTML(j.stage)+(j.missing.length?'：'+escapeHTML(j.missing.join('、')):'')+' · '+j.shifts+'/2 班</p>':'';}).join('')}
 ${lanes.map(l=>`<div class="laneRow12"><small>${l.name} ${l.a} → ${l.b}</small><div class="slots12">${Array.from({length:slots12},(_,i)=>{const r=l.slots.find(x=>x.start<=i&&x.end>i);return `<i title="${r?escapeHTML(r.id):'空闲'}" class="${!r?'':r.start===i?'start':'used'}"></i>`;}).join('')}</div><small>${l.count} 次</small></div>`).join('')||'<p>今天还没有车辆使用道路。</p>'}
 <h3>在途货物</h3>${transport.loads.slice(0,20).map(j=>`<div class="originRow"><span>${j.lot12||j.id} · ${j.fleetEmpty?'空车返场':(cargoNames[j.resource]||'货物')+' '+num12(j.amount)}　${escapeHTML(j.to)}</span><b>${j.blocked?escapeHTML(j.blockReason||'道路中断'):j.congested?escapeHTML(j.v10WaitReason||'排队'):'运输中'}</b><button onclick="v10FocusVehicle('${j.id}')">定位</button></div>`).join('')}`;
}
function governmentPanel143(t){
 const a=govAuditSummary143(t),v=a.active;
 const title=t?escapeHTML(t.name):'全境';
 const totals=Object.entries(GOV_AUDIT_LABELS143).map(([id,label])=>{
  const r=a.counts[id];return '<p><b>'+label+' '+(r?.count||0)+'</b>'+
    (r?.wood?' · 木料 '+num12(r.wood):'')+(r?.grain?' · 公粮 '+num12(r.grain):'')+
    (r?.shifts?' · 现场工班 '+r.shifts:'')+(r?.wages?' · 可核实已付班薪 '+num12(r.wages):'')+'</p>';
 }).join('');
 const rows=a.rows.map(e=>{
  const town=tribes.find(x=>x.id===e.town);
  return '<div class="originNote"><small>第 '+e.day+' 天 · '+(town?escapeHTML(town.name):'历史聚落 #'+e.town)+' · #'+e.id+
    (e.scope?' · '+escapeHTML(String(e.scope)):'')+'</small><div><b>'+escapeHTML(govLabel(e.kind))+'</b> · '+escapeHTML(e.reason||'已执行')+'</div></div>';
 }).join('');
 const roadDemand=tradeRoadNeeds158(t).slice(0,6).map(r=>'<p>'+escapeHTML(r.kind)+' · '+escapeHTML(tribes.find(o=>o.id===r.a)?.name||'供方')+' → '+escapeHTML(tribes.find(o=>o.id===r.b)?.name||'需方')+' · '+r.days.length+' 天遇到无货路</p>').join('');
 const onDuty=dutyStatus156(t).slice(0,20).map(x=>'<p><b>'+escapeHTML(x.name)+'</b> · '+escapeHTML(x.task)+' · '+escapeHTML(x.activity||'尚未出发')+'</p>').join('');
 const handoffs=(economy.civicProjects?.ledger||[]).filter(e=>e.state==='待交接'&&(!t||e.town===t.id)).slice(0,4)
  .map(e=>'<p>第 '+e.day+' 天 · '+escapeHTML(govLabel(e.kind))+' · '+escapeHTML(e.reason)+'</p>').join('');
 const global=t?govAuditSummary143():null;
 const globalLine=global?'<p>全境可分类：'+Object.entries(GOV_AUDIT_LABELS143)
   .map(([id,label])=>label+' '+(global.counts[id]?.count||0)).join(' · ')+'</p>':'';
 const spur=freightSpurSummary161(t);
 return fiscalPanel161(t)+'<h3>企业自愿共建货运支路</h3><p>已付班薪 '+moneyText(spur.paid)+' · 在管资金 '+moneyText(spur.held)+' · 已退 '+moneyText(spur.refunded)+' · 完成 '+spur.completed+'</p><h3>'+title+' · 公共工程实际执行</h3>'+totals+globalLine+
   '<p>未计入完成：议案 '+(v.debate||0)+' · 等资金 '+(v.funding||0)+' · 施工 '+(v.work||0)+'</p>'+
   (a.olderUnknown?'<p>全境旧账另有 '+a.olderUnknown+' 次已执行，但分类明细不在留存账册，未分配给任一类别。</p>':'')+
   '<small>只统计议会验收执行记录；拨入互助仓不是已经分到个人。未完工工程与其他专项账本不计入此合计。</small>'+
   '<h3>当前承办人与任务</h3>'+(onDuty||'<p>没有正在办理的跟踪任务。</p>')+handoffs+(roadDemand?'<h3>重复受阻的商路</h3>'+roadDemand:'')+'<h3>最近验收或执行记录</h3>'+(rows||'<p>无可核实的执行记录。</p>');
}
function talentDeskSummary145(){
 if(typeof talentMobilitySummary145==='function')return talentMobilitySummary145();
 if(typeof talentMobilitySummary26==='function')return talentMobilitySummary26();
 return {inFlight:0,settled:0,returned:0,recent:[],towns:[]};
}
function talentPanel145(t){
 const a=talentDeskSummary145(),rows=a.recent||[],prof=professionDesk158(t);
 const wages=prof.rows.map(r=>'<p><b>'+escapeHTML(r.name)+'</b> · '+escapeHTML(registry.get(r.person)?.name||'已离任')+
  ' · '+escapeHTML(EDUCATION_LABEL_145[r.level]||'实务经验')+' · 基本 '+num12(r.wage)+' 币 / 班 · 最近实付专业加薪 '+num12(r.rate)+' 币 · 已兑现 '+r.shifts+' 班</p>').join('');
 const name=id=>escapeHTML(tribes.find(x=>x.id===id)?.name||String(id??'未登记'));
 const role=k=>escapeHTML(Number.isInteger(k)?roles[k]||'未登记':String(k??'未登记'));
 const all=Array.isArray(a.towns)?a.towns:Object.entries(a.towns||{}).map(([id,v])=>({id:Number(id),...v}));
 const fmt=v=>'<p><b>'+name(v.id)+'</b> · 迁入 '+(v.incoming||0)+' · 迁出 '+(v.outgoing||0)+' · 回流 '+(v.returned||0)+'</p>'+
 Object.entries(v.byRole||{}).map(([k,q])=>'<p>'+role(Number.isNaN(Number(k))?k:Number(k))+'：迁入 '+(q.incoming||0)+' · 迁出 '+(q.outgoing||0)+' · 回流 '+(q.returned||0)+'</p>').join('');
 const entries=rows.filter(r=>!t||r.from===t.id||r.to===t.id).slice(0,20).map(r=>'<div class="originNote"><small>第 '+r.day+' 天 · '+name(r.from)+' → '+name(r.to)+'</small>'+
  '<div><b>'+role(r.role)+(r.returning?' · 回流':' · 迁居')+'</b> · '+escapeHTML(r.reason||'核实已到达并实际居住')+'</div></div>').join('');
 return '<h3>专业竞聘与高薪</h3><p>仍在职且付过专业班薪 '+prof.posts+' 人；已兑现专业加薪 '+num12(prof.paid)+' 币。</p>'+(wages||'<p>暂无已经实际结算的专业班薪。</p>')+'<small>学历加上相关实务影响竞聘；不清退原在职员工，也不把无产出或仅面试算发薪。</small>'+
  '<h3>人才流动</h3><p>全境已落户 '+(a.settled||0)+' 人 · 其中回流 '+(a.returned||0)+' 人 · 在途人才 '+(a.inFlight||0)+' 人</p>'+
  '<small>只有职业迁居且实际到达才计数。跨境领薪、候迁、拒绝迁居、逃难与随迁家属分开，不计作人才外流。</small>'+
  '<h3>按聚落与职业</h3>'+(all.filter(r=>!t||r.id===t.id).map(fmt).join('')||'<p>没有已到达的人才迁居记录。</p>')+
  '<h3>最近去向与原因</h3>'+(entries||'<p>没有已核实的记录。</p>');
}
function educationDesk145(){
 return typeof educationSummary145==='function'?educationSummary145():{students:0,lessonSeats:0,recent:[],towns:[],graduates:{},exams:{}};
}
function degreeMini145(p){
 if(typeof educationCredential145!=='function')return '';
 const c=educationCredential145(p);
 return '<p><b>学历：</b>'+escapeHTML(c.label||'无学历记录')+(c.practical?' · 认可既有职业经验':'')+(c.stage&&c.stage!=='complete'?' · 当前课时 '+(c.units||0):'')+'</p>';
}
function educationPanel146(t){
 const all=educationDesk145(),r=t?all.towns?.find(x=>x.id===t.id):all;
 const g=r?.graduates||{},exam=r?.exams||{};
 const rows=(all.recent||[]).filter(e=>!t||e.town===t.id).slice(0,14);
 const towns=(t?[t]:activeTribes()).map(o=>{const a=academyStatus11(o),p=a.publicPosts;
  return '<p><b>'+escapeHTML(o.name)+'</b> · 当前在册 '+researchDisplayNumber191(a.headcount)+' · 今日可核实研究班 '+academyAttendLabel191(a)+
    (' · '+escapeHTML(academyPostsNote191(a)))+' · '+escapeHTML(a.reason||'')+
    (a.provision?' · 到书院实领公粮 '+num12(a.provision)+' 份':'')+(a.lastWork?' · 最近出工 第 '+a.lastWork.day+' 天 '+escapeHTML(a.lastWork.kind+'：'+a.lastWork.name):'')+'</p>';}).join('');
 const library=curriculumSummary155(t).towns.map(o=>{
  const name=tribes.find(x=>x.id===o.id)?.name||'本地';
  return '<p><b>'+escapeHTML(name)+'</b> · 可用教材 '+o.usable+' / 馆藏记录 '+o.stock+' · 教材课席 '+o.classes+' · 完成专题 '+o.mastered+'</p>'+
   (o.titles.length?'<small>'+o.titles.map(x=>'《'+escapeHTML(x.title)+'》').join('、')+'</small>':'');
 }).join('');
 const ore=(t?[t]:activeTribes()).map(o=>{const c=civilPowerSummary22(o).import158;return '<p><b>'+escapeHTML(o.name)+'</b> · 到场 '+num12(c.received||0)+' · 在途 '+num12(c.inTransit||0)+' · 已付款 '+num12(c.spent||0)+' 币</p>';}).join('');
 const textbook=(t?[t]:activeTribes()).map(o=>{const d=academyTextbookSummary158(o);
  return '<p><b>'+escapeHTML(o.name)+'</b> · 实收课本 '+d.arrivals+' · 本地复验研读 '+d.studied+' · 实付 '+num12(d.paid)+' 币</p>'+
   d.docs.map(x=>'<small>'+escapeHTML(courseTitle155('tech',x.source.topic))+' · 来源第 '+x.source.measured+' 天的实测 · 第 '+x.received+' 天送达</small>').join('<br>');
 }).join('');
 const projects=(t?[t]:activeTribes()).flatMap(o=>academyProjectsStatus164(o).projects.map(j=>({j,o}))).slice(0,12)
  .map(({j,o})=>'<p>'+escapeHTML(o.name)+' · '+escapeHTML(j.label)+' · 书院 #'+j.site+
   ' · 实做 '+j.shifts+' 班 · 进度 +'+num12(j.points)+' · 实付 '+num12(j.cash)+' 币 · '+
   Object.entries(j.staff||{}).map(([id,count])=>escapeHTML(registry.get(+id)?.name||('#'+id))+' '+count+' 班').join('、')+
   (j.completed?' · 已完成':' · 最近第 '+j.last+' 天')+'</p>').join('');
 const visiting=(t?[t]:activeTribes()).flatMap(o=>(o.academyExchange150?.history||[]).map(e=>({...e,town:o.name}))).sort((a,b)=>b.day-a.day).slice(0,12);
 const exchanges=visiting.map(e=>'<p>第 '+e.day+' 天 · '+escapeHTML(e.town)+' → '+escapeHTML(tribes.find(o=>o.id===e.host)?.name||'外地书院')+' · '+escapeHTML(technology.find(o=>o.id===e.topic)?.name||'民用科研')+' · '+escapeHTML(e.status)+'</p>').join('')||'<p>暂无真实借学行程。</p>';
 return '<h3>教育与科研</h3><p>在读 '+(r?.students||0)+' · 实到课次 '+(r?.lessonSeats||0)+'</p>'+
 '<p>已完成各阶段：小学 '+(g.primary||0)+' · 初中 '+(g.junior||0)+' · 高中 '+(g.senior||0)+' · 高等 '+(g.college||0)+'</p>'+
 ['中考','高考'].map(k=>'<p>'+k+' · 参考 '+(exam[k]?.sat||0)+' / 通过 '+(exam[k]?.passed||0)+'</p>').join('')+
 '<small>考试通过记录与毕业学历分开。旧档无学历记录不等于没有技能。</small><h3>公办科研编制</h3>'+towns+
 '<h3>固定民用课题</h3>'+(projects||'<p>暂无实际工班记录。</p>')+educationClassPanel166(t)+educationExamPanel166(t)+ '<h3>技术与理论教材</h3>'+library+'<small>实际授课；已获学历的民用科研效率加成：小学4%、初中8%、高中15%、大学25%；对口理论另计。</small>'+
  '<h3>进口实验金属</h3>'+ore+'<h3>进口民用课本</h3>'+textbook+
  '<h3>跨国书院借学</h3>'+exchanges+'<small>现场研讨只带回笔记，不能替代本地实测或直接解锁技术。</small><h3>最近学籍与考试</h3>'+(rows.map(e=>'<p>第 '+e.day+' 天 · '+escapeHTML(e.text||e.state||'记录')+'</p>').join('')||'<p>暂无实录。</p>');
}
function modernLifeReadout148(){
 const l=leisureSummary13(),c=cultureLifeSummary148(),d=digitalSummary146();
 return {living:lifeEconomySummary148(),leisure:{venues:l.venues,sessions:l.sessions,admissions:l.admissions,tickets:l.tickets,wages:l.wages,cinema:l.cinema||null},
  culture:{works:c.works,performed:c.performed,attendances:c.attendances,traditions:c.traditions},digital:d,
  cars:typeof privateCarSummary148==='function'?privateCarSummary148():null,
  recreation:typeof recreationSummary29==='function'?recreationSummary29():null,
  cinema:typeof cinemaMetrics149==='function'?cinemaMetrics149():null};
}
function lifeShare148(label,count,total){
 const n=Math.max(0,count||0),d=Math.max(0,total||0);
 return '<p><label>'+label+'：'+n+' / '+d+'<br><progress max="'+Math.max(1,d)+'" value="'+Math.min(n,d)+'"></progress></label></p>';
}
function stageRows149(t=null){
 const b=economy.cultureLife148,found=new Map(buildings.map(s=>[s.id,s])),towns=new Map(tribes.map(s=>[s.id,s.name]));
 const active=Object.values(b?.shows||{}).filter(j=>j.until>=day&&found.has(j.site)&&(!t||j.town===t.id)).map(j=>({
  day:j.opened,until:j.until,site:j.site,town:j.town,townName:towns.get(j.town),stage:'筹备中',
  title:b?.works?.[j.work]?.name||'公益展演',state:j.ready===day?'主持人已到场':'等待主持人与听众到齐',capacity:j.capacity
 }));
 const culture=(b?.history||[]).filter(r=>r.action==='实际展演与传习'&&r.site!=null&&(!t||r.town===t.id)).map(r=>({
  day:r.day,site:r.site,town:r.town,townName:towns.get(r.town),title:b?.works?.[r.work]?.name||'公益展演',
  stage:'已举行',kind:'公益展演',audience:r.delta?.attendees||0,venue:found.has(r.site)
 }));
 const leisure=(economy.leisure13?.recent||[]).filter(r=>r.opened&&r.site!=null).map(r=>{
  const site=found.get(r.site),town=site?cellTribe(cellAt(site.x,site.y))?.id:null;
  return {day:r.day,site:r.site,town,townName:towns.get(town),title:r.cinemaTitle||'商业演出',stage:'已举行',kind:'商业演出',audience:r.attendees||0,venue:!!site};
 }).filter(r=>!t||r.town===t.id);
 return {active:active.sort((a,c)=>c.day-a.day||a.site-c.site),recent:culture.concat(leisure).sort((a,c)=>c.day-a.day||a.site-c.site).slice(0,10)};
}
function stagePanel149(t=null){
 const a=stageRows149(t);
 const renderRow=r=>{
  const site=buildings.find(x=>x.id===r.site),name=site?buildingName(site):'原场地已不可定位';
  const detail=r.stage==='筹备中'?escapeHTML(r.state)+' · 免费 '+r.capacity+' 席 · 截止第 '+r.until+' 天':'实到 '+r.audience+' 人次';
  return '<div class="originNote"><p><b>'+escapeHTML(r.title)+'</b> · '+r.stage+'</p><small>第 '+r.day+' 天 · '+escapeHTML(r.townName||'原聚落')+' · '+escapeHTML(name)+' · '+detail+'</small>'+
   (site&&Number.isSafeInteger(site.id)?'<button type="button" onclick="focusStage149('+site.id+')">地图定位</button>':'')+'</div>';
 };
 return '<h3>展演场次与地图定位</h3><small>临时使用集市、议事厅或书院；筹备不计举办，不会自动新建舞台。</small>'+
  (a.active.map(renderRow).join('')||'<p>当前没有筹备中的公益展演。</p>')+
  '<h4>最近实际举办</h4>'+(a.recent.map(renderRow).join('')||'<p>暂无到场记录。</p>');
}
function focusStage149(id){
 const b=buildings.find(s=>s.id===id);if(!b)return false;
 const panel=$('lifePanel');if(panel?.open)panel.close();
 selected=null;selectedBuilding=b.id;selectBuild('inspect');
 if(valley3D?.active)valley3D.focus(b.x+(b.w-1)/2,b.y+(b.h-1)/2,8.5);
 showArchive();render();return true;
}
function lifePanel148(t){
 const a=modernLifeReadout148(),v=a.living,rows=t?v.towns.filter(x=>x.id===t.id):v.towns;
 const region=rows.map(x=>{
  const r=v.rolling[x.id]||{},n=r.days||0;
  return '<h3>'+escapeHTML(tribes.find(z=>z.id===x.id)?.name||'未归属居民')+'</h3><p>成年居民可用现金中位数 '+num12(x.medianCash)+' 币 · 住户预留三天粮食和现行租费后中位数 '+num12(x.medianAfterNeeds)+' 币。</p>'+
   lifeShare148('吃住后仍有余钱的住户',x.withSurplus,x.houses)+lifeShare148('现金或口粮不足的住户',x.belowReserve,x.houses)+lifeShare148('今天实际领薪的成年居民',x.paidAdult,x.adult)+
   '<p>当前挨饿 '+x.short+' 人 · 没住所 '+x.unhoused+' 人 · 有贷款 '+x.debtHouseholds+' 户</p>'+
   '<p>公库 '+num12(x.treasury)+' 币。今天个人税 '+num12(x.personalTax)+'、企业税 '+num12(x.corporateTax)+'；已记现金救济 '+num12(x.reportedCashAid)+'、普通公薪 '+num12(x.reportedPublicWage)+'。</p>'+
   '<p>最近 '+n+' 天统计内企业增加值 '+num12(r.realValueAdded||0)+' 基准币。今日产出按固定价格 '+num12(x.trackedGross)+'，扣实际消耗原木 '+num12(x.trackedIntermediate)+'。</p>';
 }).join('')||'<p>等待新版本完成一个模拟日。</p>';
 const leisure=a.leisure,c=a.culture,d=a.digital,car=a.cars, silk=silkDesk157(t);
 const farmTrade=farmInputsTradeSummary158(),ft=t?farmTrade.towns[t.id]||{}:{received:farmTrade.received,exported:farmTrade.received,revenue:farmTrade.sellerRevenue,duty:farmTrade.duty};
 const importRows=(farmTrade.recent||[]).filter(x=>!t||x.from===t.id||x.to===t.id).slice(0,7).map(x=>{
  const n=id=>escapeHTML(tribes.find(q=>q.id===id)?.name||String(id));
  return '<p>第 '+x.day+' 天 · '+n(x.from)+' → '+n(x.to)+' · '+escapeHTML(x.status)+(x.why?' · '+escapeHTML(x.why):'')+'</p>';
 }).join('');
 const silkRows=silk.active.map(j=>'<p>'+escapeHTML(registry.get(j.owner)?.name||'作业户')+' · '+escapeHTML(j.phase)+' · 桑圃坐标 '+(j.plot%W)+','+Math.floor(j.plot/W)+'</p>').join('');
 const bySite=new Map(buildings.map(b=>[b.id,b])),toolsByTown={};
 for(const h of Object.values(economy.valley?.houses||{})){
  const site=bySite.get(h.id);if(!site||!(h.land?.implement?.uses>0))continue;
  const k=cellTribe(cellAt(site.x,site.y))?.id;if(k!=null)toolsByTown[k]=(toolsByTown[k]||0)+1;
 }
 const tech=(t?[t]:activeTribes()).map(o=>{
  const m=militaryReadiness150(o);
  const claims=Object.values(economy.politicalAccession25?.wards||{}).filter(x=>x.sovereign===o.id).length;
  return '<p><b>'+escapeHTML(o.name)+'</b> · 在用手推耕具 '+(toolsByTown[o.id]||0)+' · 可动员成年居民 '+m.adults+' · 已领制式装备 '+m.equipped+
   ' · 备战值 '+num12(m.power)+' · 已接管行政区 '+claims+'</p>';
 }).join('');
 return '<div class="life148-dashboard"><h3>居民吃住够不够、有没有余钱</h3>'+region+
 '<small>住房按现有住户及租约分摊。只计手头现金，不把存款、补助承诺和全城财富分摊给个人。企业增加值只覆盖已记的粮、木、工具产出，不是完整 GDP，不把工资、转卖和拨款重复计作生产。</small>'+
 '<h3>科技落地与战备</h3>'+tech+'<small>库存不等于已配发；边境占领不等于并入行政区。</small>'+
  '<h3>全境真实使用</h3><p>商业演出 '+leisure.sessions+' 场 / '+leisure.admissions+' 人次，实收门票 '+num12(leisure.tickets)+' 币，已发艺人班薪 '+num12(leisure.wages)+' 币。</p>'+
 '<p>原创 '+c.works+' 件，免费公开展演 '+c.performed+' 场 / '+c.attendances+' 实到人次，传承 '+c.traditions+' 次。</p>'+
 '<p>数字服务实际交付 '+(d.delivered||0)+' 次，实收 '+num12(d.tickets||0)+' 币，实发班薪 '+num12(d.wages||0)+' 币。数字柜台不等于家庭宽带。</p>'+
 (car?'<h3>家庭用车</h3>'+lifeShare148('有车家庭',car.owningHouseholds,car.eligibleHouseholds)+'<p>新车成交 '+car.newPurchases+' · 二手成交 '+car.usedPurchases+' · 开车到岗 '+car.workArrivals+' · 驾车回家 '+car.homeArrivals+'。</p>':'')+
 '<h3>桑蚕与丝绸</h3><p>实采桑叶 '+silk.leaves+' · 收茧 '+silk.cocoons+' · 织成 '+silk.woven+' · 实交 '+silk.sold+'（外销 '+silk.foreign+'）</p><p>住户实收 '+num12(silk.revenue)+' 币，公库实收交易税 '+num12(silk.tax)+' 币。</p>'+silkRows+
  '<h3>技术兑现</h3><p>手推农具同地块估算增产 '+num12(farmLivelihoodMetrics().simpleAdditional||0)+' 份 · 动力农具同地块估算增产 '+num12(farmIndustrialMetrics22().additionalGrain||0)+' 份。</p><small>两种估算各自对照手工基线，不相加。账款只认真实成交或付薪，不按时代标签加成。</small>'+
  '<h3>农资跨国进口</h3><p>实收 '+(ft.received||0)+' 批 · 实际外销 '+(ft.exported||0)+' 批 · 出口实收 '+num12(ft.revenue||0)+' 币 · 进口税实收 '+num12(ft.duty||0)+' 币</p>'+importRows+'<small>在途货款属于托管。原住户签收后才结货款和税；没有本地化学技术也能把收到的成品用于符合条件的地块。</small>'+
  meatMarketPanel170(t)+householdGoodsPanel170(t)+(typeof adultRetailPanel167==='function'?adultRetailPanel167(t):'')+stagePanel149(t)+
 (typeof recreationPanel29==='function'?recreationPanel29(t):'')+
 (typeof cinemaCard149==='function'?cinemaCard149():'')+'</div>';
}
function desk12(t,active){
 return `<div class="origins11"><div class="originLine"><div class="tabs12">${[['people','居民决策'],['goods','生产与物资'],['road','道路调度'],['government143','政府验收'],['talent145','人才流动'],['education146','教育与科研'],['life148','生活与产业'],['internet148','互联网']].map(([id,label])=>`<button class="${view12===id?'selected12':''}" onclick="switch12('${id}')">${label}</button>`).join('')}</div>
 ${view12!=='road'&&t?`<select aria-label="聚落" onchange="v10AtlasTown(this.value)">${active.map(x=>`<option value="${x.id}" ${t===x?'selected':''}>${escapeHTML(x.name)}</option>`).join('')}</select>`:''}</div>
 ${view12==='people'?residentStory12(t):view12==='goods'?woodPanel12(t):view12==='government143'?governmentPanel143(t):view12==='talent145'?talentPanel145(t):view12==='education146'?educationPanel146(t):view12==='life148'?lifePanel148(t):view12==='internet148'?internetPanel148(t):streetPanel12()}</div>`;
}
