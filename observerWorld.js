'use strict';

// The event drawer is a read-only, bounded trace, not a world rollback or inferred causal proof.
function causalBook(){return economy.causality??={next:1,events:[],days:[]};}
function worldTrace(kind,e={}){
 if(!economy||typeof day!=='number')return null;
 const b=causalBook(),id=b.next++;
 const delta=Object.fromEntries(Object.entries(e.delta||{}).filter(([,v])=>typeof v==='number'&&Number.isFinite(v)));
 const links=Object.fromEntries(Object.entries(e.links||{}).filter(([,v])=>Number.isFinite(v)||typeof v==='string'));
 const normalize=(v,max)=>String(v??'').slice(0,max);
 b.events.push({id,day,kind:normalize(kind,32),subject:normalize(e.subject,120),action:normalize(e.action,200),reason:normalize(e.reason,500),delta,links});
 if(b.events.length>1800)b.events.splice(0,b.events.length-1800);
 return id;
}
function compactCounts(o){return Object.fromEntries(Object.entries(o).filter(([,v])=>Number.isFinite(v)));}
function recordObservationDay(){
 const o=causalBook(),v=lifeBook(),h=Object.values(v.houses),econ=typeof ecologyMetrics==='function'?ecologyMetrics():{},gov=governanceMetrics();
 const peopleInTransit=typeof lineageInTransit==='function'?people.filter(lineageInTransit).length:0;
 const firm=totalOf(economy.firms.filter(f=>f.sector==='food'),f=>f.stock);
 const publicFood=totalOf(tribes,t=>(t.stock?.food||0)+(t.commons?.grain||0));
 const inTransit=totalOf(v.orders.filter(o=>o.key==='food'),o=>o.n)+totalOf(transport.loads.filter(o=>o.resource==='food'),o=>o.amount);
 const closed=v.orders.filter(o=>o.blocked).length+transport.loads.filter(o=>o.blocked).length;
 o.days.push({day,wood12:materialBalance12(),travel12:{delay:transport.slots12?.delay||0,denied:transport.slots12?.denied||0},origins11:{...roots11().today,casesActive:roots11().cases,moisture:roots11().moist},year:v.year,pop:people.length,households:householdGroups().size,foodHouse:totalOf(h,x=>x.store)+totalOf(people,p=>p.food),foodFirm:firm,foodPublic:publicFood,
  foodTransit:inTransit,blocked:closed,scarce:people.filter(p=>p.hunger>0).length,missing:v.missed,starved:v.starved,seeds:totalOf(h,x=>x.seed),sown:v.seed,
  born:births,died:deaths,travel:peopleInTransit,govOpen:gov.open,govDone:gov.done,eco:compactCounts(econ),water:compactCounts(commonsWaterMetrics()),leases:tenancySummary(),use:techStorageMetrics(),traffic:compactCounts(trafficCapacityStatus()),streetWorks:roadWorksSummary(),access:compactCounts(commuteDemandSummary()),urbanLand:compactCounts(urbanLandSummary()),service:compactCounts(urbanServiceSummary()),culture:compactCounts(culturalLegacyMetrics()),industry9:compactCounts(economy.urbanEconomy9||{}),cityPlanning9:compactCounts(economy.cityPlanning9||{}),transit10:compactCounts(v10TransitSummary()),utility10:compactCounts(v10UtilitySummary())});
 if(o.days.length>240)o.days.splice(0,o.days.length-240);
}
let journalKind='',journalRef='',journalDay=null;
function journalStep(n){
 const list=(economy.causality?.days||[]).map(x=>x.day),at=journalDay==null?list.length-1:list.indexOf(journalDay);
 if(!list.length)return;
 journalDay=list[Math.max(0,Math.min(list.length-1,at+n))];paintLife();
}
function journalFilter(type,value){
 if(type==='kind')journalKind=value;
 if(type==='ref')journalRef=String(value).trim();
 if(type==='day')journalDay=value===''?null:Math.max(1,Number(value)||1);
 paintLife();
}
function traceTrail(event){
 const keys=Object.entries(event.links);
 return keys.map(([name,v])=>{
  const key=name+':'+v;
  return '<button data-causal-ref="'+escapeHTML(key)+'" onclick="journalFilter(\'ref\',this.dataset.causalRef)">'+escapeHTML(({house:'院落',person:'居民',town:'聚落',proposal:'提案',order:'运单',family:'家户',edge:'路段',site:'设施'})[name]||name)+' #'+escapeHTML(String(v))+'</button>';
 }).join('');
}
function traceData(){
 const h=economy.causality||{events:[],days:[]},byKind=[...new Set(h.events.map(x=>x.kind))].sort();
 const subset=h.events.filter(x=>(!journalKind||x.kind===journalKind)&&
   (journalDay==null||journalDay===x.day)&&(!journalRef||Object.entries(x.links).some(([k,v])=>k+':'+v===journalRef)||x.subject.includes(journalRef)));
 const date=journalDay==null?h.days.at(-1):h.days.find(x=>x.day===journalDay);
 return {h,subset,date,byKind};
}
function journalExport(){
 const b=causalBook(),data={version:'civ-v7-internal',day,seed:String($('seed').value),days:b.days,events:b.events};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='微型文明-观察-'+day+'天.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
let journalUrbanMode='land';
function journalUrbanTab(key){
 if(!['land','service','culture'].includes(key))return;
 journalUrbanMode=key;paintLife();
}
function urbanObserverView(row){
 const live=journalDay==null,land=live?urbanLandSummary():row?.urbanLand||{},
  service=live?urbanServiceSummary():row?.service||{},culture=live?culturalLegacyMetrics():row?.culture||{};
 const num=v=>Number.isFinite(v)?v:0,one=v=>num(v).toFixed(1),tabs={land:'住房与工坊',service:'医馆经营',culture:'技艺传承'};
 let details='';
 if(journalUrbanMode==='land'){
  const plans=live?Object.values(economy.civicProjects?.open||{}).filter(j=>j.land):[];
  const open=plans.map(j=>'<li><b>'+escapeHTML(govLabel(j.kind))+'</b> · 地块 '+j.land.x+','+j.land.y+' · '+
   ({debate:'待票决',funding:j.waited?'公库预算不足':'通过，待拨付',work:'已付工 '+j.used+'/'+j.labor+' 班'})[j.phase]+
   '<p>'+escapeHTML(j.why)+'</p><button onclick="lookAtSite('+j.land.x+','+j.land.y+',12)">定位候选地块</button></li>').join('');
  const finished=(land.projects||[]).map(j=>'<li><button class="link" onclick="lookAtSite('+j.x+','+j.y+',12)">'+(j.type==='house'?'住房':'实用工坊')+' #'+j.site+'</button> 第 '+j.day+' 天：'+
   j.labor+' 现场班次 · 公库支出 '+j.paid+' 币和 '+j.wood+' 木；平均可达代价 '+one(j.steps)+'；用地原粮食产能 '+one(j.foodPotential)+
   (j.comparison?'（备选 '+j.comparison.x+','+j.comparison.y+'）':'')+'</li>').join('');
  details='<div class="lf-stats">'+[
   lifeCard('住房压力',num(land.homeless)+' 人未入住房籍',num(land.pending)+' 个家庭正在安置'),
   lifeCard('建成',num(land.homes)+' 住房 · '+num(land.shops)+' 工坊','不从时代或人数直接变出栋数'),
   lifeCard('房屋使用',num(land.settled)+' 人实际入住','已付使用费 '+one(land.rent)+' 币，进入公库'),
   lifeCard('最近派位受阻',num(land.noBed)+' 人无合适床位 · '+num(land.unaffordable)+' 人付不起','无可达路径 '+num(land.noPath)+' 人 · 尚须交割 '+num(land.goodsPending)+' 人；各聚落最近一次安置尝试'),
  ].join('')+'</div>'+((open||finished)?'<ul>'+open+finished+'</ul>':'<p>没有本页可显示的现场工程或在议地块。新住房须等真实需求、议事、预算和到场工日。</p>');
 }else if(journalUrbanMode==='service'){
  const rows=live?urbanServiceRows():[];
  details='<div class="lf-stats">'+[
   lifeCard('现场排队',num(service.intake)+' 等评估',num(service.due)+' 已到诊治日期 · '+num(service.scheduled)+' 预约未到期'),
   lifeCard('当日服务量',num(service.assessmentUsed)+' / '+num(service.assessmentSlots)+' 评估位',num(service.careUsed)+' / '+num(service.careSlots)+' 诊治位'),
   lifeCard('累计诊治',num(service.treated)+' 次','实际值班支出 '+one(service.staffPay)+' 币；不等同现实医疗'),
   lifeCard('运行材料',one(service.operatingWood)+' 份作业木料',one(service.supplyTravelling)+' 在途 · 累计已使用 '+one(service.supplyUsed)),
  ].join('')+'</div>'+
  (rows.length?'<table><caption>各医馆实际积压与限制</caption><thead><tr><th>馆</th><th>待评估 / 到期 / 预约</th><th>木料 / 在途</th><th>最近原因</th></tr></thead><tbody>'+
   rows.map(x=>'<tr><td>#'+x.id+'</td><td>'+x.intake+' / '+x.due+' / '+x.scheduled+'</td><td>'+one(x.supply)+' / '+one(x.inTransit)+'</td><td>'+escapeHTML(x.last?.why||x.bottleneck||'无特殊限制记录')+'</td></tr>').join('')+
   '</tbody></table>':'<p>尚无可列出的医馆排程；不会假定地图上的每个诊室都在营业。</p>');
 }else{
  details='<div class="lf-stats">'+[
   lifeCard('干燥留种',one(culture.protected)+' 份实际受保护','只是原本库存的子集，不产新种子'),
   lifeCard('知识流动',num(culture.mentored)+' 次师徒传习','跨聚落实地课 '+num(culture.exchanges)+' 次'),
   lifeCard('传承变化',num(culture.traditions)+' 项地方成俗','中断 '+num(culture.losses)+' 次 · 恢复 '+num(culture.revivals)+' 次'),
  ].join('')+'</div><p>技艺留在真正在场学习的人身上，可能传给后来者，也可能中断；留种对下一季有实际影响。</p>';
 }
 return '<section data-urban-observer><h3>居民怎样经营城市</h3><p>'+(live?'当前结算。旧房用途不强制重置。':'观察存档的按日汇总，未回滚世界。')+
  '</p><nav class="lf-buttons" aria-label="城市运行类别">'+Object.entries(tabs).map(([key,label])=>'<button data-urban-tab="'+key+'" aria-pressed="'+(journalUrbanMode===key)+'" onclick="journalUrbanTab(this.dataset.urbanTab)">'+label+'</button>').join('')+
  '</nav><div data-urban-view="'+journalUrbanMode+'">'+details+'</div></section>';
}


function journalView(){
 const {h,subset,date,byKind}=traceData(),latest=h.days.at(-1);
 const ec=typeof ecologyMetrics==='function'?ecologyMetrics():{};
 const fi=typeof lineageSummary==='function'?lineageSummary():{};
 const amt=n=>Number.isFinite(n)?n.toFixed(1):'—';
 const renderMetrics=(row)=>row?
  '<div class="lf-stats">'+[
   lifeCard('人口',row.pop+' 人','家户 '+row.households+' · 迁徙在途 '+row.travel),
   lifeCard('各户粮',amt(row.foodHouse)+' 份','企业持有 '+amt(row.foodFirm)+' · 公库 '+amt(row.foodPublic)),
   lifeCard('粮食在途',amt(row.foodTransit)+' 份','所有货物中断 '+row.blocked+' 单'),
   lifeCard('当前缺餐',row.scarce+' 人','年内缺餐 '+row.missing+' 人日 · 播种 '+row.sown+' 份'),
   lifeCard('种粮',amt(row.seeds)+' 份','跨季留种 · 非总库存'),
   lifeCard('政府工程',row.govOpen+' 在议或施工','累计完结 '+row.govDone+' 项'),
   ...(row.traffic?[lifeCard('路网通行',row.traffic.traversals+' 次过段','完成结算时排队 '+row.traffic.queued+' 辆 · 已扩容 '+(row.streetWorks?.built||0)+' 段')]:[]),
   ...(row.access?[lifeCard('通勤与医馆',row.access.paidShifts+' 个领薪班次','赴工受阻 '+row.access.walkBlocked+' · 实到诊治 '+row.access.clinicTreated+' 人')]:[])
  ].join('')+'</div>':'<p>该日没有保留的结算摘要。</p>';
 const ecosystemRow=journalDay==null?ec:date?.eco||{};
 const eMetrics=Object.entries(ecosystemRow).filter(([k,v])=>Number.isFinite(v)).slice(0,10);
 const fMetrics=journalDay==null?Object.entries(fi).filter(([k,v])=>Number.isFinite(v)).slice(0,10):[];
 const names={day:'记录日',rain:'降雨',plots:'历史田块',soil:'平均地力比例',canals:'水渠',deficient:'今日缺水田块',upstream:'源头来水',outflow:'出境流量',withdrawn:'灌溉取水',dryDays:'累计缺水日',families:'活跃家户',generation:'最深在世世代',travelers:'迁徙在途人数',journeys:'在途家户',moved:'跨村落户人数',returned:'返乡人数',external:'世界外进入人数',mentored:'师徒练习次数',assetTransfers:'遗产结算次数'};
 const metricsLabel=([k,v])=>escapeHTML(names[k]||k)+' '+(k==='soil'?(100*v).toFixed(1)+'%':k==='rain'?v.toFixed(3):amt(v));
 const reaches=journalDay==null&&ec.rows?.length?'<table><caption>今日分河段水量（模拟单位）</caption><thead><tr><th>河 / 段</th><th>来水</th><th>取用</th><th>下泄</th></tr></thead><tbody>'+ec.rows.map(r=>'<tr><td>'+r.river+' / '+r.reach+'</td><td>'+r.inflow.toFixed(2)+'</td><td>'+r.used.toFixed(2)+'</td><td>'+r.outflow.toFixed(2)+'</td></tr>').join('')+'</tbody></table>':'';
 const water=journalDay==null?commonsWaterMetrics():date?.water||{},leases=journalDay==null?tenancySummary():date?.leases||{},use=journalDay==null?techStorageMetrics():date?.use||{};
 const plural=(n)=>Number.isFinite(n)?n:0;
 const institutions='<div class="lf-stats">'+[
  lifeCard('水权协议',plural(water.active)+' 生效 · '+plural(water.pending)+' 待议','累计实收 '+amt(water.delivered||0)+' 水 · 结款 '+amt(water.paid||0)+' 币'),
  lifeCard('田租合同',plural(leases.leases)+' 有效 · '+plural(leases.leaseDeclines)+' 次未成','累计粮租 '+amt(leases.leaseRent||0)+' · 歉收欠额 '+amt(leases.leaseShortfall||0)),
  lifeCard('粮仓技术',plural(use.known)+' 知道 · '+plural(use.adopted)+' 建成','目前入架 '+amt(use.protected||0)+' 粮 · 累计仓损 '+amt(use.loss||0))
 ].join('')+'</div>';
 const treaties=water.rows?.length?'<table><caption>当前有期限的水权协议</caption><thead><tr><th>上下游</th><th>状态/到期</th><th>实交 / 已付</th></tr></thead><tbody>'+
 water.rows.map(q=>'<tr><td>'+escapeHTML(q.upstream)+' → '+escapeHTML(q.downstream)+'</td><td>'+(q.status==='signed'?'生效 · 第 '+q.expires+' 天到期':'下游已提 · 待上游表决')+'</td><td>'+amt(q.delivered)+' / '+amt(q.paid)+'</td></tr>').join('')+'</tbody></table>':'';
 const events=subset.slice(-65).reverse().map(e=>'<article class="lf-event"><small>第 '+e.day+' 天 · '+escapeHTML(e.kind)+' · #'+e.id+'</small><b>'+escapeHTML(e.subject?e.subject+' · '+e.action:e.action)+'</b><p>'+escapeHTML(e.reason)+'</p>'+
  '<small>'+Object.entries(e.delta).map(([k,v])=>escapeHTML(({money:'钱',wood:'木',food:'粮',labor:'工日',draw:'用种',receivedFood:'实收粮',yes:'赞成票权',all:'总票权'})[k]||k)+' '+amt(v)).join(' · ')+'</small><div class="lf-buttons">'+traceTrail(e)+'</div></article>').join('');
 return '<section><h3>自治观察台</h3><p>按粮食库存、运输、家庭和工程追踪因果。回看只读历史记录，不改当前世界。</p>'+
  '<div class="lf-buttons"><button onclick="journalStep(-1)">回看前一天</button><button onclick="journalStep(1)">后一天</button><button onclick="journalFilter(\'day\',\'\')">实时</button><label>发生日 <input aria-label="发生日" type="number" min="1" max="'+(latest?.day||day)+'" value="'+(journalDay??'')+'" onchange="journalFilter(\'day\',this.value)"></label>'+
  '<label>类别 <select onchange="journalFilter(\'kind\',this.value)"><option value="">全部</option>'+byKind.map(k=>'<option '+(k===journalKind?'selected ':'')+'>'+escapeHTML(k)+'</option>').join('')+'</select></label>'+
  (journalRef?'<button onclick="journalFilter(\'ref\',\'\')">取消跟踪 '+escapeHTML(journalRef)+'</button>':'')+
  '<button onclick="journalExport()">导出观察 JSON</button></div>'+
  renderMetrics(date)+urbanObserverView(date)+institutions+treaties+(eMetrics.length||fMetrics.length?'<p><b>水土 / 家户</b> '+eMetrics.concat(fMetrics).map(metricsLabel).join(' · ')+'</p>':'')+reaches+
  '<p>已保留 '+h.days.length+' 个模拟日、'+h.events.length+' 条记录。本页显示最新匹配的 65 条。</p>'+
  events+'</section>';
}
