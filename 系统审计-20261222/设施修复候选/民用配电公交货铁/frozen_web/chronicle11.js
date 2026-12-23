'use strict';
function trend11(rows,key,label,tone){
 const peak=Math.max(1,...rows.map(r=>r[key]||0)),last=rows.at(-1)?.[key]||0;
 const points=rows.map((r,i)=>((i+1)*300/rows.length).toFixed(1)+','+(52-48*(r[key]||0)/peak).toFixed(1)).join(' ');
 return `<div class="originTrend"><small>${label}</small><strong>${last}</strong><svg role="img" aria-label="${label}变化，最高 ${peak}" viewBox="0 0 300 55" preserveAspectRatio="none"><polygon points="0,55 ${points} 300,55" fill="${tone}" opacity=".16"/><polyline points="${points}" stroke="${tone}" stroke-width="2" vector-effect="non-scaling-stroke" fill="none"/></svg></div>`;
}
function chronicle11(t,active){
 const s=economy.origins11||{},x=s.today||{},rows=s.series||[],a=t?.pressure11||{},m=t?livingMembers(t):[];
 const esc=escapeHTML,num=v=>Number(v||0).toFixed(1),pct=v=>Math.round(100*(v||0))+'%';
 const total=Object.values(s.patches||{}).reduce((sum,b)=>sum+b.stock,0);
 const news=(s.news||[]).filter(e=>!t||!e.town||e.town===t.id);
 const know=t?.knowledge||[],missing=t?availableTechnology(t).slice().sort((i,j)=>curiosity11(t,j)-curiosity11(t,i)):[],labs=t?unlockedCandidates(t).filter(k=>!certified(t,k)):[];
 const firms=economy.firms.filter(f=>f.tribe===t?.id);
 const districts=Object.values(economy.district10?.blocks||{}).filter(b=>b.social11?.count&&b.town===t?.id).sort((i,j)=>j.pop-i.pop);
 const tests=t?[[m.length>=28,'人口 '+m.length+'/28'],[know.includes('law'),'成文法'],[know.includes('census'),'户籍'],[a.revenue>1,'持续收入'],[a.provision>.3,'公共开支'],[a.mandate>.55,'民众支持'],[t.leader&&t.officers?.some(o=>o.funded),'有经费的官职'],[buildings.some(b=>['market','council'].includes(b.type)&&cellTribe(cellAt(b.x,b.y))?.id===t.id),'市场或议事厅']]:[];
 return `<div class="origins11">
 <div class="originLine"><div><small>全境 · 最近 ${rows.length} 天</small><h3>生存与繁衍</h3></div><button onclick="chooseLife('house')">查看家户 ↗</button></div>
 <div class="originPlots">${trend11(rows,'pop','居民','#85d5bd')}${trend11(rows,'short','缺餐人数','#ffbb78')}${trend11(rows,'cases','在病人数','#ee8e80')}</div>
 <div class="originGrid"><section><h3>今日食物来源与消耗</h3><p>采集 ${num(x.food)}　狩猎 ${num(x.game)}　捕鱼 ${num(x.fish176)}　收成 ${num(x.crop)}　企业采收 ${num(x.firmfood)}</p>
 <p>日常进食 ${num(x.eaten)}　抚育转交 ${num(x.care)}　以物易物 ${x.barter||0} 笔</p>
 <small>抚育和交换只改变归属。此处不含出生、储藏损耗与其他支出。</small></section>
 <section><h3>环境承载力</h3><p>野生猎物约 ${Math.floor(total)} 只　湿度 ${pct(s.moist)}　${drought?'干旱':'常态'}</p><p>当日新增病例 ${x.cases||0}　冶炼金属 ${num(x.metal)}</p><small>猎群靠植被恢复。砍伐、道路和建筑减少栖息地，疾病从聚集接触与污水暴露累积。</small></section></div>
 <div class="originLine"><h3>${t?esc(t.name)+' · '+esc(t.culture):'尚未形成部落'}</h3><select aria-label="观察聚落" onchange="v10AtlasTown(this.value)">${active.map(q=>`<option value="${q.id}" ${q===t?'selected':''}>${esc(q.name)}</option>`).join('')}</select></div>
 ${t?`<div class="originGrid"><section><h3>${t.nation?'国家治理 · 立国第 '+(1+day-t.nation.day)+' 天':'立国条件'}</h3>
 <div class="originTags">${tests.map(([yes,label])=>`<span class="${yes?'ok':''}">${yes?'✓':'○'} ${label}</span>`).join('')}</div>
 <p>民众支持 ${pct(a.mandate)}　缺粮 ${pct(a.hungry)}　求职受阻 ${pct(a.jobless)}</p>
 <small>支持度根据未解决的生活困难估算。收入和开支按近期实际记录逐日衰减。</small>
 <h3>组织与诉求</h3>${(a.coalitions||[]).slice(0,6).map(g=>`<p>${esc(g.name)} · ${g.angry}/${g.size} 位成年成员持续不满</p>`).join('')||'<p>暂无社团</p>'}
 <button onclick="chooseLife('power')">社团与权力 ↗</button></section>
 <section><h3>技艺传承 · ${know.length} 项</h3>
 ${know.map(id=>{const k=technology.find(q=>q.id===id),r=t.transmission11?.[id]||{},p=m.find(q=>q.lore11?.[id]>=1);
 return `<div class="originRow"><b>${esc(k?.name||id)}</b><span>${r.archive?'馆藏 '+r.archive+' · ':''}${r.empty?'断代 '+r.empty+' 天':(r.keepers||0)+' 位传人'}</span>${p?`<button onclick="visitLife(${p.id})">${esc(p.name)} ↗</button>`:''}</div>`;}).join('')||'<p>等待居民完成观测与研究。</p>'}
 <h3>可研究的技术</h3>${missing.slice(0,4).map(k=>`<p>${esc(k.name)} · ${num(t.research[k.id])} / ${k.cost}　实践与需求权重 ${num(curiosity11(t,k))}</p>`).join('')}
 <small>等待观测 · ${labs.slice(0,6).map(k=>esc(k.name)).join('、')||'暂无'}</small></section>
 <section><h3>企业与岗位</h3>${firms.map(f=>`<p>${esc(f.name)} · ${companyJobs(f).length} 人 · 库存 ${num(f.stock)}<br>收支趋势 ${num(f.cashTrend11)}　${f.distress11?'收缩招聘':'正常招聘'}</p>`).join('')||'<p>需要实际生产场地、需求和有资金的经营者。</p>'}</section>
 <section><h3>街区分化</h3>${districts.slice(0,8).map(b=>`<p>${b.key} · ${b.social11.label} · ${b.pop} 人 · ${b.jobs} 岗</p>`).join('')||'<p>等待形成常住街区。</p>'}<button onclick="chooseLife('district10')">城市规划 ↗</button></section></div>`:'<p>居民需在附近找到长期合作的同伴，才能组成部落。</p>'}
 <h3>因果记录 · 当前聚落与全境</h3>
 ${news.slice(0,32).map(e=>`<div class="originNote"><small>第 ${e.day} 天 · ${esc(e.kind)}</small><div>${esc(e.cause)} <b>→</b> ${esc(e.result)}</div></div>`).join('')||'<p>暂无变化记录。</p>'}</div>`;
}
