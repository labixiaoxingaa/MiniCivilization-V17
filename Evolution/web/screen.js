'use strict';
const paths={
 traffic:'M4 4h13v12H4zM7 4V2h7v2M5 11h11M8 14h.5M13 14h.5M7 16l-4 6m11-6 4 6M5 20h11M21 3v6m-2-3h4',
 crest:'M12 2 2 8v9l10 5 10-5V8zM2 8l10 5 10-5M12 13v9M7 5l10 5v5M7 11v5',
 residents:'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M1 21v-2a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v2M16 5a3 3 0 0 1 0 6m2 4q5 0 5 6',
 budget:'M2 9h20L12 3zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
 market:'M3 20V5m0 15h18M6 15l5-6 4 3 6-8m-5 0h5v5',
 war:'M3 3l4 1 13 16m-5-1 5-5M3 3l1 5 7 6M21 3l-4 1-3 4m7-5-1 5-4 5M9 15l-5 6m0-6 5 5',
 archive:'M5 3h14v18H5zM2 7h4M2 12h4M2 17h4M10 8h6m-6 4h5',
 science:'M9 3h6m-5 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 15h8',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 gear:'M12 5a7 7 0 1 1-.01 0M12 9a3 3 0 1 1-.01 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
 hammer:'M4 21l-1-2L14 8l2 2zM9 6l4-4 8 8-4 4z',
 target:'M12 4a8 8 0 1 0 .01 0M12 1v6m0 10v6M1 12h6m10 0h6M12 11a1 1 0 1 0 .01 0',
 play:'M6 3l15 9-15 9z',pause:'M7 4v16m10-16v16',
 pin:'M12 22S4 14 4 10a8 8 0 0 1 16 0q0 4-8 12M12 7a3 3 0 1 1-.01 0',
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
 wheat:'M4 21 18 7m-3 3q0-7 7-7-1 7-7 7m-4 4Q6 10 9 5q5 4 2 9m1 1q5-4 9-1-4 4-9 1M6 19Q0 16 4 11q4 3 2 8m1 0q5-3 9 1-5 3-9-1',
 sun:'M12 6a6 6 0 1 0 .01 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'
};
function icon(key){
 return `<svg viewBox="0 0 24 24" aria-hidden="true" class="glyph"><path d="${paths[key]||paths.map}"/></svg>`;
}
function avatar(p){
 const skin=['#e8ad78','#ffcf96','#cf946d','#edc08b'][p.id%4],hair=p.age>280?'#ccc9bb':['#573929','#433b39','#823f2c','#2e3941','#805739'][p.id%5];
 const tint=colors[p.role]||'#cba654';
 return `<svg class="face" viewBox="0 0 32 32" shape-rendering="crispEdges" style="--tint:${tint}">
 <rect width="32" height="32" fill="${tint}" opacity=".15"/><path d="M4 32v-6h4v-3h16v3h4v6" fill="${tint}"/>
 <path d="M7 9h18v12h-4v3H11v-3H7z" fill="${skin}"/><path d="M7 13h3v7h2v2h7v2h-8v-3H7" fill="#a44d313f"/>
 <path d="M6 16V8h3V5h4V3h7v2h4v3h2v9h-3v-6h-7V9h-3v3H9v4z" fill="${hair}"/>
 ${p.role===0?'<path d="M3 10h26v2H3zM8 6h16v4H8zM11 4h10v2H11z" fill="#e6b353"/>':p.id%3===0?`<path d="M5 10H3V5h4V3h5v6" fill="${hair}"/>`:''}
 <path d="M12 14h2v3h-2zm7 0h2v3h-2z" fill="#252027"/><path d="M15 20h4" stroke="#8e553d"/>
 <path d="M11 24l5 5 5-5h-3l-2 2-2-2" fill="#fff0bf"/></svg>`;
}
function pct(n){return n.toFixed(1)+'%';}
function signed(n){return (n>0?'+':'')+moneyText(n);}
function pair(a,b){return `<div class="pair"><span>${a}</span><strong>${b}</strong></div>`;}
function box(name,body){return `<section class="box"><h3>${name}</h3>${body}</section>`;}
function meter(label,n,max,color='#7dd9c1'){
 return `<div class="barrow"><span>${label}</span><div><i style="width:${clamp(100*n/Math.max(.1,max),0,100)}%;background:${color}"></i></div><b>${Number(n.toFixed(1))}</b></div>`;
}
function cards(list){return `<div class="kpis">${list.map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;}
function personLink(id){
 const p=registry.get(id);if(!p)return '空缺';
 return `<button class="link" onclick="inspectCitizen(${id})">${escapeHTML(p.name)}${p.alive?'':' †'}</button>`;
}
const showPane=name=>$('pane-'+name)?.classList.contains('active');
function goTab(name){document.querySelector(`[data-tab="${name}"]`)?.click();}
function openDistrict(id){goTab('budget');$('district').value=String(id);renderCouncil();$('pane-budget').scrollTop=0;}
function openFirm(id){goTab('market');showEconomy('companies');$('co'+id)?.scrollIntoView({block:'nearest'});}
function chooseDistrict(sel,id){
 const list=activeTribes(),old=id||+sel.value;
 const opts=list.map(t=>`<option value="${t.id}">${escapeHTML(t.name)} · ${livingMembers(t).length} 人</option>`).join('');
 if(sel.innerHTML!==opts){sel.innerHTML=opts;sel.value=String(list.find(t=>t.id===old)?.id||list[0]?.id||'');}
 sel.hidden=!list.length;
 return list.find(t=>t.id===+sel.value)||list[0];
}
let residentPage=0,lastFilter='';
function pageResidents(n){
 residentPage=Math.max(0,residentPage+n);
 renderActivityMonitor();$('activityRows').scrollTop=0;
}
function renderActivityMonitor(){
 const select=$('tribeFilter'),old=select.value;
 const opts='<option value="all">全部聚落</option><option value="none">散居居民</option>'+activeTribes().map(t=>`<option value="${t.id}">${escapeHTML(t.name)}</option>`).join('');
 if(select.innerHTML!==opts){select.innerHTML=opts;select.value=old;if(!select.value)select.value='all';}
 const q=$('residentSearch').value.trim().toLowerCase(),action=$('activityFilter').value;
 const list=people.filter(p=>{
  const a=finance(p),f=business(a.job||a.owner);
  const search=q&&`${p.name} ${occupationName182(p)} ${p.activity} ${p.last} ${p.reason} ${f?.name||''} ${laborState(p)} ${parties[a.party]?.name||''}`;
  return (!q||search.toLowerCase().includes(q))&&(select.value==='all'||String(p.tribeId??'none')===select.value)&&
   (!action||p.activity===action||residentActivityText26(p)===action||action==='困难'&&(p.food<2||p.health<50));
 });
 const key=[q,action,select.value,archiveId].join('|');
 if(key!==lastFilter){residentPage=0;lastFilter=key;}
 const size=36,pages=Math.max(1,Math.ceil(list.length/size));
 residentPage=Math.min(residentPage,pages-1);
 $('monitorCount').innerHTML=`${list.length} / ${people.length} 人`+
 (pages>1?`　<button aria-label="上一页居民" ${residentPage?'':'disabled'} onclick="pageResidents(-1)">‹</button> ${residentPage+1}/${pages} <button aria-label="下一页居民" ${residentPage+1<pages?'':'disabled'} onclick="pageResidents(1)">›</button>`:'');
 const counts={};for(const p of people)counts[p.activity]=(counts[p.activity]||0)+1;
 $('pulse').innerHTML=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([a,v])=>`<button data-filter="${escapeHTML(a)}" class="${action===a?'on':''}">${escapeHTML(a)} <b>${v}</b></button>`).join('');
 $('activityRows').innerHTML=list.slice(size*residentPage,size*(residentPage+1)).map(p=>{
  const t=tribeOf(p),state=laborState(p),warn=p.food<2||p.health<50;
  return `<button class="citizen ${p.id===selected?'chosen':''}" data-resident-id="${p.id}">
   ${avatar(p)}<div class="identity"><b>${escapeHTML(p.name)}</b><small>${p.age<30?'孩子':occupationName182(p)} · ${state}</small>
   <small><i class="bead" style="background:${t?.color||'#93a9b5'}"></i>${escapeHTML(t?.name||'散居')}　${icon('pin')} ${p.x}, ${p.y}　粮 ${p.food.toFixed(1)}　健康 ${Math.round(p.health)}%</small></div>
   <em class="${warn?'risk':campaignAssignment(p)?'military':''}">${escapeHTML(residentActivityText26(p))}</em>
   <div class="decision">${escapeHTML(p.last)}<small>${escapeHTML(p.reason||p.goal)}</small></div>
   </button>`;
 }).join('')||'<p class="hint">没有符合筛选条件的居民。</p>';
}
function personalAccount(p){
 const a=finance(p),co=business(a.job||a.owner),bill=p.bill,l=p.loan,credit=bankReliefRow209(p);
 const list=(p.options||[]).map(([k,n,h])=>meter(escapeHTML(k),n,p.options[0][1],k===p.activity?'#edc676':'#638495')+`<small>${escapeHTML(h)}</small>`).join('');
 return box('个人决策',`<div class="profileTop">${avatar(p)}<div><b>${escapeHTML(p.name)} · ${escapeHTML(residentActivityText26(p))}</b><small>${laborState(p)} · ${escapeHTML(tribeOf(p)?.name||'散居')} · ${p.x}, ${p.y}</small></div>${p.alive?`<button onclick="trackCitizen(${p.id})">定位</button>`:''}</div>
 <p>${escapeHTML(p.last)}</p><small>当前诉求　${escapeHTML(p.intent||interests(p))}</small>
 <h4>行动优先分 · 分数越高越优先</h4>${list||'尚未行动'}`)+
 box('个人账本',cards([['现金',moneyText(p.money)],['存款',moneyText(a.deposit)],['欠款',moneyText(l?.left)]])+
 (p.trade182?pair(escapeHTML(tradeName182(p.trade182))+(p.trade182.until?' · 上次任职':' · 本次任职'),
  p.trade182.shifts+' 班 · 产出 '+p.trade182.output.toFixed(1)+' 份 · 实领 '+moneyText(p.trade182.wages)+' 币'):'')+
 (p.delta?pair('全天净变化','钱 '+signed(p.delta[0])+' / 粮 '+signed(p.delta[1])):'')+
 (co?pair(a.owner?'持有企业':'雇主',`<button class="link" onclick="openFirm(${co.id})">${co.name}</button>`):'')+
 pair('工资、奖金与劳动分红',moneyText(a.paid)+' 币')+
 (bill?`<small>税 ${moneyText(bill.tax)}　公共劳务 ${moneyText(bill.wage)}　救济 ${moneyText(bill.aid)} 币 / ${bill.grain.toFixed(1)} 粮</small>`:'')+
 (l?`<p>${l.purpose} · 日息 ${pct(l.rate*100)} · 第 ${l.due} 天到期 · 连续逾期 ${l.late} 天</p>`:'')+
 (l?.ledger209?.last?pair('口粮贷实收本金 / 利息',moneyText(l.ledger209.last.principal)+' / '+moneyText(l.ledger209.last.interest)):'')+
 (l?.ledger209?.last?pair('本期未付本金 / 利息',moneyText(l.ledger209.last.remainingDue)+' / '+moneyText(l.ledger209.last.unpaidInterest)):'')+
 (l?.ledger209?.nextNotice?pair('口粮贷到期提醒',escapeHTML(l.ledger209.nextNotice)):'')+
 (credit?.unresolved>0?pair('以前的未清贷款备忘',moneyText(credit.unresolved)+' 币，不在银行贷款资产内，不自动续贷'):'')+
 '<h4>近期资金往来</h4>'+a.book.slice(0,6).map(([d,m,n])=>pair(d+' 日 · '+escapeHTML(m),signed(n))).join(''))+
 box('公共立场',pair('政党偏好',parties[a.party]?.name||'暂无')+`<small>${escapeHTML(p.ballot||'尚未参加选举')}</small><small>${escapeHTML(p.lawVote||'')}</small>`);
}
let marketPage='overview';
function showEconomy(name){marketPage=name;renderEconomy();$('pane-market').scrollTop=0;}
function setRates(bias){
 economy.bank.bias=bias;businessNews('合作银行调整信贷政策，次日生效');saveWorld(true);renderEconomy();
}
function renderEconomy(){
 if(!showPane('market'))return;
 const stats=marketStats(),b=economy.bank,book=bankSheet(),rows=economy.history,ls=economy.firms;
 let html=`<div class="seg">${['总览','企业','银行'].map((a,i)=>{const key=['overview','companies','bank'][i];return `<button class="${marketPage===key?'on':''}" onclick="showEconomy('${key}')">${a}</button>`;}).join('')}</div>`;
 if(marketPage==='overview'){
  const vals=rows.map(r=>r.cpi),lo=Math.min(100,...vals),hi=Math.max(101,...vals);
  const y=v=>95-(v-lo)/(hi-lo)*86,points=vals.map((v,i)=>`${i*320/Math.max(1,vals.length-1)},${y(v)}`).join(' ');
  html+=cards([['物价指数',stats.cpi.toFixed(1)],['近 '+Math.max(0,economy.basket.length-1)+' 天',pct(stats.inflation)],['企业',ls.length]])+
   box('物价走势 · 基准 100',`<svg class="spark" viewBox="0 0 320 102"><path d="M0 ${y(100)}H320" stroke="#7d909d" stroke-dasharray="4 5"/><polygon points="0,102 ${points} 320,102" fill="#6ec7cb18"/><polyline points="${points}" fill="none" stroke="#77d7c0" stroke-width="2.5"/></svg><small>近 ${rows.length} 天 · 按人口加权，消费篮子为 4 粮、1 木与 0.2 件工具。初始基价 9 币。</small>`)+
   box('劳动市场',cards([['受雇',stats.employed],['求职',stats.seekers],['求职占比',pct(stats.jobless)]])+pair('当日人均实发工资',moneyText(stats.wage)+' 币')+pair('按基期物价折算',moneyText(stats.realWage)+' 币')+
    '<small>受雇包括通勤和休息者。求职占比按求职与受雇人数之和计算，工资按当日领薪者计算。</small>')+
   box('经济动态',economy.news.slice(0,12).map(n=>`<p>${n.day} 日　${escapeHTML(n.msg)}</p>`).join('')||'暂无交易');
 }else if(marketPage==='companies'){
  const trades=economy.trades182||[];
  if(trades.length)html+=box('产业分工',trades.map(r=>{
   const active=people.filter(p=>p.alive&&p.trade182?.key===r.key&&p.trade182.use===r.use&&p.trade182.until==null&&p.finance?.job===p.trade182.firm);
   return pair(escapeHTML(tradeName182(r)),active.length+' 人在岗 · 累计 '+r.shifts+' 班 · '+r.output.toFixed(1)+' 份'+goods[r.key]+' · 工资 '+moneyText(r.wages)+' 币')+
    active.map(p=>personLink(p.id)).join(' ');
  }).join(''));
  html+=ls.map(f=>{
   const staff=companyJobs(f);
   return `<div class="box" id="co${f.id}"><div class="pair"><h3>${escapeHTML(f.name)}</h3><button onclick="setLayer('economy');focusAt(business(${f.id}),2.2);camera.follow=false;drawMap()">地图</button></div>
   ${pair('业主',personLink(f.owner))}${cards([['资产现金',moneyText(f.money)],['班薪',moneyText(f.wage)],['岗位',staff.length+'/'+f.posts]])}
   ${pair(goods[f.sector]+' · 今日产出 / 库存',f.output.toFixed(1)+' / '+f.stock.toFixed(1))}
   ${f.inputGap182>0?pair('开工前本地求购缺口',f.inputGap182+' 份'+goods[f.sector]+'（未成交）'):''}
   ${pair('日销 / 成本 / 税前利润',moneyText(f.sales)+' / '+moneyText(f.cost)+' / '+signed(f.profit))}
   ${pair('贷款本金 / 业主分红',moneyText(f.loan?.left)+' / '+moneyText(f.dividend))}
   <small>到岗工作 ${f.shifts} 人 · ${f.posts?'职员名单':f.money<f.wage?'周转不足，暂停招聘':'库存过高，暂停招聘'}</small>
   ${staff.map(p=>personLink(p.id)).join(' ')}</div>`;
  }).join('')||'<small>聚落成立后，有资本的居民会开始创业。</small>';
 }else{
  html+=box('溪谷合作银行',cards([['存款总额',moneyText(book.deposits)],['贷款余额',moneyText(book.principal)],['现金储备',moneyText(b.money)]])+pair('可贷资金 / 净值',moneyText(book.liquid)+' / '+moneyText(book.equity))+pair('累计利息收入 / 核销',moneyText(b.fees)+' / '+moneyText(b.loss))+
   pair('基准日息 / 存款日息',(b.rate*100).toFixed(2)+'% / '+(b.yieldRate*100||0).toFixed(3)+'%')+
   `<div class="seg">${['宽松','中性','紧缩'].map((s,i)=>`<button class="${b.bias===(i-1)*.003?'on':''}" onclick="setRates(${(i-1)*.003})">${s}</button>`).join('')}</div><small>次日按通胀调整，政策偏移 ±0.3 个百分点。保留 25% 存款准备金。居民口粮贷按累计实还计算，每天至多处理一次，连续 8 个实际欠款日才核销。净值低于存款的 −10% 时，储户按比例分担损失。</small>`)+
   pair('口粮贷核销后留档',bankReliefSummary209().n+' 人 · '+moneyText(bankReliefSummary209().outstanding)+' 币，不计银行资产')+
   box('在贷账户 · '+book.loans.length,book.loans.map(x=>pair(x.sector?escapeHTML(x.name):personLink(x.id),moneyText(x.loan.left)+' 币')+
   `<small>${x.loan.purpose} · 日息 ${(100*x.loan.rate).toFixed(2)}% · 到期 ${x.loan.due} 日 · 逾期 ${x.loan.late} 天</small>`).join('')||'暂无未结清贷款');
 }
 $('economics').innerHTML=html;
}
function politicalTreatyPanel21(t){
 const rows=Object.entries(diplomacy).map(([key,r])=>{
  if(!key.split(':').includes(String(t.id))||!r.politicalSettlement)return null;
  const other=tribes.find(o=>key===pairKey(t.id,o.id)&&o.id!==t.id);
  return {other,rel:r,term:r.politicalSettlement};
 }).filter(x=>x?.other).sort((a,b)=>b.term.day-a.term.day).slice(0,8);
 if(!rows.length)return '';
 return box('停战与边界',rows.map(({other,rel,term:a})=>{
  const label=a.outcome==='accession'?'并入省级管辖':a.outcome==='border_transfer'?'边地移交':a.outcome==='tributary'?(rel.tributary?'地方自治、有限纳贡':'纳贡已解除'):'双方保留自治';
  const why=a.winner==null?'没有确立胜方':a.winner===t.id?'本方获得优势':'对方取得优势';
  return pair(escapeHTML(other.name)+' · 第 '+a.day+' 天',label)+
   '<small>'+why+'；既有军事代际差 '+a.eraGap+'；保留 '+a.retained.length+' 格，归还 '+a.restored+' 格。</small>';
 }).join('')+'<small>停战按实际控制、地方支持与治理能力结算；不强制居民更换身份。</small>');
}
function stateAccountPanel23(t){
 const s=stateGovernanceSummary23();
 const rows=s.cases.filter(j=>j.host===t.id||j.guest===t.id).sort((a,b)=>b.opened-a.opened).slice(0,8);
 const labels={draft:'议程待提',guestVote:'对方表决',funding:'本国拨款',delivery:'等待实际送达',active:'自治合作生效',closed:'已结束'};
 const leaders=[...new Set([t.leader,...(t.officers||[]).map(o=>o.id),...rows.flatMap(j=>[j.sponsor,j.courier])])].filter(Boolean);
 const covered=rows.filter(j=>j.host===t.id&&j.phase==='active'&&day<=j.end).length;
 return box('治理履职与自治合作',
  pair('本国实际服务覆盖',covered?('本国 + '+covered+' 个自治协作镇'):'本国；尚无已兑现的自治协作镇')+
  rows.map(j=>{
   const other=tribes.find(x=>x.id===(j.host===t.id?j.guest:j.host));
   return pair(escapeHTML(other?.name||'原合作镇'),labels[j.phase]||'未结算')+
    '<small>发起方授权 '+(j.hostVote?j.hostVote.yes+'/'+j.hostVote.all:'待议')+'，自治镇授权 '+
    (j.guestVote?j.guestVote.yes+'/'+j.guestVote.all:'待议')+'；专款未交付 '+moneyText(j.escrow)+
    (j.served?'，第 '+j.served+' 天实际支出':'')+(j.phase==='active'?'，有效至第 '+j.end+' 天':'')+'</small>';
  }).join('')+
  leaders.filter(id=>s.records[id]).map(id=>{const q=s.records[id];return pair(escapeHTML(registry.get(id)?.name||'原任人员'),
   '提案 '+q.proposals+' / 实交 '+q.fulfilled+' / 未兑现 '+q.unfulfilled);}).join('')+
  '<small>治理覆盖需双边表决和真实民生拨付；不改变当地居民身份、田契与原疆界。</small>');
}
function provincePanel25(t){
 const p=provinceAdministrationSummary25(t);
 const pending=accessionPending153(t);
 const intake=(economy.politicalAccession25?.intakeLog153||[]).filter(r=>r.host===t.id||r.local===t.id).slice(0,4);
 const pipeline=(!pending.length&&!intake.length)?'':box('停战接管审核',
  pending.map(c=>pair(escapeHTML(provinceAdministrationTown25(c.local)?.name||'地方'),escapeHTML(c.status))+
    '<p>'+escapeHTML(c.reason||'')+' · 截止第 '+c.until+' 天</p>').join('')+
  intake.map(r=>'<small>第 '+r.day+' 天 · '+escapeHTML(r.status+'：'+r.why)+'</small>').join('<br>'));
 const inventory=publicProvision153(t);
 const inventoryCard=box('公共粮食储备',
  pair('普通公库口粮',moneyText(inventory.stock))+pair('互助及储粮仓',moneyText(inventory.granary))+
  pair('保命留存 / 可用于后续筹备',moneyText(inventory.keep)+' / '+moneyText(inventory.available))+
  pair('目标库存 / 约可支撑天数',moneyText(inventory.target)+' / '+(inventory.daily>0?moneyText(inventory.total/inventory.daily):'—'))+
  '<small>只算已入库的粮。我方会按预算从现有粮商采购，可用公粮不包含家庭、在途或已预留粮。</small>');
 if(!p.rows.length)return inventoryCard+pipeline;
 return inventoryCard+pipeline+box('省份与地方管辖',p.rows.map(r=>{
  const locality=provinceAdministrationTown25(r.local),center=provinceAdministrationTown25(r.host),here=r.local===t.id;
  const name=here?center?.name:locality?.name;
  const officer=registry.get(r.officer),sovereign=politicalSovereign25(r.local);
  return pair(escapeHTML(name||'原政体'),escapeHTML(r.status||'待任命'))+
   '<small>政治归属：'+escapeHTML(r.kind==='voluntary'?'自愿合作，原辖地不变':crossKinTownName24(sovereign))+
   '；行政：'+(r.central?'中央任命':'地方自理或暂停')+'；官员 '+escapeHTML(officer?.name||'待任命')+
   '；实际到岗 '+r.shifts+' 班，实付 '+moneyText(r.paid)+'，拨入地方 '+moneyText(r.appropriated)+'，待处理请愿 '+r.petitions+'。</small>'+
   (r.reason?'<p>'+escapeHTML(r.reason)+'</p>':'');
 }).join('')+'<small>并入原地设署；户籍、住所和土地所有权不会自动变动。</small>');
}
function renderGovernment(t){
 if(!t){$('government').innerHTML='';return;}
 const m=livingMembers(t),adults=m.filter(p=>p.age>=30),system=constitutions[t.system||'clan'];
 if(m.length<3){$('government').innerHTML=box(survivingCaption24(t,m.length),
  pair('原政治实体与人口',escapeHTML(t.name)+' · '+m.length+' 人')+
  '<small>历史、家产、亲属与在途救济保留；不再以正式部落另起新的政治事务。</small>')+
  politicalTreatyPanel21(t)+provincePanel25(t);return;}
 $('government').innerHTML=box(system[0]+' · '+termOf(t)+' 天一届',
 (m.length<10?'<small>这是人口下降的旧聚落，仍能维持民生；新部落至少需要十名实到成员。</small>':'')+
 `<small>${t.why||'聚落初建'}。${system[1]}。</small>`+
 pair('执政党',t.election?parties[t.election.seats[0].platform].name:'过渡政府')+
 pair('政府支持率',pct((t.approval||0)*100))+pair('军饷实付 / 缺口',moneyText(t.soldiers?.paid)+' / '+moneyText(t.soldiers?.short))+pair('发展阶段',eraName(tribeEra(t)))+pair('施政方向',policyOf(t).name)+
 '<h4>政党支持人数</h4>'+parties.map((v,i)=>meter(v.name,adults.filter(p=>preference(p)===i).length,adults.length,v.color)+`<small>${v.goal} · 班薪底线 ${v.floor}</small>`).join(''))+
 box('政府分工', (t.officers||[]).map(o=>pair(o.title+' · '+(o.funded?'履职':'经费不足'),personLink(o.id))).join('')+pair('机构与保险开支',moneyText(t.services)+' 币')+`<small>兼职分工，依次拨付。无合适人选时留空。</small>`)+legislature(t)+politicalTreatyPanel21(t)+provincePanel25(t)+stateAccountPanel23(t)+(typeof stateServicesPanel23==='function'?stateServicesPanel23(t):'');
}
function selectBranch(n){
 const t=tribes.find(t=>t.id===+$('researchDistrict').value);if(!t)return;
 t.directive=n<0?null:n;if(n>=0)t.path=n;t.researchFocus=null;renderResearch();saveWorld(true);
}
function achievementPanel(t){
 const wins=Object.keys(t.awards||{}).length;
 return box('聚落纪事 · '+wins+' 项记录',
  '<small>记录居民共同经历的变化，世界会持续运行。</small>'+
  milestones(t).map(([name,v,goal,hint])=>meter(name+' / '+goal,Math.min(goal,t.awards?.[name]?goal:v),goal,t.awards?.[name]?'#efc46e':'#78c5ba')+
   `<small>${hint}${t.awards?.[name]?' · 第 '+t.awards[name]+' 天达成':''}</small>`).join(''));
}
function worldHonours(){
 const name={rocketry:'火箭首飞',satellite:'卫星入轨',moon:'登月任务'};
 const flights=launchHistory.map((j,i)=>pair(`第 ${j.day} 天 · ${escapeHTML(j.tribe)} · ${name[j.kind]}`,
  `<button onclick="replayLaunch(${i})">回放发射</button>`)).join('');
 const headline='世界纪事';
 const list=greatPeople.slice().reverse().map(g=>pair(`第 ${g.day} 天 · ${escapeHTML(g.tribe)} · ${g.kind}`,personLink(g.id))).join('');
 const wonders=wonderDefs.map(w=>{
  const made=wondersBuilt.find(b=>b.id===w.id);
  return pair(w.name,made?`${escapeHTML(made.tribe)} · 第 ${made.day} 天`:'待建造')+`<small>${w.desc}</small>`;
 }).join('');
 return (flights?`<div class="flightHistory">${box('航天纪事',flights)}</div>`:'')+
 box(headline,`<small>文明没有终点，聚落仍会迁徙、兴衰与重建。</small>
 <details ontoggle="honoursOpen=this.open" ${honoursOpen?'open':''}><summary>奇观 ${wondersBuilt.length} / ${wonderDefs.length} · 伟人 ${greatPeople.length}</summary>
 <h4>世界奇观</h4>${wonders}<h4>杰出人物</h4>${list||'<small>等待居民取得成就</small>'}</details>`);
}
let honoursOpen=false;
function civilPowerPanel22(t){
 const q=civilPowerSummary22(t);
 return box('力学、电学与交通备料',pair('当前卡点',escapeHTML((q.law==='vehicle28'?'交通备料：':q.law?principles[q.law][0]+'：':'')+q.status))+
   pair('国库实际材料 / 本阶段样本',q.metal.toFixed(2)+' / '+q.observations)+
   pair('公派勘探班 / 已确认可采点',q.surveyShifts+' / '+q.knownSources)+pair('正在执行的公派勘探组',q.surveyTeams||0)+pair('目测 / 制式 / 光学实地班',[q.survey159?.basic||0,q.survey159?.instrument||0,q.survey159?.optical||0].join(' / '))+pair('实际最远勘探 / 已检查网格次',moneyText(q.survey159?.farthest||0)+' 格 / '+(q.survey159?.checked||0))+(q.survey159?.latest?'<small>最近：'+escapeHTML(q.survey159.latest.method)+'；现场查 '+q.survey159.latest.checked+' 格，确认 '+q.survey159.latest.confirmed+' 个可采点。</small>':'')+
   pair('已运达书院 / 在途',q.delivered.toFixed(2)+' / '+q.carrying.toFixed(2))+
   '<small>实采金属送达才入公库，科研仍需现场复测。</small>');
}
function cropSelectionPanel20(t){
 const a=cropResearchBook20(t),years=cropResearchEvidence20(a).length;
 const reason=!cropResearchReady20(t)?'需要农耕、灌溉和教育':
  years<2?'需要两季实际收割的湿田普通稻记录':
  !a.verified&&!academyCount(t)?'缺实际可用的书院':
  !a.verified?'可到院整理，仍需现场科研并实付口粮和木料':
  cropResearchShareReady20(a)?'连续不同季已有两次正向同田记录，可用富余实种换种':
  '可小量选种；未积累两季正向同田记录，不推广';
 return box('作物选育',pair('进度',escapeHTML(reason))+
  pair('实收年度 / 现场班次',years+' / '+(a?.shifts.length||0))+
  pair('实体试验种 / 实送邻院',(a?.created||0)+' / '+(a?.shared||0))+
  '<small>湿地、供水和土壤合适才可能增产；缺水不照搬丰产结果。</small>');
}
function researchTracePanel19(t){
 const view=researchTrace19(t,'machinery');
 return box('机械动力 · 前置追踪',view.map((x,i)=>{
  const need=x.requires.map(id=>technology.find(k=>k.id===id)?.name||id).join('、');
  const why=x.status==='缺前置科技'?'缺 '+need:x.status==='缺人口或研究设施'?
   '人口 '+x.size+'/'+x.minPop+'；研究院 '+x.academies+'/'+x.minAcademy:x.status==='缺验证记录'?'缺已验证的「'+x.check+'」':x.status;
  return pair((i?'↳ ':'')+escapeHTML(x.name),escapeHTML(why)+' · '+x.progress.toFixed(1)+'/'+x.cost)+
   (x.status==='已掌握'?'':'<small>'+(x.last==null?'旧记录未提供最近班次':'最新实际研究：第 '+x.last+' 天')+'</small>');
 }).join('')+'<small>只显示阻塞原因，不替聚落点科技，也不更改前置条件。</small>');
}
function renderResearch(){
 if(!showPane('civ'))return;
 const t=chooseDistrict($('researchDistrict'));
 if(!t){$('research').innerHTML='<p>等待聚落成立</p>';return;}
 const j=t.project||t.lastProject,eligible=availableTechnology(t),k=nextInvention(t,[...eligible]);
 const law=t.labFocus&&!t.laws?.[t.labFocus]?t.labFocus:experimentTarget(t);
 const colony=t.outpost;const mapped=100*(economy.explored||0)/cells.length;
 $('research').innerHTML=worldHonours()+box('开荒与营建',pair('全图测绘 / 本地开田',pct(mapped)+' / '+(t.cleared||0)+' 格')+
 `<button onclick="setLayer('survey')">查看测绘图</button> <button onclick="focusAt(tribes.find(t=>t.id===${t.id}).project||tribes.find(t=>t.id===${t.id}),2);camera.follow=false;drawMap()">定位聚落</button>`+
 (j?pair((j.end?'已竣工 · ':'施工 · ')+buildingTypes[j.type].name,personLink(j.id))+`<small>${j.why} · ${j.wood} 木料 / ${j.cost} 建设力 · 坐标 ${j.x}, ${j.y}</small>`+meter('工日 / '+j.need,j.done,j.need):'<small>积累建设力，居民将自主提案。</small>')+
 pair('聚落建设力 / 木料',t.construction.toFixed(1)+' / '+ensureStock(t).wood.toFixed(1))+
 (colony?`<h4>拓荒队 · (${colony.x}, ${colony.y})</h4>${pioneerCrew(t).map(p=>personLink(p.id)).join(' ')}${meter('工日 / 6',colony.done,6)}`:
 `<button onclick="pickSite(${t.id})">派遣拓荒队</button><small>全局 22 建设点、聚落与居民共筹 4 木料。选址后居民将开田筑屋。已建农庄 ${t.settlements||0} 座。</small>`))+
 cityWorks(t)+((a191)=>box('书院研究岗位',pair('今日完成 / 在册',academyAttendLabel191(a191)+' / '+researchDisplayNumber191(a191.headcount))+pair('研究员名册',escapeHTML(academyRosterNote191(a191)))+
 pair('完成工班 / 实发津贴',researchDisplayNumber191(a191.worked)+' / '+academyAmount191(a191.paid))+pair('实际供给口粮',academyAmount191(a191.food))+
 '<small>'+escapeHTML(a191.reason)+'；'+escapeHTML(academyPostsNote191(a191))+'</small>'))(academyStatus11(t))+box('石工进度',pair('当前状态',masonryStatus(t)))+researchTracePanel19(t)+civilSciencePanel159(t)+civilPowerPanel22(t)+cropSelectionPanel20(t)+box(eraName(tribeEra(t))+' · '+branches[t.path??0][0],`<button id="labJump" onclick="document.querySelector('.labRow')?.parentElement.scrollIntoView({block:'start'})">科学档案 ${Object.keys(t.laws||{}).length} / ${Object.keys(principles).length}　›</button>${law?`<small>待验证 · ${principles[law][0]}　需要${principles[law][3]}　已测 ${t.trials?.[law]?.length||0} 次</small>`:''}<div class="routes">${['自动',...branches.map(g=>g[0])].map((n,i)=>`<button class="${i-1===(t.directive??-1)?'on':''}" onclick="selectBranch(${i-1})">${n}</button>`).join('')}</div><small>本路线加速 22%，缺少前置时先研究基础学科。</small>`+
 (k?meter(k.name+' / '+k.cost,t.research[k.id]||0,k.cost):'<small>暂无可研究项目</small>')+
 branches.map(([name],i)=>{
  const ks=technology.filter(v=>branchOf(v)===i);
  return `<h4>${name}　${ks.filter(v=>t.knowledge.includes(v.id)).length}/${ks.length}</h4><div class="chips">${ks.map(v=>`<span title="${v.effect} · 所需规律 ${needed(v).map(id=>principles[id][0]).join('、')} · 前置 ${v.requires.map(k=>technology.find(o=>o.id===k)?.name).join('、')||'无'}" class="${t.knowledge.includes(v.id)?'known':eligible.includes(v)?'available':''}">${v.name}</span>`).join('')}</div>`;
 }).join('')+'<small>青色已掌握 · 金色可研究 · 灰色待解锁</small>')+laboratory(t)+achievementPanel(t);
}

function playFront(i,auto=false){
 const c=currentWar();if(!c?.frames?.length)return;
 if(!auto)stopReplay();
 running=false;camera.follow=false;replay=clamp(i,0,c.frames.length-1);
 mapLayer='war';$('mapLayer').value='war';render();
}
function autoFront(){
 const c=currentWar();if(!c?.frames?.length)return;
 if(playback){clearInterval(playback);playback=null;renderWarPanel();return;}
 playFront(replay<0||replay>=c.frames.length-1?0:replay);
 playback=setInterval(()=>{
  if(replay>=c.frames.length-1){clearInterval(playback);playback=null;renderWarPanel();return;}
  playFront(replay+1,true);
 },720);
 renderWarPanel();
}
function intervene(end){
 const a=tribes.find(t=>t.id===+$('redTeam').value),b=tribes.find(t=>t.id===+$('blueTeam').value);
 if(!a||!b||a===b){$('warHelp').textContent='请先选择两个不同的聚落。';return;}
 const rel=relationOf(a.id,b.id);
 if(end!==(rel.state==='战争')){$('warHelp').textContent=end?'双方尚未开战。':'双方已在交战。';return;}
 stopReplay();running=false;
 if(end)peace(a,b,'玩家主持停战谈判');
 else declareWar(a,b,'边境动员令');
 focusedCampaign=[...warCampaigns].reverse().find(c=>c.pair===pairKey(a.id,b.id))?.id;
 camera.follow=false;if(!valley3D?.active)setLayer('war');focusBattle();
 $('warHelp').textContent=end?'双方已签订停战协议。':'动员开始，点击继续或单步推进。';
 saveWorld(false);render();
}
function renderWarPanel(){
 if(!showPane('war'))return;
 const a=chooseDistrict($('redTeam')),b=chooseDistrict($('blueTeam'));
 if(a&&a===b&&activeTribes().length>=2)$('blueTeam').value=activeTribes().filter(t=>t!==a).sort((l,r)=>dist(l,a)-dist(r,a))[0].id;
 const c=currentWar(),sel=$('warSelect');
 const options=[...warCampaigns].reverse().map(c=>`<option value="${c.id}">${escapeHTML(campaignName(c))} · ${c.started} 日</option>`).join('');
 if(sel.innerHTML!==options)sel.innerHTML=options;
 sel.hidden=!c;
 if(!c){$('warDetails').innerHTML=box('和平时期','<small>目前还没有战役。聚落会因边境摩擦或资源争夺开战，也可以在下方选择双方动员。</small>');return;}
 sel.value=c.id;
 const frames=c.frames||[],f=replayFrame()||frames.at(-1),phase=f?.phase||c.phase;
 const days=f?.day??day;
 const unitLine=(rows,name,col)=>`<div class="pair"><strong style="color:${col}">${name} · ${rows.length} 人</strong>${totalOf(rows,u=>u[4]/10).toFixed(1)} 粮</div>`+
 rows.map(([id,x,y,h])=>`<div class="soldier">${personLink(id)}<small>${x}, ${y}</small><i style="--hp:${h}%;--side:${col}"></i><small>${h}%</small></div>`).join('');
 $('warDetails').innerHTML=box(escapeHTML(campaignName(c)),armyRolesPanel169(f?.formation||(f?null:armyFrame169(c)))+pair(campaignPhases[phase],'第 '+days+' 天')+
 `<div class="stages">${Object.entries(campaignPhases).map(([k,s])=>`<span class="${phase===k?'on':''}">${s.slice(0,2)}</span>`).join('')}</div>`+
 pair('本役累计军饷',moneyText(c.supplyCost)+' 币')+
 cards([['攻 / 守胜场',(f?.score||[c.attackerWins,c.defenderWins]).join(' : ')],['战斗死亡',f?.loss??c.casualties],['夺地记录',c.captures.filter(a=>a.day<=days).length]])+
 (f?`<div class="seg"><button onclick="playFront(${(replay<0?frames.length-1:replay)-1})">前一日</button><button onclick="autoFront()">${playback?'暂停':'播放战况'}</button><button onclick="playFront(${replay+1})">后一日</button><button onclick="stopReplay();render()">实时</button></div>
 <input aria-label="战役回放进度" style="width:100%" type="range" min="0" max="${frames.length-1}" value="${replay<0?frames.length-1:replay}" onchange="playFront(+this.value)">
 <small>红蓝旗标记集结地，交叉标记当日交战。3D 回放可点前线目标拉近，2D 可查看行军路线。地形沿用当前世界。</small>`:'')+
 (phase==='ended'?`<p>${escapeHTML(c.outcome||'已停战')}</p>`:''))+
 (f?box('前线名册',unitLine(f.a,c.red||'进攻军',redArmy)+unitLine(f.b,c.blue||'守军',blueArmy)):'')+
 box('战场简报',(f?.clashes||[]).map(([, ,id,other,won,d1,d2])=>`<p>${personLink(id)} ${won?'击退':'受阻于'} ${personLink(other)}<small>　损伤 ${d1??0} / ${d2??0}</small></p>`).join('')+c.events.filter(e=>e.day<=days).slice(-6).reverse().map(e=>`<p>${e.day} 日　${escapeHTML(e.message)}</p>`).join(''));
}
function toggleWorks(){
 if(roadDraft){cancelRoute();renderTransportDesk();}
 if(valley3D?.active)valley3D.enable(false);
 const el=document.querySelector('.buildbar');el.classList.toggle('open');
 if(!el.classList.contains('open'))selectBuild('inspect');
}
function changeTab(name){
 $('mapwrap').classList.toggle('trafficView',name==='traffic');
 if(name!=='traffic')$('routeNow').hidden=true;
 if(name!=='traffic'){
  cancelRoute();trafficStopFollowing(true);
  if(mapLayer==='traffic')setLayer('activity');
 }
 if(pickingSite&&name!=='civ'){pickingSite=null;drawMap();}
 if(name==='war'){
  camera.follow=false;
  if(valley3D?.active){mapLayer='war';$('mapLayer').value='war';focusBattle();drawMap();}
  else setLayer('war');
  renderWarPanel();
 }
 else if(mapLayer==='war'||replay>=0)setLayer('activity');
 if(name==='market')renderEconomy();
 if(name==='civ'){renderCivilization();renderResearch();}
 if(name==='budget')renderCouncil();
 if(name==='residents')renderActivityMonitor();
 if(name==='traffic'){
  if(mapLayer!=='traffic')setLayer('traffic');
  renderTransportDesk();drawMap();
 }
 if(name==='journal')renderJournal();
 if(name==='archive')renderArchive();
}
function renderScreen(t){
 renderTransportDesk();
 renderEconomy();renderResearch();
 $('worldTitle').textContent=atlasNames[economy.map]||'青溪河谷';
 $('toggle').innerHTML=icon(running?'pause':'play')+(running?'暂停':'继续');
 $('priceIndex').textContent=economy.cpi.toFixed(1);
 $('inflation').textContent=(economy.inflation>0?'+':'')+pct(economy.inflation);
 $('inflation').style.color=economy.inflation>6?'#ffa487':'#77d9bd';
 $('bp').textContent=buildPoints;
 $('discoveries').textContent=techDiscoveries;
 $('battleCount').textContent=warCampaigns.filter(c=>c.phase!=='ended').length;
 $('mapStatus').textContent=`${activeTribes().length} 聚落　${economy.firms.length} 企业　测绘 ${pct(100*(economy.explored||0)/cells.length)}`;
 paintAge();
 const p=registry.get(selected);
 const f=replayFrame();
 $('replayTag').textContent=f?'战役回放　 第 '+f.day+' 天　'+campaignPhases[f.phase]:'';
 const co=p&&business(p.finance?.job||p.finance?.owner);
 $('quick').innerHTML=p?.alive?`${avatar(p)}<div><strong>${escapeHTML(p.name)}　<span>${escapeHTML(residentActivityText26(p))}</span></strong> <small>${escapeHTML(co?.name||(p.age<30?'孩子':occupationName182(p)))}</small>
 <div>${escapeHTML(p.last)}</div><small>${escapeHTML(p.reason)}</small></div><button onclick="inspectCitizen(${p.id})">档案 ›</button>`:'';
 $('quick').hidden=!p?.alive;
}
function startScreen(){
 attachCamera();
 const nav=document.querySelector('.tabs');
 const setting=document.createElement('button');setting.dataset.tab='settings';setting.hidden=true;setting.className='tab';nav.append(setting);
 setting.onclick=()=>{nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===setting));document.querySelectorAll('.tab-pane').forEach(p=>p.classList.toggle('active',p.id==='pane-settings'));changeTab('settings');};
 document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
 nav.querySelectorAll('button').forEach(b=>{
  const k=b.dataset.tab;b.innerHTML=icon(k==='journal'?'book':k==='civ'?'science':k)+b.textContent;
 });
 document.querySelectorAll('.hud-stats .metric').forEach((el,i)=>el.insertAdjacentHTML('afterbegin',icon(['sun','residents','wheat','market','budget','crest'][i])));
 $('layerBox').append($('mapLayer'));$('mapTools').append($('nameMode'),document.querySelector('.path-toggle'));
 $('pulse').onclick=e=>{
  const v=e.target.closest('button')?.dataset.filter;if(!v)return;
  const sel=$('activityFilter');if(![...sel.options].some(o=>o.value===v))sel.add(new Option(v,v));
  sel.value=sel.value===v?'':v;renderActivityMonitor();
 };
 $('quality').onchange=()=>{
  const w={lite:1440,fine:1920,ultra:3840}[$('quality').value];
  $('map').width=w;$('map').height=w*2/3;drawMap();
 };
 const settings=$('pane-settings');
 settings.append($('rulesPanel'));
 const reset=document.createElement('button');reset.textContent='按以上设置重开世界';reset.className='primary';
 reset.onclick=()=>{$('reset').click();goTab('residents');zoomMap(1);};
 settings.append(reset);
 $('toggle').addEventListener('click',()=>{stopReplay();render();});
 $('runCentury').addEventListener('click',()=>{stopReplay();render();});
 document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.defaultPrevented)return;
  if(['INPUT','SELECT','BUTTON','TEXTAREA'].includes(e.target.tagName))return;
  if(e.code==='Space'){e.preventDefault();$('toggle').click();}
  if(e.key==='ArrowRight')$('step').click();
  if(e.key==='Escape'){cancelRoute();pickingSite=null;stopReplay();zoomMap(1);document.querySelector('.buildbar').classList.remove('open');selectBuild('inspect');goTab('residents');}
 });
}

function civilSciencePanel159(t){
 const q=civilScienceStatus159(t);
 return box('民用原子时代',pair('本地实测后的研究进度',q.progress.toFixed(1)+' / '+q.target)+
  pair('实际工班 / 合格在册',q.shifts+' / '+q.assigned.length)+
  '<small>'+escapeHTML(q.reason)+(q.earned==null?'':' · 第 '+q.earned+' 天')+'。此认证不改变军事科技。</small>');
}