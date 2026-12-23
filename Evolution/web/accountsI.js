'use strict';
(()=>{
 const box=document.createElement('dialog');
 box.id='accountsI';box.setAttribute('aria-labelledby','accountsTitleI');
 const tabs=['世界概况','民生与企业','订单与签收','工业生产','历史记录','核算检查'];
 box.innerHTML='<div class="i-top"><div><h2 id="accountsTitleI">演化账本</h2><small></small></div>'+
  '<span class="i-status"></span><button id="exportI">导出账本</button><button id="closeI">返回世界 ×</button></div>'+
  '<nav aria-label="账本视图">'+tabs.map((name,i)=>'<button data-page="'+i+'">'+name+'</button>').join('')+
  '</nav><div class="i-body"></div><footer>研究版 I　·　核算范围为公粮采购、现代材料贸易及工业实作。按资源分别计量，暂未覆盖全社会收支。</footer>';
 document.body.append(box);
 const body=box.querySelector('.i-body'),q=s=>box.querySelector(s),catalog=LedgerI.catalog();
 let page=0,townId='',group='',resume=false;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=n=>Number.isFinite(n)?n.toLocaleString('zh-CN',{maximumFractionDigits:3}):'—';
 const name=id=>esc(tribes.find(t=>t.id===id)?.name||'聚落 '+id);
 const goods=id=>esc(catalog[id]?.name||id);
 const hint=s=>'<p class="i-hint">'+s+'</p>';
 const empty=s=>'<div class="i-empty">'+s+'</div>';
 const grid=rows=>'<div class="i-grid">'+rows.map(([title,n,note])=>'<div class="i-stat"><small>'+title+'</small><b>'+num(n)+'</b><small>'+note+'</small></div>').join('')+'</div>';
 const section=(heading,content,sub='')=>'<div class="i-section"><div class="i-title"><h3>'+heading+'</h3><small>'+sub+'</small></div>'+content+'</div>';
 const table=(heads,rows)=>'<div class="i-scroll"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const labels={grain:'公粮',material:'材料',accepted:'接单',funded:'付款',dispatched:'发运',partial:'分批到货',delivered:'签收',settled:'结清',refunded:'退款',unclaimed:'待认领',opening:'期初在途',
  mine:'矿产开采',produce:'生产入库',compute:'运行计算集群',smelt:'金属冶炼',preparation:'手动加工首班'};
 const parties={firm:'企业',person:'居民',load:'货运',cargo:'在途',escrow:'托管',stranded:'封存地块',unclaimed:'待认领',site:'厂址',deposit:'矿点',use:'运输消耗'};
 function party(id){
  const [type,...keys]=id.split(':');
  return type==='town'?name(+keys[0]):esc((parties[type]||type)+' '+keys.join(' / '));
 }
 function eventRow(e){
  const [kind,action]=e.type.split('.'),title=(labels[kind]||'')+(labels[action]||action);
  const goodsText=o=>Object.entries(o).map(([k,n])=>goods(k)+' × '+num(n)).join('、');
  const detail=e.flows.map(([k,a,b,n])=>party(a)+' → '+party(b)+'　<span class="i-ok">'+goods(k)+' '+num(n)+' '+esc(catalog[k]?.unit)+'</span>').join('<br>');
  const brief=kind==='industry'?(goodsText(e.outputs)||esc(e.task)):goods(e.goods)+' × '+num(e.n)+'　·　'+num(e.price)+' 币';
  const point=e.at==null?'':Array.isArray(e.at)?e.at.join(', '):e.at;
  return '<details><summary><small>D'+e.day+'</small><strong>'+esc(title)+'</strong><span>'+name(e.town)+'</span><span>'+brief+'</span></summary>'+
   '<div class="i-flow">'+hint('事件 #'+e.id+'　'+esc(e.ref)+(e.previous?'　前序 #'+e.previous:'')+(e.peer?'　对方 '+party(e.peer):'')+
   (point!==''?'　地点 '+esc(point):'')+(e.reason?'　'+esc(e.reason):'')+(e.terms?'　'+esc(e.terms):''))+
   (e.person!=null?'居民 #'+e.person+'　'+esc(e.task)+'　设备使用 '+num(e.wear)+' 次<br>':'')+
   (detail||'本步没有新的资产转移')+'</div></details>';
 }
 function overview(w){
  const x=w.latest||{},towns=tribes.map(t=>[t,people.filter(p=>p.tribeId===t.id).length]).filter(r=>r[1]).sort((a,b)=>b[1]-a[1]);
  const food=towns.reduce((n,[t])=>n+(t.stock?.food||0),0);
  return grid([['世界人口',people.length,'出生 '+births+'　死亡 '+deaths+'　迁入 '+(economy.newcomers||0)],
   ['最大聚落',x.town||0,'按居民登记地统计'],['最大国家',x.nation||0,'已成国或具备履约记录的联邦'],['各地公粮合计',food,'各公库独立支配，单位为份']])+
   section('聚落近况',towns.length?table(['聚落','居民','公粮 / 份','库款 / 币','在营企业','知识项','终端会话次数'],
    towns.map(([t,n])=>[name(t.id),n,num(t.stock?.food||0),num(t.stock?.money||0),
     economy.firms.filter(f=>f.tribe===t.id).length,t.knowledge.length,num(t.modern16?.totals?.queries||0)])):empty('居民正在寻找定居点。形成聚落后，这里会列出各地的库存与经营情况。'),'第 '+day+' 日')+
   section('城市与通勤',x.spatial?'<p>最大连续建成区 <strong class="i-ok">'+x.spatial.built+' 人</strong>　　已证实的最大多中心通勤区 <strong class="i-ok">'+x.spatial.metro+' 人</strong></p>':
    empty('首次空间统计在第 30 日进行。'),x.spatial?'上次核对 D'+x.spatial.day:'')+
   section('最近发生',w.events.length?w.events.slice(-5).reverse().map(eventRow).join(''):empty('还没有发生本账本覆盖的交易或生产。可在世界中推进时间后再查看。'),'展开一行查看实物流向');
 }
 function societyView(){
  const ts=tribes.filter(t=>t.modern16?.metro17?.rows?.at(-1)?.day===day);
  const pct=(a,n)=>n?num(100*a/n)+'%':'—';
  const social=ts.map(t=>{
   const rows=t.modern16.metro17.rows.filter(r=>r.day>day-30);
   const sum=k=>rows.reduce((n,r)=>n+(r[k]||0),0),total=sum('pop');
   return [name(t.id),rows.length,pct(sum('housed'),total),pct(sum('hungry'),total),pct(sum('water'),total),
    pct(sum('power'),total),num(sum('worked')),num(sum('blocked')),num(sum('lessons'))];
  });
  const fiscal=ts.map(t=>{
   const rows=(t.fiscal161?.rows||[]).filter(r=>r.day>day-30),sum=k=>rows.reduce((n,r)=>n+(r[k]||0),0);
   return [name(t.id),num(sum('personal')),num(sum('corporate')),num(sum('aid')),num(sum('wages')),
    num(sum('other')),num(sum('grainUnclassified'))];
  });
  const firms=economy.firms.slice().sort((a,b)=>(a.profit||0)-(b.profit||0)).map(f=>
   [esc(f.name),name(f.tribe),num(f.money),num(f.stock),num(f.shifts),num(f.sales),num(f.cost),
    '<span class="'+(f.profit<0?'i-warn':'i-ok')+'">'+num(f.profit)+'</span>']);
  return section('各地生活与服务',social.length?table(['聚落','天数','有居所','有饥饿','供水','供电','到岗','受阻','课程'],social)+
   hint('前四项比例按居民人日统计，水电按每人实得服务折算。到岗和受阻取自通勤记录。'):empty('等待聚落日结。'),'最近 30 日')+
   section('在营企业',firms.length?table(['企业','聚落','现金','存货','工班','销售','成本','利润'],firms)+
   hint('按当期已记销售减已记成本计算利润。现金余额还会受到借贷、纳税和分红影响。'):empty('还没有登记企业。'),'最近一次结算 · 按利润从低到高')+
   section('财政分类',fiscal.length?table(['聚落','个人税','企业税','救济','工资','未分类现金','未分类粮食'],fiscal)+
    hint('未分类项是期末与期初之差扣除已登记净流量的余数，仍需追查来源。这里沿用各镇财政口径。'):empty('等待财政结算。'),'最近 30 日');
 }
 function railSummary(){
  const rows=[];
  for(const t of tribes){
   if(townId&&t.id!==+townId)continue;
   const project=economy.civicProjects?.open?.[t.id];
   if(project?.utility?.type==='fieldRail216'){
    rows.push([name(t.id),'筹建中',esc(project.utility.fromFirm),num(project.used||0)+' / '+num(project.labor),'—','—','—']);
   }
   for(const line of t.freightRail216?.completed||[]){
    const live=line.path.every(k=>railways.has(k))&&railStation210(t,line.a)&&railStation210(t,line.b);
    rows.push([name(t.id),live?'站轨可用':'站轨中断',esc(line.fromFirm),num(line.crew.length),
     num(line.loads),num(line.delivered),line.last?'D'+line.last:'—']);
   }
  }
  return section('有偿货运铁路',rows.length?
   table(['聚落','站轨','粮企编号','工班','到站趟数','签收粮食','最近到站'],rows)+
   hint('含粮商采购和清库调拨。签收量仅作运输统计，不能叠加到公粮入库或销售收入。'):
   empty('尚无货铁工程。粮企向同一公库沿同一路线在至少三个不同日期交货，运量和节时达标后才可提案。'));
 }
 function events(w,industrial){
  const s=w.sums,c=w.counts,active=economy.exports16?.active||[];
  const rows=w.events.filter(e=>industrial===e.type.startsWith('industry.')&&(!townId||e.town===+townId||e.peer==='town:'+townId)&&(!group||e.type.startsWith(group+'.'))).reverse();
  const toolbar='<div class="i-filter"><label>所属聚落　<select id="iTown"><option value="">全部聚落</option>'+
   tribes.map(t=>'<option value="'+t.id+'">'+name(t.id)+'</option>').join('')+'</select></label>'+
   (industrial?'':'<label>交易类别　<select id="iGroup"><option value="">全部交易</option><option value="grain">公粮</option><option value="material">现代材料</option></select></label>')+
   '<small>筛选到 '+rows.length+' 条事件</small></div>';
  const queue=[...Object.values(w.pending).map(o=>[o.ref,name(o.town),'粮食',num(Object.values(o.lots).reduce((a,b)=>a+b,0)),'已付粮商']),
   ...active.map(o=>[esc(o.ticketI?.ref||o.id),name(o.to),goods(o.goods),num(o.n),num(o.money)+' 币托管'])];
  return (industrial?grid([['已完成生产批次',c['industry.produce']||0,'手动首班单列'],['实付工资',s.wages||0,'币，另付工粮 '+num(s.grainWages||0)+' 份'],
   ['实耗电量',s.energy||0,'工业作业与计算班次'],['设备使用',s.wear||0,'按实际扣减次数统计']]):
   grid([['累计公粮采购',s.grainBought||0,'发货时付款 '+num(s.grainCash||0)+' 币'],['累计公粮入库',s.grainReceived||0,'在途 '+num((s.grainBought||0)-(s.grainReceived||0))+' 份'],
    ['材料托管',active.reduce((a,o)=>a+o.money,0),'币，等待签收放款'],['材料实付',s.materialPaid||0,'币，已退款 '+num(s.refunded||0)+' 币']]))+
   (industrial?section('各品种累计投入与产出',Object.keys(catalog).some(k=>s['input.'+k]||s['output.'+k])?
    table(['品种','单位','工艺投入','实际产出'],Object.keys(catalog).filter(k=>s['input.'+k]||s['output.'+k]).map(k=>[goods(k),catalog[k].unit,num(s['input.'+k]||0),num(s['output.'+k]||0)])):
    empty('尚未观测到开矿、冶炼或工厂投产。建成厂房和掌握技术都不计产出。')):
    section('全世界在途订单',queue.length?table(['单号','买方','商品','在途数量','款项'],queue):empty('没有待签收的公粮或材料。')))+
   (industrial?'':railSummary())+section('明细',toolbar+(rows.length?rows.map(eventRow).join(''):empty('当前筛选范围内还没有记录。')),'从最近 400 条事件中筛选');
 }
 function historyView(w){
  const max=Math.max(1,...w.months.map(m=>m.pop));
  const changes=w.months.map(m=>'<div class="i-col" title="第 '+m.day+' 日　人口 '+m.pop+'　最大聚落 '+m.town+'"><i style="height:'+100*m.pop/max+'%"></i><i style="height:'+100*m.town/max+'%"></i></div>').join('');
  const scales={world:'世界',town:'聚落',nation:'国家',built:'连续建成区',metro:'通勤区'};
  const marks=Object.values(w.scale),stories=Object.values(w.first);
  return section('人口月末对照',changes?'<div class="i-trend">'+changes+'</div><div class="i-between"><small>D'+w.months[0].day+'</small><small>D'+w.months.at(-1).day+'</small></div>':
   empty('每 30 天结算一次。完成第一个月后将显示人口趋势。'),'<span class="i-ok">■ 世界人口</span>　<span class="i-gold">■ 最大聚落</span>')+
   section('规模里程碑',marks.length?table(['范围','实体','门槛','首次','连续天数','最长天数'],marks.map(r=>[scales[r.group],esc(r.id),r.limit,r.first,r.run,r.best])):
   empty('尚未观察到 500、1,000 或 10,000 人的规模里程碑。'), '逐个实体计数，城市合并与分裂仍需复核')+
   section('地区首次产出',stories.length?stories.reverse().map(eventRow).join(''):empty('每个聚落首次产出一种工业品时，会在这里保留原始凭据。'),'永久保留')+
   section('年末快照',w.years.length?table(['日期','人口','累计出生','累计死亡','累计迁入','最大聚落','最大国家'],w.years.slice().reverse().map(r=>[r.day,r.pop,r.births,r.deaths,r.incoming,r.town,r.nation])):empty('还没有完成一个模型年。'));
 }
 function diagnostics(w){
  const x=w.latest;
  return grid([['累计核对次数',w.checks,'包含逐日及逐笔核对'],['发现异常',w.errors,'保留最近 24 条'],['事件总数',w.serial,'可查明细 '+w.events.length+' 条'],['已结算日数',w.days,'世界种子 '+w.seed]])+
   section('人口平衡',x?'<p>期初 '+w.base+' ＋ 出生 '+x.births+' − 死亡 '+x.deaths+' ＋ 外来迁入 '+x.incoming+' ＝ '+x.pop+' 人</p>':empty('等待日结'))+
   section('差额与异常',w.issues.length?w.issues.slice().reverse().map(r=>'<p class="i-warn">D'+r.day+'　'+esc(r.code)+'　'+esc(JSON.stringify(r.detail))+'</p>').join(''):empty('已接入的核对项尚未发现差额。'))+
   section('时间与随机数',table(['随机域','状态','调用次数'],[['原世界',random.state(),random.calls()],...Object.entries(w.streams).map(([k,v])=>[esc(k),v.seed,v.calls])]),'每年 '+civilYearDays169()+' 日 · 第 '+w.lastClosed+' 日已结算')+
   section('资源目录',table(['商品','分类','单位','来源','关联用途'],Object.values(catalog).map(r=>[r.name,r.category,r.unit,esc(r.sources.map(k=>lines16[k]?.[0]||k).join('、')||'—'),esc(r.uses.map(k=>lines16[k]?.[0]||k).join('、')||'—')])));
 }
 function paint(){
  const w=WorldI.state();
  q('.i-top small').textContent='第 '+civilYear169(day)+' 年　'+CIV_SEASONS169[calendarSeason169(day)]+'　·　第 '+day+' 日　·　已暂停';
  q('.i-status').innerHTML=w.errors?'<span class="i-warn">'+w.errors+' 项异常</span>':'<span class="i-ok">●　已核对 '+num(w.checks)+' 次</span>';
  box.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-selected',String(i===page)));
  body.innerHTML=[overview,societyView,w=>events(w,false),w=>events(w,true),historyView,diagnostics][page](w);
  if(q('#iTown'))q('#iTown').value=townId;
  if(q('#iGroup'))q('#iGroup').value=group;
  body.scrollTop=0;
 }
 $('accountsButtonI').onclick=()=>{
  if(restoring||aiBusy||box.open)return;
  resume=running;running=false;render();page=0;group=townId='';paint();box.showModal();
 };
 box.addEventListener('close',()=>{if(resume&&people.length&&!restoring)running=true;resume=false;render();});
 q('#closeI').onclick=()=>box.close();
 q('nav').onclick=e=>{if(e.target.dataset.page!=null){page=+e.target.dataset.page;townId=group='';paint();}};
 body.onchange=e=>{if(e.target.id==='iTown')townId=e.target.value;else if(e.target.id==='iGroup')group=e.target.value;else return;paint();};
 q('#exportI').onclick=()=>{
  const data={protocol:'miniciv.ledger.v1',profile:'I',archiveId,day,calendar:civilYearDays169(),randomState:random.state(),randomCalls:random.calls(),
   ledger:WorldI.state(),catalog,materials:economy.exports16?.active||[],
   loads:transport.loads.filter(j=>j.ordersI).map(j=>({id:j.id,town:j.tribe,amount:j.amount,refs:j.ordersI}))};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='演化账本-I-D'+day+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
 };
})();
