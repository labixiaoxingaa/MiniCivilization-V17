'use strict';
const V10_DISTRICT=8;
const V10_ZONES={
 mixed:{name:'综合用地',color:'#9bbf92'},housing:{name:'居住',color:'#77c996'},
 commerce:{name:'商业',color:'#6fb8d2'},industry:{name:'产业',color:'#dea967'},
 civic:{name:'公共设施',color:'#c8a4e1'},green:{name:'农业与绿地',color:'#9dc664'}
};
function v10DistrictBook(){return economy.district10??={blocks:{},zones:{},pending:{},history:[],lastDay:-1,next:0};}
function v10DistrictKey(x,y){return Math.floor(x/V10_DISTRICT)+':'+Math.floor(y/V10_DISTRICT);}
function v10Use(type){
 if(type==='house')return 'housing';
 if(type==='market')return 'commerce';
 if(['workshop','mine','quarry','foundry','arsenal','reactor'].includes(type))return 'industry';
 if(['farm','wood','greenhouse'].includes(type))return 'green';
 return 'civic';
}
function v10DistrictEmpty(x,y){return {key:x+':'+y,x,y,towns:{},uses:{housing:0,commerce:0,industry:0,civic:0,green:0},sites:0,beds:0,pop:0,jobs:0,water:0,need:0,waste:0,roads:0,queued:0,passed:0,landValue:0};}
function v10DistrictObserve(force=false){
 const b=v10DistrictBook();
 if(!force&&b.lastDay>=0&&day-b.lastDay<5)return;
 const cols=Math.ceil(W/V10_DISTRICT),rows=Math.ceil(H/V10_DISTRICT),blocks={};
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)blocks[x+':'+y]=v10DistrictEmpty(x,y);
 const get=point=>blocks[v10DistrictKey(point.x,point.y)];
 for(const c of cells){
  const a=get(c),owner=territory[tileKey(c.x,c.y)];
  if(owner)a.towns[owner]=(a.towns[owner]||0)+1;
  if(roads.has(tileKey(c.x,c.y)))a.roads++;
 }
 const homes=new Map();
 for(const site of buildings){
  const a=get(site);if(!a)continue;
  a.sites++;a.uses[v10Use(site.type)]++;a.beds+=homeSize(site);
  if(site.type==='house'){
   homes.set(site.id,a);
   const h=economy.utilities10?.houses[site.id];
   if(h){a.water+=h.water;a.need+=h.need;a.waste+=h.waste;}
  }
 }
 for(const p of people){
  const a=homes.get(p.home)||get(p);if(a)a.pop++;
 }
 for(const f of economy.firms){const a=get(f);if(a)a.jobs+=companyJobs(f).length;}
 for(const row of Object.values(transport.capacity?.edges||{})){
  const a=cells[row.a]&&get(cells[row.a]);if(!a)continue;
  a.passed+=row.used;a.queued+=(transport.capacity.queues[row.key]||[]).length;
 }
 for(const a of Object.values(blocks)){
  a.town=+Object.entries(a.towns).sort((x,y)=>y[1]-x[1])[0]?.[0]||null;
  const occupied=a.beds?a.pop/a.beds:0,service=a.need?Math.min(1,a.water/a.need):0;
  a.landValue=Math.round(clamp(30+Math.min(18,a.roads*.9)+Math.min(22,a.jobs*.9)+Math.min(15,occupied*8)+service*12-Math.min(22,a.waste*.4)-Math.min(15,a.queued*1.2),0,100));
  a.use=Object.entries(a.uses).sort((x,y)=>y[1]-x[1])[0]?.[1]>0?Object.entries(a.uses).sort((x,y)=>y[1]-x[1])[0][0]:'mixed';
 }
 b.blocks=blocks;b.lastDay=day;
 b.history.push({day,pop:people.length,developed:Object.values(blocks).filter(x=>x.sites>0).length,roads:roads.size,queue:trafficCapacityStatus().queued});
 if(b.history.length>72)b.history.shift();
}
function v10ZoneSuggest(t,key,zone){
 const b=v10DistrictBook(),block=b.blocks[key];
 if(!t||!block||block.town!==t.id||!V10_ZONES[zone]||zone===(b.zones[key]?.zone||'mixed')||b.pending[t.id])return false;
 const cooldown=b.zones[key]?.next||0;if(day<cooldown)return false;
 b.pending[t.id]={key,zone,day,ballot:day+4};
 worldTrace('城市规划',{subject:t.name,action:'用地议案',reason:key+' 区拟定为'+V10_ZONES[zone].name,links:{town:t.id,district:key}});
 return true;
}
function v10ZoneDay(){
 const b=economy.district10;if(!b)return;
 if(day%30===0)for(const t of activeTribes()){
  if((t.urban||0)<3||b.pending[t.id])continue;
  const row=Object.values(b.blocks).filter(a=>a.town===t.id&&a.sites>=3&&!b.zones[a.key]).sort((a,c)=>c.pop-a.pop)[0];
  if(!row)continue;
  const use=row.pop>row.jobs*2&&row.beds&&row.pop>=row.beds*.75?'housing':row.jobs>row.pop?'industry':row.waste>10?'civic':null;
  if(use)v10ZoneSuggest(t,row.key,use);
 }
 for(const [id,j] of Object.entries(b.pending)){
  if(day<j.ballot)continue;
  const t=tribes.find(t=>t.id===+id),block=b.blocks[j.key];delete b.pending[id];
  if(!t||block?.town!==t.id)continue;
  const m=livingMembers(t).filter(p=>p.age>=30),local=p=>v10DistrictKey(p.x,p.y)===j.key;
  let yes=0,all=0;
  for(const p of m){
   const w=voteWeight(t,p);all+=w;
   let interest=p.kind*.31+p.trust*.27;
   if(j.zone==='housing')interest+=(p.home?.12:.36)+(p.children.length?.12:0);
   if(j.zone==='industry')interest+=((p.finance?.job||p.finance?.owner) ? 0.24 : 0.05)-(local(p)&&p.role===0 ? 0.15 : 0);
   if(j.zone==='commerce')interest+=(p.finance?.owner?.30:0)+(p.money>8?.12:0);
   if(j.zone==='civic')interest+=.24+(p.health<80?.10:0);
   if(j.zone==='green')interest+=(p.role===0?.32:0)+(p.food<4?.15:0);
   if(j.zone==='mixed')interest+=.25;
   if(interest>=.58)yes+=w;
  }
  const passed=all>0&&yes*2>all;
  if(passed)b.zones[j.key]={town:t.id,zone:j.zone,day,next:day+40};
  else{const previous=b.zones[j.key]??={town:t.id,zone:'mixed',day};previous.next=day+20;}
  worldTrace('城市规划',{subject:t.name,action:passed?'用地议案通过':'用地议案否决',reason:j.key+' 区 '+V10_ZONES[j.zone].name+'，票权 '+yes+'/'+all,links:{town:t.id,district:j.key}});
  b.lastVote={day,town:t.id,zone:j.zone,key:j.key,yes,all,passed};
 }
}
function v10LandPenalty(t,point,type){
 const key=v10DistrictKey(point.x,point.y),book=economy.district10,zone=book?.zones?.[key],block=book?.blocks?.[key];
 const use=v10Use(type);let penalty=0;
 if(zone?.town===t.id&&zone.zone!=='mixed')penalty+=zone.zone===use?-3:zone.zone==='green'?6:2;
 if(block&&use==='housing'){
  penalty+=Math.min(5,block.queued*.15)+Math.min(5,block.waste*.08);
  if(block.need>0)penalty-=Math.min(2,block.water/block.need*2);
  if(Object.values(economy.transit10?.lines||{}).some(l=>l.active!==false&&l.stops.some(k=>dist(point,cells[k])<6)))penalty-=1.5;
 }else if(block&&use==='industry')penalty-=Math.min(2,block.roads*.12);
 return penalty+districtCost11(block,use);
}
function v10CommuterCars(){
 const vehicles=[];
 for(const p of people){
  if(p.carTripDay!==day||!p.carPath?.length)continue;
  const path=p.carPath;
  let run=[],best=[];
  for(const k of path){
   if(roads.has(k)&&(!run.length||streetEdges[run.at(-1)]?.includes(k))){run.push(k);}
   else run=roads.has(k)?[k]:[];
   if(run.length>best.length)best=run.slice();
  }
  if(best.length<2)continue;
  vehicles.push({id:'car'+p.id,mode:'car',lane14:p.car28?.lane||0,v10Transit:true,private:true,path:best,actualPath:best,at:best.at(-1),rate:4,passengers:[p.id],capacity:1,
   from:p.name,to:'实际通勤',status:'通勤'});
 }
 return vehicles;
}
let v10SelectedDistrict=null,v10Layer='land',v10Edge=null;
function v10AtlasSelect(key){v10SelectedDistrict=key;v10Edge=null;paintLife();}
function v10AtlasLayer(key){v10Layer=key;paintLife();}
function v10AtlasTown(id){lifeDistrict=+id;v10SelectedDistrict=null;v10Edge=null;paintLife();}
function v10AtlasZone(zone){if(observerMode)return;
 const t=activeTribes().find(t=>t.id===lifeDistrict);
 lifeMessage=v10ZoneSuggest(t,v10SelectedDistrict,zone)?'已提交用地议案，等待四天后的表决。':'未能提交，可能处于议案冷却或辖区改变。';
 saveWorld(false,true);paintLife();
}
function v10AtlasProject(key){if(observerMode)return;
 const t=activeTribes().find(t=>t.id===lifeDistrict);if(!t)return;
 const offers={corridor:v10CorridorOffer,signal:v10SignalOffer,transit:v10TransitOffer,utility:v10UtilityOffer,road:roadWorksOffer,repair:v10RepairOffer};
 const offer=offers[key]?.(t);
 lifeMessage=offer&&govPropose(t,offer,registry.get(t.leader))?'工程已提交议事与预算。':'工程条件不足或已有在审项目。';
 saveWorld(false,true);paintLife();
}
function v10AtlasRoadRule(kind){if(observerMode)return;
 const t=activeTribes().find(t=>t.id===lifeDistrict),parts=(v10Edge||'').split('>').map(Number);
 const offer=t&&v10RuleOffer(t,parts[0],parts[1],kind);
 lifeMessage=offer&&govPropose(t,offer,registry.get(t.leader))?'道路通行规则议案已提交。':'没有合法替代路线、尚未工业化，或已有在审工程。';
 saveWorld(false,true);paintLife();
}
function v10AtlasColor(block){
 if(v10Layer==='land')return block.sites?V10_ZONES[block.use]?.color:'#233d3d';
 if(v10Layer==='traffic')return block.queued>0?'#e78369':block.passed>8?'#e4c271':block.roads?'#78bcad':'#233d3d';
 if(v10Layer==='service')return block.need>0?(block.water/block.need>.7?'#70c1d7':block.water>0?'#b9c784':'#bc826d'):'#283e42';
 return '#233d3d';
}
function v10AtlasView(t,active){
 const b=economy.district10||{blocks:{},zones:{},pending:{}},blocks=Object.values(b.blocks);
 if(!t||!blocks.length)return '<p>推进世界以积累区划与交通记录。</p>';
 const local=blocks.filter(a=>a.town===t.id),selected=local.find(a=>a.key===v10SelectedDistrict)||local.find(a=>a.pop>0)||local[0];
 if(!selected)return '<p>还没有该聚落的实际辖区。</p>';
 v10SelectedDistrict=selected.key;
 const u=v10UtilitySummary(t),tr=v10TransitSummary(t),road=economy.roadNetwork10||{},junction=transport.intersections10;
 const project=economy.civicProjects?.open[t.id],pending=b.pending[t.id],zone=b.zones[selected.key]?.zone||'mixed';
 const roadEdges=[];
 for(const a of roads){
  if(v10DistrictKey(cells[a].x,cells[a].y)!==selected.key)continue;
  for(const c of streetEdges[a]||[])if(roadWorksTown({a,b:c})?.id===t.id)roadEdges.push([a,c]);
 }
 const edge=roadEdges.find(([a,c])=>a+'>'+c===v10Edge)||roadEdges[0];
 if(edge)v10Edge=edge[0]+'>'+edge[1];else v10Edge=null;
 const choices=[['corridor','联络路与桥梁',v10CorridorOffer(t)],['signal','路口信号',v10SignalOffer(t)],['road','道路扩容',roadWorksOffer(t)],['repair','道路养护',v10RepairOffer(t)],['transit','公共客运',v10TransitOffer(t)],['utility','市政服务',v10UtilityOffer(t)]];
 const canSubmit=!observerMode&&!project&&day>=(economy.civicProjects?.after[t.id]||0);
 return `<div class="v10-atlas"><div class="lf-line"><div><h3>城市规划与社区服务</h3><small>按地图实际建筑、住户、交通和服务，每五天归档区块。</small></div><select aria-label="规划聚落" onchange="v10AtlasTown(this.value)">${active.map(a=>`<option value="${a.id}" ${a===t?'selected':''}>${escapeHTML(a.name)}</option>`).join('')}</select></div>
 <div class="v9-cards">${v9Card('在岗客运线路',tr.lines,'已搭乘 '+tr.boarded+' 人次')}${v9Card('净水覆盖',u.need?Math.round(100*u.water/u.need)+'%':'—','供给 '+u.water.toFixed(1)+' / '+u.need.toFixed(1))}${v9Card('积存废弃物',u.waste.toFixed(1),'当日值班 '+u.staffed+' 处')}</div>
 <div class="v10-layout"><section>
 <div class="lf-buttons">${[['land','土地用途'],['traffic','交通'],['service','供水']].map(([k,name])=>`<button onclick="v10AtlasLayer('${k}')" class="${v10Layer===k?'chosen':''}">${name}</button>`).join('')}</div>
 <div class="v10-map" style="--cols:${Math.ceil(W/V10_DISTRICT)}">${blocks.map(a=>`<button title="${a.key} · ${a.pop} 人 / ${a.jobs} 岗" aria-label="${a.key} 区" class="${a.key===selected.key?'selected':''}" ${a.town!==t.id?'disabled':''} style="--fill:${v10AtlasColor(a)}" onclick="v10AtlasSelect('${a.key}')"><span>${a.pop||a.sites||''}</span>${a.town===t.id&&b.zones[a.key]?'·':''}</button>`).join('')}</div>
 <div class="v10-legend">${v10Layer==='land'?Object.entries(V10_ZONES).map(([k,v])=>`<span style="--fill:${v.color}">${v.name}</span>`).join(''):v10Layer==='traffic'?'<span style="--fill:#78bcad">道路</span><span style="--fill:#e4c271">繁忙</span><span style="--fill:#e78369">排队</span>':'<span style="--fill:#70c1d7">覆盖</span><span style="--fill:#bc826d">供给不足</span>'}</div>
 <h3>${selected.key} 区 · ${V10_ZONES[selected.use].name}</h3>
 <div class="v9-cards">${v9Card('住户人口',selected.pop+' 人',selected.beds+' 个床位')}${v9Card('实际岗位',selected.jobs,'用工位置')}${v9Card('区位指数',selected.landValue+'/100','交通、就业、污染与服务')}</div>
 <p>现行规划：${V10_ZONES[zone].name}。规划影响未来选址，保留现有建筑。</p>
 <div class="lf-buttons">${Object.entries(V10_ZONES).map(([k,v])=>`<button onclick="v10AtlasZone('${k}')" ${zone===k||pending||day<(b.zones[selected.key]?.next||0)?'disabled':''}>${v.name}</button>`).join('')}</div>
 ${pending?`<p class="lf-notice">第 ${pending.ballot} 天拟表决 ${V10_ZONES[pending.zone].name}</p>`:b.lastVote?.town===t.id?`<p>最近表决 ${b.lastVote.yes}/${b.lastVote.all} · ${b.lastVote.passed?'通过':'否决'}</p>`:''}
 </section><section><h3>自治建设议程</h3>
 ${project?`<div class="v9-project"><b>${govLabel(project.kind)}</b><p>${escapeHTML(project.why)}</p><small>${project.phase} · 工日 ${project.used}/${project.labor} · 木 ${project.wood} · 币 ${project.money}</small></div>`:''}
 ${choices.map(([k,name,o])=>`<div class="v10-project-row"><div><b>${name}</b><small>${o?escapeHTML(o.why):'暂无符合要求的实际需求'}</small></div><button onclick="v10AtlasProject('${k}')" ${canSubmit&&o?'':'disabled'}>提案</button></div>`).join('')}
 <h3>道路组织</h3>
 ${edge?`<select aria-label="定向道路" onchange="v10Edge=this.value;paintLife()">${roadEdges.slice(0,160).map(([a,c])=>`<option value="${a}>${c}" ${v10Edge===a+'>'+c?'selected':''}>${cells[a].x},${cells[a].y} → ${cells[c].x},${cells[c].y}</option>`).join('')}</select><p>规则需要合法替代路线、预算及工日。</p>
 <div class="lf-buttons">${[['oneWay','设置单向'],['truckBan','货车限制'],['restore','恢复通行']].map(([k,name])=>`<button onclick="v10AtlasRoadRule('${k}')" ${canSubmit&&v10RuleOffer(t,edge[0],edge[1],k)?'':'disabled'}>${name}</button>`).join('')}</div>`:'<p>此区尚无可选道路。</p>'}
 <h3>公共客运与路口</h3>
 ${Object.values(economy.transit10?.lines||{}).filter(l=>l.town===t.id&&l.active!==false).map(l=>`<div class="v10-project-row"><div><b>${modeNames[l.mode]} · ${escapeHTML(l.id)}</b><small>${l.status} · ${l.passengers.length}/${l.capacity}座 · 完成 ${l.completed} 人次</small></div><button onclick="v10FocusVehicle('${l.id}')">定位</button></div>`).join('')||'<p>等待具有真实需求并获得建设预算的线路。</p>'}
 <p>全境实际信号站 ${Object.keys(road.signals||{}).length} 个，已养护 ${road.repairs||0} 项，联络路 ${road.projects||0} 项，新桥格 ${road.bridges||0}，今日路口等待 ${totalOf(Object.values(junction?.items||{}),e=>e.waited)}。</p>
 <h3>市政设施</h3><p>净水站 ${u.wells} · 卫生站 ${u.stations} · 污水处理站 ${u.sewageStations} · 配电站 ${u.substations} · 消防站 ${u.firehouses} · 当前火情 ${u.fires}</p>
 <div class="v9-cards">${v9Card('污水积存',u.sewage.toFixed(1),'按处理量扣减')}${v9Card('住宅用电',u.powerNeed?Math.round(100*u.power/u.powerNeed)+'%':'—','实配 '+u.power.toFixed(1)+' kWh')}</div>
 <button onclick="v9TrafficJump()">查看实时交通 ↗</button>
 </section></div></div>`;
}
function v10FocusVehicle(id){$('lifePanel').close();goTab('traffic');focusTrip(id);}
