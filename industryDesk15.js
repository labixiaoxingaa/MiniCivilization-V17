'use strict';

const desk15={town:null,tab:0,resume:false,last:-1};
const labels15=['时代与国民经济','能源与工业','互联网与算力','生产合同','企业与银行','农业与科研','城乡收支','人口与运行','设施目录','运营与环境'];
function fmt15(n){
 return Number.isFinite(n)?n.toLocaleString('zh-CN',{maximumFractionDigits:2}):'—';
}
function cards15(rows){
 return '<div class="metrics15">'+rows.map(([label,value])=>'<article>'+label+'<strong>'+fmt15(value)+'</strong></article>').join('')+'</div>';
}
function table15(head,rows,empty='尚无记录'){
 return '<div class="grid15"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+escapeHTML(typeof x==='number'?fmt15(x):String(x??'—'))+'</td>').join('')+'</tr>').join('')+
  '</tbody></table>'+(rows.length?'':'<p>'+empty+'</p>')+'</div>';
}
function line15(rows,key,title){
 const a=rows.map(r=>r[key]||0);
 if(a.length<2)return '';
 const min=Math.min(...a),max=Math.max(...a);
 const pts=a.map((n,i)=>[i*700/(a.length-1),62-(n-min)*54/(max-min||1)].join(',')).join(' ');
 return '<section class="plot15"><b>'+title+'</b>　 第 '+rows[0].day+' – '+rows.at(-1).day+' 天　 ·　'+fmt15(min)+' 至 '+fmt15(max)+
  '<svg viewBox="0 0 700 70" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" points="'+pts+'"/></svg></section>';
}
function ordersView15(t,r){
 const o=industry15().orders[t.id],v=Object.values(transport.civilFreight?.vehicles||{}).filter(x=>x.town===t.id);
 const step=o?.cargo?1:o?2+o.shifts:0;
 let html=cards15([['累计交车',r.trucks],['签收金属',r.imports],['合同车实运量',r.freight],['运营费',r.fees]]);
 if(o){
  const c=o.cargo;
  html+='<h3>#'+o.id+'　'+escapeHTML(business(o.firm)?.name||'工坊已停业')+'　→　'+escapeHTML(t.name)+' 公共车队</h3>';
  html+='<div class="steps15">'+['签约','原料运输','第一班','第二班','验收'].map((x,i)=>'<span class="'+(i<step?'done':i===step?'active':'')+'">'+x+'</span>').join('')+'</div>';
  if(c){
   const percent=100*(c.voyage?.leg||0)/Math.max(1,c.path.length-1);
   html+='<p>发货地　'+escapeHTML(provinceAdministrationTown25(c.seller)?.name||'未知')+'　·　金属货款 '+fmt15(c.money)+'　·　已走 '+fmt15(percent)+'%</p><progress max="100" value="'+percent+'"></progress>';
  }
  html+=table15(['签订日','预付款','贷款本金（初始）','木材','金属','待付班薪','实际成本'],[[o.day,o.money,o.loan,o.wood,o.metal,o.wages.money,o.spent]]);
 }else html+='<p>'+escapeHTML(r.reason||(civilFreightTech(t)?'等待下一轮货运评估':'尚未掌握机械技术'))+'</p>';
 const wood=Object.values(industry15().timber||{}).filter(x=>x.town===t.id);
 if(wood.length)html+='<h3>木材运输</h3>'+table15(['合同','买方','卖方','数量','托管款','已走格数'],wood.map(x=>[x.id,business(x.firm)?.name,business(x.seller)?.name,x.units,x.money,x.voyage?.leg||0]));
 return html+'<h3>车队与实运</h3>'+table15(['车辆','来源','投用状态','签收批次','实运量','服务费'],v.map(x=>[x.id,x.contract15?'合同 #'+x.contract15:'原有装配',
  ({idle:'待命',parked:'驻车',booked:'已调度',hauling:'运输中',returning:'返程'})[x.state]||x.state,x.trips15,x.units15,x.fees15]));
}
function companiesView15(t,r,b){
 const bank=bankSheet();
 return cards15([['全域银行现金',economy.bank.money],['存款负债',bank.deposits],['贷款本金',bank.principal],['银行净资产',bank.equity]])+
  line15(b.history,'equity','银行净资产')+
  '<details><summary>近 30 日银行净资产变动</summary>'+table15(['日期','已收利息','本金核销','净资产变化','其他变化'],[...(b.bankLog||[])].reverse().map(x=>[x.day,x.interest,x.losses,x.movement,x.other]))+'</details>'+
  cards15([['可动用流动性',bank.liquid],['累计核销',economy.bank.loss],['已收利息',economy.bank.fees],['合同累计贷款',b.loans]])+
  '<h3>本地企业 · 当日</h3>'+table15(['企业','现金','成品','销售','成本','损益','贷款余额','设备余次'],
   economy.firms.filter(f=>f.tribe===t.id).map(f=>[f.name,f.money,f.stock,f.sales,f.cost,(f.sales||0)-(f.cost||0),f.loan?.left||0,f.equipment15?.uses]));
}
function scienceView15(t,r){
 const a=civilScienceStatus159(t);
 return cards15([['农机备件采购',r.parts],['累计安装',r.installs],['累计维修',r.repairs],['动力作业',r.runs]])+
  cards15([['增作班次',r.extra],['有薪研究班次',r.research],['企业科研支出',r.privatePay],['已掌握技术',t.knowledge.length]])+
  recoveryPanel162(t)+'<h3>书院与实验</h3><p>'+escapeHTML(a.reason||'等待现场记录')+'</p>'+
  line15(r.log,'research','累计有薪班次')+
  table15(['农户院落','安装日','余电','剩余作业','累计作业'],Object.values(lifeBook().houses).filter(h=>h.land?.farmRig22?.town===t.id).map(h=>{
   const x=h.land.farmRig22;return [h.id,x.installed,x.charge,x.uses,x.runs];
  }));
}
function regionView15(t,r,b){
 const rows=tribes.filter(q=>b.regions[q.id]?.log.length).map(q=>{
  const u=b.regions[q.id],log=u.log,s=log.at(-1);
  return [q.name,provinceAdministrationTown25(politicalSovereign25(q))?.name,s.n,s.firms,
   ...['food','wood','tools'].map(k=>totalOf(log,x=>x[k])),s.grain,u.imports,u.exports,u.grants];
 });
 return domesticPanel164(t)+'<h3>区域分工 · 企业产量取最近 30 日，进出口与补助取累计值</h3>'+
  table15(['地区','政权','人口','企业','食物','木材','工具','公粮','进口金属','出口金属','补助'],rows)+
  line15(r.log,'treasury','本地国库')+
  table15(['日期','期初','个税','企业税','救助','采购','工资','专项净额','其他净额','期末'],[...(t.fiscal161?.rows||[])].reverse().map(x=>[x.day,x.opening,x.personal,x.corporate,x.aid,x.material,x.wages,totalOf(Object.values(x.flows||{}),v=>v),x.other,x.closing]));
}
function populationView15(r,b){
 const x=b.latest,y=b.baseline;
 if(!x)return '<p>首日结算后生成记录</p>';
 const groups=[['本地',r.people],['全域有归属',b.residents],['全域无归属',b.outside]].filter(a=>a[1]);
 return cards15([['全域人口',x.n],['基期后出生',x.births-y.births],['基期后死亡',x.deaths-y.deaths],['净迁入推算',x.net-y.net]])+
  line15(b.history,'n','全域人口')+
  '<details><summary>年度人口收支 · 每 '+civilYearDays169()+' 天</summary>'+table15(['期末日','记录天数','人口','出生','死亡','净迁入推算'],[...(b.annual||[])].reverse().map(d=>[d.day,d.days,d.n,d.births,d.deaths,d.migration]))+'</details>'+
  cards15([['本地在册雇员',r.jobs?.positions],['外地就业',r.jobs?.outbound],['家庭贷款本金',r.jobs?.debt],['个人净金融资产中位数',r.jobs?.wealth.median]])+
  '<h3>人口快照 · 本地每 5 日，全域每 30 日</h3>'+
  table15(['范围','人数','未成年','长者','受雇或经营','求职','饥饿','无住所'],groups.map(([name,g])=>[name,g.n,g.young,g.senior,g.employed,g.seeking,g.hungry,g.homeless]))+
  table15(['范围','现金 P10','中位数','P90','存款总额','当日劳动收入'],groups.map(([name,g])=>[name,g.cash.p10,g.cash.median,g.cash.p90,g.savings.total,g.wages.total]))+
  '<h3>全域死因与公共交通</h3>'+table15(['死因','累计人数'],Object.entries(b.deaths))+
  cards15([['累计上车',x.boarded],['完成乘行',x.completed],['帧间隔中位数 ms',distribution15([...runtime15.frames]).median],['日结算 P90 ms',distribution15([...runtime15.days]).p90]]);
}
function openIndustry15(){
 const el=$('desk15');
 desk15.resume=running;running=false;
 const options=tribes.filter(t=>livingMembers(t).length||economy.industry15?.regions[t.id]);
 if(!options.some(t=>t.id===desk15.town))desk15.town=options[0]?.id;
 $('town15').replaceChildren(...options.map(t=>new Option(t.name,t.id,false,t.id===desk15.town)));
 paintIndustry15();el.showModal();
}
function paintIndustry15(){
 const b=industry15(),t=provinceAdministrationTown25(desk15.town);
 $('tabs15').innerHTML=labels15.map((label,i)=>'<button aria-pressed="'+(i===desk15.tab)+'" onclick="desk15.tab='+i+';paintIndustry15()">'+label+'</button>').join('');
 const body=$('report15');
 if(!t){body.innerHTML='<p>等待第一个聚落形成</p>';return;}
 const view=[countryView16,plantsView16,digitalView16,ordersView15,companiesView15,scienceView15,regionView15,populationView15,estatePanel16,servicePanel16][desk15.tab];
 const r=region15(t);
 body.innerHTML=controls16()+view(t,r,b)+timeline16(t)+'<h3>当地产业纪事</h3>'+
  table15(['日','事项','详情','合同'],b.events.filter(x=>x.town===t.id).slice(0,18).map(x=>[x.day,x.action,x.reason,x.id]));
 body.scrollTop=0;
}
function closeIndustry15(){
 running=desk15.resume;render();
}
function drawIndustry15(ctx){
 const b=economy.industry15;
 if(!b||!['activity','economy','traffic'].includes(mapLayer))return;
 ctx.save();
 const phase=movementPhase();
 for(const shipment of Object.values(b.timber||{})){
  const point=cargoPosition15(shipment,phase);
  if(!point)continue;
  ctx.fillStyle='#643c25';ctx.fillRect(point.x*20+1,point.y*20+6,18,8);
  ctx.fillStyle='#e5b375';ctx.fillRect(point.x*20+2,point.y*20+7,16,2);
 }
 for(const o of Object.values(b.orders)){
  const cargo=o.cargo;
  if(cargo){
   const path=cargo.path;
   ctx.save();ctx.beginPath();ctx.strokeStyle='#ffd47d';ctx.lineWidth=1.8;ctx.setLineDash([5,4]);
   for(const k of path){
    const c=cells[k];if(c)ctx.lineTo(c.x*20+10,c.y*20+10);
   }
   ctx.stroke();ctx.restore();
   const point=cargoPosition15(cargo,phase);
   if(!point)continue;
   ctx.save();ctx.translate(point.x*20+10,point.y*20+10);
   ctx.fillStyle='#3a2a21';ctx.fillRect(-7,-6,14,12);
   ctx.fillStyle='#e6a655';ctx.fillRect(-6,-5,12,10);
   ctx.fillStyle='#ffe9b5';ctx.fillRect(-6,-4,12,2);ctx.fillRect(-1,-5,2,10);ctx.restore();
  }
  const yard=cells[o.yard];if(!yard)continue;
  ctx.save();ctx.translate(yard.x*20+10,yard.y*20-5);
  ctx.fillStyle='#182e37';ctx.fillRect(-14,-6,28,11);
  ctx.fillStyle=cargo?'#f2be64':'#70d2ba';ctx.fillRect(-12,1,24*(o.shifts+o.metal)/3,2);
  ctx.font='bold 7px sans-serif';ctx.fillText(cargo?'候料':'装配 '+o.shifts,-11,0);ctx.restore();
 }
 for(const id of b.activeFarms||[]){
  const site=buildings.find(x=>x.id===id);if(!site)continue;
  ctx.save();ctx.translate(site.x*20+phase*15,site.y*20+6);
  ctx.fillStyle='#275141';ctx.fillRect(0,0,14,6);ctx.fillStyle='#f5c76b';ctx.fillRect(2,-5,6,6);
  for(const x of [3,12]){
   ctx.beginPath();ctx.arc(x,6,3,0,Math.PI*2);ctx.fillStyle='#1c252a';ctx.fill();
  }
  ctx.restore();
 }
 ctx.restore();
}
