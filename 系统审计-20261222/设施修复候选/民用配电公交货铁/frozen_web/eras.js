'use strict';
// 城市形态和科技树分开记录。科技是上限，建成的街区会在政权更替后保留。
const cityAges=[
 ['岩居营地','岩洞、火塘和采集地','掌握木工或精耕'],
 ['草屋聚落','草顶圆屋、土径、耕地','掌握工艺和精耕，开垦第一块田'],
 ['农耕村庄','木梁长屋、农庄、工坊','掌握冶金和石工，建立工坊'],
 ['石砌城镇','瓦顶石屋、集市和石板街','掌握商贸制度和教育，建成市场与研究院'],
 ['商贸城邦','连排商铺、砖楼与广场','掌握机械动力，或让民用机械工坊完成试产'],
 ['工业城市','厂房、公寓与机动车道','掌握电力与铁路，连通相邻铁轨并向住户或企业实际送电'],
 ['电气都会','公寓群、电车与路灯','有电力、铁路、研究院、市场及至少 20 人，掌握人造卫星或核物理'],
 ['繁华都市','摩天楼、商业中心和空中交通','已抵达城市发展的最高阶段']
];
const firstNeeds={farm:'farming',wood:'woodcraft',workshop:'woodcraft',academy:'woodcraft',council:'census',watchtower:'woodcraft',clinic:'medicine',market:'farming'};
let cityRevision=0,fastAge=null,nightView=false;
const wilderness=()=>economy.origin==='wild';
function siteReady(type,t){
 const need=wilderness()&&firstNeeds[type];
 return !need||(t?t.knowledge.includes(need):tribes.some(g=>g.knowledge.includes(need)));
}
function campOrigin(){return {x:W/2-6,y:H/2};}
function seedWilderness(){
 const n=Number($('initial').value),count=Math.ceil(n/8),o=campOrigin();
 const centers=[o,{x:W/2+14,y:H/2-9},{x:W/2-19,y:H/2+13},{x:W/2+12,y:H/2+15}];
 const around=[[-2,-2],[2,-2],[-4,1],[1,2],[4,1],[0,-5],[-5,-4]];
 const used=[];
 function shelter(x,y,cave){
  if(used.some(b=>Math.hypot(b.x-x,b.y-y)<3)||y===H/2||y===H/2-1||waterways().some(r=>x<=r+1&&x+1>=r-1))return false;
  const b=makeBuilding('house',x,y,true);
  if(!b)return false;
  b.stage=0;b.shelter=cave?'cave':'lean';used.push(b);
  // 每个营地从有野生果实、水源和林木的土地开始，没有人工农田。
  for(let dz=-3;dz<=4;dz++)for(let dx=-3;dx<=4;dx++){
   const c=cellAt(x+dx,y+dz);
   if(!c||c.building||waterways().includes(c.x))continue;
   const hash=Math.abs(c.x*71+c.y*117)%17;
   if(hash<6){c.foodCap=Math.max(c.foodCap,6);c.food=Math.max(c.food,4.5);}
   if(hash>12){c.woodCap=Math.max(c.woodCap,5);c.wood=Math.max(c.wood,4);}
   if(Math.hypot(dx-.5,dz-.5)<2.25)c.wood=Math.min(c.wood,1);
  }
  return true;
 }
 // With dozens of camps, do not stack every shelter around four fixed points.
 // Favor natural edible ground on the same bank and leave independent gathering areas.
 if(count>24){
  const sites=[];
  for(let y=5;y<H-6;y+=6)for(let x=5;x<W-6;x+=7){
   if(y===H/2||y===H/2-1||waterways().some(r=>x<=r+2&&x+2>=r-1))continue;
   if(groundHeight(x,y)>.45||groundHeight(x+1,y)>.45||groundHeight(x,y+1)>.45||groundHeight(x+1,y+1)>.45)continue;
   let resource=0;
   for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
    const tile=cellAt(x+dx,y+dy);
    if(!tile||tile.water||groundHeight(tile.x,tile.y)>.45||waterways().includes(tile.x))continue;
    if(waterways().some(r=>r>Math.min(x,tile.x)&&r<Math.max(x,tile.x)))continue;
    resource+=Math.min(8,tile.food)/(1+.2*Math.hypot(dx,dy));
   }
   sites.push({x,y,resource});
  }
  sites.sort((a,b)=>b.resource-a.resource||a.y-b.y||a.x-b.x);
  for(const q of sites){
   if(used.length>=count)break;
   shelter(q.x,q.y,used.length%3===0);
  }
 }
 for(let j=0;j<around.length&&used.length<count;j++){
  const [dx,dy]=around[j];
  for(let i=0;i<centers.length&&used.length<count;i++){
   if(j===0&&i>0&&used.length<Math.min(3,count))continue;
   const q=centers[i];
   shelter(q.x+dx,q.y+dy,j===0||i>0&&j===1);
  }
 }
 for(let y=4;y<H-4&&used.length<count;y+=4)for(let x=3;x<W-4&&used.length<count;x+=5)shelter(x,y,(x+y)%3===0);
}
function homeSize(b){
 if(b?.type==='house'&&b.urban?.proposal===b.apartment142?.project&&[24,32,48,64].includes(b.apartment142?.beds))return Math.max(b.apartment142.beds,[8,8,9,10,12,15,20,26][b.stage||0]);
 return b?.type==='house'?(wilderness()?[8,8,9,10,12,15,20,26][b.stage||0]:[8,8,8,10,12,15,20,26][b.stage||0])+homeRoomBeds26(b):0;
}
function buildingName(b){
 if(b.landmark)return '滨江观景塔';
 if(b.farmMall)return '空中农场 · 商业街';
 if(b.type!=='house')return buildingTypes[b.type].name;
 const stage=cityStage(b);
 if(stage===0&&wilderness())return b.shelter==='cave'?'天然岩洞':'树枝窝棚';
 return ['民居','茅草屋','木构农舍','石砌宅院','商住楼','工人公寓','高层公寓','都市住宅'][stage];
}
function potentialStage(t,m,local){
 const has=k=>t.knowledge.includes(k),built=type=>local.some(b=>b.type===type);
 if(!has('woodcraft')&&!has('farming'))return 0;
 if(!has('craft')||!has('farming')||!built('farm'))return 1;
 if(!has('metal')||!has('masonry')||!built('workshop'))return 2;
 if(!has('trade')||!has('education')||!built('market')||!built('academy'))return 3;
 if(!has('machinery')&&!industrialWorkshopReady11(t))return 4;
 if(!has('power')||!has('rail')||![...railways].some(k=>cellTribe(cells[k])===t&&streetEdges[k]?.some(b=>railways.has(b)))||!(t.grid?.delivered>0))return 5;
 return m.length>=20&&(has('satellite')||has('nuclear'))?7:6;
}
function cityStage(b){
 if(b.stage!=null)return b.stage;
 const t=cellTribe(cellAt(b.x,b.y));
 if(wilderness())return Math.min(2,t?.urban||0);
 return Math.max(2,tribeEra(t),t?.urban||0);
}
function citySummary(){
 let top=0;
 for(const b of buildings)top=Math.max(top,cityStage(b));
 return top;
}
function cityCenter(stage=citySummary()){
 const hub=campOrigin();
 let best=Infinity,target=hub;
 for(const b of buildings){
  if(cityStage(b)!==stage)continue;
  const score=dist(b,hub)+(b.type==='house'||b.type==='market'?0:6);
  if(score<best){best=score;target={x:b.x+.5,y:b.y+.5};}
 }
 return target;
}
// 市政只下订单。居民在自己的行动回合中负责备料、运输和施工。
function planUrban(t,m,local){
 const potential=potentialStage(t,m,local);
 const possible=Math.max(potential,Math.min(t.urban||0,local.reduce((n,b)=>Math.max(n,cityStage(b)),0)));
 if(possible!==(t.urban||0))trace11(t,'城市',cityAges[t.urban||0][0]+' 的技术或设施条件变化','可建设阶段为 '+cityAges[possible][0]+'，保留既有建筑');
 t.urban=possible;
 const level=t.urban;
 if(!level)return;
 const canRedevelop=b=>b.type==='farm'&&!b.farmMall&&level>=6&&t.knowledge.includes('greenhouse')&&dist(b,campOrigin())<13;
 const sites=local.filter(b=>b.works||(!b.roomWork26||day-b.roomWork26.last>16)&&(canRedevelop(b)||(['house','market','clinic','council','academy','workshop','school'].includes(b.type)&&cityStage(b)<level)));
 const center=campOrigin();
 const occupancy=new Map();for(const p of m)if(p.home)occupancy.set(p.home,(occupancy.get(p.home)||0)+1);
 const rank=b=>b.type==='house'&&level>=5&&(occupancy.get(b.id)||0)>=homeSize(b)&&cityStage(b)<level?-1:b.type==='house'||canRedevelop(b)?1:0;
 sites.sort((a,b)=>Number(!!b.works)-Number(!!a.works)||rank(b)-rank(a)||dist(a,center)-dist(b,center));
 const pool=m.filter(p=>p.age>=30&&p.health>25&&!campaignAssignment(p)&&p.food>=2&&!t.outpost?.crew?.includes(p.id));
 let slots=Math.min(7,Math.ceil(m.length/16)),workers=Math.min(15,Math.ceil(pool.length*.2));
 for(const b of sites){
  if(!slots||!workers||!pool.length)break;
  const from=cityStage(b),next=canRedevelop(b)?6:from+1;
  if(!b.works){
   if(from>=level||next>7||t.construction<1)continue;
   const cost=next>=5?1.8:1;
   if(t.construction<cost)continue;
   t.construction-=cost;
   b.works={start:day,to:next,need:next>=6?6:next>=4?4:2,done:0,wood:next>=5?1.4:.65,delivered:0,builders:[],shifts:[],last:day};
   cityRevision++;
  }
  const j=b.works;
  if(j.to>level){j.delayed=true;continue;}
  j.owner=t.id;
  if(day-j.last>14)j.delayed=true;
  const rate=p=>dist(p,b)+(p.rebuild===b.id?-12:0)+(finance(p).job?6:0)+(p.role===2?-2:0)-(p.wood>=.65?2:0);
  const ranked=pool.map(p=>({p,value:rate(p)})).sort((a,b)=>a.value-b.value);
  const quota=Math.min(workers,ranked.length,j.need-j.done,j.to>=4?3:2);
  for(const {p} of ranked.slice(0,quota)){
   p.newSite=b.id;
   pool.splice(pool.indexOf(p),1);
   workers--;
  }
  slots--;
 }
}
function renovationChoice(p,choices){
 if(!p.rebuild||p.food<2||p.energy<.22||p.age<30||campaignAssignment(p))return;
 const b=buildings.find(o=>o.id===p.rebuild),j=b?.works,t=tribeOf(p);
 if(!j||j.owner!==t?.id)return;
 const label=b.type==='farm'?'空中农场与商业街':cityAges[j.to][0],left=j.wood-j.delivered;
 choices.push({name:'建设城镇',score:finance(p).job?9.8:11.6,
  reason:`${label}改建 · ${buildingName(b)} #${b.id}，${left>.001?'缺木材 '+left.toFixed(1):'还需 '+(j.need-j.done)+' 个工日'}`,
  perform:()=>{
   if(left>.001&&p.wood<Math.min(left,.12)){
    const s=ensureStock(t);
    if(s.wood<.12){forage(p,'wood');p.last='为工地备料 · '+p.last;return;}
    if(dist(p,t)>2.5){moveToward(p,t.x,t.y,3);p.last='去公库领取木料';return;}
    const n=Math.min(left,s.wood);s.wood-=n;p.wood+=n;
    p.last=`公库领料 ${n.toFixed(2)} 木材 → 工地 #${b.id}`;return;
   }
   if(dist(p,b)>2.2||waterways().some(x=>(p.x-x)*(b.x-x)<0)){
    moveToward(p,b.x,b.y,3);
    p.last=`${left>.001?'运送木材':'赶往工地'} → ${buildingName(b)} #${b.id}`;
    return;
   }
   p.scene={kind:'build',site:[b.x,b.y]};j.last=day;j.delayed=false;
   if(!j.builders.includes(p.id))j.builders.push(p.id);
   if(left>.001){
    const n=Math.min(left,p.wood);p.wood-=n;j.delivered+=n;
    p.last=`卸下 ${n.toFixed(2)} 木材 · 工地 #${b.id}`;
    return;
   }
   const fund=t.nation?.fund;
   const wage=moveCash(fund?.money>=.65?fund:ensureStock(t),p,.65);
   if(wage)recordCash(p,wage,'改建劳务');
   j.shifts.push({day,id:p.id,x:p.x,y:p.y,wage});
   j.done++;cityRevision++;
   p.last=`${label} · 工地 #${b.id} · ${j.done}/${j.need} 工日 · 劳务 ${moneyText(wage)} 币`;
   if(j.done===j.need){
    b.stage=j.to;b.rebuilt=day;b.engineer=p.id;
    if(b.type==='farm'&&j.to>=6)b.farmMall=true;
    if(j.to===7&&['house','market','council'].includes(b.type)&&dist(b,campOrigin())<10&&!buildings.some(o=>o.landmark)){
     b.landmark=true;
     civilizationEvent('地标',`${p.name} 和工友建成滨江观景塔，底层商住区对居民开放。`);
    }
    (b.upgrades??=[]).push({...j,end:day});
    delete b.works;
    memory(p,`参与完成 ${buildingName(b)} #${b.id} 的改建`);
    if(b.stage>=5)civilizationEvent('改建',`${t.name} 的 ${j.builders.map(i=>registry.get(i)?.name).join('、')} 完成 ${buildingName(b)} #${b.id}。`);
   }
  }});
}
function establishNation(t,m,local){
 if(!t.nation&&t.pressure11?.stateReady&&m.length>=28&&t.knowledge.includes('law')&&t.knowledge.includes('census')&&local.some(b=>b.type==='market'||b.type==='council')){
  const name=t.name.replace(/部落$/,'');
  const seat=local.find(b=>b.type==='council')||local.find(b=>b.type==='market');
  t.nation={day,name:name+'国',capital:name+'市',x:seat.x,y:seat.y,foundedBy:t.leader,invested:0};
  t.name=t.nation.name;trace11(t,'立国','人口、治理、财政与成文法条件齐备','首都设在'+t.nation.capital);
  civilizationEvent('立国',`${t.name} 颁布成文法，${m.length} 名居民登记入籍。首都设在${t.nation.capital}。`);
 }
 if(!t.nation)return;
 const districts=new Map(),n=t.nation,s=ensureStock(t);
 for(const p of m){
  const b=buildings.find(b=>b.id===p.home)||p;
  const key=dist(n,b)<7?'首都核心区':b.x<W/2?'西岸区':'东岸区';
  const a=districts.get(key)||{key,pop:0,short:0};
  a.pop++;a.short+=Number(p.food<2);districts.set(key,a);
 }
 n.regions=[...districts.values()];
 const need=local.filter(b=>b.works).length;
 const spending=Math.min(Math.max(0,s.money-12)*.018,need*.34);
 n.invested+=spending;n.daily=spending;(n.fund??={money:0}).money+=spending;
 s.money-=spending;
 if(spending&&t.report)t.report.infrastructure=spending;
}
function updateUrban(){
 const local=new Map();
 for(const b of buildings){
  const t=cellTribe(cellAt(b.x,b.y));
  if(!t)continue;
  if(!local.has(t))local.set(t,[]);
  local.get(t).push(b);
  if(b.stage==null)b.stage=wilderness()?Math.min(2,t.urban||0):Math.max(2,tribeEra(t));
 }
 for(const [t,plots] of local){
  const m=livingMembers(t);
  if(polityCanGovern24(t,m)){establishNation(t,m,plots);planUrban(t,m,plots);}
 }
 for(const p of people){p.rebuild=p.newSite||null;delete p.newSite;}

}
function resetUrban(){
 fastAge=null;ageSpeed=null;nightView=false;cityRevision++;
}
function recordUrban(){
 const timeline=economy.epochs??=[];
 const stage=citySummary();
 if(timeline.length&&stage<=timeline.at(-1).stage)return;
 const point=cityCenter(stage);
 const entry={day,stage,point,pop:people.length,roads:roads.size,count:buildings.length};
 timeline.push(entry);
 if(timeline.length>1)civilizationEvent('时代',`${cityAges[stage][0]} · ${cityAges[stage][1]}，全境已有 ${buildings.length} 座建筑。`);
 if(fastAge!=null&&stage>=fastAge){running=false;stopAgeRun();}
}


function requestBuilding(type,x,y){
 const need=buildingTypes[type].unlock||firstNeeds[type];
 const byLand=cellTribe(cellAt(x,y));
 const t=activeTribes().filter(q=>!need||q.knowledge.includes(need))
  .sort((a,b)=>(a===byLand?-1:b===byLand?1:dist(a,{x,y})-dist(b,{x,y})))[0];
 if(!t){$('buildHint').textContent='尚无具备这项技术的聚落';return;}
 const price=buildingTypes[type].cost,wood=Math.ceil(price/8);
 const j={x,y,type,why:'玩家委托',request:price,id:t.leader,wood,cost:0,need:wood+2,start:day,done:0,builders:[]};
 buildPoints-=price;
 if(t.project)(t.orders??=[]).push(j);else t.project=j;
 civilizationEvent('规划',`${t.name} 接受了${buildingTypes[type].name}委托，需 ${wood} 木料、${j.need} 工日。`);
 selectBuild('inspect');
 $('buildHint').textContent=`${t.name} 已接单 · 查看「文明」跟进施工`;
 groundCache=null;cityRevision++;saveWorld(false,true);render();
}
function nationPanel(t){
 if(!t)return '';
 const n=t.nation,m=livingMembers(t);
 if(!n)return box('从聚落到国家',pair('人口',m.length+' / 28')+
 ['census','law'].map(k=>pair(technology.find(v=>v.id===k).name,t.knowledge.includes(k)?'已掌握':'尚未掌握')).join('')+
 pair('辖区有市场或议事厅',buildings.some(b=>['council','market'].includes(b.type)&&cellTribe(cellAt(b.x,b.y))===t)?'已建成':'待建造'));
 return box(escapeHTML(n.name)+' · '+constitutions[t.system||'clan'][0],
  pair('首都 · 第 '+n.day+' 天立国',`<button class="link" onclick="lookAtSite(${n.x},${n.y},24)">${escapeHTML(n.capital)} ›</button>`)+
  pair('现任领袖',personLink(t.leader))+
  pair('公民 / 累计招徕移民',m.length+' / '+(t.incoming||0))+
  pair('建设基金 / 今日拨付',moneyText(n.fund?.money||0)+' / '+moneyText(n.daily||0)+' 币')+
  n.regions.map(a=>pair(a.key,a.pop+' 人 · 缺粮 '+a.short+' 人')).join(''));
}
function lookAtSite(x,y,d=12){
 stopReplay();cancelRoute();camera.follow=false;trackedTrip=null;
 if(valley3D?.active)valley3D.focus(x,y,d);
 else focusAt({x,y},d>=20?2:3);
 render();
}
function cityWorks(t){
 const active=buildings.filter(b=>b.works?.owner===t.id);
 const past=buildings.filter(b=>b.upgrades?.at(-1)?.owner===t.id).sort((a,b)=>b.rebuilt-a.rebuilt).slice(0,4);
 const row=b=>{
  const j=b.works||b.upgrades.at(-1);
  const team=people.filter(p=>p.rebuild===b.id);
  return `<div class="jobSite">${pair(`<button class="link" onclick="lookAtSite(${b.x},${b.y},14)">${buildingName(b)} #${b.id} ›</button>`,cityAges[j.to][0])}
  ${b.works?meter('已运木料 '+j.delivered.toFixed(2)+' / '+j.wood+' · 工日 '+j.done+' / '+j.need,j.done,j.need):`<small>第 ${j.end} 天竣工 · ${j.shifts.length} 工日</small>`}
  <small>${b.works?(j.delayed?'等待补给或人手 · ':'')+'在岗 ':'参与 '}${(b.works?team.map(p=>p.id):j.builders).map(personLink).join(' ')||'等待派工'}</small></div>`;
 };
 return box('居民营建 · '+active.length+' 处改建',pair('聚落技术允许建设',cityAges[t.urban||0][0])+
  (active.length||past.length?[...active,...past.filter(b=>!b.works)].slice(0,6).map(row).join(''):'<small>居民需要先筹集木料和建设力，抵达现场后才会计入工日。</small>')+
  (t.orders?.length?pair('排队委托',t.orders.length+' 项'):''));
}
function plotHistory(b){
 const j=b.works||b.upgrades?.at(-1)||b.project;
 if(!j)return '';
 return `<p>${b.works?'改建中':'上次施工'} · ${j.done} / ${j.need} 工日 · 木材 ${(j.delivered??j.wood).toFixed(2)} / ${j.wood}<br>${j.builders.map(personLink).join(' ')||'尚未进场'}</p>`+
 (j.shifts||[]).slice(-6).map(s=>`<small>第 ${s.day} 天 · ${personLink(s.id)} · 到场 (${s.x}, ${s.y}) ${s.wage!=null?' · 劳务 '+moneyText(s.wage)+' 币':''}</small><br>`).join('');
}


let albumIndex=0,albumTimer=0,ageSpeed=null;
function paintAge(){
 const stage=citySummary();
 const n=activeTribes().filter(t=>t.nation).length;
 $('ageName').textContent=cityAges[stage][0];
 $('ageSteps').innerHTML=cityAges.map((a,i)=>`<i class="${i<=stage?'built':''}"></i>`).join('');
 $('ageBadge').title=cityAges[stage][1]+' · '+cityAges[stage][2];
 $('ageFast').disabled=stage>=7;
 $('ageFast').textContent=fastAge!=null?'停止推进':'下一时代 ›';
 $('ageLight').textContent=nightView?'日景':'夜景';
 $('ageLight').hidden=!valley3D?.active;
 $('ageBadge').classList.toggle('finalAge',stage===7);
 $('mapStatus').textContent=`${n} 国家　${activeTribes().length-n} 聚落　${economy.firms.length} 企业`;
}
function nextCityAge(){
 if(fastAge!=null){stopAgeRun();running=false;render();return;}
 if(citySummary()>=7||!people.length)return;
 ageSpeed=$('speed').value;
 fastAge=citySummary()+1;
 stopReplay();cancelRoute();endCentury17();
 $('speed').value='8';schedule();running=true;render();
}
function stopAgeRun(){
 fastAge=null;
 if(ageSpeed&&browserGame){$('speed').value=ageSpeed;ageSpeed=null;schedule();}
}
function toggleLight(){
 nightView=!nightView;
 if(valley3D?.active)valley3D.mark();
 paintAge();
}
function showAge(i){
 albumIndex=clamp(i,0,eraAlbum.length-1);
 const frame=eraAlbum[albumIndex],age=cityAges[frame.stage];
 paintEpoch17(albumIndex);
 $('albumTitle').textContent=(frame.current?'现况 · ':'')+age[0];
 $('albumStory').textContent=age[1];
 $('albumMeta').textContent='第 '+frame.day+' 天'+(albumIndex?' · 距前次记录 '+(frame.day-eraAlbum[albumIndex-1].day)+' 天':'');
 $('albumTrack').innerHTML=eraAlbum.map((f,k)=>`<button onclick="pauseAlbum();showAge(${k})" class="${k===albumIndex?'now':''}">${f.current?'现况':cityAges[f.stage][0]} · ${f.day} 天</button>`).join('');
}
function pauseAlbum(){
 clearInterval(albumTimer);albumTimer=0;
 $('albumPlay').textContent='播放变迁';
}
function playAlbum(){
 if(albumTimer){pauseAlbum();return;}
 if(albumIndex===eraAlbum.length-1)showAge(0);
 $('albumPlay').textContent='暂停播放';
 albumTimer=setInterval(()=>{
  showAge(albumIndex+1);
  if(albumIndex>=eraAlbum.length-1)pauseAlbum();
 },2100);
}
function openAges(){
 if(running){running=false;stopAgeRun();render();}
 const st=citySummary();
 $('cityGoal').textContent=`本局 · ${cityAges[st][0]}　${cityAges[st][2]}${st<7?'，居民还需备料并到场施工。':''}`;
 prepareAlbum17();
 $('cityAlbum').showModal();
 $('cityAlbum').onclose=pauseAlbum;
 pauseAlbum();showAge(eraAlbum.length-1);
}
function closeAges(){pauseAlbum();$('cityAlbum').close();}
function visitSkyline(){
 const stage=citySummary(),p=cityCenter(stage);
 if(valley3D&&!valley3D.active)valley3D.enable(true);
 lookAtSite(p.x,p.y,stage>=5?34:18);
}


function urbanSprite(ctx,b,rect,poly){
 const era=cityStage(b),x=b.x*20,y=b.y*20,w=b.w*20,h=b.h*20,u=x+w*.5,v=y+h*.5;
 if(V10_UTILITIES[b.type]){const info=V10_UTILITIES[b.type],s=economy.utilities10?.sites?.[b.id];rect(x+2,y+2,w-4,h-4,'#344c53');rect(x+5,y+5,w-10,h-10,info.color);rect(x+6,y+h-12,w-12,6,s?.day===day?'#baffbc':'#846d57');ctx.fillStyle='#112830';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(info.name,u,v+4);return true;}
 if(b.type==='house'&&era<2){
  dot(ctx,u,v+13,21,6,'#29392677');
  if(era===0&&b.shelter==='cave'){
   poly([[x,y+h-5],[x+3,y+13],[u-7,y+1],[u+9,y+3],[x+w,y+20],[x+w,y+h-5]],'#726758');
   poly([[x+3,y+13],[u-7,y+1],[u+9,y+3],[u+5,y+13],[x+3,y+21]],'#b8aa8c');
   dot(ctx,u,v+6,10,11,'#362c27');
   rect(u-9,v+4,18,12,'#302523');
   rect(x+3,v+7,7,6,'#a5957f');
  }else if(era===0){
   poly([[x,v+13],[u,y+1],[x+w,v+13]],'#805234');
   poly([[u-8,v+13],[u,y+10],[u+8,v+13]],'#493125');
   poly([[u,y+1],[u+11,y+4],[x+w,v+13],[u+14,v+14]],'#cea560');
  }else{
   rect(x+6,v-1,w-12,17,'#c28a51');rect(u-4,v+4,8,12,'#634025');
   poly([[x,v+2],[u,y-2],[x+w,v+2],[x+w-3,v+6],[x+3,v+6]],'#8c5a33');
   poly([[x,v],[u,y-2],[x+w,v]],'#e6b557');
   rect(u-1,y-4,2,9,'#754a26');
  }
  if(b.shelter==='cave'||b.id%3===0){dot(ctx,u+8,v+15,5,3,'#b8522b');dot(ctx,u+8,v+12,2,4,'#ffce48');}
  return true;
 }
 if(!b.farmMall&&(era<4||!['house','council','market','clinic'].includes(b.type)))return false;
 const floors=era===7?7+b.id%4:era===6?5:era===5?3:2;
 const top=y+h-7-floors*5;
 rect(x+4,top,w-8,floors*5+5,era===4?'#ac6647':era===5?'#536573':'#194659');
 rect(x+4,top,5,floors*5+5,'#466a7d');
 for(let i=0;i<floors;i++)for(let j=0;j<4;j++)rect(x+10+j*(w-15)/4,top+5*i+1,(w-15)/4-1,3,
  i%4===0&&era>5?'#ffe292':era===4?'#dec495':'#7fc5d2');
 rect(x+2,top-2,w-4,4,era===4?'#723a2b':'#acbbc2');
 if(era>5){rect(u-8,top-6,16,5,'#435d6e');rect(u,top-14,2,9,'#4a565e');rect(u,top-15,2,2,'#ff5960');}
 rect(x+4,y+h-7,w-8,3,era===4?'#f7c378':'#59e2c4');
 rect(u-5,y+h-5,10,4,'#10333d');
 return true;
}

