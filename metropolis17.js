'use strict';
// Daily flows only. A technology unlock never counts as production or a completed service.
function metroClose17(t,a,m,row,groups){
 const stats=a.stats,homes=economy.utilities10?.houses||{},pupils=economy.education145?.pupils||{};
 const q=a.metro17??={rows:[],years:[]};
 if(q.rows.at(-1)?.day===day)return;
 let water=0,power=0,educated=0,children=0,worked=0,blocked=0,housed=0;
 for(const p of m){
  const h=homes[p.home];
  if(p.home&&groups.has(p.home))housed++;
  if(h?.need>0)water+=clamp(h.water/h.need,0,1);
  if(h?.powerNeed>0)power+=clamp(h.power/h.powerNeed,0,1);
  if(p.age<30)children++;
  else if(pupils[p.id]?.credential&&pupils[p.id].credential!=='none')educated++;
  if(p.commute?.day===day){
   if(p.commute.status==='working')worked++;
   if(p.commute.status==='blocked')blocked++;
  }
 }
 const va=economy.life148?.current?.find(r=>r.id===t.id)?.trackedRealValueAdded||0;
 const tickets=stats.tickets17||0,rides=stats.rides17||0,lessons=stats.lessons17||0;
 // Fixed game prices for raw output, net processing services and actual journeys.
 // Final market services are deflated. Do not include transfers, resale or payroll twice.
 const primary=row.gathered+row.crops,industry=va+row.industry;
 const services=(tickets+row.digitalSales)*100/Math.max(1,economy.cpi)+rides*.5+lessons*.75;
 const flow={day,pop:m.length,primary,industry,services,gdp:primary+industry+services,
  tax:row.tax,water,power,housed,educated,children,worked,blocked,rides,lessons,guests:stats.guests17||0,
  hungry:m.filter(p=>p.hunger>0).length};
 q.rows.push(flow);
 if(q.rows.length>civilYearDays169())q.rows.shift();
 const period=q.rows.slice(-30),sum=k=>totalOf(period,r=>r[k]),n=Math.max(1,sum('pop'));
 const ratio=k=>sum(k)/n;
 const transit=clamp(ratio('rides')*8,0,1),access=1-sum('blocked')/Math.max(1,sum('worked')+sum('blocked'));
 const training=clamp(sum('lessons')/Math.max(1,sum('children'))*3+ratio('educated'),0,1);
 const culture=clamp(ratio('guests')*12,0,1),food=1-ratio('hungry');
 const basic=clamp(.5+.25*ratio('water')+.25*ratio('power'),0,1);
 q.capacity=clamp(food*access*basic*(.4+.2*training+.15*transit+.15*culture+.1*a.care),0,1);
 q.research=training*(.5+.5*access);
 q.leisure=access*(.5+.25*transit+.25*ratio('power'));
 q.month={days:period.length,gdp:sum('gdp'),tax:sum('tax'),water:ratio('water'),power:ratio('power'),
  food,access,training,rides:sum('rides'),lessons:sum('lessons'),guests:sum('guests'),worked:sum('worked'),blocked:sum('blocked')};
 // Only resource-limited gathering and powered production can use the skill dividend.
 a.productivity+=training*access*(.2+.35*ratio('power'))+.12*transit*access;
 if(calendarDay()===civilYearDays169()){
  q.years.push({day,pop:m.length,days:q.rows.length,gdp:totalOf(q.rows,r=>r.gdp),tax:totalOf(q.rows,r=>r.tax)});
  if(q.years.length>60)q.years.shift();
 }
}
function metroAggregate17(){
 const totals={gdp:0,tax:0,rides:0,lessons:0,guests:0,blocked:0,worked:0};
 const towns=activeTribes().map(t=>{
  const a=t.modern16,q=a?.metro17,s=q?.month;
  if(s)for(const key in totals)totals[key]+=s[key]||0;
  return {t,a,q,s};
 });
 return {towns,totals};
}
function metroHousingNeed17(t,d){
 const a=t.modern16;
 if(!a?.metro17||!economy.externalMigration27?.enabled||lifeBook().closed||day<90||
  !t.knowledge.includes('farming')||!externalTownReady27(t,d.people)||a.metro17.capacity<.15)return 0;
 const target=Math.max(3,Math.ceil(d.people.length*(.04+.12*a.metro17.capacity)));
 let open=0;
 for(const b of buildings){
  if(b.type!=='house'||!externalHousingAllowed27(t,b))continue;
  open+=Math.floor(lineageVacancy(b)/3)*3;
  if(open>=target)return 0;
 }
 return target-open;
}
function metroOperations17(fmt){
 const freight=civilFreightSummary(),bus=economy.transit10||{},u=economy.utilities10||{},c=urbanServiceSummary();
 const lines=Object.values(bus.lines||{}).filter(l=>l.active!==false);
 const count=new Map();
 for(const b of buildings){
  const name=buildingTypes[b.type]?.name||b.type;
  const row=count.get(name)||{done:0,work:0,on:0,shifts:0,tracked:false};
  count.set(name,row);
  if(b.facility16&&b.facility16.done<b.facility16.need){row.work++;continue;}
  row.done++;
  const s=b.facility16&&plantState16(b),site=u.sites?.[b.id];
  if(b.facility16||V10_UTILITIES[b.type]){
   row.tracked=true;row.on+=Number(s?.last===day||site?.day===day);
   row.shifts+=(s?.shifts||0)+(site?.shifts||0);
  }
 }
 const paths=(transport.truckTrace17||[]).slice(0,8);
 const trace=paths.map(r=>{
  const points=r.path.map(k=>cells[k]).filter(Boolean);
  if(!points.length)return '';
  const a=points[0],b=points.at(-1);
  return '<li>第 '+r.day+' 天 · '+escapeHTML(String(r.truck))+' · '+(r.empty?'空车返场':'载货 '+fmt(r.amount))+
    ' · ('+a.x+', '+a.y+') → ('+b.x+', '+b.y+') · '+(points.length-1)+' 格</li>';
 }).join('');
 return `<details id="ops17"><summary>设施与运营 · 实体建筑 ${buildings.length} 处</summary>
 <p>累计净水供应 ${fmt(u.waterDelivered)} · 污水处理 ${fmt(u.sewageHandled)} · 垃圾处理 ${fmt(u.wasteHandled)} · 供电 ${fmt(u.powerDelivered)} · 灭火 ${fmt(u.extinguished)} · 诊所治疗 ${fmt(c.treated)} · 观演 ${fmt(economy.leisure13?.admissions)} 人次</p>
 <div class="metroTable17"><table><thead><tr><th>地图设施</th><th>在建</th><th>建成</th><th>今日值班处数</th><th>累计工班</th></tr></thead><tbody>${[...count].map(([key,r])=>`<tr><th>${escapeHTML(key)}</th><td>${r.work}</td><td>${r.done}</td><td>${r.tracked?r.on:'—'}</td><td>${r.tracked?r.shifts:'—'}</td></tr>`).join('')}</tbody></table></div><p>工班仅统计在册市政与工业设施。— 表示不使用该排班记录。</p></details>
 <details id="logistics17"><summary>运输与轨迹 · 货车 ${freight.built} 辆 · 客运 ${lines.length} 条</summary>
 <p>客运累计登车 ${fmt(bus.boarded)} · 到站 ${fmt(bus.completed)} · 票款 ${(bus.fares||0).toFixed(2)} · 司机工资 ${fmt(bus.wages)}</p>
 ${lines.map(l=>'<div>'+escapeHTML(l.id+' · '+l.status)+' · 在车 '+l.passengers.length+' 人 · 累计到站 '+l.completed+'</div>').join('')}
 <p>累计签收趟数　人力 ${fmt(freight.porterTrips)} · 板车 ${fmt(freight.cartTrips)} · 货车 ${fmt(freight.truckTrips)} · 铁路 ${fmt(freight.trainTrips)}</p>
 <p>货车在用 ${freight.inUse} · 返场或待返 ${freight.returning} · 可调度 ${freight.available}</p>
 ${trace?'<ol>'+trace+'</ol>':freight.built?'暂无货车移动记录':'尚未造出货车。需要机械技术、连续四段升级道路、持续货源和工坊造车。'}</details>`;
}
function showMetro17(){
 const expanded17=[...document.querySelectorAll('#metro17 details[open]')].map(d=>d.id);
 const top17=$('metro17').scrollTop;
 const dialog=$('metro17'),{totals:v,towns}=metroAggregate17();
 const fmt=x=>Math.round(x||0).toLocaleString('zh-CN'),pct=x=>Math.round(100*(x||0))+'%';
 const b=economy.externalMigration27,days=Math.max(0,...towns.map(r=>r.s?.days||0));
 const finances=bankSheet(),rows=towns.sort((x,y)=>(y.a?.population||0)-(x.a?.population||0));
 const indicator=(name,value,detail)=>`<article><small>${name}</small><strong>${value}</strong><span>${detail}</span></article>`;
 const card=({t,a,q,s})=>{
  if(!s)return '<p>'+escapeHTML(t.name)+' · 等待首次结算</p>';
  const shortage=[];
  if(s.food<.9)shortage.push('缺餐影响落户');
  if(s.access<.9)shortage.push('受阻通勤 '+s.blocked+' 次');
  if((a.freeBeds||0)<3)shortage.push('不足一户空床');
  if(!s.lessons&&t.knowledge.includes('education'))shortage.push('没有实际授课');
  if(!s.guests&&t.knowledge.includes('trade'))shortage.push('没有演出观众');
  if(s.power<.5&&t.knowledge.includes('power'))shortage.push('居民供电覆盖偏低');
  return `<tr><th>${escapeHTML(t.name)}<small>${escapeHTML(eraLabel16(t))}</small></th><td>${fmt(a.population)} / ${fmt(a.freeBeds)}</td><td>${fmt(s.gdp)}<small>税收 ${fmt(s.tax)}</small></td><td>${pct(s.water)} / ${pct(s.power)}</td><td>${fmt(s.rides)} / ${fmt(s.blocked)}</td><td>${fmt(s.lessons)} / ${fmt(s.guests)}</td><td>${shortage.join(' · ')||'暂无上述限制'}</td></tr>`;
 };
 const byDay=new Map();
 for(const t of tribes)for(const r of t.modern16?.metro17?.rows||[]){
  const item=byDay.get(r.day)||{pop:0,gdp:0,tax:0};
  item.pop+=r.pop;item.gdp+=r.gdp;item.tax+=r.tax;byDay.set(r.day,item);
 }
 const periods=[];
 for(let i=0;i<6;i++){
  const list=Array.from({length:30},(_,k)=>byDay.get(day-i*30-k)).filter(Boolean);
  if(list.length)periods.unshift({end:day-i*30,days:list.length,pop:list[0].pop,gdp:totalOf(list,r=>r.gdp),tax:totalOf(list,r=>r.tax)});
 }
 const peak=Math.max(1,...periods.map(r=>r.gdp));
 $('metroContent17').innerHTML=`<section>${indicator('全境人口',fmt(people.length),'累计迁入 '+fmt(economy.newcomers)+' 人 · 在途 '+externalRoutes17(b).length+' 户')}
 ${indicator('估算实际 GDP',fmt(v.gdp),'近 '+days+' 天 · 人均 '+(v.gdp/Math.max(1,people.length)).toFixed(1))}
 ${indicator('各地公库余额',fmt(totalOf(towns,o=>o.t.stock?.money||0)),'同期税收 '+fmt(v.tax))}
 ${indicator('银行净值',fmt(finances.equity),finances.equity<0?'贷款损失已侵蚀储户保障':'存款 '+fmt(finances.deposits))}</section>
 <h3>各地服务与增长限制 · 近 ${days} 天</h3><div class="metroTable17"><table><thead><tr><th>聚落</th><th>人口 / 空床</th><th>估算 GDP</th><th>供水 / 供电</th><th>公交到站 / 通勤受阻</th><th>上课 / 观演人次</th><th>需关注</th></tr></thead><tbody>${rows.map(card).join('')}</tbody></table></div>
 ${metroOperations17(fmt)}
 <h3>各期生产与财政</h3>${periods.map(r=>`<div class="period17"><span>截至第 ${r.end} 天 · ${r.days} 日</span><meter min="0" max="${peak}" value="${Math.max(0,r.gdp)}"></meter><b>${fmt(r.gdp)}</b><span>税 ${fmt(r.tax)} · ${fmt(r.pop)} 人</span></div>`).join('')}
 <p>估算 GDP 按游戏基价折算采集、收成、企业增加值和加工工序，另计实际客运、授课、演出及数字服务。部分行业和中间投入尚未覆盖。税收、工资、补贴和转卖不重复计入。各地数据按有统计的聚落汇总，旧档从首次结算起记录。</p>
 <p>供水、供电按住户实际获得的需求比例统计。授课和通勤改善劳动效率，演出与客运增强迁入吸引力。迁入家庭需要空床、通路和充足口粮，战争和饥荒会阻断落户。</p>`;
 for(const id of expanded17)$(id).open=true;
 if(!dialog.open)dialog.showModal();
 else dialog.scrollTop=top17;
}
