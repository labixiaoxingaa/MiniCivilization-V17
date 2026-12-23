'use strict';
function growthPanel16(a){
 const recent=a.log.filter(r=>Number.isFinite(r.factory)).slice(-30);
 const sum=k=>totalOf(recent,r=>r[k]||0),days=Math.max(1,sum('pop'));
 const split=recent.length?'<h3>产出来源 · 最近 '+recent.length+' 日</h3>'+
 table15(['人均采集','人均农收','人均企业产出','人均现代工业','每百人企业数','成年动员率 %','数字服务销售额'],[[
 sum('gathered')/days,sum('crops')/days,sum('factory')/days,sum('industry')/days,
 100*sum('companies')/days,100*sum('mobilized')/Math.max(1,sum('labor')),sum('digitalSales')]])+
 '<p>前四项为固定权重实物产出，未扣中间投入。数字服务按交易金额另列。</p>':'';
 const years=a.years.filter(y=>y.days===civilYearDays169()&&y.personDays>0);
 if(!years.length)return split;
 const rows=years.map((y,i)=>{
  const previous=years[i-1],natural=y.births-y.deaths;
  const net=previous&&previous.day===y.day-civilYearDays169()?y.pop-previous.pop-natural:null;
  return [y.day,y.tech,y.pop,natural,net,y.output/y.personDays,y.purchasing/y.personDays];
 });
 return split+'<h3>技术与生活水平 · 完整年度</h3>'+table15(['期末日','技术','人口','自然增长','迁移与归属净变动','人均日产出','日收入可购口粮'],rows.slice(-6).reverse());
}

let layer16='none';
const layerNames16={none:'常规地图',power:'电力与储能',net:'通信网络',industry:'工业生产',ore:'矿产储量',cargo:'物流流量',air:'环境污染',tech:'技术普及',economy:'地区经济',cloud:'算力分布',satellite:'卫星覆盖'};
function chooseLayer16(value){
 layer16=value;districtLegend16();
 if($('desk15').open)$('desk15').close();drawMap();
}
function controls16(){
 return '<div class="bar16"><label>世界专题图　<select onchange="chooseLayer16(this.value)">'+Object.entries(layerNames16)
  .map(([k,v])=>'<option value="'+k+'" '+(k===layer16?'selected':'')+'>'+v+'</option>').join('')+'</select></label><small>切换后返回地图 · 第 '+day+' 天</small></div>';
}
function countryView16(t){
 const a=t.modern16;
 if(!a?.log.length)return '<p>首个模拟日结束后开始统计。</p>';
 const period=a.log.slice(-30),sum=k=>totalOf(period,x=>x[k]);
 const rows=tribes.filter(q=>q.modern16?.log.length&&livingMembers(q).length).sort((x,y)=>y.modern16.output-x.modern16.output);
 return '<section class="hero16"><div><small>当地发展阶段</small><strong>'+escapeHTML(eraLabel16(t))+'</strong></div><div>人口 '+fmt15(a.population)+'　·　技术 '+t.knowledge.length+' 项</div></section>'+
  cards15([['近 30 日出生',sum('births')],['近 30 日死亡',sum('deaths')],['自然增长',sum('births')-sum('deaths')],['本地空床',a.freeBeds]])+
  (!a.totals.exports&&!a.totals.imports&&!a.totals.sharing&&!a.totals.grants?'':cards15([['累计出口收入',a.totals.exports||0],['累计进口支出',a.totals.imports||0],['劳动分成',a.totals.sharing||0],['育儿补贴',a.totals.grants||0]]))+
  growthPanel16(a)+'<h3>地区对照 · 按近 30 日人均日产出排序</h3>'+
  table15(['地区','时代','人口','技术','人均日产出','人均劳动收入','可购口粮 / 人日','供电率 %','口粮充足 %'],rows.map(q=>{
   const r=q.modern16;
   return [q.name,eraLabel16(q),r.population,q.knowledge.length,r.output,r.income,r.income/Math.max(.01,quote(q,'food')),100*(q.grid?.deliveryRatio||0),r.foodSecurity*100];
  }))+'<p class="hint16">产出含采集与狩猎，按食物、木材、工具和加工品固定权重折算，含中间品。可购口粮按当前本地报价估算。</p>'+
  line15(a.log,'pop','近一年人口')+line15(a.log,'income','劳动收入')+line15(a.log,'output','实际产出指数')+
  '<h3>时代变迁</h3>'+table15(['日期','阶段','人口','人均日产出','人均收入'],[...a.history].reverse().map(x=>[x.day,stages16[x.era],x.n,x.output,x.income]))+
  '<h3>当地年度记录</h3>'+table15(['期末日','阶段','人口','出生','死亡','产出指数','劳动收入','技术'],[...a.years].reverse().slice(0,20).map(x=>[x.day,stages16[x.era],x.pop,x.births,x.deaths,x.output,x.income,x.tech]));
}
function plantsView16(t){
 const a=t.modern16;if(!a)return '<p>等待地区资料。</p>';
 const r=a.previous||{};
 return cards15([['发电与调入后可供',t.grid?.kwh],['住宅及企业实供',t.grid?.delivered],['工业余电',a.power],['电池蓄能',a.battery]])+
  cards15([['工业储水',a.water],['空气压力',a.air],['工业废料',a.waste],['土壤压力',a.soil]])+
  table15(['水电外新增发电','购电','售电','现场班次','数控增产','机器人增产'],[[a.generated||0,r.importsKwh||0,r.exportsKwh||0,r.shifts||0,r.controlWork||0,r.robotWork||0]])+
  transferTable16(t)+'<h3>生产线 · '+Object.keys(a.sites).length+' 处</h3>'+
  table15(['设施','建筑编号','投用日','最近作业','剩余作业','检修次数'],Object.entries(a.sites).map(([k,s])=>[lines16[k][0],s.id,s.built,s.last,s.uses,s.repairs]))+
  '<h3>资源与材料</h3>'+table15(['品种','库存','矿点剩余','当前缺料','累计产出'],Object.entries(goods16).map(([k,label])=>[label,amount16(t,k),a.deposits[k]?.left,a.missing?.includes(k)?'缺料':'',a.totals[k]||0]))+
  '<h3>当前待办</h3>'+table15(['现场工作','坐标'],a.jobs.map(j=>[j.label,j.x+' · '+j.y]));
}
function digitalView16(t){
 const a=t.modern16;if(!a)return '<p>等待地区资料。</p>';
 const n=a.network,r=a.previous||{};
 return '<h3>本地网 · '+(n.online?'在线':'离线')+'</h3>'+
  cards15([['当日传输',n.traffic||0],['带宽上限',n.capacity||0],['累计查询',a.totals.queries||0],['城际交换',a.totals.transfers||0]])+
  cards15([['可用算力',a.compute],['累计计算任务',a.totals.compute||0],['模型训练进度',a.model],['预测任务',a.totals.predictions||0]])+
  table15(['运营企业','远程设计','网购订单','数字服务收入','今日查询'],[[business(n.operator)?.name||'公共运营',a.totals.remote||0,a.totals.onlineOrders||0,a.totals.digitalSales||0,r.queries||0]])+
  line15(a.log,'compute','计算任务')+
  '<h3>在轨卫星</h3>'+table15(['用途','入轨日','预计退役','地面站'],a.orbits.map(s=>[s.kind,s.start,s.until,a.orbitUntil>=day?'在线':'待值班']))+
  '<h3>现代技术</h3>'+table15(['研究方向','状态','进度','应用'],research16.map(([k,name,cost,needs,effect])=>[name,t.knowledge.includes(k)?'已掌握':needs.every(i=>t.knowledge.includes(i))?'可研究':'等待前置',fmt15(t.research?.[k]||0)+' / '+cost,effect]));
}
function timeline16(t){
 return '<h3>发展纪事</h3>'+table15(['日期','事项','详情'],(t.modern16?.events||[]).slice(0,20).map(x=>[x.day,x.title,x.detail]));
}
function drawModern16(ctx){
 if(layer16==='none'&&mapLayer!=='economy')return;
 const phase=movementPhase();
 ctx.save();
 ctx.font='bold 10px "Microsoft YaHei"';ctx.textAlign='center';
 function caption(x,y,text,color){
  const w=ctx.measureText(text).width+9;
  ctx.fillStyle='#10242be6';ctx.fillRect(x-w/2,y-11,w,15);
  ctx.fillStyle=color;ctx.fillText(text,x,y);
 }
 function path(points,color){
  ctx.beginPath();ctx.setLineDash([6,4]);ctx.lineDashOffset=-phase*10;
  for(const key of points){
   const c=cells[key];if(c)ctx.lineTo(c.x*20+10,c.y*20+10);
  }
  ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([]);
 }
 if(layer16==='cargo')for(const o of economy.exports16?.active||[]){
  path(o.path,'#dca65b');
  const point=cargoPosition15(o,phase);
  if(point)caption(point.x*20+10,point.y*20,goods16[o.goods]+' × '+o.n,'#ffd496');
 }
 for(const t of tribes){
  const a=t.modern16;if(!a?.population)continue;
  const x=t.x*20+10,y=t.y*20+10;
  if(layer16==='ore'){
   for(const [k,d] of Object.entries(a.deposits)){
    const c=cells[d.key];if(c)caption(c.x*20+10,c.y*20,goods16[k]+' '+d.left,'#ffd399');
   }
  }
  if(layer16==='net'){
   for(const link of [...Object.values(a.network.links),...Object.values(a.network.marine||{})])path(link.path,link.last===day?'#82efdd':'#989da8');
   for(const port of Object.values(economy.internet148?.towns?.[t.id]?.ports||{}))path(port.path||[],'#7eb6f0');
  }
  if(layer16==='power'&&a.powerRoute)path(a.powerRoute,'#ffdb78');
  if(layer16==='air'){
   const radius=24+a.air*1.8;
   const g=ctx.createRadialGradient(x,y,0,x,y,radius);
   g.addColorStop(0,'rgba(211,87,46,'+Math.min(.85,a.air/55)+')');g.addColorStop(1,'rgba(211,87,46,0)');
   ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  if(layer16==='industry'||layer16==='none'){
   const count={};
   for(const [k,s] of Object.entries(a.sites)){
    const offset=count[s.id]||0;count[s.id]=offset+1;
    if(layer16==='none'&&s.last!==day)continue;
    caption(s.x*20+10,s.y*20-14*offset,lines16[k][0]+(s.uses?'':' · 停机'),s.uses?'#9ce2cf':'#ff9479');
   }
  }
  if(layer16==='satellite')for(const [i,s] of a.orbits.entries()){
   const angle=(day+phase-s.start)*.22+i*1.4;
   ctx.beginPath();ctx.ellipse(x,y,115+i*6,58,0,0,Math.PI*2);ctx.strokeStyle='#d2e6ff99';ctx.stroke();
   caption(x+Math.cos(angle)*(115+i*6),y+Math.sin(angle)*58,s.kind+'卫星','#aed8ff');
  }
  const info={power:'实供 '+fmt15(t.grid?.delivered||0),net:a.network.online?'带宽 '+a.network.traffic+'/'+a.network.capacity:'离线',
   tech:eraLabel16(t)+' · '+t.knowledge.length+' 项',economy:'人均产出 '+fmt15(a.output),cloud:'算力 '+a.compute,
   cargo:'货运 '+fmt15(economy.industry15?.regions?.[t.id]?.freight||0),air:'污染 '+fmt15(a.air)};
  if(info[layer16])caption(x,y+36,info[layer16],'#fff3c8');
 }
 ctx.restore();
}
