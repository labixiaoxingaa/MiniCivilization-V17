'use strict';
function v9CommuteMode(p,f){
 const t=tribeOf(p);
 if(!t?.knowledge.includes('machinery')||dist(p,f)<5||p.money<5||!roads.size)return 'walk';
 if(!p.finance?.job||p.finance.job!==f.id)return 'walk';
 // Per trip the resident chooses a fare only when both endpoints connect to a motor route.
 const from=nearestRoad(p),to=streetStop(f);
 if(from==null||to==null||dist(p,cells[from])>3||dist(f,cells[to])>3||!streetFreight(p,f).length)return 'walk';
 if(p.lastFareDay!==day){
  moveCash(p,ensureStock(t),.18);recordCash(p,-.18,'通勤票费');p.lastFareDay=day;
 }
 return 'vehicle';
}
function v9DeskSelect(id){
 lifeDistrict=+id;paintLife();
}
function v9DeskPropose(plan){if(observerMode)return;
 if(lifeBusy||restoring||aiRound)return;
 const t=activeTribes().find(t=>t.id===lifeDistrict);
 lifeMessage=v9Suggest(t,plan)?'已提交议程。居民将在四天后投票。':'已有议程、规划相同或处于冷却期。';
 saveWorld(false,true);paintLife();
}
function v9DeskProject(){if(observerMode)return;
 if(lifeBusy||restoring||aiRound)return;
 const t=activeTribes().find(t=>t.id===lifeDistrict);
 const offer=t&&govOffer(t);
 const sponsor=t&&registry.get(t.leader);
 lifeMessage=offer&&govPropose(t,offer,sponsor)?'已提交公共工程，等待表决和预算。':'暂无可提交项目，或现有议程仍未结束。';
 saveWorld(false,true);paintLife();
}
function v9EraConditions(t,local){
 const has=k=>t.knowledge.includes(k),built=k=>local.some(b=>b.type===k);
 const stages=[
  [['木工或精耕',has('woodcraft')||has('farming')]],
  [['工艺',has('craft')],['精耕',has('farming')],['实地农田',built('farm')]],
  [['冶金',has('metal')],['石工',has('masonry')],['工坊',built('workshop')]],
  [['商贸',has('trade')],['教育',has('education')],['市场',built('market')],['研究院',built('academy')]],
  [['机械动力或民用工坊已投产',has('machinery')||industrialWorkshopReady11(t)]],
  [['电力',has('power')],['铁路技术',has('rail')],['已铺铁路',railways.size>0],['实际供电',(t.grid?.ratio||0)>0]],
  [['人口至少20',livingMembers(t).length>=20],['卫星或核科学',has('satellite')||has('nuclear')]]
 ];
 const stage=potentialStage(t,livingMembers(t),local);
 return {stage,conditions:stages[stage]||[]};
}
function v9Card(label,value,hint){
 return `<div class="v9-card"><small>${label}</small><strong>${value}</strong><span>${hint}</span></div>`;
}
function v9Desk(t,active){
 if(!t)return '<p>居民还未组成聚落。请推进模拟，观察定居与自治形成。</p>';
 const m=livingMembers(t),stock=ensureStock(t),adult=m.filter(p=>p.age>=30),local=buildings.filter(b=>v9SiteTown(b)===t.id);
 const current=v9Policy(t),plan=t.cityPlan||{},j=economy.civicProjects?.open[t.id],offer=!j?govOffer(t):null,summary=urbanLandSummary(),service=urbanServiceSummary();
 const industry=v9IndustrySummary(t),traffic=trafficCapacityStatus(),work=roadWorksSummary(),c=commuteDemandSummary(),has=key=>t.knowledge.includes(key);
 const stage=Math.max(0,...local.map(cityStage)),era=v9EraConditions(t,local),v9=v9Planning();
 const agreements=v9.treaties.filter(p=>(p.a===t.id||p.b===t.id)&&p.end>=day);
 const tracks=local.filter(b=>b.type==='clinic'||b.type==='school'||b.type==='workshop'||b.type==='market');
 const history=(v9.townHistory[t.id]||[]).slice(0,8);
 const ratio=Math.round(m.filter(p=>p.food>=2).length/Math.max(1,m.length)*100);
 const students=m.filter(p=>p.age<30),unemployed=adult.filter(p=>p.finance?.search>0&&!p.finance?.job&&!p.finance?.owner).length;
 const beds=local.reduce((n,b)=>n+homeSize(b),0);
 return `<div class="v9-desk">
 <div class="v9-intro"><div><small>聚落发展与治理</small><h2>${escapeHTML(t.name)} · ${cityAges[stage][0]}</h2><p>${t.nation?'首都 '+escapeHTML(t.nation.capital):'自治聚落'}　/　${v9Plans[current].name}</p></div>
 <select aria-label="统筹聚落" onchange="v9DeskSelect(this.value)">${active.map(a=>`<option value="${a.id}" ${a===t?'selected':''}>${escapeHTML(a.name)} · ${livingMembers(a).length} 人</option>`).join('')}</select></div>
 <p>民用工业进度：${escapeHTML(civilIndustryStatus11(t))}</p><div class="v9-cards">
 ${v9Card('人口',m.length+' 人',beds+' 个本地床位')}
 ${v9Card('就业压力',unemployed+' 人','成年求职者')}
 ${v9Card('居民口粮',ratio+'%','随身至少两份粮')}
 ${v9Card('公库现金',moneyText(stock.money)+' 币','现有木料 '+moneyText(stock.wood))}
 ${v9Card('已建时代',stage+1+' / 8','技术潜力 '+cityAges[era.stage][0])}
 ${v9Card('社团',societyMembersTotal(t),'自治结社')}
 </div>
 <div class="v9-columns"><section>
 <h3>发展规划</h3><p>规划资格由当地票权表决。通过后影响公共项目的先后和居民选择。</p>
 <div class="v9-policies">${Object.entries(v9Plans).map(([key,item])=>`<button class="${key===current?'chosen':''}" ${observerMode||key===current||plan.pending||day<(plan.next||0)?'disabled':''} onclick="v9DeskPropose('${key}')"><b>${item.name}</b><small>${item.desc}</small></button>`).join('')}</div>
 ${plan.pending?`<div class="lf-notice">待表决 · ${v9Plans[plan.pending.plan].name} · 第 ${plan.pending.at} 天</div>`:plan.result?`<p>上轮表决 ${plan.result.yes}/${plan.result.total} · ${plan.result.passed?'通过':'否决'} · 第 ${plan.next} 天后可再提议。</p>`:''}
 <h3>公共工程</h3>
 ${j?`<div class="v9-project"><b>${govLabel(j.kind)}</b><p>${escapeHTML(j.why)}</p><span>${j.phase==='debate'?'投票日 '+j.ballot:j.phase==='funding'?'等待公库资金':'施工 '+j.used+'/'+j.labor+' 班'}</span><p>预算 ${j.money} 币 · ${j.wood} 木 · ${j.food} 粮</p></div>`:offer?`<div class="v9-project"><b>${govLabel(offer.kind)}</b><p>${escapeHTML(offer.why)}</p><button onclick="v9DeskProject()" ${day<(economy.civicProjects?.after[t.id]||0)?'disabled':''}>提交议事</button></div>`:'<p>暂无符合条件的公共工程。继续观察实际住房、交通和水利需求。</p>'}
 <h3>交通网络</h3><button onclick="chooseLife('district10')">区划、公交与市政规划 ↗</button><div class="v9-cards">${v9Card('全境路段排队',traffic.queued,'当天累计等待 '+traffic.waited)}${v9Card('公共扩容',work.built,'已验收路段')}${v9Card('通勤受阻',c.walkBlocked,'未到岗不会计薪')}${v9Card('客运专用路段',Object.values(economy.roadWorks?.levels||{}).filter(n=>n>=2).length,'二级扩容后分流')}</div>
 <button onclick="v9TrafficJump()">定位交通热图 ↗</button>
 </section><section>
 <h3>文明发展</h3><p>技术潜力达到 ${cityAges[era.stage][0]}，已建街区达到 ${cityAges[stage][0]}。</p>
 <div class="v9-era">${cityAges.map((a,i)=>`<span class="${i<=stage?'done':i<=era.stage?'ready':''}">${a[0]}</span>`).join('')}</div>
 <h4>进入下一技术阶段所需条件</h4>${era.conditions.map(([name,done])=>`<div class="v9-condition"><span>${name}</span><b class="${done?'done':''}">${done?'具备':'待完成'}</b></div>`).join('')||'<p>最高技术阶段已经开放，建筑仍需实际施工。</p>'}
 <h4>国家建立条件</h4>${[['人口 ≥ 28',m.length>=28],['成文法',has('law')],['户籍',has('census')],['市场或议事厅',local.some(b=>['council','market'].includes(b.type))]].map(([name,done])=>`<div class="v9-condition"><span>${name}</span><b class="${done?'done':''}">${done?'具备':'待完成'}</b></div>`).join('')}
 <h3>生产与公共服务</h3>
 <p>用品产业使用工具和木料实际加工，生活用品需现金购买，学校用品由采购人员送到校舍。</p>
 <div class="v9-cards">${v9Card('工坊用品',industry.stock+' 份',industry.firms.length+' 个在地工坊')}${v9Card('实际课堂',industry.lessons+' 人次',students.length+' 名未成年人')}${v9Card('医疗候诊',(service.intake||0)+(service.scheduled||0)+(service.due||0),'全境服务统计')}${v9Card('贸易合作',agreements.length+' 项','双边表决')}</div>
 ${industry.firms.map(({f,g})=>`<div class="v9-row"><span>${escapeHTML(f.name)}</span><span>库存 ${g?.stock||0} · 产出 ${g?.produced||0} · 售出 ${g?.sold||0}</span></div>`).join('')}
 ${industry.schools.map(({b,s})=>`<div class="v9-row"><span>学校 #${b.id}</span><span>课堂 ${s?.lessons||0} · 库存 ${s?.supply||0}</span></div>`).join('')}
 ${agreements.map(p=>`<p>${escapeHTML(tribes.find(t=>t.id===(p.a===lifeDistrict?p.b:p.a))?.name||'邻国')} · 协议至第 ${p.end} 天</p>`).join('')}
 <h3>决策记录</h3>${history.map(e=>`<div class="lf-event"><small>第 ${e.day} 天 · ${escapeHTML(e.action)}</small>${escapeHTML(e.reason)}</div>`).join('')||'<p>尚无规划记录。</p>'}
 </section></div></div>`;
}
function societyMembersTotal(t){
 return new Set((economy.associations?.groups||[]).filter(g=>g.town===t.id).flatMap(g=>societyMembers(g).map(p=>p.id))).size+' 人';
}
function v9TrafficJump(){
 $('lifePanel').close();goTab('traffic');
 if(!trafficUI.capacity)trafficToggleCapacity();
}
function v9OpenDesk(){
 running=false;
 openLife('city');
}
function v9NewWorldDialog(){
 if(!browserGame||restoring||aiBusy)return;
 running=false;render();
 const d=$('v9WorldDialog');
 d.innerHTML='<h2>开启新文明</h2><p>所有文明从荒野营地起步。请选择地图和人口。确认开新世界将替换本 V17 的自动存档，不影响 V16。</p><label>地图<select id="v9Terrain"><option value="valley">青溪河谷</option><option value="ridge">群峰高地</option><option value="delta">三河平原</option><option value="dry">赤沙荒原</option></select></label><label>初始人口<select id="v9Population"><option>80</option><option>120</option><option>240</option><option>360</option></select></label><label>种子<input type="number" id="v9Seed" value="2026" step="1"></label><div class="lf-buttons"><button onclick="v9StartWorld()">开启新世界</button><button onclick="$(\'v9WorldDialog\').close()">返回</button></div>';
 d.showModal();
}
function v9StartWorld(){
 const d=$('v9WorldDialog');
 if(!d.open||restoring)return;
 const seed=Number($('v9Seed').value),n=Number($('v9Population').value);
 if(!Number.isSafeInteger(seed)||![80,120,240,360].includes(n))return;
 if(!confirm('确认开启新世界？V17 当前自动存档会被替换。'))return;
 $('origin').value='wild';
 $('landscape').value=$('v9Terrain').value;
 $('initial').value=String(n);
 $('worldSize').value=n>=240?'144':'96';
 $('seed').value=String(seed);
 d.close();running=false;cancelAI('已重开实验',true);cancelPendingSave();
 init();step();step();motions.clear();selectBuild('inspect');goTab('residents');zoomMap(1);render();saveWorld(false,true);
}
