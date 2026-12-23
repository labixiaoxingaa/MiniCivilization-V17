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

// Optional municipal spatial audit and evidence-limited infill. Never moves boundaries, citizens or balances.
'use strict';
const urbanOldShift213=commuteState,urbanOldClose213=v10UtilityClose,urbanOldSites213=urbanLandCandidates,urbanOldOffer213=urbanLandOffer,
 urbanOldValid213=urbanGovValid,urbanOldPanel213=stateAccountPanel23;
function urbanBook213(){return economy.urbanFootprint213??={trips:{},water:{},extra:0};}
function urbanTripSet213(){return typeof charterBook212==='function'?charterBook212().trips:urbanBook213().trips;}
function urbanReadTrips213(){return economy.charterUnion212?.trips??economy.urbanFootprint213?.trips??{};}
function urbanPaid213(p,f,status,wage){
 if(status!=='working'||!(wage>0)||!p?.alive||!p.home||p.finance?.job!==f?.id||p.finance?.lastShift17?.day!==day||p.finance.lastShift17.firm!==f.id||!commuteOnSite(p,f))return;
 const h=lineageDwelling(p.home),c=cellAt(f.x,f.y),site=buildingById182(c?.building),ct=h&&cellTribe(cellAt(h.x,h.y)),wt=c&&cellTribe(c);
 if(!h||!site||!wt||!ct)return;
 const arr=urbanTripSet213()[p.id]??=[];let z=arr.find(r=>r.day===day&&r.firm===f.id);
 if(!z){z={day,person:p.id,home:h.id,from:p.tribeId,to:f.tribe,homeTown:ct.id,workTown:wt.id,firm:f.id,wage};arr.push(z);if(arr.length>7)arr.shift();}
 z.homeSite213=h.id;z.workSite213=site.id;z.wx213=f.x;z.wy213=f.y;
}
commuteState=function(p,f,s,r,w=0){const ret=urbanOldShift213(p,f,s,r,w);urbanPaid213(p,f,s,w);return ret;};
v10UtilityClose=function(...args){const before=economy.utilities10?.closed182;const r=urbanOldClose213(...args);
 if(before!==day&&economy.utilities10?.closed182===day){const book=urbanBook213();for(const b of buildings){
  if(b.type!=='well')continue;const s=economy.utilities10?.sites?.[b.id],p=registry.get(s?.staff),t=cellTribe(cellAt(b.x,b.y));if(!t||!s||s.day!==day||!p?.alive||!commuteOnSite(p,b)||!(s.used>0)||!(s.wages>0))continue;
  book.water[b.id]={day,site:b.id,town:t.id,person:p.id,served:s.used,spare:Math.max(0,Math.min(V10_UTILITIES.well.capacity-s.used,s.tank))};}
  if(day%30===0){for(const [id,w] of Object.entries(book.water))if(day-w.day>30||!buildingById182(+id))delete book.water[id];
   if(typeof charterBook212!=='function')for(const [id,rs] of Object.entries(book.trips))if(!registry.get(+id)?.alive||rs.every(z=>day-z.day>30))delete book.trips[id];}}
 return r;};
const URBAN_NODES213=new Set(['house','workshop','market','academy','council','clinic','school','well','sewage','substation','waste','firehouse','theater','museum','port','depot','station','railPassenger','library','hospital']);
function urbanBuilding213(b){return b&&!(b.facility16&&b.facility16.done<b.facility16.need)&&(URBAN_NODES213.has(b.type)||!!b.facility16||b.type?.startsWith('plant16_')||b.type?.startsWith('facility16_'));}
function urbanCells213(b){
 const d=buildingTypes[b.type];if(!d)return [];const arr=[];
 for(let y=b.y;y<b.y+d.h;y++)for(let x=b.x;x<b.x+d.w;x++){const c=cellAt(x,y);if(!c||c.water||c.building!==b.id)return [];arr.push(tileKey(x,y));}return arr;}
function urbanNeighbors213(k){const c=cells[k];const out=[];if(c)for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){const v=cellAt(c.x+x,c.y+y);if(v&&!v.water)out.push(tileKey(v.x,v.y));}return out;}
function urbanUnion213(){const table=new Map();const get=k=>{if(!table.has(k))table.set(k,k);let r=k;while(table.get(r)!==r)r=table.get(r);
 while(table.get(k)!==k){const t=table.get(k);table.set(k,r);k=t;}return r;};return {get,join:(a,b)=>{a=get(a);b=get(b);if(a!==b)table.set(Math.max(a,b),Math.min(a,b));}};}
function urbanActualTrips213(){
 const rows=[];for(const ar of Object.values(urbanReadTrips213()))for(const z of ar){if(!z.workSite213||z.day>day||day-z.day>30)continue;
  const p=registry.get(z.person),h=lineageDwelling(z.homeSite213),w=buildingById182(z.workSite213);if(!p?.alive||!h||p.home!==h.id||!w||cellAt(z.wx213,z.wy213)?.building!==w.id)continue;rows.push(z);}
 return rows;
}
function urbanSpatial213(town=null){
 // Morphology: built footprints connected along a side or across <=2 consecutive public road squares.
 // Not a radius around a capital; empty terrain, a long intercity road or a river are NOT 'built-up'.
 const uf=urbanUnion213(),at=new Map(),tiles=new Map(),bs=buildings.filter(urbanBuilding213);
 for(const b of bs){const a=urbanCells213(b);if(!a.length)continue;tiles.set(b.id,a);uf.get(b.id);for(const k of a)at.set(k,b.id);}
 for(const [id,ks] of tiles){const seen=new Set(ks),front=ks.map(k=>[k,0]);for(let i=0;i<front.length;i++){const [k,n]=front[i];for(const q of urbanNeighbors213(k)){
  if(seen.has(q))continue;seen.add(q);const adj=at.get(q);if(adj!=null){if(adj!==id)uf.join(id,adj);continue;}if(n<2&&roads.has(q))front.push([q,n+1]);}}}
 const chunks=new Map(),siteTo=new Map();for(const b of bs){if(!tiles.has(b.id))continue;const id=uf.get(b.id);siteTo.set(b.id,id);let c=chunks.get(id);
  if(!c){c={id,sites:new Set(),homes:new Set(),res:new Set(),municipal:new Set(),work:new Set(),overflow:0};chunks.set(id,c);}
  c.sites.add(b.id);const town=cellTribe(cellAt(b.x,b.y));if(town)c.municipal.add(town.id);
  if(b.type!=='house')continue;const m=residentsAtHome182(b.id);if(!m.length)continue;c.homes.add(b.id);
  if(m.length>homeSize(b)){c.overflow+=m.length;continue;}
  for(const p of m)if(p.alive&&p.home===b.id)c.res.add(p.id);
 }
 const links=new Map(),tripRows=urbanActualTrips213();for(const z of tripRows){const a=siteTo.get(z.homeSite213),b=siteTo.get(z.workSite213);
  if(a==null||b==null)continue;chunks.get(b).work.add(z.workSite213);if(a===b)continue;const key=pairKey(a,b),v=links.get(key)||{a,b,workers:new Set(),days:new Set(),homes:new Set()};
  v.workers.add(z.person);v.days.add(z.day);v.homes.add(z.homeSite213);links.set(key,v);}
 // A functional component must be a genuine developed patch, not an isolated job pin or unrelated country estate.
 const eligible=c=>c.sites.size>=3&&c.homes.size>=1&&c.res.size>0;const cities=urbanUnion213(),good=[];
 for(const c of chunks.values())if(eligible(c))cities.get(c.id);
 for(const v of links.values())if(eligible(chunks.get(v.a))&&eligible(chunks.get(v.b))&&v.workers.size>=2&&v.days.size>=3){cities.join(v.a,v.b);good.push(v);}
 const groups=new Map();
 for(const c of chunks.values()){if(!eligible(c))continue;const id=cities.get(c.id),g=groups.get(id)||{id,components:[],population:new Set(),towns:new Set(),jobs:new Set(),directWorkers:new Set(),directHomes:new Set(),occupiedHomes:0,overflow:0,employmentCenters:0};
  g.components.push(c.id);for(const p of c.res)g.population.add(p);for(const t of c.municipal)g.towns.add(t);for(const w of c.work)g.jobs.add(w);
  g.occupiedHomes+=c.homes.size;g.overflow+=c.overflow;g.employmentCenters+=Number(c.work.size>0);groups.set(id,g);}
 for(const v of good){const g=groups.get(cities.get(v.a));for(const p of v.workers)g.directWorkers.add(p);for(const h of v.homes)g.directHomes.add(h);}
 const regions=[...groups.values()].filter(g=>!town||g.towns.has(town.id)).map(g=>{
  const regs={},so={},served=new Set();for(const id of g.population){const p=registry.get(id),m=p.tribeId??'unregistered',s=p.tribeId==null?'unregistered':politicalSovereign25(p.tribeId);regs[m]=(regs[m]||0)+1;so[s]=(so[s]||0)+1;}
  for(const h of g.directHomes)for(const p of residentsAtHome182(h))if(g.population.has(p.id))served.add(p.id);
  return {id:g.id,components:g.components,municipalLand:[...g.towns],lawfullyHoused:g.population.size,occupiedHomes:g.occupiedHomes,overcrowdingExcluded:g.overflow,
   paidWorkSites:g.jobs.size,employmentCenters:g.employmentCenters,verifiedCrossCenterWorkers:g.directWorkers.size,directCommuterHouseholdResidents:served.size,
   polycentric:g.components.length>=2&&g.employmentCenters>=2,registeredByTown:regs,registeredBySovereign:so};}).sort((a,b)=>b.lawfullyHoused-a.lawfullyHoused);
 return {day,world:people.filter(p=>p.alive).length,regions,constructionWindow:'touching footprints or <=2 public road tiles',odWindow:30,
  components:[...chunks.values()].filter(c=>!town||c.municipal.has(town.id)).map(c=>({id:c.id,sites:c.sites.size,occupiedHomes:c.homes.size,housed:c.res.size,paidSites:c.work.size,qualifying:eligible(c)})),
  links:good.map(v=>({a:v.a,b:v.b,workers:v.workers.size,days:v.days.size}))};
}
function urbanWater213(t,anchor){
 const out=[];for(const w of Object.values(economy.urbanFootprint213?.water||{})){const b=buildingById182(w.site);if(w.town!==t.id||day-w.day>8||w.day>day||w.spare<1||!b||b.type!=='well'||cellTribe(cellAt(b.x,b.y))?.id!==t.id||dist(b,anchor)>10)continue;
  if(urbanRoadWalk(b,anchor)<=12)out.push(b);}return out;}
function urbanCenters213(t){
 const v=new Map();for(const z of urbanActualTrips213()){if(z.to!==t.id||z.from!==t.id||z.workTown!==t.id)continue;const key=z.workSite213,r=v.get(key)||{id:key,workers:new Set(),days:new Set()};r.workers.add(z.person);r.days.add(z.day);v.set(key,r);}
 return [...v.values()].filter(r=>r.workers.size>=2&&r.days.size>=3).map(r=>({...r,b:buildingById182(r.id)})).filter(r=>r.b&&cellTribe(cellAt(r.b.x,r.b.y))?.id===t.id&&urbanWater213(t,r.b).length)
  .sort((a,b)=>b.workers.size-a.workers.size||a.id-b.id).slice(0,4);
}
function urbanEdge213(q){const keys=new Set(urbanLandFootprint(q.type,q).map(c=>tileKey(c.x,c.y)));return [...keys].some(k=>urbanNeighbors213(k).some(n=>!keys.has(n)&&roads.has(n)));}
function urbanInfill213(t,d,limit=14){
 const stock=ensureStock(t),terms=URBAN_DV.urbanHome,m=livingMembers(t);if(!d||!(d.housing?.length||d.cramped?.length)||stock.money-fiscalCushion161(t,m)<terms.money||stock.wood<terms.wood)return [];
 const waiting=[...new Set([...(d.housing||[]).flat(),...(d.cramped||[]).flat()])].filter(p=>p.alive&&p.tribeId===t.id);
 if(!waiting.length)return [];const radius=Math.min(24,9+Math.floor(Math.sqrt(d.people.length)/3)),out=[];
 for(const anc of urbanCenters213(t)){
  const b=anc.b;if(Math.max(Math.abs(b.x-t.x),Math.abs(b.y-t.y))<=radius-3)continue;const water=urbanWater213(t,b);
  for(let y=Math.max(0,b.y-4);y<=Math.min(H-2,b.y+4);y++)for(let x=Math.max(0,b.x-4);x<=Math.min(W-2,b.x+4);x++){
   if(Math.max(Math.abs(x-t.x),Math.abs(y-t.y))<=radius)continue;const q={type:'house',x,y};if(!urbanSiteLegal(t,q)||!urbanEdge213(q))continue;
   const steps=urbanRoadWalk(q,b);if(!(steps<=8))continue;const well=water.find(v=>urbanRoadWalk(q,v)<=10);if(!well)continue;
   const hh=[...(d.housing||[]),...(d.cramped||[])].filter(g=>g.length>0&&g.every(p=>waiting.includes(p)&&urbanRoadWalk(p,q)<=18));if(!hh.length)continue;
   const plot=urbanLandFootprint('house',q),foodPotential=totalOf(plot,c=>c.foodCap),woodPotential=totalOf(plot,c=>c.woodCap);
   const opportunity=.14*foodPotential+.05*woodPotential+v10LandPenalty(t,q,'house'),walk=Math.max(...hh[0].map(p=>urbanRoadWalk(p,q)));
   const score=.55*walk+.45*steps+opportunity+1;out.push({...q,foodPotential,woodPotential,opportunity,steps:.55*walk+.45*steps,score,access:[{type:'实名就业副中心',steps},{type:'短缺家庭',steps:walk}],infill213:{anchor:b.id,well:well.id,workers:anc.workers.size,days:anc.days.size}});}
 }return out.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x).slice(0,limit);}
urbanLandCandidates=function(t,k,d,limit=14){const base=urbanOldSites213(t,k,d,limit);if(k!=='urbanHome')return base;
 const more=urbanInfill213(t,d,limit);if(!more.length)return base;return [...base,...more].sort((a,b)=>a.score-b.score||Number(!!a.infill213)-Number(!!b.infill213)||a.y-b.y||a.x-b.x).slice(0,limit*2);};
urbanLandOffer=function(t){const v=urbanOldOffer213(t);if(v?.land?.infill213){Object.assign(v,URBAN_DV.urbanHome);v.land.rooms142=0;v.why+='；就业副中心实绩及已有余量的供水已查，限一个普通住宅，不改地界。';}return v;};
urbanGovValid=function(t,j){if(!urbanOldValid213(t,j))return false;const e=j.land?.infill213;if(!e)return true;const a=buildingById182(e.anchor),w=buildingById182(e.well);
 // Sunk construction remains subject to unchanged land and infrastructure: no auto-refund or fake completion.
 return !j.land.rooms142&&j.kind==='urbanHome'&&!!a&&!!w&&w.type==='well'&&cellTribe(cellAt(a.x,a.y))?.id===t.id&&cellTribe(cellAt(w.x,w.y))?.id===t.id&&urbanEdge213(j.land)&&
  (j.phase==='work'||urbanCenters213(t).some(r=>r.id===a.id)&&urbanWater213(t,a).some(s=>s.id===w.id));};
function urbanPanel213(id,el){const t=tribes.find(t=>t.id===id),r=urbanSpatial213(t),m=r.regions.find(v=>v.polycentric),so=politicalSovereign25(t),national=politicalPolities25().find(p=>p.id===so),built=Math.max(0,...r.components.filter(c=>c.qualifying).map(c=>c.housed));
 el.textContent='世界'+r.world+'人；本地主权登记'+(national?.residents||0)+'人；与本地相交的最大连续建成片有床居民'+built+'人。'+(m?'有证多中心都市'+m.lawfullyHoused+'名有床居民、'+m.employmentCenters+'个不同片区实际就业中心、'+m.verifiedCrossCenterWorkers+'名跨中心职工；跨界同住者不改户籍。':'目前未实证两个就业中心之间形成稳定通勤都市。')+'原“首都核心区”仅指行政近圈，不计作全城。';}
stateAccountPanel23=function(t,...args){return urbanOldPanel213(t,...args)+(t?'<details ontoggle="if(this.open)urbanPanel213('+Number(t.id)+',this.lastElementChild)"><summary>城市实际空间与人口</summary><p></p></details>':'');};
const urbanOldNation213=nationPanel;
nationPanel=function(t,...args){const old=urbanOldNation213(t,...args);if(!t?.nation)return old;
 return old.replace('首都核心区','首都行政近圈（距首府不足7格，不等于全城）')+'<details ontoggle="if(this.open)urbanPanel213('+Number(t.id)+',this.lastElementChild)"><summary>查看真实城市规模：连片住宅、就业中心与国家户籍</summary><p></p></details>';};

