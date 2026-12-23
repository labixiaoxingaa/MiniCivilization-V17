'use strict';

const ancestries = [
    { id: 'river', name: '溪裔', color: '#c5e2cb', specialty: '农耕', benefit: '食物采集 +10%' },
    { id: 'forest', name: '林裔', color: '#a8cf8a', specialty: '林业', benefit: '木材采集 +10%' },
    { id: 'stone', name: '岩裔', color: '#e1bd91', specialty: '工艺', benefit: '研究贡献 +10%' },
];
const technology = [
    // —— 民生与经济 ——
    { id: 'farming', name: '精耕', cost: 15, requires: [], effect: '食物采集 +25%' },
    { id: 'woodcraft', name: '木工', cost: 15, requires: [], effect: '木材采集 +25%' },
    { id: 'irrigation', name: '灌溉', cost: 25, requires: ['farming'], effect: '领地农田恢复 +30%，减轻干旱', unlocks: 'waterwheel' },
    { id: 'medicine', name: '医药', cost: 22, requires: [], effect: '可建医馆，吃饱并在家休养时恢复更快' },
    { id: 'craft', name: '工艺', cost: 24, requires: ['woodcraft'], effect: '掌握木器制作和家具加工' },
    { id: 'education', name: '教育', cost: 32, requires: ['craft'], effect: '每次技术研究贡献 +25%', unlocks: 'school' },
    { id: 'trade', name: '商贸制度', cost: 28, requires: ['farming'], effect: '开启部落间贸易，互通有无' },
    { id: 'masonry', name: '石工', cost: 40, requires: ['metal'], effect: '建筑耐久提升，民居容量扩大', unlocks: 'quarry' },
    { id: 'astronomy', name: '天文', cost: 45, requires: ['education'], effect: '研究效率进一步提升' },
    { id: 'sailing', name: '造船', cost: 38, requires: ['woodcraft'], effect: '可跨河拓荒，扩张更快' },
    { id: 'ritual', name: '祭祀礼制', cost: 26, requires: ['farming'], effect: '解锁神庙，信仰凝聚、安定民心', unlocks: 'temple' },
    // —— 防灾科技（文明进步可降低乃至避免部分灾害危害）——
    { id: 'greenhouse', name: '温室农艺', cost: 30, requires: ['irrigation'], effect: '大幅减轻干旱与霜冻的减产' },
    { id: 'quarantine', name: '防疫制度', cost: 34, requires: ['medicine', 'education'], effect: '瘟疫伤亡与传播大幅降低' },
    { id: 'seismic', name: '抗震营造', cost: 38, requires: ['masonry'], effect: '建筑抗震抗洪，山崩洪涝损失锐减' },
    // —— 军事科技线（决定战争形态：冷兵器→热兵器→火炮→核武）——
    { id: 'metal', name: '冶金', cost: 36, requires: ['craft'], effect: '冷兵器军备：攻击与驻防能力提升', unlocks: 'mine' },
    { id: 'fort', name: '防御工事', cost: 31, requires: ['woodcraft'], effect: '部落防守实力 +30%', unlocks: 'wall' },
    { id: 'gunpowder', name: '火药', cost: 46, requires: ['metal'], effect: '迈入热兵器时代：远程火器打击', unlocks: 'arsenal' },
    { id: 'firearm', name: '火枪', cost: 58, requires: ['gunpowder'], effect: '火枪部队：射程与杀伤大幅提升' },
    { id: 'artillery', name: '火炮', cost: 88, minPop: 12, requires: ['firearm', 'masonry'], effect: '火炮轰击：范围杀伤，摧毁城防', unlocks: 'foundry' },
    { id: 'machinery', name: '机械动力', cost: 150, minPop: 15, minAcademy: 1, requires: ['metal', 'masonry', 'education'], effect: '机械生产、车辆制造与运输能力提升' },
    { id: 'nuclear', name: '核物理', cost: 260, minPop: 20, minAcademy: 1, requires: ['machinery', 'education'], effect: '解锁核设施，步入核时代', unlocks: 'reactor' },
    { id: 'nuke', name: '核武器', cost: 340, minPop: 26, minAcademy: 2, requires: ['nuclear'], effect: '核威慑：毁灭性大范围打击' },
    // —— 航空航天线（科技文明的顶点：从火箭到登月）——
    { id: 'rocketry', name: '火箭技术', cost: 120, minPop: 12, minAcademy: 1, requires: ['astronomy', 'metal'], effect: '开启航天探索，研制火箭推进器' },
    { id: 'satellite', name: '人造卫星', cost: 180, minPop: 16, minAcademy: 1, requires: ['rocketry'], effect: '轨道观测与通信，研究效率跃升' },
    { id: 'moon', name: '载人登月', cost: 260, minPop: 22, minAcademy: 2, requires: ['satellite'], effect: '登月壮举：文明声望与科学飞跃' },
    // —— 科学延伸：化学与生物 ——
    { id: 'chemistry', name: '化学', cost: 70, requires: ['metal', 'education'], effect: '元素与反应：材料、医药新突破' },
    { id: 'biology', name: '生物学', cost: 85, requires: ['medicine', 'education'], effect: '遗传与进化：人口与粮食科学跃升' },
    // —— 海洋探索 ——
    { id: 'navigation', name: '航海', cost: 100, minAcademy: 1, requires: ['sailing', 'astronomy'], effect: '跨海远航：发现新大陆与海上航线' },
];
const tribeColors = ['#f2c770','#76c5a3','#83addc','#c38ed9','#e39580','#aacb75','#e9a8bf','#d0c9a5'];
const CULTURES = ['溪谷农耕','山林狩猎','金石工艺','河畔商贸','游牧迁徙','陶土陶艺','星象祭祀','坞堡军事'];
const FAITH_NAMES = ['星辰教','大地母神','河神信仰','先祖崇拜','光明教','月神教','火神教','丰收女神'];
const FAITH_DOCTRINES = ['丰饶','战争','智慧','和谐','秩序','自由'];
function pickCulture() { return CULTURES[Math.floor(random() * CULTURES.length)]; }
let tribes = [], diplomacy = {}, territory = [], claims = {}, nextTribeId = 1, tribesById = null;
let warsStarted = 0, battles = 0, techDiscoveries = 0, civilizationLog = [], activityLog = [];
let victory = null, greatPeople = [], wondersBuilt = [], lastGreatDay = -1e9, rocketLaunch = null;
let warCampaigns=[],nextCampaignId=1,focusedCampaign=null;
let mapLayer = 'activity', factionFilter = 'all', activityFilter = '', peopleFilter = '';
let thinkingResident = null, lastDecisionAt = '', latestCivilizationDay = 0;
let archiveId = '', latestAnimatedResident = null;
let archivePending = [], archiveSending = false;
function newArchiveId(){return new Date().toISOString().replace(/[-:.TZ]/g,'')+'-'+Math.random().toString(36).slice(2,10);}

function ancestryOf(p) { return ancestries.find(a => a.id === p.ancestry) || ancestries[0]; }
function tribeOf(p) {
 if(p?.tribeId==null)return null;
 if(!tribesById)tribesById=new Map(tribes.map(t=>[t.id,t]));
 return tribesById.get(p.tribeId)||null;
}
let turnMembers163=null;
// Preserve people order and return fresh arrays because callers sort/mutate lists.
let membership17=null;
function setResidentTown17(p,id){
 if(p.tribeId!==id){membership17=null;if(turnMembers163)turnMembers163.list=null;}
 p.tribeId=id;
}
function townRoster17(id){
 if(!membership17||membership17.source!==people||membership17.size!==people.length||membership17.day!==day){
  const groups=new Map();
  for(const p of people){
   if(p.tribeId==null)continue;
   if(!groups.has(p.tribeId))groups.set(p.tribeId,[]);
   groups.get(p.tribeId).push(p);
  }
  membership17={groups,size:people.length,day,source:people};
 }
 return membership17.groups.get(id)||[];
}
function livingMembers(t){
 if(people.length>250)return townRoster17(t.id).filter(p=>p.alive);
 const memo=turnMembers163;
 if(memo&&memo.id===t.id&&memo.n===people.length&&memo.actor.tribeId===memo.home){
  if(memo.list)return memo.list.filter(p=>p.alive&&p.tribeId===t.id);
 }
 const result=[];
 for(const p of people)if(p.alive&&p.tribeId===t.id)result.push(p);
 if(memo&&memo.id===t.id&&memo.actor.tribeId===memo.home){memo.list=result.slice();memo.n=people.length;}
 return result;
}
// —— 社会阶层：财富、职业与出身共同决定身份，阶层影响生计、民心与社会流动 ——
function classOf(p){if(!p)return '平民';if(p.age<30)return '孩童';if(netAssets(p)>=60)return '富商';if(netAssets(p)>=24)return '富户';if(p.role===8)return '商人';if(p.role>=2&&p.role<=7)return '工匠士人';if(netAssets(p)<4)return '贫民';if(p.role===0)return '农夫';return '平民';}
function classDynamics(){
    for(const p of people){
        if(!p.alive||p.age<30)continue;
        const c=classOf(p);
        if(c==='贫民')p.mood=clamp(p.mood-.004,0,1);
        else if(c==='富商')p.mood=clamp(p.mood+.003,0,1);
        if(p.lastClass&&c!==p.lastClass){
            p.rethink=true;
            memory(p,`身份变化 · ${p.lastClass} → ${c}`);
            if(c==='富商'||c==='贫民')civilizationEvent('社会',`${p.name} 从${p.lastClass}变为${c}，现有 ${p.money.toFixed(2)} 币。`);
        }
        p.lastClass=c;
    }
}
// —— 宗教：神庙凝聚信仰，信仰差异在部落间传播并滋生隔阂 ——
function religionDynamics(){
    for(const t of activeTribes()){
        const temple=buildings.some(b=>b.type==='temple'&&Math.hypot(b.x-t.x,b.y-t.y)<14);
        if(temple)t.faith=clamp((t.faith??50)+.15,0,100);
        else if(random()<.5)t.faith=clamp((t.faith??50)-.12,0,100);
        if(!t.religion&&(t.faith??50)>=85&&t.knowledge.includes('ritual')){
            t.religion={name:FAITH_NAMES[Math.floor(random()*FAITH_NAMES.length)],doctrine:FAITH_DOCTRINES[Math.floor(random()*FAITH_DOCTRINES.length)],day};
            t.faith=clamp((t.faith??50)+3,0,100);
            civilizationEvent('宗教',`${t.name} 确立「${t.religion.name}」为官方信仰，教义崇尚${t.religion.doctrine}，信众虔诚日增。`);
        }

    }
    const active=activeTribes();
    for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
        const a=active[i],b=active[j],rel=relationOf(a.id,b.id);if(!rel||rel.state==='战争')continue;
        const gap=Math.abs((a.faith??50)-(b.faith??50));if(gap<22)continue;
        const hi=(a.faith??50)>(b.faith??50)?a:b,lo=hi===a?b:a;
        if(random()<.15){lo.faith=clamp((lo.faith??50)+(hi.faith-lo.faith)*.12,0,100);if(random()<.2)civilizationEvent('宗教',`${lo.name} 部分居民改信${hi.name}的信仰，两族文化渐趋交融。`);}
        if(gap>48){rel.hostility=clamp((rel.hostility||0)+.12,0,20);rel.tension=clamp((rel.tension||0)+.3,0,100);if(random()<.02)civilizationEvent('宗教',`${a.name} 与 ${b.name} 因信仰分歧互相敌视。`);}
    }
}
function civilizationEvent(type, message) {
    if(typeof economy!=='undefined'&&economy&&['立国','战争','和平','时代','科技','制度','选举','外交','合纵连横','重大事件'].includes(type))archive14(type,message);
    civilizationLog.unshift({ day, type, message });
    civilizationLog = civilizationLog.slice(0, 150);
    record(type, message);
    if (['重大事件','伟人','奇观','终局','文明胜利','立国','时代'].includes(type) && typeof showMajorBanner === 'function') showMajorBanner(type, message);
}
let launchHistory=[];
function spaceBase(t){
 return buildings.find(b=>b.type==='spaceport'&&(b.spaceOwner===t.id||!b.spaceOwner&&cellTribe(cellAt(b.x,b.y))?.id===t.id));
}
function spaceportSite(t){
 const blocked=reservedSites();
 const {w,h}=buildingTypes.spaceport;
 let site=null,best=Infinity;
 for(const c of cells){
  const {x,y}=c;
  const score=Math.hypot(x+(w-1)/2-t.x,y+(h-1)/2-t.y)+(cellTribe(c)?0:5);
  if(score>=best||!tileFree('spaceport',x,y))continue;
  let safe=true;
  for(let i=0;i<w;i++)for(let j=0;j<h;j++){
   const key=tileKey(x+i,y+j);
   if(blocked.has(key)||territory[key]&&territory[key]!==t.id)safe=false;
  }
  if(safe){site=c;best=score;}
 }
 return site?{x:site.x,y:site.y}:null;
}
function launchRocket(t,kind){
 const sp=spaceBase(t);
 if(!sp)return;
 const x=sp?sp.x+(sp.w-1)/2:t.x,z=sp?sp.y+(sp.h-1)/2:t.y;
 const event={day,x,z,kind,base:sp?.id,tribe:t.name};
 launchHistory.unshift(event);
 if(kind==='satellite')orbit16(t);
 launchHistory.length=Math.min(launchHistory.length,16);
 rocketLaunch={...event,start:Date.now()};
}
function launchPose(){
 if(!rocketLaunch)return null;
 const seconds=(Date.now()-rocketLaunch.start)/1000;
 if(seconds>=6){rocketLaunch=null;return null;}
 const elapsed=Math.max(0,seconds-.82);
 const rise=.5*6*elapsed**2/metres;
 return {seconds,rise,x:rocketLaunch.x,z:rocketLaunch.z,lean:0};
}
function replayLaunch(i){
 const event=launchHistory[i];
 if(!event)return;
 running=false;trackedTrip=null;camera.follow=false;
 stopReplay();
 $('eventBanner').classList.remove('show');
 rocketLaunch={...event,start:Date.now(),replaying:true};
 if(valley3D?.active)valley3D.focus(event.x,event.z,13);
 else focusAt({x:event.x,y:event.z},2);
 render();
}
function newTribe(name, x, y, parent = null) {
    const id = nextTribeId++;
    const t = { id, name, color: tribeColors[(id - 1) % tribeColors.length], x, y, founder: null,
        leader: null, founded: day, influence: 0, guards: 0, knowledge: [],
        research: {}, wins: 0, losses: 0, lastElection: -10, warFatigue: 0,
        stability: parent?60:72, policy: parent?.policy||null, policySince: day, leaderSkill: parent?.leaderSkill??.5,
        culture: parent ? parent.culture : '营地互助', faith: parent ? parent.faith : 35,
        construction: 0,
        stock: {food:0,wood:0,money:0,metal:0} };
    inheritScience(t,null);
    for (const other of tribes) {
        diplomacy[pairKey(id, other.id)] = { score: parent?.id === other.id ? 42 : 58, state: '中立', since: day, tension: 0 };
    }
    tribes.push(t);tribesById=null;
    return t;
}
function pairKey(a, b) { return +a<=+b?a+':'+b:b+':'+a; }
function relationOf(a, b) { if (a == null || b == null || a === b) return { score: 50, state: a === b && a != null ? '同部落' : '中立', since: 0, tension: 0 }; return diplomacy[pairKey(a, b)] || { score: 50, state: '中立', since: 0, tension: 0 }; }
function activeTribes() {
 return people.length>250?tribes.filter(t=>townRoster17(t.id).some(p=>p.alive)):tribes.filter(t=>livingMembers(t).length);
}
function changeDiplomacy(a, b, delta, reason = '', modelAgreement=false) {
    if (!a || !b || a === b) return;
    const rel = relationOf(a, b);
    if (!rel) return;
    // 战后仇恨让关系更容易再度恶化（负面事件被放大），并随时间缓慢消退。
    const grudge = (rel.grudges || 0) / 100;
    if (delta < 0) delta *= (1 + grudge * .8);
    rel.grudges = Math.max(0, (rel.grudges || 0) - .2);
    rel.score = clamp(rel.score + delta, 0, 100);
    if (rel.state === '战争') return;
    const prior = rel.state;
    rel.state = rel.alliance && rel.score > 42 && (rel.tension||0) < 75 ? '同盟' : rel.score<=35||(rel.tension||0)>=70?'敌对':rel.score>=78&&(rel.tension||0)<55?'同盟':'中立';
    if (rel.state !== prior) {
        rel.since = day;
        if (rel.state === '同盟') rel.alliance = true; else if (prior === '同盟') rel.alliance = false;
        const ta = tribes.find(t => t.id === a), tb = tribes.find(t => t.id === b);
        civilizationEvent('外交', `${ta.name} 与 ${tb.name} ${rel.state === '同盟' ? '结成同盟' : rel.state === '敌对' ? '关系恶化' : '恢复中立'}${reason ? '：' + reason : ''}`);
    }
}
function declareWar(a, b, reason, cascade = true) {
    // Only the initiator needs a full polity. Small communities are not immune as recipients.
    if(!polityCanExpand24(a))return false;
    const rel = relationOf(a.id, b.id);
    if (!rel || rel.state === '战争' || !livingMembers(a).length || !livingMembers(b).length) return false;
    rel.lastWarDay=day;rel.dispute=0;rel.state = '战争';rel.tension=Math.max(80,rel.tension||0);rel.score = Math.min(rel.score, 22);rel.since = day;rel.warScore=0;rel.truce=0;a.warFatigue = b.warFatigue = 0;warsStarted++;for(const p of [...livingMembers(a),...livingMembers(b)]){p.rethink=true;p.mood=clamp(p.mood-.1,0,1);}
    civilizationEvent('战争', `${a.name} 向 ${b.name} 宣战：${reason}`);createWarCampaign(a,b,reason);
    // 合纵连横：同盟义务让战争像连锁反应般扩散——防守方盟友共同抗敌，进攻方盟友也可能被卷入。
    if (cascade) {
        const allies = (t, exclude) => activeTribes().filter(o => polityCanExpand24(o) && o.id !== t.id && !exclude.has(o.id) && relationOf(t.id, o.id).alliance && relationOf(t.id, o.id).state === '同盟');
        const committed = new Set([a.id, b.id]);
        const dragged = [];
        const drag = (side, against, note) => {
            for (const o of side) {
                if (committed.has(o.id)) continue;
                if (relationOf(o.id, against.id).state === '战争') continue;
                committed.add(o.id); dragged.push(o.name);
                declareWar(o, against, note, false);
            }
        };
        drag(allies(b, new Set([a.id])), a, `履行与${b.name}的同盟义务，共同抗敌`);
        drag(allies(a, new Set([b.id])), b, `履行与${a.name}的同盟义务，随主战方参战`);
        if (dragged.length) civilizationEvent('合纵连横', `${a.name} 与 ${b.name} 的战争触发同盟义务：${dragged.join('、')} 被卷入冲突。`);
    }
    return true;
}
// Political settlement only: existing campaign records and settlement capacity.
function politicalTreaty(winner,loser,war,margin,rel){
    const gap=clamp(militaryEra(winner)-militaryEra(loser),-3,3);
    const wm=livingMembers(winner),lm=livingMembers(loser),total=people.filter(p=>p.alive).length;
    const homes=(list)=>new Set(list.filter(p=>p.age>=30&&p.home&&p.health>0&&!p.hunger&&
      buildings.some(b=>b.type==='house'&&b.id===p.home)).map(p=>p.home));
    const administration=homes(wm).size, resilience=homes(lm).size;
    const latest=new Map();
    for(const c of war?.captures||[])if([winner.id,loser.id].includes(c.owner))latest.set(c.key,c);
    const occupied=[...latest.values()].filter(c=>claims[c.key]===c.owner);
    const eligible=occupied.filter(c=>c.owner===winner.id&&cells[c.key]&&!cells[c.key].water&&
      wm.some(p=>p.age>=30&&p.home&&p.health>0&&!p.hunger&&dist(p,cells[c.key])<=8));
    const dominant=wm.length/Math.max(1,wm.length+lm.length)>=.60;
    const limited=Math.min(1+Math.max(0,gap),Math.floor(administration/2),4);
    const pressure=margin+gap, autonomy=resilience>=Math.max(2,administration/2);
    const retained=new Set(margin>0&&!rel.alliance&&pressure>=2
      ?eligible.sort((a,b)=>a.key-b.key).slice(0,limited).map(c=>c.key):[]);
    for(const c of occupied)if(!retained.has(c.key))claims[c.key]=c.owner===winner.id?loser.id:winner.id;
    const tributary=margin>0&&pressure>=4&&administration>=3&&!dominant&&!autonomy&&!rel.alliance&&
      wm.length>=2*lm.length&&retained.size===0;
    delete rel.tributary;delete rel.tributaryUntil;
    if(tributary){rel.tributary=loser.id;rel.tributaryUntil=day+40;}
    rel.politicalSettlement={day,campaign:war?.id??null,winner:margin>0?winner.id:null,eraGap:margin>0?gap:0,
      outcome:retained.size?'border_transfer':tributary?'tributary':'autonomy',retained:[...retained],restored:occupied.length-retained.size,
      administration,resilience};
    if(occupied.length)updateTerritory();
    return retained.size?`边界协议：保留 ${retained.size} 格已实际控制的边地`:
      tributary?`${loser.name} 保留自治，向 ${winner.name} 最多纳贡四十天`:'双方领地保持自治';
}
function peace(a, b, reason) {
    const rel = relationOf(a.id, b.id);
    if (!rel || rel.state !== '战争') return;
    const war=campaignForPair(a.id,b.id);const diff=war?((war.attackerWins||0)-(war.defenderWins||0))*(war.attacker===a.id?1:-1):0;
    const winner=diff>=0?a:b, loser=winner===a?b:a;
    rel.score = Math.max(46, rel.score);rel.tension=Math.min(35,rel.tension||0);rel.state = '中立';rel.since = day;rel.truce=40;rel.warScore=0;a.warFatigue = b.warFatigue = 0;for(const p of [...livingMembers(a),...livingMembers(b)])p.rethink=true;
    // 战后留下创伤与仇恨，影响后续外交与居民关系，而非一纸和平就归零。
    rel.grudges = Math.min(100, (rel.grudges || 0) + 18);
    rel.lastWarDay = day;
    for (const p of livingMembers(a)) p.scar = Math.max(0, (p.scar || 0) - .3);
    // 停战条款：败方支付战争赔偿；若实力悬殊则沦为附庸（朝贡），体现真实的不对等和约。
    let terms='';
    const ws=ensureStock(winner),ls=ensureStock(loser);
    if(diff!==0&&ls.food>0){const pay=Math.min(30,(ls.food||0)*.35+(ls.money||0)*.25);const grain=Math.min(ls.food,pay*.6),coin=Math.min(ls.money,pay*.4);ls.food-=grain;ws.food+=grain;ls.money-=coin;ws.money+=coin;terms=`${loser.name} 向 ${winner.name} 支付战争赔偿（粮 ${grain.toFixed(1)}、币 ${coin.toFixed(1)}）`;}
    if(terms)terms+='；';terms+=accessionOpen153(winner,loser,war,Math.abs(diff),rel)||politicalTreaty(winner,loser,war,Math.abs(diff),rel);
    civilizationEvent('和平', `${a.name} 与 ${b.name} 签订停战协议：${reason}${terms?'。'+terms:''}`);for(const campaign of warCampaigns.filter(c=>c.pair===pairKey(a.id,b.id)&&c.phase!=='ended'))endCampaign(campaign,reason);
}
// 战争对双方平民造成的持续民生损耗：生产、生育、心情与人口逃亡。
function applyWarStrain(a, b) {
    const hit = (t, warRatio) => {
        for (const p of livingMembers(t)) {
            // 平民恐慌：心情下降，随战争时长加剧
            p.mood = clamp(p.mood - .025 * (1 + t.warFatigue / 20), 0, 1);
            p.trust = clamp(p.trust - .008, 0, 1);
            // 战争压力下的个人创伤累积（影响未来行为）
            p.scar = clamp((p.scar || 0) + .012, 0, 1);
            // 生产受损：非战斗平民每日额外消耗一点精力与食物
            if (p.activity !== '袭击' && p.activity !== '守卫') {
                p.energy = clamp(p.energy - .02, 0, 1);
                if (random() < .04) { flow11('war12',Math.min(.5,p.food));p.food = Math.max(0, p.food - .5); }
            }
        }
        // Withdrawal to another polity is handled by evacuate14 and its actual household journeys.

    };
    hit(a, 0); hit(b, 0);
}
function resetMilestones(state={}){
    victory=null;
    greatPeople=state.greatPeople||[];
    wondersBuilt=state.wondersBuilt||[];
    lastGreatDay=state.lastGreatDay??-1e9;
    rocketLaunch=null;launchHistory=state.launchHistory||[];
    for(const key of Object.keys(majorCooldowns))delete majorCooldowns[key];
    Object.assign(majorCooldowns,state.majorCooldowns||{});
    if(browserGame)$('eventBanner').classList.remove('show');
}
function initCivilization() {
    resetMilestones();
    tribes = [];diplomacy = {};territory = [];claims = {};nextTribeId = 1;tribesById=null;archiveId=newArchiveId();latestAnimatedResident=null;
    warsStarted = battles = techDiscoveries = 0;civilizationLog = [];activityLog = [];warCampaigns=[];nextCampaignId=1;focusedCampaign=null;thinkingResident = null;latestCivilizationDay = 0;
    // 不预设部落：居民初始处于无部落状态，随聚居与领袖涌现而自发成立部落。
    for (const p of people) {
        p.tribeId = null;
        p.ancestry = ancestries[Math.floor(random() * ancestries.length)].id;
        p.lineage = [p.ancestry];p.health = 100;p.science=0;p.defenseContributions=0;p.diplomacyContributions=0;p.plan = null;p.rethink = false;p.lastActDay = 0;p.actionHistory = [];
    }
    for (const p of people) {
        const parent = p.parents.map(id => registry.get(id)).filter(Boolean);
        if (parent.length) inheritCivilization(p, parent[0], parent[1] || parent[0]);
    }
    civilizationEvent('起源', `居民散居溪谷各处，尚未形成部落，等待着领袖与聚居者的出现。`);
}
function inheritCivilization(child, first, second) {
    child.tribeId = random() < 0.5 ? first.tribeId : second.tribeId;
    child.ancestry = random() < 0.5 ? first.ancestry : second.ancestry;
    child.lineage = [...new Set([...(first.lineage || [first.ancestry]), ...(second.lineage || [second.ancestry])])];
    child.health = 100;child.science=0;child.defenseContributions=0;child.diplomacyContributions=0;child.plan = null;child.rethink = false;child.lastActDay = 0;child.actionHistory = [];
}
function electLeaders(initial = false) {
    for (const t of activeTribes()) {
        const members = livingMembers(t);
        if(!polityCanGovern24(t,members))continue;
        const current = registry.get(t.leader);
        if (!initial && current?.alive && current.tribeId === t.id && (current.age>=30||!members.some(p=>p.age>=30)) && day - t.lastElection < termOf(t)) continue;
        const adults = members.filter(p => p.age >= 30);
        const next = successor14(t,adults)||electCouncil(t,adults,members);
        if (!next) continue;
        if (t.leader !== next.id) {
            t.leader = next.id;t.founder ??= next.id;
            t.leaderSkill=clamp(next.trust*.45+next.outgoing*.25+next.skill*.15+Math.min(.2,next.age/1500),.25,1);
            civilizationEvent('治理', `${next.name} ${initial ? '成为' : '被推选为'}${t.name}领袖`);
        }
        t.lastElection = day;
    }
}
// 居民自发成立部落：无部落的居民按聚居位置聚类，人数足够且涌现领袖时自立门户。
function spontaneousTribes() {
    const rogues = people.filter(p => polityUnattached24(p) && p.age >= 30);
    if (rogues.length<POLITY_ORGANIZERS24||people.filter(polityUnattached24).length<POLITY_FOUND_MIN24) return;
    // 用简单聚类：按 x 坐标和 y 坐标就近分组
    const groups = [];
    for (const p of rogues) {
        let placed = false;
        for (const g of groups) {
            const cx=g.x/g.members.length,cy=g.y/g.members.length;
            if (Math.hypot(p.x - cx, p.y - cy) <= 10) { g.members.push(p);g.x+=p.x;g.y+=p.y;placed=true;break; }
        }
        if (!placed) groups.push({x:p.x,y:p.y,members:[p]});
    }
    for (const {members:candidates} of groups) {
        const pool=candidates.filter(p=>polityUnattached24(p)&&candidates.some(q=>councilTie11(p,q)));
        const scores=new Map(pool.map(p=>[p,pool.filter(q=>councilTie11(p,q)).length]));
        const support=p=>scores.get(p);
        pool.sort((a,b)=>support(b)-support(a)||leadership(b)-leadership(a)||a.id-b.id);
        const examined=new Set();
        for(const founder of pool){
            if(examined.has(founder)||!polityUnattached24(founder))continue;
            const connected=polityConnected24(founder,pool.filter(polityUnattached24));
            for(const p of connected)examined.add(p);
            if(support(founder)<3||founder.ambition<.5&&connected.length<6)continue;
            polityFoundFromRoster24(founder,connected);
        }
    }
}
function tribeName() {
    const prefix = ['青', '苍', '溪', '松', '云', '石', '枫', '野', '赤', '白', '玄', '玉', '金', '炎'];
    const suffix = ['禾', '谷', '岩', '峰', '河', '原', '岭', '泽', '川', '林', '岗', '丘'];
    const taken=new Set(tribes.map(t=>t.name));
    const first = prefix[Math.floor(random() * prefix.length)];
    const second = suffix[Math.floor(random() * suffix.length)];
    let name=first+second+'部落';
    if(!taken.has(name))return name;
    for(const tail of suffix){name=first+tail+'部落';if(!taken.has(name))return name;}
    for(const f of prefix)for(const s of suffix){name=f+s+'部落';if(!taken.has(name))return name;}
    return first+second+nextTribeId+'部落';
}
function leadership(p) { return p.trust * 5 + p.outgoing * 2 + p.ambition + Math.min(p.age, 180) / 100 + Math.log1p(p.money) * .4; }
// 部落综合实力：人口 + 科技 + 防卫 + 影响
function tribePower(t) {
    const m = livingMembers(t);
    return m.length * 1.5 + t.knowledge.length * 3 + t.guards * 1.2 + t.influence * 2 + m.reduce((s, p) => s + p.tools * .3 + p.skill * .2, 0);
}
// ——— 职业分工：居民按天赋、教育与部落发展程度动态择业 ———
function professionUnlocked(t,idx){
    const def=professions[idx];if(!def)return false;if(def.base)return true;
    return !!t&&t.knowledge.includes(def.tech);
}
function educationOf(p){return (p.skill||0)*.6+(p.science||0)*.4+(p.tools||0)*.05;}
// 职业对对应行动的加成：本职工作者效率显著更高（1.5x），跨职业者略低。
function profBonus(p,idx){return p.role===idx?1.5:p.role>=3?0.9:1;}
// 职业本职行动的评分牵引：本职职业获得显著加分，使职业成为行动选择的强信号，
// 而不是被其他高分行（如采贝壳）压过的弱标签。
function vocationPull(p,idx){return p.role===idx?3:0;}
function roleSuitability(p,idx){
    const def=professions[idx];if(!def)return -99;
    let s=def.talent(p);
    if(def.edu>0)s-=Math.max(0,def.edu-educationOf(p))*.9;  // 教育门槛：不够格则大幅扣减
    return s;
}
function careerCommitment143(p){
    if(!p?.alive)return null;
    if(p.finance?.owner&&business(p.finance.owner))return 'owner';
    if(p.finance?.job&&business(p.finance.job))return 'firm';
    const t=tribeOf(p);
    if(t&&typeof academyRoster30==='function'&&academyRoster30(t.academyOffice).some(r=>r.person===p.id&&r.until>=day))return 'academy';
    if(Object.values(economy.transit10?.lines||{}).some(l=>l.active!==false&&!l.dormant143&&typeof v10Primary143==='function'&&v10Primary143(l)?.id===p.id))return 'transit';
    if(typeof publicOfficerPrimary144==='function'&&publicOfficerPrimary144(p,t))return 'government';
    if(typeof digitalPrimary146==='function'&&digitalPrimary146(p))return 'digital';
    return null;
}
function careerReview143(p,t,counts){
    const c=p.career143??={since:day,alternative:null,reviews:0};
    if(c.review===day)return false;
    c.review=day;
    if(day-c.since<90||careerCommitment143(p)||lineageInTransit(p)||campaignAssignment(p)){
        c.alternative=null;c.reviews=0;return false;
    }
    const score=i=>{
        const n=counts[i]||0;
        const demand=i===0?1.1-Math.min(.6,n*.07):i===1?1-Math.min(.5,n*.06):1-Math.min(.55,n*.09);
        let s=roleSuitability(p,i)*demand;
        // 战略稀缺职业：部落已掌握冶金、附近有可采矿脉、且金属工具严重不足时，
        // 矿工是生产瓶颈上的急需职业。真实社会里稀缺职业用更高回报吸引人才补位。
        // 关键：只对"附近有矿"的部落加成——无矿部落转矿工也挖不到矿，白白浪费人力
        // （seed2029 矿工全扎堆在无矿的玄丘国，而两个有矿部落无人采矿）。
        // 自限闭环：工具攒够后加成自动消失。原先矿工天赋分天花板(~0.8)低于石匠/学者，
        // 永远竞争不过 → 全 seed 无矿工。
        if(i===3&&t&&t.knowledge.includes('metal')&&(t.stock?.metalTools||0)<metalToolsTarget182(t)*.8){
            if(localOre182(t).length)s*=2.4;
        }
        return s;
    };
    const current=professionUnlocked(t,p.role)?score(p.role):-Infinity;
    let best=p.role,bestScore=current;
    for(let i=0;i<professions.length;i++){
        if(i===p.role||!professionUnlocked(t,i)||educationOf(p)<professions[i].edu)continue;
        const v=score(i);if(v>bestScore){best=i;bestScore=v;}
    }
    if(best===p.role||bestScore-current<.25){c.alternative=null;c.reviews=0;return false;}
    c.reviews=c.alternative===best?c.reviews+1:1;c.alternative=best;
    if(c.reviews<2)return false;
    const old=p.role;
    counts[old]=Math.max(0,(counts[old]||1)-1);counts[best]=(counts[best]||0)+1;
    p.role=best;p.rethink=true;
    Object.assign(c,{since:day,alternative:null,reviews:0,previous:old,reason:'retraining'});
    civilizationEvent('\u804c\u4e1a',p.name+' \u7531'+professions[old].name+'\u8f6c\u884c\u4e3a'+professions[best].name+'\uff0c\u8d44\u683c\u548c\u5206\u5de5\u9700\u6c42\u5df2\u8fde\u7eed\u4e24\u6b21\u590d\u6838\u3002');
    return true;
}
function reassignProfessions(){
    for(const t of activeTribes()){
        const members=livingMembers(t).filter(p=>p.age>=30);
        const counts={};for(const p of members)counts[p.role]=(counts[p.role]||0)+1;
        for(const p of members)careerReview143(p,t,counts);
    }
}
// ——— 首领政策与部落稳定度：政策由首领颁布，影响生产/生育/军备/民心；治理不善则内忧外患 ———
const POLICIES=[
 {id:'balanced',name:'休养生息',desc:'均衡治理，民心安定',eff:{birth:1,mood:.03,research:1,army:1,food:1,cost:0}},
 {id:'pro_natal',name:'鼓励生育',desc:'奖励多子，人口增长但耗粮',eff:{birth:1.5,mood:0,research:1,army:1,food:.92,cost:2}},
 {id:'agrarian',name:'重农主义',desc:'全力务农，粮足但学术停滞',eff:{birth:1.05,mood:.01,research:.8,army:1,food:1.25,cost:1}},
 {id:'scholar',name:'崇文重教',desc:'推崇学术，军备稍弛',eff:{birth:1,mood:.01,research:1.45,army:.85,food:1,cost:3}},
 {id:'militant',name:'尚武备战',desc:'扩军备战，民心承压',eff:{birth:.9,mood:-.02,research:.95,army:1.4,food:.95,cost:4}},
 {id:'light_tax',name:'轻徭薄赋',desc:'减轻税负，民心大振但国库渐空',eff:{birth:1.1,mood:.04,research:1,army:1,food:1,cost:-3}},
 {id:'open_trade',name:'对外开放',desc:'互通商贸，外交改善',eff:{birth:1,mood:.01,research:1.1,army:1,food:1.05,cost:1}}
];
function policyOf(t){return POLICIES.find(p=>p.id===(t?.policy||'balanced'))||POLICIES[0];}
function policyEffect(t,key){const e=policyOf(t).eff;return e[key]??1;}
function leaderCompetence(t){return t.leaderSkill??.5;}
// 政策颁布：首领每约一年依据性格与局势调整政策；领导力强则政策执行成本更低
function policyDynamics(t){
    if(!polityCanGovern24(t))return;
    const leader=registry.get(t.leader);if(!leader)return;
    if(t.policy&&day-(t.policySince||0)<120)return;
    const mood=livingMembers(t).reduce((s,p)=>s+p.mood,0)/Math.max(1,livingMembers(t).length);
    const atWar=activeTribes().some(o=>o.id!==t.id&&relationOf(t.id,o.id).state==='战争');
    const supply=supplyBalance(t),options=POLICIES.map(p=>{
        let score=random()*4; // 加大随机性，让各部落政策分化
        if(p.id==='militant'&&atWar)score+=5;              // 战时倾向尚武
        if(p.id==='scholar'&&leader.curiosity>.55)score+=3; // 好奇领袖重教
        if(p.id==='scholar'&&supply>.85)score+=1.5;         // 粮足才能养学者
        if(p.id==='pro_natal'&&mood>.58&&supply>.8)score+=3;
        if(p.id==='light_tax'&&mood<.4)score+=2.5;          // 民心很低才减税
        if(p.id==='agrarian'&&supply<.6)score+=4;
        if(p.id==='open_trade'&&leader.outgoing>.6)score+=3;
        if(p.id==='balanced'&&(t.stability??70)<50)score+=2; //  unstable时求稳
        score-=(p.eff.cost||0)*(.5+leaderCompetence(t));    // 高成本政策需要较强领导力
        return {p,score};
    }).sort((a,b)=>b.score-a.score);
    const next=options[0].p;
    if(next.id!==t.policy){
        const old=policyOf(t);t.policy=next.id;t.policySince=day;
        civilizationEvent('政策',`${t.name}首领 ${leader.name} 颁布「${next.name}」${old.id!=='balanced'?`（取代「${old.name}」）`:''}：${next.desc}`);
        for(const p of livingMembers(t))p.rethink=true;
    }
}
// 稳定度演化：粮食安全、民心、政策成本、战争疲劳、灾害、贫富差距共同作用；过低则内乱
function stabilityDynamics(t){
    if(!t||!livingMembers(t).length)return;
    const m=livingMembers(t),avgMood=m.reduce((s,p)=>s+p.mood,0)/m.length;
    const supply=supplyBalance(t),pol=policyOf(t),leader=leaderCompetence(t);
    const giniV=gini(m.map(netAssets));
    let d=0;
    d+=(avgMood-.5)*.35;                       // 民心
    d+=(supply-.65)*.4;                        // 粮食
    d+=(leader-.5)*.15+(t.services||0)*.09;                        // 领导力
    d-=(pol.eff.cost||0)*.012*(1-leader);      // 苛政成本
    d-=(t.warFatigue||0)*.006;                 // 战争疲劳
    const extPressure=activeTribes().filter(o=>o.id!==t.id&&['战争','敌对'].includes(relationOf(t.id,o.id).state)).length;
    d-=extPressure*.05;                        // 外患：敌对部落环伺加剧内部不安
    d-=(plague>0||drought>0||frost>0)?.08:0;   // 灾害
    d-=Math.max(0,giniV-.45)*.25;              // 贫富悬殊
    t.stability=clamp((t.stability??70)+d,0,100);
    // 内忧外患：稳定度过低触发内乱，削弱军力并可能引发政变/分裂
    if(t.stability<28){
        t.guards=Math.max(0,(t.guards||0)-.3);t.influence=clamp((t.influence||0)-.03,-3,5);

    }
}
// —— 人口动态：生育率随治乱兴衰起伏。太平富足则人口繁荣，战乱饥荒则衰退 ——
// 返回该居民所在部落的"生育意愿"综合系数（约 0.1 ~ 2.2）。
function prosperityFactor(p){
    const t=tribeOf(p);if(!t)return .7; // 无部落者生育意愿低
    const m=livingMembers(t);if(!m.length)return .5;
    const avgFood=m.reduce((s,q)=>s+q.food,0)/m.length;
    const avgMood=m.reduce((s,q)=>s+q.mood,0)/m.length;
    const foodFactor=clamp(avgFood/4.5,.25,1.5);         // 粮食充足是关键
    const moodFactor=clamp(avgMood*1.5,.3,1.4);          // 幸福感驱动繁衍
    const peace=clamp(1-(t.warFatigue||0)/18,.3,1);      // 战争抑制生育
    const health=(p.health/100)*.3+.7;                    // 自身健康
    const medical=t.knowledge.includes('medicine')?1.15:1;
    const housingRoom=clamp(1+(t.modern16?.freeBeds||0)/Math.max(1,m.length),1,1.65); // 住房宽裕时生育强劲反弹
    const disaster=(plague>0||drought>0||frost>0)?.65:1;  // 灾年抑制
    return clamp(foodFactor*moodFactor*peace*health*medical*housingRoom*disaster*policyEffect(t,'birth')*eraDividend(t),.1,3.4);
}
// —— 资源经济：居民生产向部落缴纳储备，部落用储备支撑战争、救灾与贸易 ——
function ensureStock(t){if(!t.stock)t.stock={food:0,wood:0,money:0,metal:0,metalTools:0};return t.stock;}
// Food security is measured by meals actually consumed and real reserves. A
// mechanized city may feed thousands with very few agricultural workers.
function foodSupply28(t,m=livingMembers(t)){
 if(!m.length)return {coverage:1,reserveDays:0,security:1};
 const demand=totalOf(m,baselineFoodNeed);
 let required=0,eaten=0,personal=0;
 const homes=new Map();
 for(const p of m){
  const meal=p.lastMeal28,need=baselineFoodNeed(p);
  if(meal&&day-meal.day<=1){required+=meal.required;eaten+=meal.eaten;}
  else{required+=need;eaten+=p.hunger?0:need;}
  personal+=Math.min(Math.max(0,p.food),need*3);
  if(p.home!=null)homes.set(p.home,(homes.get(p.home)||0)+1);
 }
 const groups=householdGroups();
 const pantry=totalOf([...homes],([id,n])=>(lifeBook().houses[id]?.store||0)*n/Math.max(n,groups.get(id)?.length||0));
 const stock=(t.stock?.food||0)+totalOf(economy.firms.filter(f=>f.tribe===t.id&&f.sector==='food'),f=>Math.max(0,f.stock||0));
 const reserveDays=(personal+pantry+stock)/Math.max(.01,demand);
 const coverage=clamp(eaten/Math.max(.01,required),0,1);
 return {coverage,reserveDays,security:clamp(coverage*(1+Math.min(.2,reserveDays*.04)),.2,1.2)};
}
function supplyBalance(t){return foodSupply28(t).security;}
function tribeEconomy(){
    for(const t of activeTribes()){
        const s=ensureStock(t),m=livingMembers(t),tax=t.knowledge.includes('trade')?1.5:1;
        const food=foodSupply28(t,m),supply=food.security;
        // Keep the last month's local need visible between planning meetings.
        const care=t.careDemand182??={rows:[]};
        care.rows=care.rows.filter(row=>row.day>day-30&&row.day!==day);
        care.rows.push({day,n:m.filter(p=>p.health>0&&p.health<85).length});
        care.days=totalOf(care.rows,row=>row.n);
        const previous=t.foodSupply28;
        food.coverageTrend=(previous?.coverageTrend??food.coverage)*.9+food.coverage*.1;
        food.reserveTrend=(previous?.reserveTrend??food.reserveDays)*.9+food.reserveDays*.1;
        t.supply=supply;t.foodSupply28=food;
        const pol=policyOf(t);
        const grainRate=fiscalTaxPolicy166(t,m,s,0).grain; // 预算快照：本轮内同一税率，不按居民遍历次序变化
        
        for(const p of m){collectGrainTax166(t,p,s,grainRate);if(p.wood>4){const d=Math.min(.08,p.wood-4)*tax;p.wood-=d;s.wood+=d;}
            // 民生幸福演化：吃饱、有家、和平→心情上升；饥饿、战乱、灾害、伤病→下降
            let moodDelta=0;
            moodDelta+=p.food>=5?.012:-.03;moodDelta+=(pol.eff.mood||0);
            if(supply<.6&&p.role>=5)moodDelta-=.012; // 供养不足时脱产职业不安
            if(p.home)moodDelta+=.006;
            if(s.food>12)moodDelta+=.005;                       // 部落粮仓充盈带来安全感
            moodDelta-=(t.warFatigue||0)*.004;
            if(plague>0||drought>0||frost>0)moodDelta-=.02;
            if(p.health<50)moodDelta-=.015;
            p.mood=clamp(p.mood+moodDelta,0,1);
        }
        // 户仓余粮税：粮食大头在家庭仓而不是随身口袋，按户保留三天口粮后征粮入公库。
        for(const hid of new Set(m.map(p=>p.home))){
            if(hid==null)continue;
            const h=lifeBook().houses[hid];if(!h||h.grainTaxDay182===day)continue;
            // A mixed household has one pantry, one reserve and one taxing town.
            const g=residentsAtHome182(hid);
            if(!g.length||localCouncil(g)?.id!==t.id)continue;
            const due=Math.min(Math.max(0,h.store||0),collectibleHouseholdGrainTax166(h,g,grainRate));
            if(!(due>0))continue;
            h.grainTaxDay182=day;
            h.store=(h.store||0)-due;s.food+=due;
            const a=t.fiscal161?.open;if(a?.day===day)a.grainTax=(a.grainTax||0)+due;
        }
        settleBudget(t,m,s);updatePrices(t,m);
        // 按领用和现场行动消耗，避免全体居民重复扣粮。
        if(tribeAtWar(t)&&s.food<1)t.warFatigue+=.15;
        // 餐后结算只补下一餐。先保障营养亏欠较重者，余粮不足时也可分发零头。
        const hungry=m.filter(q=>q.hunger>0&&q.food+1e-8<baselineFoodNeed(q)&&!q.transit10&&!lineageInTransit(q))
          .sort((a,b)=>debt28(b)-debt28(a)||Number(b.age<30)-Number(a.age<30)||a.id-b.id);
        for(const p of hungry){
         const gap=baselineFoodNeed(p)-p.food;
         if(s.food<gap&&p.hunger>=2&&s.money>=quote(t,'food')){
          const seller=m.filter(q=>q.food>=5).sort((a,b)=>b.food-a.food)[0];
          if(seller){
           const pay=moveCash(s,seller,quote(t,'food'));seller.food--;s.food++;fiscalGrain161(t,'本地居民应急余粮购入',1);
           recordCash(seller,pay,'公库收购余粮');t.report.procurement=(t.report.procurement||0)+pay;
          }
         }
         const n=Math.min(gap,s.food);
         if(n>0){s.food-=n;p.food+=n;p.bill.grain+=n;t.report.grain+=n;fiscalRelief161(t,p,'饥饿应急发粮',0,n);}
        }
        // 建设力只通过备料、出工、采石等实际劳动产生。
        t.construction=Math.min(100,t.construction||0);
    }
    // 部落间贸易：掌握商贸制度或关系良好的部落，用富余资源互通有无，增进邦交
    const active=activeTribes();
    for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
        const a=active[i],b=active[j],rel=relationOf(a.id,b.id);if(!rel||rel.state==='战争')continue;
        const tradeGood=rel.state==='同盟'||a.knowledge.includes('trade')||b.knowledge.includes('trade');
        if(!tradeGood)continue;
        if(!farmInputsTradeAllowed158(a.id,b.id))continue;
        const deal=executeResourceTrade182(a,b);
        if(deal)trades++;
    }
    // Tax and emergency aid have already settled. Procure inputs from the same
    // finite budget before distributing its remaining cash as payroll.
    for(const t of active)settlePublicPayroll182(t,livingMembers(t),ensureStock(t));
}
// —— 科技溢出与军备竞赛 ——
function milTechIds(){return ['metal','fort','gunpowder','firearm','artillery','machinery','nuclear','nuke'];}
// 部落间动态外交：吞并、结盟、破裂、制衡
function tribePowerDynamics() {
    const active = activeTribes().filter(t=>polityCanExpand24(t));
    if (active.length < 2) return;
    // Boundaries are negotiated only by peace(), from recorded campaigns.
    // 2. 制衡结盟（合纵连横）：面对一家独大的霸主，弱势部落联合结盟制衡
    const sorted = [...active].sort((a, b) => tribePower(b) - tribePower(a));
    const hegemon = sorted[0];
    if (hegemon && sorted.length >= 3) {
        const hegemonPower = tribePower(hegemon);
        const othersPower = sorted.slice(1).reduce((s, t) => s + tribePower(t), 0);
        const threatOf = o => hegemonPower / Math.max(1, tribePower(o));
        const overbearing = hegemonPower > othersPower * .9; // 霸主几乎压过其余部落之和
        for (const other of sorted.slice(1)) {
            const rel = relationOf(hegemon.id, other.id);
            if (!rel || rel.state === '战争' || rel.alliance) continue;
            // 强部落威胁到其他部落时，其他部落倾向结盟制衡
            if (threatOf(other) > 1.8 && rel.state === '中立' && rel.score > 42 && (rel.tension || 0) < 55) {
                if (random() < (overbearing ? .28 : .12)) {
                    rel.state = '同盟'; rel.alliance = true; rel.since = day; rel.score = Math.max(rel.score, 78); rel.tension = Math.min(rel.tension || 0, 30);
                    civilizationEvent('同盟', `${other.name} 与 ${hegemon.name} 结成同盟以制衡局势。`);
                }
            }
        }
        // 其他部落之间联合制衡霸主（合纵）
        for (let i = 1; i < sorted.length; i++) {
            for (let j = i + 1; j < sorted.length; j++) {
                const x = sorted[i], y = sorted[j];
                const rel = relationOf(x.id, y.id);
                if (!rel || rel.state !== '中立' || rel.alliance) continue;
                const bothThreatened = threatOf(x) > 1.5 && threatOf(y) > 1.5;
                if (bothThreatened && rel.score > 45) {
                    if (random() < (overbearing ? .22 : .08)) {
                        rel.state = '同盟'; rel.alliance = true; rel.since = day; rel.score = Math.max(rel.score, 78); rel.tension = Math.min(rel.tension || 0, 30);
                        civilizationEvent('同盟', `${x.name} 与 ${y.name} 结盟，共同制衡${hegemon.name}的扩张。`);
                    }
                }
            }
        }
    }
    // 2.5 敌人的敌人是朋友：共同面对同一强敌的部落倾向结盟
    for (let i = 0; i < active.length; i++) for (let j = i + 1; j < active.length; j++) {
        const x = active[i], y = active[j], rel = relationOf(x.id, y.id);
        if (!rel || rel.state === '战争' || rel.state === '敌对' || rel.alliance) continue;
        const sharedFoes = active.filter(o => o.id !== x.id && o.id !== y.id && ['战争','敌对'].includes(relationOf(x.id, o.id).state) && ['战争','敌对'].includes(relationOf(y.id, o.id).state));
        if (sharedFoes.length && rel.score > 40 && random() < .1) {
            rel.state = '同盟'; rel.alliance = true; rel.since = day; rel.score = Math.max(rel.score, 76); rel.tension = Math.min(rel.tension || 0, 32);
            civilizationEvent('同盟', `${x.name} 与 ${y.name} 因共同面对 ${sharedFoes.map(t=>t.name).join('、')} 而结成同盟。`);
        }
    }
    // 3. 同盟破裂：资源竞争、边境冲突或领袖野心导致同盟瓦解
    for (let i = 0; i < active.length; i++) {
        for (let j = i + 1; j < active.length; j++) {
            const a = active[i], b = active[j];
            const rel = relationOf(a.id, b.id);
            if (!rel || rel.state !== '同盟') continue;
            const af=a.foodSupply28?.coverage??1,bf=b.foodSupply28?.coverage??1;
            const leaders = [registry.get(a.leader), registry.get(b.leader)].filter(Boolean);
            const maxAmbition = Math.max(...leaders.map(p => p.ambition), 0);
            // 破裂条件：紧张度过高 或 资源严重不均 + 领袖野心
            if ((rel.tension || 0) >= 55 || ((rel.tension || 0) >= 30 && Math.abs(af-bf)>.4 && maxAmbition>.7)) {
                if (random() < .1) {
                    rel.state = '敌对'; rel.alliance = false; rel.since = day; rel.score = Math.min(rel.score, 34);
                    civilizationEvent('破裂', `${a.name} 与 ${b.name} 的同盟破裂，关系急剧恶化。`);
                }
            }
        }
    }
}
let territoryDistanceCache144={grid:null,seats:new Map()};
function updateTerritory() {
    const active = activeTribes();
    const cache=territoryDistanceCache144;
    if(cache.grid!==cells){cache.grid=cells;cache.seats.clear();}
    const seats = active.map(t => {
        let previous=cache.seats.get(t.id);
        if(!previous||previous.x!==t.x||previous.y!==t.y){
            const distances=new Float64Array(cells.length);
            for(let i=0;i<cells.length;i++){
                const dx=cells[i].x-t.x,dy=cells[i].y-t.y;
                distances[i]=Math.sqrt(dx*dx+dy*dy);
            }
            previous={x:t.x,y:t.y,distances};cache.seats.set(t.id,previous);
        }
        return {id:t.id,inf:t.influence||0,distances:previous.distances};
    });
    if(cache.seats.size>active.length){
        const live=new Set(active.map(t=>t.id));
        for(const id of cache.seats.keys())if(!live.has(id))cache.seats.delete(id);
    }
    const byId = new Map(seats.map(s => [s.id, s]));
    const n = seats.length;
    const next = new Array(cells.length);
    for (let i = 0; i < cells.length; i++) {
        const claim = claims[i];
        if (claim && byId.has(claim)) { next[i] = claim; continue; }
        let best = null, score = Infinity;
        for (let k = 0; k < n; k++) {
            const s = seats[k];
            const d = s.distances[i] - s.inf;
            if (d < score) { best = s; score = d; }
        }
        next[i] = best ? best.id : null;
    }
    // Settled districts support contiguous frontier land. Treaty and campaign claims take precedence.
    for(const t of active)for(const r of t.domestic164?.rows||[]){
        if(r.pop<8||!byId.has(t.id))continue;
        const index=tileKey(r.x,r.y);
        if(next[index]!==t.id||!cells[index]?.building||cells[index].building!==r.seat)continue;
        const edge=[index],seen=new Set(edge);
        for(let j=0;j<edge.length;j++){
            const c=cells[edge[j]];
            for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
                const q=cellAt(c.x+dx,c.y+dy);if(!q||q.water||dist(q,r)>4)continue;
                const key=tileKey(q.x,q.y);if(seen.has(key))continue;seen.add(key);
                if(next[key]!==t.id){
                    if(q.building||claims[key]!=null||roads.has(key))continue;
                    const old=byId.get(next[key]),own=byId.get(t.id);
                    if(!old||old.distances[key]<6||own.distances[key]-own.inf>old.distances[key]-old.inf+1.5)continue;
                    next[key]=t.id;
                }
                edge.push(key);
            }
        }
    }
    territory = next;
}
function cellTribe(c) { if (!tribesById) tribesById = new Map(tribes.map(t => [t.id, t])); return tribesById.get(territory[tileKey(c.x, c.y)]); }
function hasTech(p, tech) { return !!tribeOf(p)?.knowledge.includes(tech); }
// 文明世代：按部落掌握科技数量与关键科技划分，用于建筑外观与整体时代感。
function tribeEra(t) {
    if (!t) return 0;
    const k = t.knowledge;
    if ((k.includes('nuclear')||t.civilAtomic159?.earned!=null)&&k.includes('university'))return 6;
    if (industrialWorkshopReady11(t)||k.includes('machinery'))return 5;
    if (k.includes('masonry') && k.includes('astronomy')) return 4; // 城邦时代
    if (k.includes('metal') && k.includes('fort')) return 3;       // 冶金时代
    if (k.includes('craft') && (k.includes('farming') || k.includes('woodcraft'))) return 2; // 农耕/木工时代
    if (k.includes('farming') || k.includes('woodcraft')) return 1; // 采集时代
    return 0;                                                       // 原始聚落
}
function eraName(era) { return ['原始聚落', '采集时代', '农耕时代', '冶金时代', '城邦时代','工业时代','原子时代'][era] || '原始聚落'; }
// 时代人口红利：文明越先进，医疗、卫生与农业剩余越充足，生育意愿随之抬升。
function eraDividend(t) { return [1,1.05,1.15,1.25,1.35,1.5,1.6][tribeEra(t)] || 1; }
// 交通工具代际：0 步行 · 1 马车 · 2 机车 · 3 电力 · 4 飞行
function transportLevel(t) { if(!t)return 0; const k=t.knowledge; if(k.includes('rocketry'))return 4; if(k.includes('rail'))return 3; if(k.includes('machinery'))return 2; if(k.includes('craft'))return 1; return 0; }

function currentWorldEra() { const a=activeTribes(); return a.length ? Math.max(...a.map(t=>tribeEra(t))) : 0; }

// 军事代际：科技决定战争形态。0 冷兵器 · 1 热兵器 · 2 火炮机械 · 3 核时代
const militaryEras = [
    { name: '冷兵器', reach: 5,  dmg: 20, splash: 0, desc: '近身搏杀，夺地有限' },
    { name: '热兵器', reach: 11, dmg: 34, splash: 1, desc: '火枪远射，成片压制' },
    { name: '火炮机械', reach: 16, dmg: 55, splash: 2, desc: '炮火覆盖，摧毁城防' },
    { name: '核时代', reach: 24, dmg: 92, splash: 5, desc: '核打击，大范围毁灭' },
];
function militaryEra(t) {
    if (!t) return 0;
    const k = t.knowledge;
    if (k.includes('nuke')) return 3;
    if (k.includes('artillery')) return 2;
    if (k.includes('firearm')) return 1;
    return 0;
}
// Abstract game balance. Readiness comes from adults with actual issued equipment and food.
function fieldedTier150(p,t){return (p?.gear12||0)>0?militaryEra(t):0;}
function militaryReadiness150(t,units=null,force=false){
 const adults=(units??livingMembers(t)).filter(p=>p.alive&&p.age>=30&&p.health>25);
 const equipped=adults.filter(p=>fieldedTier150(p,t)>0);
 const metalArmed=t.knowledge.includes('metal')&&(t.stock?.metalTools||0)>0;
 const power=adults.reduce((n,p)=>{
  const learnedMetal=metalArmed;
  const tier=[1,2.3,3.5,5.5][fieldedTier150(p,t)];
  const state=clamp((p.food||0)/3,.18,1)*clamp((p.health||0)/85,.25,1)*clamp((p.energy||0)/.65,.3,1);
  return n+(2.4+(learnedMetal?.45:0)+Math.min(.65,(p.skill||0)*.1))*tier*state;
 },0);
 const morale=(1-Math.min(.25,(t.soldiers?.short||0)*.04))*clamp(1-(t.warFatigue||0)/55,.45,1)*
   policyEffect(t,'army')*clamp((t.stability??70)/70,.6,1.1);
 const defense=force?1:1+(t.knowledge.includes('fort')?.3:0)+Math.min(.25,(t.guards||0)*.02);
 return {adults:adults.length,equipped:equipped.length,tier:militaryEra(t),power:power*defense*morale};
}
function armyPower(t){return t?militaryReadiness150(t).power:0;}
// 防灾水平：部落掌握防灾科技后，灾害危害被削减甚至规避。返回 0~1 的减免比例。
function disasterMitigation(t, type) {
    if (!t) return 0;
    const k = t.knowledge;
    let m = 0;
    if (type === 'drought' || type === 'frost') m += k.includes('greenhouse') ? .75 : k.includes('irrigation') ? .35 : 0;
    if (type === 'plague') m += k.includes('quarantine') ? .8 : k.includes('medicine') ? .3 : 0;
    if (type === 'flood' || type === 'quake') m += k.includes('seismic') ? .8 : k.includes('masonry') ? .35 : 0;
    return clamp(m, 0, .9);
}
function productionBonus(p, resource) {
    const ancestry = ancestryOf(p), tech = resource === 'food' ? 'farming' : 'woodcraft';
    const specialty = resource === 'food' ? '农耕' : '林业';
    return (hasTech(p, tech) ? 1.25 : 1) * (ancestry.specialty === specialty ? 1.1 : 1);
}
function territoryRegeneration(c) { const t=cellTribe(c); return (t?.knowledge.includes('greenhouse')?1.5:t?.knowledge.includes('irrigation')?1.3:1)*(t?.knowledge.includes('rotation')?1.25:1); }
// 干旱时的资源再生保留系数（0~1）：无防灾技术仅 0.12，灌溉/温室科技逐步将其拉高到接近正常。
// disasterMitigation 给出减免比例，科技越高越接近 1（干旱几乎不影响再生）。
function droughtProtection(c) { return .12 + .88 * disasterMitigation(cellTribe(c), 'drought'); }
function academyCount(t) { if (!t) return 0; return buildings.filter(b => b.type === 'academy' && (cellTribe(cellAt(b.x,b.y))?.id === t.id||!cellTribe(cellAt(b.x,b.y))&&dist(b,t)<16)).length; }
// 科技层级：成本越高代表越前沿；研究越前沿的技术越慢，模拟真实科研的人力与基础门槛。
function techTier(k) { return k.cost >= 100 ? 6 : k.cost >= 82 ? 5 : k.cost >= 58 ? 4 : k.cost >= 36 ? 3 : k.cost >= 25 ? 2 : 1; }
function techMilitaryEra(id) { if (id === 'nuclear' || id === 'nuke') return 3; if (id === 'machinery' || id === 'artillery') return 2; if (id === 'gunpowder' || id === 'firearm') return 1; return 0; }
// Pure audit: advancing a project still requires the original qualification and actual research action.
function researchTrace19(t,root){
 if(!t)return [];
 const out=[],seen=new Set(),size=livingMembers(t).length,academies=academyCount(t);
 const follow=id=>{
  if(seen.has(id))return;
  seen.add(id);const k=technology.find(x=>x.id===id);if(!k)return;
  const known=t.knowledge.includes(id);
  const requires=k.requires.filter(p=>!t.knowledge.includes(p));
  const missing=!known?missingLaw(t,k):null,progress=t.research?.[id]||0,last=t.researchWorked19?.[id]??null;
  const rank=known?'已掌握':requires.length?'缺前置科技':
    size<(k.minPop||0)||academies<(k.minAcademy||0)||(id==='satellite'||id==='moon')&&!spaceBase(t)?'缺人口或研究设施':
    missing?'缺验证记录':'可研究，等待实际研究班次';
  out.push({id,name:k.name,status:rank,requires,size,minPop:k.minPop||0,academies,minAcademy:k.minAcademy||0,
    progress,cost:k.cost,last,check:missing?principles[missing]?.[0]||missing:null});
  if(!known)for(const p of requires)follow(p);
 };
 follow(root);return out;
}
function availableTechnology(t) {
    return unlockedCandidates(t).filter(k=>certified(t,k));
}
function buildingNear(p, type, max = 8) {
    return buildings.filter(b => b.type === type && dist(p, b) <= max).sort((a,b) => dist(p,a) - dist(p,b))[0];
}
function nearestBuilding(p, type) { return buildings.filter(b=>b.type===type).sort((a,b)=>dist(p,a)-dist(p,b))[0]; }
function goToFacility(p,type){const facility=nearestBuilding(p,type);if(!facility)return true;if(dist(p,facility)<=4)return true;moveToward(p,facility.x,facility.y);p.last=`前往${buildingTypes[type].name}`;return false;}
function registerBorderUse(p,c,amount){
    const owner=cellTribe(c);if(!owner||owner.id===p.tribeId)return;const rel=relationOf(p.tribeId,owner.id);if(!rel||rel.state==='战争')return;
    const coverage=owner.foodSupply28?.coverage??1,permission=rel.state==='同盟'?.2:1;
    rel.contactDay=day;rel.borderUse=(rel.borderUse||0)+amount*.18*permission*(1+Math.max(0,1-coverage));
    rel.totalBorderUse=(rel.totalBorderUse||0)+amount;
}
function crossTribalInteraction(a,b,delta) {
    if (a.tribeId && b.tribeId && a.tribeId !== b.tribeId) {
        const trade = hasTech(a,'trade') || hasTech(b,'trade');const rel=relationOf(a.tribeId,b.tribeId);if(rel&&delta<0)rel.tension=clamp((rel.tension||0)-delta*4,0,100);
        changeDiplomacy(a.tribeId,b.tribeId,delta < 0 ? delta * 6 : delta * (trade ? .7 : .35), '居民交往');
    }
}
function civilTargets(p) {
    const own = tribeOf(p);
    if(!own)return [];
    return activeTribes().filter(t=>t.id!==own.id).map(t=>({id:t.id,name:t.name,relation:relationOf(own.id,t.id).state,score:Math.round(relationOf(own.id,t.id).score),边境紧张:Math.round(relationOf(own.id,t.id).tension||0),粮食均值:+(livingMembers(t).reduce((sum,q)=>sum+q.food,0)/Math.max(1,livingMembers(t).length)).toFixed(1),population:livingMembers(t).length}));
}
function availableProjects(p){const j=tribeOf(p)?.project;return j?[{type:j.type,name:buildingTypes[j.type].name}]:[];}

const researchCooldown=new WeakMap();
function researchPlaces(p,t){const own=b=>{const o=cellTribe(cellAt(b.x,b.y));return !o||o.id===t.id;};const labs=buildings.filter(b=>b.type==='academy'&&Math.hypot(b.x-t.x,b.y-t.y)<16&&own(b)).sort((a,b)=>dist(p,a)-dist(p,b));return labs.concat(buildings.filter(b=>b.type==='house'&&Math.hypot(b.x-t.x,b.y-t.y)<16&&own(b)).sort((a,b)=>(b.id===p.home)-(a.id===p.home)||dist(p,a)-dist(p,b)));}
function researchingHere(p,t){if(!p||!t||!p.alive||!(p.last||'').startsWith('在研究院研究')&&!(p.last||'').startsWith('在住所研究'))return false;const c=cellAt(p.x,p.y);return !!c&&researchPlaces(p,t).some(b=>b.id===c.building);}
function researchDestination(p,t){
const start=tileKey(p.x,p.y),level=t.knowledge.includes('rail')?3:t.knowledge.includes('machinery')?2:t.knowledge.includes('craft')?1:0;
for(const site of researchPlaces(p,t)){
if(cellAt(p.x,p.y).building===site.id)return {site,here:true};
const x=site.x+Math.floor(site.w/2),y=site.y+Math.floor(site.h/2),end=tileKey(x,y);
let route=routeMemory.get(p);
if(!route||route.end!==end||route.level!==level||route.path[route.index]!==start)route={end,level,path:travelPath(start,end,level),index:0};
if(route.path.length){routeMemory.set(p,route);return {site,x,y,here:false};}
}
return null;
}
function civilAvailability(p) {
    const t = tribeOf(p);if(p.age < 30)return t&&clinicChoiceAvailable(p)?['疗养']:[];
    const available=[];
    // 无部落居民：可自主建立部落
    if(!t){
        if(p.ambition>.5&&p.food>=8&&p.energy>.55&&activeTribes().length<12&&day>3&&polityPersonalRoster24(p).length>=POLITY_FOUND_MIN24)available.push('建立部落');
        return available;
    }
    const targets=tribes.filter(o=>o!==t).map(o=>{const r=relationOf(t.id,o.id);return {relation:r.state,score:r.score}}),war=targets.some(x=>x.relation==='战争'),hostile=targets.some(x=>x.relation==='敌对');
    if(p.food>=1.6&&p.energy>.2&&availableTechnology(t).length&&(researchCooldown.get(p)||0)<=day&&researchPlaces(p,t).length)available.push('研究技术');
    if(p.food>=2.5&&p.energy>.2&&targets.length)available.push('外交');
    if(clinicChoiceAvailable(p))available.push('疗养');
    if(war&&p.food>=2.5&&p.health>30&&p.energy>.2)available.push('守卫','袭击');
    if(war&&t.leader===p.id)available.push('议和');
    if(hostile&&polityCanExpand24(t)&&t.leader===p.id&&p.food>=2.5&&p.health>40)available.push('宣战');
    
    if(targets.some(x=>x.relation!=='战争'&&x.score>=35)&&(p.mood<.5||p.ambition>.65)&&p.food>=3&&day>5)available.push('加入部落');
    // 科技解锁的新行动：采矿（冶金）、采石（石工）、教书（教育）
    if((t.stock?.metal||0)<metalCapacity182(t)&&t.knowledge.includes('metal')&&(!t.oreDelay11||day>=t.oreDelay11)&&p.energy>.3&&p.food>=3)available.push('采矿');
    if(t.knowledge.includes('masonry')&&nearestBuilding(p,'quarry')&&p.energy>.3&&p.food>=3)available.push('采石');
    if(t.knowledge.includes('education')&&p.skill>1.5&&p.energy>.35)available.push('教书');
    // 和平时期社会生活：交易、行善、创作、祭祀、乞讨、犯罪
    if(p.food>=2.5&&p.energy>.2){available.push('施舍','创作','祭祀');if(t.knowledge.includes('trade')||buildingNear(p,'market',5))available.push('摆摊');}
    if(p.food+1e-8<2*foodNeed(p)&&p.energy>.2)available.push('乞讨');
    if(p.food<4.5&&p.energy>.2&&p.kind<.6)available.push('偷窃');
    if(p.food<3&&p.energy>.25&&p.kind<.4&&p.ambition>.55)available.push('抢劫');
    return available;
}
function chooseTribeTarget(p,plan,filter) {
    const options=activeTribes().filter(t=>t.id!==p.tribeId&&filter(t,relationOf(p.tribeId,t.id)));
    return options.find(t=>t.id===plan?.tribe_target)||options.sort((a,b)=>relationOf(p.tribeId,a.id).score-relationOf(p.tribeId,b.id).score)[0];
}
function researchAction(p,plan,verifiedAcademy=null) {
    const tribe=tribeOf(p);const choices=availableTechnology(tribe);if(!tribe||!choices.length)return;
    if(plan?.research&&choices.some(k=>k.id===plan.research))tribe.researchFocus=plan.research;
  
  const place=verifiedAcademy?{site:verifiedAcademy,here:cellAt(p.x,p.y)?.building===verifiedAcademy.id}:researchDestination(p,tribe);
  if(!place){researchCooldown.set(p,day+5);p.last='研究地点不可达';p.rethink=true;return;}
  if(!place.here){moveToward(p,place.x,place.y);p.last=place.site.type==='academy'?'前往研究院':'前往住所整理观察';return;}
  const facilityBoost=place.site.type==='academy'?1.4:1;
  // 学者由部落供养：研究时从部落储备领取口粮，避免因觅食中断研究，使科技进步可持续。
    const stock=ensureStock(tribe);if(stock.food>=academyReserve28(tribe)+.6&&p.food<=8.4){stock.food-=.6;p.food=Math.min(9,p.food+.6);fiscalGrain161(tribe,'科研班口粮',-.6);}
    else {flow11('study12',Math.min(.25,p.food));p.food=Math.max(0,p.food-.25);}
    const tech=choices.find(k=>k.id===plan?.research)||choices.find(k=>k.id===tribe.researchFocus)||nextInvention(tribe,choices);
    const frontierDamp=Math.max(.5,1-(tribe.knowledge.length)*.02);
    const tierPenalty=(techTier(tech)>=6?.16:techTier(tech)>=5?.26:techTier(tech)>=4?.45:1)*frontierDamp;
    const talent=academyTalentWork19(p,tech,place.site);
    p.scene={kind:'science'};const contribution=researchBonus16(tribe)*researchFactor14(tribe,tech)*academyExchangeFactor150(tribe,tech)*researchEducationFactor155(p,tech)*talent*insight11(p,tribe,tech)*(1.2+p.ambition*1.5+Math.min(p.skill,20)*.08)*(ancestryOf(p).id==='stone'?1.1:1)*(hasTech(p,'education')?1.25:1)*profBonus(p,5)*policyEffect(tribe,'research')*tierPenalty*facilityBoost*(tribe.system==='scholars'?1.25:1)*(hasTech(p,'university')?1.3:1)*(hasTech(p,'satellite')?1.35:1)*(hasTech(p,'moon')?1.5:1)*(1+Math.min((tribe.researchBoost||0),1))*(branchOf(tech)===tribe.path?1.22:1);
    tribe.research[tech.id]=(tribe.research[tech.id]||0)+contribution;if(contribution>0){recordPublicWork182(p,tribe,'研究技术');(tribe.researchWorked19??={})[tech.id]=day;if(talent>1)flow11('civilTalentStudy',1);}p.science=(p.science||0)+contribution;p.skill+=.06;p.last=`${place.site.type==='academy'?'在研究院':'在住所'}研究${tech.name} +${contribution.toFixed(1)}`;
    if(tribe.research[tech.id]>=tech.cost){if(tribe.researchFocus===tech.id)tribe.researchFocus=null;tribe.knowledge.push(tech.id);learned11(p,tribe,tech);techDiscoveries++;civilizationEvent('科技',`${tribe.name} 掌握了${tech.name}（${tech.effect}）`);memory(p,`推动部落掌握${tech.name}`);p.rethink=true;
     if(tech.id==='rocketry'){civilizationEvent('重大事件',`${tribe.name} 掌握火箭技术，正在筹备航天基地。`);}
     if(tech.id==='satellite'){for(const q of livingMembers(tribe))q.mood=clamp((Number.isFinite(q.mood)?q.mood:.5)+.06,0,1);civilizationEvent('重大事件',`${tribe.name} 发射首颗人造卫星，从此以群星之眼俯瞰大地，全城为之振奋。`);launchRocket(tribe,'satellite');}
     if(tech.id==='moon'){for(const q of livingMembers(tribe)){q.mood=clamp((Number.isFinite(q.mood)?q.mood:.5)+.15,0,1);q.curiosity=clamp(q.curiosity+.08,0,1);}tribe.stability=clamp((tribe.stability??70)+12,0,100);tribe.construction+=12;for(const t2 of activeTribes())if(t2!==tribe)for(const id in (t2.research||{}))t2.research[id]=(t2.research[id]||0)+6;civilizationEvent('重大事件',`${tribe.name} 的宇航员踏足月球，人类第一次将足迹印在另一颗天体之上，举世震动。`);launchRocket(tribe,'moon');}
     if(tech.id==='navigation'){tribe.influence=clamp(tribe.influence+2,-3,5);tribe.construction+=8;for(const q of livingMembers(tribe))q.curiosity=clamp(q.curiosity+.06,0,1);civilizationEvent('重大事件',`${tribe.name} 的船队驶出海岸线，发现了一片新大陆，文明的目光从此投向大洋彼岸。`);}

    }
}
function diplomacyAction(p,plan) {
    const t=tribeOf(p),target=chooseTribeTarget(p,plan,()=>true);if(!t||!target)return;
    if(!goToFacility(p,'council'))return;
    const rel=relationOf(t.id,target.id), model=!!plan?.modelLabel, boost=(hybridMode()&&!model ? .8+p.kind*1.2:4+p.kind*4+(hasTech(p,'trade')?2:0))*((rel.tension||0)>50&&!model ? .35:1);
    rel.tension=clamp((rel.tension||0)-(model?5:.45),0,100);
    p.last=`与${target.name}交涉`;p.diplomacyContributions=(p.diplomacyContributions||0)+1;
    if(rel.state==='战争'){
        rel.score=clamp(rel.score+boost,0,100);if((rel.score>=50||t.warFatigue+target.warFatigue>=14)&&(!hybridMode()||plan?.modelLabel)){peace(t,target,'部落协商');if(p.plan)p.plan.remaining=0;}
    }else {changeDiplomacy(t.id,target.id,boost,plan?.modelLabel?'自主AI使者谈判':'日常使者谈判',!!plan?.modelLabel);if(p.plan&&plan?.modelLabel&&rel.state==='同盟')p.plan.remaining=0;}
}
function guardAction(p){const t=tribeOf(p);if(!t)return;if(!goToFacility(p,'watchtower'))return;t.guards=Math.min(18,t.guards+(1+p.skill*.1)*profBonus(p,9));p.defenseContributions=(p.defenseContributions||0)+1;recordPublicWork182(p,t,'守卫');p.last='值守部落防线';}
function healAction(p){clinicVisit(p);}
// 冶金：采矿产出铁，强化工具与军备
const oreCache182=new WeakMap();
function localOre182(t){
 if(!t)return [];
 let scan=oreCache182.get(t);
 if(scan?.day!==day){scan={day,veins:cells.filter(c=>c.ore>0&&!c.water&&!c.building&&(c.reserve11??1)>0&&dist(c,t)<18)};oreCache182.set(t,scan);}
 return scan.veins.filter(c=>!c.building&&(c.reserve11??1)>0);
}
function metalToolsTarget182(t){return Math.max(10,Math.ceil(livingMembers(t).length*.14));}
function metalCapacity182(t){return Math.max(40,Math.ceil(livingMembers(t).length*.5));}
function mineAction(p){
 const t=tribeOf(p);if(!t)return;
 const vein=localOre182(t).reduce((best,c)=>!best||dist(c,p)<dist(best,p)?c:best,null);
 if(!vein){t.oreDelay11=day+20;p.last='附近没有可采矿脉';return;}
 if(dist(vein,p)>1){moveToward(p,vein.x,vein.y);p.last='前往矿脉';return;}
 // 采矿不再强制消耗个人木头：矿工常年 wood=0，原逻辑让他们陷入"采木→采矿"死循环，
 // metal 永远停在低位、无法铸成工具。真实采矿用矿镐（工具），不是每次烧木头。
 // 有工具则效率加成并少量磨损；无工具也能采，只是产量低。
 const s=ensureStock(t);
 const hasTool=p.tools>=1;
 if(hasTool)p.tools=Math.max(0,p.tools-.05);
 const base=profBonus(p,3)*vein.ore*2;
 const n=Math.min(vein.reserve11??(vein.ore*24),hasTool?base:base*.55,metalCapacity182(t)-(s.metal||0));
 if(n<=0){p.last='金属库已满';return;}
 vein.reserve11=(vein.reserve11??(vein.ore*24))-n;s.metal=(s.metal||0)+n;
 recordPublicWork182(p,t,'采矿');practice11(p,'ore');flow11('metal',n);p.skill+=.1;
 if(s.metal>=2&&(s.metalTools||0)<metalToolsTarget182(t)){s.metal-=1;s.metalTools=(s.metalTools||0)+1;flow11('metalTools',1);p.last='为部落铸造一件金属工具，存入部落库存';}
 else p.last=hasTool?'用工具开采 '+n.toFixed(1)+' 金属':'徒手开采 '+n.toFixed(1)+' 金属';
}
// 石工：采石产出建材，加速建设
function quarryAction(p){const t=tribeOf(p);if(!t)return;if(!nearestBuilding(p,'quarry')||!goToFacility(p,'quarry')){p.last='寻找采石场';return;}const gain=Math.round((1+random()*2)*profBonus(p,4));recordPublicWork182(p,t,'采石');practice11(p,"stone");t.construction=(t.construction||0)+gain;p.skill+=.08;t.guards=Math.min(18,t.guards+.3);p.last=`采石备料 +${gain} 建设力`;civilizationEvent('生产',`${p.name} 为${t.name}开采石料，建设与防御得以加强。`);}
// 教育：教书提升部落研究效率
function teachAction(p,preferredSite=null){
 const t=tribeOf(p);if(!t)return;
 const places=buildings.filter(b=>['academy','school'].includes(b.type)&&cellTribe(cellAt(b.x,b.y))?.id===t.id).sort((a,b)=>dist(a,p)-dist(b,p));const place=places.includes(preferredSite)?preferredSite:places[0];
 if(!place){p.last='尚无授课场所';return;}
 if(dist(p,place)>2){moveToward(p,place.x,place.y);p.last='前往课堂';return;}
 const pupils=livingMembers(t).filter(q=>q!==p&&q.age>=6&&dist(q,p)<=2&&!q.transit10&&q.skill<p.skill).sort((a,b)=>educationLessonPriority145(b,place)-educationLessonPriority145(a,place)).slice(0,4);
 if(!pupils.length){p.last='等待学生到场';return;}
 for(const q of pupils)q.skill=Math.min(p.skill,q.skill+.08*profBonus(p,6));educationRecordLesson145(p,place,pupils);
 practice11(p,'teach');flow11('lessons',pupils.length);p.last='为 '+pupils.length+' 名学生授课';
}
// ——— 和平时期社会生活：犯罪、乞讨、经商、慈善、信仰、创作 ———
function nearbyResidents(p,radius=6){
 return neighbors14(p,radius).filter(q=>q.alive&&q.id!==p.id&&dist(p,q)<=radius)
  .sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id);
}
function communitySafety(t){return clamp((t?.guards||0)/12,0,1)*.55+(t?.knowledge.includes('trade')?.18:0);}
function punishCrime(p,t,severity,caught){
    if(!caught||!t)return false;
    const fine=Math.min(p.money,Math.round((2+severity*3)*(1+(t.knowledge.includes('trade')?.2:0))));
    p.money-=fine;recordCash(p,-fine,'治安罚金');ensureStock(t).money+=fine;fiscalNote161(t,'治安罚金',fine);
    p.mood=clamp(p.mood-.18*severity,0,1);p.trust=clamp(p.trust-.12*severity,0,1);p.energy=clamp(p.energy-.15,0,1);
    p.last=`因${p.activity}被守卫制止，罚没 ${fine} 钱币`;
    civilizationEvent('治安',`${t.name}的守卫制止了${p.name}的${p.activity}，罚没 ${fine} 钱币。`);
    return true;
}
function stealAction(p){
    const t=tribeOf(p);if(!t)return;
    const candidates=nearbyResidents(p,6).filter(q=>q.food>2||q.money>6).sort((a,b)=>(b.food+b.money*.3)-(a.food+a.money*.3));
    const victim=candidates.find(q=>!isFamily(p,q))||candidates[0];
    if(!victim){p.last='四处寻找下手目标';return;}
    if(dist(p,victim)>2){moveToward(p,victim.x,victim.y);p.last=`悄悄接近 ${victim.name}`;return;}
    let stolen=0;
    if(victim.food>=2){const amt=1+Math.floor(random()*2);victim.food-=amt;p.food+=amt;stolen=amt;}
    else if(victim.money>=3){const amt=1+Math.floor(random()*3);victim.money-=amt;p.money+=amt;stolen=amt;}
    const watchers=nearbyResidents(p,5).filter(q=>q.id!==victim.id);
    const caught=random()<(.2+communitySafety(t)*.5+watchers.length*.05-(1-p.kind)*.06);
    relation(p,victim,-.28);relation(victim,p,-.35);memory(victim,`${p.name}偷走了我的东西`);
    if(!punishCrime(p,t,.6,caught)&&stolen){p.last=`偷走了${victim.name}的${stolen}份物资`;p.mood=clamp(p.mood+.05,0,1);}
}
function robAction(p){
    const t=tribeOf(p);if(!t)return;
    const candidates=nearbyResidents(p,6).filter(q=>q.food>1||q.money>4).sort((a,b)=>(b.food+b.money*.3)-(a.food+a.money*.3));
    const victim=candidates.find(q=>!isFamily(p,q))||candidates[0];
    if(!victim){p.last='伺机抢劫路人';return;}
    if(dist(p,victim)>2){moveToward(p,victim.x,victim.y);p.last=`盯上了 ${victim.name}`;return;}
    const dmg=8+random()*12;victim.health=clamp(victim.health-dmg,0,100);victim.rethink=true;
    if(victim.health<=0){victim.alive=false;civilizationEvent('犯罪',`${p.name}抢劫时致${victim.name}重伤不治！`);}
    const food=Math.min(4,victim.food),money=Math.min(victim.money,10);
    victim.food-=food;victim.money-=money;p.food+=food;p.money+=money;
    relation(p,victim,-.5);relation(victim,p,-.6);memory(victim,`遭到${p.name}的暴力抢劫`);
    if(!punishCrime(p,t,1,random()<.38+communitySafety(t)*.5)){p.last=`抢劫了${victim.name}`;p.trust=clamp(p.trust-.05,0,1);}
}
function begAction(p,localDonor=null){
    const donor=localDonor||nearbyResidents(p,7).filter(q=>q.food>5||q.money>15).sort((a,b)=>(b.food+b.money*.2)-(a.food+a.money*.2))[0];
    if(!donor){p.last='在街边乞讨';p.mood=clamp(p.mood-.03,0,1);return;}
    if(dist(p,donor)>2){moveToward(p,donor.x,donor.y);p.last=`向 ${donor.name} 求助`;return;}
    if(random()<.3+donor.kind*.5){
        const give=Math.min(2,Math.max(0,donor.food-2));
        if(give>0){donor.food-=give;p.food+=give;}else if(donor.money>3){donor.money-=2;p.money+=2;}
        p.mood=clamp(p.mood+.04,0,1);relation(donor,p,.05);p.last=`得到${donor.name}的施舍`;
    }else{p.mood=clamp(p.mood-.05,0,1);p.last=`被${donor.name}婉拒`;memory(donor,`${p.name}向我乞讨`);}
}

const marketOrders = new WeakMap();
function marketHere(p,site){const c=cellAt(p.x,p.y);return !!c&&c.building===site.id;}
function clearMarketOrder(o){if(marketOrders.get(o.seller)===o)marketOrders.delete(o.seller);if(marketOrders.get(o.buyer)===o)marketOrders.delete(o.buyer);}
function marketOrder(p){
const o=marketOrders.get(p);if(!o)return null;
const {seller,buyer,market,key,price}=o,t=tribeOf(seller),owner=cellTribe(cellAt(market.x,market.y));
if(day>o.expires||!seller.alive||!buyer.alive||!t||buyer.tribeId!==seller.tribeId||!buildings.includes(market)||market.type!=='market'||(owner&&owner.id!==t.id)||seller[key]<({food:5,wood:2,tools:1}[key])||buyer.money<price||buyer[key]>=({food:4,wood:2,tools:1}[key])){clearMarketOrder(o);return null;}
return o;
}
function marketRoute(p,site){
if(marketHere(p,site))return true;const t=tribeOf(p);if(!t)return false;
const level=t.knowledge.includes('rail')?3:t.knowledge.includes('machinery')?2:t.knowledge.includes('craft')?1:0;
return travelPath(tileKey(p.x,p.y),tileKey(site.x+Math.floor(site.w/2),site.y+Math.floor(site.h/2)),level).length>0;
}
function marketOrderAction(p){
const o=marketOrder(p);if(!o)return;
const {seller,buyer,market,key,price}=o;
if(!marketHere(p,market)){if(!marketRoute(p,market)){clearMarketOrder(o);p.last='市场不可达';return;}moveToward(p,market.x+Math.floor(market.w/2),market.y+Math.floor(market.h/2));p.last='前往市场交易';return;}
if(!marketHere(p===seller?buyer:seller,market)){p.last='在市场等待交易伙伴';return;}
seller.scene={kind:'trade',with:buyer.id};buyer.scene={kind:'trade',with:seller.id};
buyer.money-=price;seller.money+=price;recordCash(buyer,-price,'向'+seller.name+'购'+goods[key]);recordCash(seller,price,'售给'+buyer.name+goods[key]);buyer[key]++;seller[key]--;trades++;
seller.social=clamp(seller.social+.06,0,1);seller.skill+=.02;seller.last='在市场以 '+price+' 向 '+buyer.name+' 卖出 '+goods[key];buyer.last='在市场向 '+seller.name+' 买入 '+goods[key];
if(random()<.15)civilizationEvent('商贸',seller.name+'与'+buyer.name+'在市场完成交易。');
clearMarketOrder(o);
}
function vendAction(p){
const t=tribeOf(p);if(!t)return;if(marketOrder(p)){marketOrderAction(p);return;}
const key=p.food>=5?'food':p.wood>=2?'wood':p.tools>=1?'tools':null;if(!key){p.last='货源不足，收集备货';return;}
const sites=buildings.filter(b=>b.type==='market'&&dist(p,b)<=16&&(!cellTribe(cellAt(b.x,b.y))||cellTribe(cellAt(b.x,b.y)).id===t.id)).sort((a,b)=>dist(p,a)-dist(p,b));
const market=sites.find(b=>marketRoute(p,b));if(!market){p.last='寻找可达的市场';return;}
if(!marketHere(p,market)){moveToward(p,market.x+Math.floor(market.w/2),market.y+Math.floor(market.h/2));p.last='前往市场摆摊';return;}
const price=quote(t,key),limit={food:4,wood:2,tools:1}[key];
const buyers=people.filter(q=>q!==p&&q.alive&&q.age>=30&&q.tribeId===p.tribeId&&q.money>=price&&q[key]<limit&&dist(q,market)<=12&&!marketOrder(q)).sort((a,b)=>a[key]-b[key]);
const buyer=buyers.find(q=>marketRoute(q,market));if(!buyer){p.last='在市场等待买家';return;}
const o={seller:p,buyer,market,key,price,expires:day+16};marketOrders.set(p,o);marketOrders.set(buyer,o);p.last='在市场等待买家';
if(marketHere(buyer,market))marketOrderAction(p);
}
function charityAction(p){
    const t=tribeOf(p);if(!t)return;
    const needy=nearbyResidents(p,7).filter(q=>q.food<3||q.money<4).sort((a,b)=>(a.food+a.money*.2)-(b.food+b.money*.2))[0];
    if(!needy){p.last='寻访困顿之人';return;}
    if(dist(p,needy)>2){moveToward(p,needy.x,needy.y);p.last=`前往接济 ${needy.name}`;return;}
    if(p.food>4){p.food-=2;needy.food+=2;}if(p.money>8){const g=Math.min(4,p.money-8);p.money-=g;needy.money+=g;}
    relation(p,needy,.18);relation(needy,p,.2);p.mood=clamp(p.mood+.1,0,1);p.trust=clamp(p.trust+.05,0,1);
    t.influence=clamp(t.influence+.03,-3,5);gifts++;p.last=`接济了${needy.name}`;
    if(random()<.2)civilizationEvent('善举',`${p.name} 向 ${needy.name} 伸出援手，${t.name} 民风淳厚。`);
}
function ritualAction(p){
    const t=tribeOf(p);if(!t)return;
    p.mood=clamp(p.mood+.14,0,1);p.trust=clamp(p.trust+.04,0,1);p.social=clamp(p.social+.06,0,1);t.influence=clamp(t.influence+.05,-3,5);
    t.faith=clamp((t.faith||0)+.25,0,100);p.last='参与部落祭祀祈福';if(random()<.22)civilizationEvent('民俗',`${t.name}举行祭祀，居民祈求风调雨顺。`);
}
function createAction(p){
    const t=tribeOf(p);if(!t||!creativeChoiceScore26(p)){p.last='体力或口粮不足，暂缓创作';return;}
    p.skill+=.16;p.science=(p.science||0)+.4;p.mood=clamp(p.mood+.08,0,1);t.influence=clamp(t.influence+.06,-3,5);
    cultureArchiveWork148(p,t);p.last='创作器物与歌谣';if(random()<.18)civilizationEvent('文化',`${p.name}的作品在${t.name}流传，文明渐有底蕴。`);
}
function attackAction(p,plan,campaign=null){
    const t=tribeOf(p),target=chooseTribeTarget(p,plan,(_t,r)=>r.state==='战争');if(!t||!target)return;
    const era=fieldedTier150(p,t),prof=militaryEras[era];
    const availableEnemies=livingMembers(target).filter(q=>q.health>0);const opposing=campaign?availableEnemies.filter(q=>(campaign.attacker===target.id?campaign.attackers:campaign.defenders).includes(q.id)):availableEnemies;const enemies=(campaign?opposing:availableEnemies).sort((a,b)=>dist(p,a)-dist(p,b)),enemy=enemies[0];if(!enemy)return;
    // 射程随军事代际增长：冷兵器需贴身，火器/火炮/核武可远距打击；战役中再放宽以保接战。
    const reach=prof.reach;
    const shot=flight(p,enemy,[15,24,32,40][era]);
    if(!shot){moveToward(p,enemy.x,enemy.y,3);p.last='射界受地形或射程限制，调整阵位';return;}
    if(dist(p,enemy)>reach){moveToward(p,enemy.x,enemy.y,3);p.last=`向 ${target.name} 边境行军（${prof.name}）`;return;}
    // Evaluate the forces before wear is charged; unissued designs add no field strength.
    const enemyEra=fieldedTier150(enemy,target),eraGap=era-enemyEra;
    const side=(who)=>campaignLiving(campaign.attacker===who.id?campaign.attackers:campaign.defenders);
    const powerA=campaign?militaryReadiness150(t,side(t),true).power:armyPower(t);
    const powerB=campaign?militaryReadiness150(target,side(target),false).power:armyPower(target);
    if(era>0)p.gear12=Math.max(0,p.gear12-.25*era);
    p.scene={kind:'attack',to:[enemy.x,enemy.y],time:shot.time,vy:shot.vy};
    const personal=p.health/100*.6+p.energy*.5+p.tools*.06+random()*.5;
    const foePersonal=enemy.health/100*.5+enemy.energy*.4+Math.min(2,target.guards*.03)+random()*.5;
    const formation=campaign?armyClash169(campaign,t,target,side(t),side(target)):{a:1,b:1};
    const strength=(powerA/Math.max(4,powerA+powerB))*10*formation.a+personal;
    const defense=(powerB/Math.max(4,powerA+powerB))*10*formation.b+foePersonal;
    battles++;t.warFatigue+=.35;target.warFatigue+=.4;p.energy=clamp(p.energy-.12,0,1);
    let collateral=0;const captured=[];const beforeEnemyHealth=enemy.health,beforeHealth=p.health;
    if(strength>defense){
        // 缴获随代际增加：现代军队动员能力更强
        const lootFood=Math.min(3+era*2,enemy.food),lootWood=Math.min(2+era,enemy.wood);enemy.food-=lootFood;enemy.wood-=lootWood;p.food+=lootFood;p.wood+=lootWood;
        const dmg=prof.dmg+random()*prof.dmg*.3;
        enemy.health=clamp(enemy.health-dmg,0,100);if(enemy.health<=0)enemy.alive=false;enemy.rethink=true;
        // 溅射：火炮波及周围敌军，核武造成大范围伤亡并摧毁建筑
        let splashKills=0,razed=0;
        if(prof.splash>0)for(const q of availableEnemies){if(q.id===enemy.id||!q.alive)continue;if(dist(q,enemy)<=prof.splash){const sd=dmg*(era===3?.9:.55)*(.6+random()*.4);q.health=clamp(q.health-sd,0,100);q.rethink=true;if(q.health<=0){q.alive=false;q.fatalBattle17=day;splashKills++;collateral++;}}}
        if(era===3)for(const b of [...buildings])if(Math.hypot(b.x-enemy.x,b.y-enemy.y)<=prof.splash+2&&random()<.5){removeBuilding(b);razed++;}
        t.wins++;target.losses++;t.influence=clamp(t.influence+.12,-2,5);target.influence=clamp(target.influence-.1,-3,5);
        // 战争消耗：现代战争补给开销更大，胜利并非纯赚
        const expense=Math.min(p.food,1+era*.8+random());p.food-=expense;flow11('war12',expense);p.health=clamp(p.health-4-random()*6,0,100);if(p.health<=0)p.alive=false;
        const rad=era>=3?3:era>=2?2:1;
        for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){const x=enemy.x+dx,y=enemy.y+dy;if(x>=0&&x<W&&y>=0&&y<H&&!cellAt(x,y).water){const key=tileKey(x,y);if(territory[key]===target.id){claims[key]=t.id;captured.push(key);}}}
        updateTerritory();p.last=`以${prof.name}突袭${target.name}并夺取物资`;
        const extra=splashKills?`，波及 ${splashKills} 人`:'';const ruin=razed?`，摧毁 ${razed} 座建筑`:'';
        civilizationEvent('战斗',`${p.name} 以【${prof.name}】在边境交战中获胜${extra}${ruin}，${target.name}失去部分领地和物资。`);
    }else{p.health=clamp(p.health-12-random()*12*(eraGap<0?1.4:1),0,100);if(p.health<=0)p.alive=false;p.rethink=true;t.losses++;target.wins++;p.last=`${prof.name}袭击${target.name}失败`;civilizationEvent('战斗',`${p.name} 的【${prof.name}】攻势被${target.name}抵挡${eraGap<0?'（军事代差劣势）':''}。`);}
    if(!p.alive)p.fatalBattle17=day;
    if(!enemy.alive)enemy.fatalBattle17=day;
    if(campaign)campaign.casualties+=collateral;
    recordCampaignBattle(campaign||campaignForPair(t.id,target.id),p,enemy,strength>defense,captured,beforeHealth-p.health,beforeEnemyHealth-enemy.health);
    relation(p,enemy,-.16);relation(enemy,p,-.16);memory(enemy,`与${p.name}发生边境冲突`);
}
function foundTribeAction(p){
 if(!polityUnattached24(p))return;
 const roster=polityPersonalRoster24(p),t=polityFoundFromRoster24(p,roster);
 if(!t){p.last='实际愿共同定居者尚未达到 '+POLITY_FOUND_MIN24+' 人';return;}
 p.last='建立'+t.name;updateTerritory();
}
function joinTribeAction(p,plan){const old=tribeOf(p),target=chooseTribeTarget(p,plan,(_t,r)=>r.state!=='战争'&&r.score>=35);if(!target)return;setResidentTown17(p,target.id);p.last=`迁入${target.name}`;p.rethink=true;if(old)changeDiplomacy(old.id,target.id,-1,'居民迁移');civilizationEvent('迁移',`${p.name} 迁入${target.name}。`);}
function civChoiceList(p,cfg,plan){
    const t=tribeOf(p), available=civilAvailability(p), actions=[];
    const add=(name,score,reason,perform)=>{if(available.includes(name))actions.push({name,score,reason,perform});};
    if(marketOrder(p))actions.push({name:'市场交易',score:p.energy<.2||p.health<25?0:12,reason:'前往市场完成交易',perform:()=>marketOrderAction(p)});
    if(!t){
        // 无部落居民：只能建立或加入部落
        add('建立部落',2.4+p.ambition*2.4+(p.goal==='拓荒建国'?3:0),'自主建立新的聚落',()=>foundTribeAction(p));
        return actions;
    }
    const war=available.includes('守卫')||available.includes('议和');const assignment=campaignAssignment(p);if(assignment&&!plan&&p.energy>.1&&p.health>10){const order=campaignOrder(p,assignment);if(order)actions.push(order);}
    add('研究技术',5.4+p.ambition*2.4+vocationPull(p,5)+(p.skill*.15)+(p.goal==='精进手艺'||p.goal==='推动科技'?2.2:0)-t.warFatigue*.4,'推动部落科技发展',()=>researchAction(p,plan));
    // 矿工本职加权：建设城镇(11.6)、治安等高分行为会把稀缺矿工吸走，导致金属工具产出断续。
    // 金属工具不足时，矿工应优先采矿（真实社会里工程师不会被调去搬砖）。
    const minerUrgent=p.role===3&&t&&t.knowledge.includes('metal')&&(t.stock?.metalTools||0)<metalToolsTarget182(t)*.8;
    add('采矿',3+p.ambition*1.5+vocationPull(p,3)+(p.goal==='精进手艺'?1.5:0)+(minerUrgent?6:0),'采矿炼铁强化工具',()=>mineAction(p));
    add('采石',2.8+p.ambition*1.4+vocationPull(p,4)+(p.goal==='积累财富'?1.5:0),'采石备料积累财富',()=>quarryAction(p));
    add('教书',3+p.kind*1.5+vocationPull(p,6)+(p.goal==='推动科技'?2:0),'在学堂教书育人',()=>teachAction(p));
    // 和平社会生活：善良者行善创作，困难者乞讨，贪婪者犯罪
    add('摆摊',2.6+p.outgoing*2+vocationPull(p,8)+(p.goal==='积累财富'?2:0)+(p.money<12?1:0),'在集市做买卖营生',()=>vendAction(p));
    add('施舍',2.6+p.kind*3.2+(p.goal==='守护家人'?1:0)+(p.food>6?1:0),'接济困苦之人，积攒声望',()=>charityAction(p));
    add('创作',creativeChoiceScore26(p),'创作器物歌谣，积累技艺',()=>createAction(p));
    add('祭祀',2.2+p.kind*1.5+(p.mood<.5?1.5:0),'参与祭祀，安抚人心',()=>ritualAction(p));
    // 犯罪是缺粮时的现实选择：与觅食竞争，越贪婪/缺粮越倾向铤而走险，但伴随被抓惩罚。
    const shortage=p.food+1e-8<2*foodNeed(p);
    add('乞讨',shortage?11:0,'向富人寻求帮助',()=>begAction(p));
    add('偷窃',shortage?10.5+(1-p.kind)*3+(p.money<5?1:0):(1-p.kind)*2.5,'趁人不备谋取财物',()=>stealAction(p));
    add('抢劫',shortage?9.5+(1-p.kind)*3+(p.ambition>.7?1.5:0):(1-p.kind)*2,'以暴力强行夺取',()=>robAction(p));
    add('外交',2+p.kind*1.7+(t.leader===p.id?1:0)+(war?1.2:0)+(p.goal==='促进和平'?2:0),'改善部落之间的关系',()=>diplomacyAction(p,plan));
    const trip=p.clinicJourney;
    const continuing=trip?.role==='patient'&&day-trip.day<=1&&['walking','arrived','waiting'].includes(trip.status);
    const urgency=Math.max(0,85-p.health);
    add('疗养',6+(100-p.health)*.07+Math.min(5,urgency*.15)+(continuing?3.5:0),
        continuing?'继续前往医馆，完成已开始的候诊':'按伤病程度前往医馆，等待实际值班',()=>healAction(p));
    add('守卫',4+p.kind*2+vocationPull(p,9)+(p.goal==='守护部落'?2:0),'保护部落家园',()=>guardAction(p));
    if(plan||!warCampaigns.some(c=>c.phase!=='ended'&&(c.attacker===t.id||c.defender===t.id)))add('袭击',3.9+p.ambition*2.5+(1-p.kind)*1.3+(p.goal==='守护部落'||p.goal==='拓荒建国'?1.2:0),'在战争中争取资源',()=>attackAction(p,plan));else if(assignment&&plan?.action==='袭击')add('袭击',7,'参与部落战役',()=>attackAction(p,plan,assignment));
    add('议和',6+t.warFatigue*.5,'结束战争',()=>diplomacyAction(p,plan));
    add('宣战',3.2+p.ambition*3+(1-p.kind)*2.2+(p.goal==='拓荒建国'?1.5:0)+(p.scar>0.4?1:0),'回应敌对与生存压力',()=>{const target=chooseTribeTarget(p,plan,(_t,r)=>r.state==='敌对'&&warMandate(t,_t));if(target){declareWar(t,target,`${p.name}作出部落决策`);p.last=`向${target.name}宣战`}});
    add('加入部落',2.1+(1-p.mood)*2,'寻找更好的生活与归属',()=>joinTribeAction(p,plan));
    return actions;
}
function civilPersonalDay(p){
 if(!p.alive||p.health<=0)return;
 if(p.health<100&&!p.ill11){
  const meal=p.lastMeal28;
  const fed=meal?.day===day&&meal.eaten+1e-8>=meal.required;
  const home=p.activity==='休息'&&p.home&&lineageDwelling(p.home);
  const resting=p.homeRest182===day||home&&commuteOnSite(p,home);
  const supported=fed&&resting&&hasTech(p,'medicine');
  p.health=clamp(p.health+(supported?4:1.5),0,100);
 }
 if(debt28(p)>1)p.health=clamp(p.health-1.45*(debt28(p)-1),0,100);
}
// 部落灭绝后清理外交与战役，防止“僵尸战争”反复刷屏、战役对象无限累积。
function purgeExtinctTribes(){
    const dead=tribes.filter(t=>livingMembers(t).length===0);
    if(!dead.length)return;
    for(const t of dead){
        for(const c of warCampaigns){if((c.attacker===t.id||c.defender===t.id)&&c.phase!=='ended')endCampaign(c,'参战部落解体');}
        for(const key of Object.keys(diplomacy)){if(key.split(':').map(Number).includes(t.id))delete diplomacy[key];}
    }
    tribes=tribes.filter(t=>livingMembers(t).length>0);tribesById=null;
    for(const key of Object.keys(claims)){if(!tribes.some(t=>t.id===claims[key]))delete claims[key];}
    if(focusedCampaign&&!warCampaigns.some(c=>c.id===focusedCampaign))focusedCampaign=null;
}
// 已结束战役只保留最近若干，避免存档与观察记录膨胀到数百 MB。
function pruneWarCampaigns(){
    const ended=warCampaigns.filter(c=>c.phase==='ended');
    if(ended.length<=12)return;
    const keep=new Set(ended.slice(-12).map(c=>c.id));
    warCampaigns=warCampaigns.filter(c=>c.phase!=='ended'||keep.has(c.id));
}
// 战争/灾害后的人口回血：人口远低于承载上限时，流民迁入，避免文明单调灭绝或永久卡死。
// 失去双亲的孩子会被同族成人收养，延续家族叙事。
function adoptOrphans(){
    const orphans=people.filter(p=>p.alive&&p.age<30&&p.parents.length>0&&p.parents.every(id=>!registry.get(id)?.alive));
    for(const child of orphans){
        const guardian=people.filter(q=>q.alive&&q.age>=30&&q.id!==child.id&&(!child.tribeId||q.tribeId===child.tribeId)).sort((a,b)=>dist(a,child)-dist(b,child))[0];
        if(!guardian)continue;
        if(!guardian.children.includes(child.id))guardian.children.push(child.id);
        if(!child.parents.includes(guardian.id))child.parents.push(guardian.id);
        child.rethink=true;
        civilizationEvent('收养',`${guardian.name} 收养了失去双亲的 ${child.name}，将其视作家人。`);
    }
}
function dailyCivilization(){
    polityContinuityDay24();purgeExtinctTribes();pruneWarCampaigns();
    const active=activeTribes();spontaneousTribes();for(const t of activeTribes())offices(t,livingMembers(t));electLeaders();
    adoptOrphans();lineageMigrantDay();
    if(day>0&&day%30===0)reassignProfessions(); // 每月度评估职业分工，随科技与教育演进
    if(day>0&&day%20===0)for(const t of activeTribes())policyDynamics(t); // 首领定期颁布/调整政策
    for(const t of activeTribes())stabilityDynamics(t); // 每日演化稳定度
    for(const t of activeTribes()){t.guards*=.8;t.influence=clamp(t.influence*.995,-3,5);}
    const foodState=new Map(active.map(t=>[t.id,foodSupply28(t)]));
    for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
        const a=active[i],b=active[j],rel=relationOf(a.id,b.id);if(!rel)continue;
        if(rel.truce>0)rel.truce--;const am=livingMembers(a),bm=livingMembers(b);if(!am.length||!bm.length)continue;
        if(rel.state==='战争'){
            a.warFatigue+=.12;b.warFatigue+=.12;rel.score=Math.min(60,rel.score+.25);
            applyWarStrain(a,b); // 战争对双方造成持续的民生与生产损耗
            rel.hostility=Math.max(0,(rel.hostility||0)-.4);
            // 一方失势时更易议和，政治条款由 peace() 单独结算
            const ws=rel.warScore||0;if(Math.abs(ws)>=10)peace(a,b,ws>=10?`${b.name} 战局崩溃，被迫求和`:`${a.name} 战局崩溃，被迫求和`);
            else{
             const campaign=campaignForPair(a.id,b.id),hasOutcome=!!campaign&&((campaign.attackerWins||0)+(campaign.defenderWins||0)>0||campaign.captures?.length);
             if(a.warFatigue+b.warFatigue>20||rel.score>=55||(am.length<=2||bm.length<=2)&&hasOutcome)peace(a,b,'战争疲劳促成协议');
            }
        }else{
            const fa=foodState.get(a.id),fb=foodState.get(b.id);
            const pressure=4.5*(2-fa.coverage-fb.coverage);
            const cooperation=config().coop,leaders=[registry.get(a.leader),registry.get(b.leader)].filter(Boolean);
            const ambition=leaders.reduce((sum,p)=>sum+p.ambition,0)/Math.max(1,leaders.length);
            const disparity=Math.abs(fa.coverage-fb.coverage),techGap=Math.abs(a.knowledge.length-b.knowledge.length)/Math.max(1,a.knowledge.length,b.knowledge.length);
            const cultureGap=Math.abs((a.faith??50)-(b.faith??50))/100;
            const competition=Math.min(1,(rel.dispute||0)/12)*(1-cooperation)*(disparity*2+techGap+ambition*.8+cultureGap*.5);
            // A national border's pressure is proportional to the burden on its residents, not raw population.
            const incident=(rel.borderUse||0)/Math.max(1,(am.length+bm.length)/36);rel.borderUse=0;
            rel.dispute=clamp((rel.dispute||0)*.96+incident,0,80);
            if(!rel.contactDay||day-rel.contactDay>45){rel.tension=Math.max(0,(rel.tension||0)-1);continue;}
            const easing=.45+cooperation*.6+(rel.state==='同盟'?.65:0);
            const asymmetry=polityPressure25(a,b,rel,am.length,bm.length);
            const before=rel.tension||0;rel.tension=clamp(before+pressure*.5+competition+incident*.42+(asymmetry?.tension||0)-easing,0,100);
            if(asymmetry)rel.politicalPressure25={...asymmetry,day};
            else if(rel.politicalPressure25)delete rel.politicalPressure25;
            if(before<45&&rel.tension>=45||before<70&&rel.tension>=70){civilizationEvent('边境紧张',`${a.name} 与 ${b.name} 的紧张度升至 ${Math.round(rel.tension)}，粮食、边界利用及发展差距引发争议。`);}
            const tensionPenalty=Math.max(0,rel.tension-28)*.105;
            const delta=.10-pressure*.3-tensionPenalty;
            changeDiplomacy(a.id,b.id,delta,rel.tension>=45?'领土与资源竞争':pressure>.2?'资源紧张':'稳定交往');
            // 敌意累积：敌对、低分、高紧张、资源压力、世仇、领袖野心都会推高；同盟会压制。
            // 这样即便食物充足（pressure=0），长期敌对也必然走向战争，不再被单一门槛卡死。
            const hostile=rel.state==='敌对';
            rel.hostility=clamp((rel.hostility||0)
                +(hostile?.5:0)
                +Math.max(0,38-rel.score)/38*.35
                +Math.max(0,rel.tension-60)/40*.4
                +(pressure>1.5?.25:0)
                +(rel.grudges||0)/100*.25
                +ambition*.18
                -(rel.state==='同盟'?2.2:.45),0,20);
            // 全局同时进行的战争设上限，避免多个部落每日连环宣战刷屏。
            const warsActive=Object.values(diplomacy).filter(r=>r.state==='战争').length;
            const warReady=day>10&&warsActive<4&&!(rel.truce>0)&&!rel.alliance&&rel.state!=='同盟'&&(rel.lastWarDay===undefined||day-rel.lastWarDay>=45);
            if(warReady&&(
                (rel.hostility>=17&&rel.dispute>=2)||
                (rel.score<=4&&rel.tension>=78&&pressure>1)||
                (rel.tension>=98&&incident>0)
            )){
                const reason=hostile?'长期敌对与边境冲突':(rel.grudges||0)>10?'旧日战争结下的仇恨':pressure>1.5?'生存资源争夺':'领袖的扩张野心';
                const proposal=polityConflictActors25(a,b,am,bm,asymmetry);
                if(proposal&&declareWar(proposal.from,proposal.to,reason))rel.lastWarDay=day;
            }
        }
    }
    tribeEconomy();updateTerritory();advanceWarCampaigns();urbanDevelopment();secessionDynamics();petitionDay();classDynamics();religionDynamics();tributeFlows();tribePowerDynamics();promoteGreatPeople();wonderCheck();updateUrban();roadInfrastructure();recordUrban();latestCivilizationDay=day;
    if(day>0&&day%10===0){
        const pop=people.filter(p=>p.alive).length,statuses=activeTribes().map(t=>polityStatus24(t));
        const top=[...statuses].sort((a,b)=>b.population-a.population)[0];
        const avgMood=pop?people.filter(p=>p.alive).reduce((s,p)=>s+p.mood,0)/pop:0;
        const vibe=avgMood>.6?'祥和':avgMood>.42?'平静':'动荡';
        civilizationEvent('纪年','第 '+day+' 天：全域 '+pop+' 人，'+statuses.filter(s=>s.canExpand).length+' 个部落或国家、'+statuses.filter(s=>s.kind==='settlement').length+' 处小聚落及 '+statuses.filter(s=>s.kind==='remnant').length+' 处幸存群体；'+(top?'人口最多：'+top.caption+'（'+top.population+' 人）':'尚无已结群居民')+'，时局'+vibe+'。');
    }
}
// —— 重大事件：世界演化的高光时刻，按条件触发并带来真实、可感知的转折 ——
const majorCooldowns={};
function tryMajor(id,cool){const last=majorCooldowns[id]||-1e9;if(day-last<cool)return false;majorCooldowns[id]=day;return true;}
function tribeAtWar(t){return activeTribes().some(q=>q.id!==t.id&&relationOf(t.id,q.id).state==='战争');}
// —— 伟人：杰出居民名垂青史，为部落带来声望与加成 ——
function promoteGreatPeople(){
    if(day-lastGreatDay<20||greatPeople.length>=18)return;
    for(const p of people){
        if(!p.alive||p.age<30||greatPeople.some(g=>g.id===p.id))continue;
        const t=tribeOf(p);if(!t)continue;
        let kind=null,desc='';
        if((p.science||0)>=80){kind='大科学家';desc='毕生献身观测与计算，以理性之光照亮蒙昧';}
        else if((p.defenseContributions||0)>=80){kind='大军事家';desc='身经百战、用兵如神，部落防务固若金汤';}
        else if(p.money>=200&&(p.finance?.owner||p.role===8)){kind='大商人';desc='缔造横跨诸部的商业网络，财富与信誉冠绝一时';}
        else if(p.skill>=3.6&&p.mood>=.7){kind='大艺术家';desc='以巧手与匠心点化器物，美名远播四方';}
        if(!kind)continue;
        if(greatPeople.filter(g=>g.kind===kind).length>=4)continue;
        greatPeople.push({id:p.id,name:p.name,tribe:t.name,kind,day});lastGreatDay=day;
        civilizationEvent('伟人',`${kind} ${p.name} 在 ${t.name} 声名鹊起：${desc}。`);
        break;
    }
}
// —— 奇观：消耗建设力的世界级工程，全图唯一并带来全局加成 ——
const wonderDefs=[
 {id:'library',name:'大图书馆',cost:60,req:t=>t.knowledge.includes('university'),desc:'全城研究产出 +25%',effect:t=>{t.researchBoost=(t.researchBoost||0)+.25;}},
 {id:'pyramid',name:'大金字塔',cost:75,req:t=>t.knowledge.includes('masonry')&&(t.faith??50)>=70,desc:'稳定度 +15，信仰凝聚',effect:t=>{t.stability=clamp((t.stability??70)+15,0,100);t.faith=clamp((t.faith??50)+6,0,100);}},
 {id:'wall',name:'万里长城',cost:90,req:t=>t.knowledge.includes('fort')&&t.knowledge.includes('masonry'),desc:'驻防实力大幅提升',effect:t=>{t.guards=Math.min(36,t.guards+10);}},
 {id:'lighthouse',name:'大灯塔',cost:70,req:t=>t.knowledge.includes('sailing')||t.knowledge.includes('navigation'),desc:'影响力 +2，海上贸易畅通',effect:t=>{t.influence=clamp(t.influence+2,-3,5);}}
];
function wonderCheck(){
    for(const t of activeTribes()){
        const s=ensureStock(t);
        if(!t.project&&t.construction>18&&s.wood>8&&s.food>10&&wonderDefs.some(w=>w.req(t)&&!wondersBuilt.some(b=>b.id===w.id))){
            const spend=Math.min(1,t.construction-18,s.wood-8,s.food-10);
            flow11('works12',spend);t.construction-=spend;s.wood-=spend;s.food-=spend;fiscalGrain161(t,'公共奇观建设耗粮',-spend);t.wonderWork=(t.wonderWork||0)+spend;
        }
        for(const w of wonderDefs){
            if(wondersBuilt.some(b=>b.id===w.id))continue;
            if((t.wonderWork||0)>=w.cost&&w.req(t)){
                t.wonderWork-=w.cost;wondersBuilt.push({id:w.id,name:w.name,tribe:t.name,day});
                w.effect(t);
                civilizationEvent('奇观',`${t.name} 建成「${w.name}」：${w.desc}。`);
                break;
            }
        }
    }
}
function tileFree(type,x,y){const d=buildingTypes[type];if(!d||x<0||y<0||x+d.w>W||y+d.h>H)return false;for(let dy=0;dy<d.h;dy++)for(let dx=0;dx<d.w;dx++){const c=cellAt(x+dx,y+dy);if(c.building||c.water||waterways().includes(c.x)||roads.has(tileKey(c.x,c.y))||farmPenOccupies170(c.x,c.y))return false;}return true;}
function findBuildSite(t,type){
 if(type==='spaceport')return spaceportSite(t);
 const d=buildingTypes[type];if(!d)return null;
 let best=null,bestScore=Infinity;
 for(const c of cells){
  if(territory[tileKey(c.x,c.y)]!==t.id||!tileFree(type,c.x,c.y))continue;
  const x=c.x,y=c.y,site={type,x,y};
  let foreign=false;
  for(let dy=0;dy<d.h&&!foreign;dy++)for(let dx=0;dx<d.w;dx++){
   const owner=territory[tileKey(x+dx,y+dy)];
   if(owner&&owner!==t.id){foreign=true;break;}
  }
  if(foreign||Object.values(economy.civicProjects?.open||{}).some(j=>(j.land&&urbanLandOverlap(site,j.land)||j.utility&&urbanLandOverlap(site,j.utility))))continue;
  const score=Math.hypot(x-t.x,y-t.y)+v10LandPenalty(t,site);
  if(score<bestScore){bestScore=score;best={x,y};}
 }
 return best;
}
function urbanDevelopment(){for(const t of activeTribes())civicTurn(t,livingMembers(t));}
// 分立：大部落内部因人口压力、地域疏远与领袖野心而分裂出新部落，让部落生态有增有减。
function secessionDynamics(){
 for(const t of activeTribes()){
  if(activeTribes().length>=9)break;
  departure11(t,livingMembers(t));
 }
}
function tributeFlows(){
    for(const [key,rel] of Object.entries(diplomacy)){
        if(!rel.tributary||rel.state==='战争')continue;
        if(rel.tributaryUntil!=null&&day>=rel.tributaryUntil){
            delete rel.tributary;delete rel.tributaryUntil;
            civilizationEvent('外交','停战协议约定的临时朝贡期限已满。');continue;
        }
        const ids=key.split(':').map(Number);
        const suz=tribes.find(t=>t.id===ids.find(id=>id!==rel.tributary));
        const vas=tribes.find(t=>t.id===rel.tributary);
        if(!suz||!vas){delete rel.tributary;continue;}
        if(tribePower(vas)>tribePower(suz)*.7){delete rel.tributary;delete rel.tributaryUntil;rel.tension=clamp((rel.tension||0)+10,0,100);civilizationEvent('附庸', `${vas.name} 摆脱了对 ${suz.name} 的附庸，宣布独立。`);continue;}
        const vs=ensureStock(vas),ss=ensureStock(suz),tribute=Math.min(3,(vs.food||0)*.04+(vs.money||0)*.03);
        if(tribute>.1)for(const k of ["food","money"]){const n=Math.min(vs[k],tribute*(k==="food"?.6:.4));vs[k]-=n;ss[k]+=n;}
    }
}
function civContext(p){const t=tribeOf(p);return {族裔:ancestryOf(p).name,血统:(p.lineage||[p.ancestry]).map(id=>ancestries.find(a=>a.id===id)?.name).filter(Boolean),部落:t?{id:t.id,名称:t.name,领袖:registry.get(t.leader)?.name||'暂无',我是领袖:t.leader===p.id,知识:t.knowledge.map(id=>technology.find(k=>k.id===id)?.name||id),人口:livingMembers(t).length}:null,健康:Math.round(p.health),阶层:classOf(p),目标部落:civilTargets(p),可研究:availableTechnology(t).map(k=>({id:k.id,名称:k.name,进度:Math.round(t.research[k.id]||0),成本:k.cost})),可建设:availableProjects(p).slice(0,5).map(k=>({id:k.type,名称:k.name,建设点:k.cost}))};}
function trackActivity(p,fresh=false,fromX=p.x,fromY=p.y){p.lastActDay=day;p.actionHistory??=[];const entry={day,id:p.id,name:p.name,tribe:tribeOf(p)?.name||'暂无',action:p.activity,result:residentActivityText26(p),detail:p.last,reason:p.reason,source: p.lastPlanKind==='延续本人计划'?'延续本人计划':p.lastPlanKind==='日常规则'?'日常规则':p.aiSource,fresh,from:[fromX,fromY],to:[p.x,p.y],route:(p.turnRoute||[[fromX,fromY],[p.x,p.y]]).map(point=>point.slice())};p.actionHistory.unshift(entry);p.actionHistory=p.actionHistory.slice(0,30);activityLog.unshift(entry);activityLog=activityLog.slice(0,400);}
function renderCivilization(){
    const container=$('tribeCards');if(!container)return;
    if(showPane('civ')){
    const active=activeTribes(),formal=active.filter(t=>polityCanExpand24(t));const warPairs=Object.entries(diplomacy).filter(([key,r])=>r.state==='战争'&&key.split(':').every(id=>active.some(t=>t.id===+id)));
    $('civSummary').textContent=`${formal.length} 个正式部落或国家 · ${active.length-formal.length} 个未达十人的聚落 · ${technology.length} 项可发展科技 · ${warPairs.length} 场战争 · ${battles} 次战斗`;
    container.innerHTML=active.map(t=>{
        const members=livingMembers(t),food=members.reduce((sum,p)=>sum+p.food,0),leader=registry.get(t.leader),tech=t.knowledge.map(id=>technology.find(k=>k.id===id)?.name||id),next=availableTechnology(t).sort((a,b)=>(t.research[b.id]||0)-(t.research[a.id]||0))[0];
        const relations=active.filter(o=>o.id!==t.id).map(o=>{const rel=relationOf(t.id,o.id);const sub=rel.tributary===t.id?' · 朝贡':rel.tributary===o.id?' · 宗主':'';return `<span class="dip ${rel.state==='战争'?'war':rel.state==='同盟'?'ally':''}">${escapeHTML(o.name)} ${rel.state}${sub} ${Math.round(rel.score)} · 紧张 ${Math.round(rel.tension||0)}</span>`;}).join('');
        const ancestryCounts=ancestries.map(a=>`${a.name} ${members.filter(p=>p.ancestry===a.id).length}`).join(' · ');
        const era=tribeEra(t),mil=militaryEra(t),milName=militaryEras[mil].name,milColor=['#d9c07a','#e39b6a','#e2765f','#b6e05a'][mil],power=Math.round(armyPower(t));
        const pol=policyOf(t),stab=Math.round(t.stability??70),stabColor=stab<28?'#e2765f':stab<45?'#e3a45f':'#8fbf7a',lead=leaderCompetence(t);
        return `<article class="tribe-card" style="--tribe-color:${t.color}"><div class="tribe-top"><b>${escapeHTML(survivingCaption24(t,members.length))}</b><span>${members.length} 人</span></div><div class="tribe-mini">领袖 ${escapeHTML(leader?.name||'暂无')} · 领地 ${territory.filter(v=>v===t.id).length} 格 · <b style="color:#f0cf8a">${eraName(era)}</b> · 人口红利 <b style="color:#9fe8c0">x${eraDividend(t).toFixed(2)}</b> · 交通 <b style="color:#8fd0ff">${['步行','马车','货车','铁路','航空'][transportLevel(t)]}</b></div><div class="tribe-mini">粮食 ${Math.round(food)} · 防卫 ${t.guards.toFixed(1)} · 胜 ${t.wins} / 负 ${t.losses}</div><div class="tribe-mini">军事 <b style="color:${milColor}">${milName}</b> · 军力 ${power} · ${militaryEras[mil].desc}</div><div class="tribe-mini">政策 <b style="color:#e0c07a">${pol.name}</b> · 稳定 <b style="color:${stab<30?'#e2765f':stab<55?'#d9b04f':'#8fbf7a'}">${stab}</b> · 领导力 ${Math.round((t.leaderSkill??.5)*100)}% · ${escapeHTML(t.culture||'本土')} · 信仰 ${Math.round(t.faith??50)}</div><div class="tribe-mini">${ancestryCounts}</div><div class="tech-strip">${tech.length?tech.map(name=>`<span class="tech-chip">${escapeHTML(name)}</span>`).join(''):'<span class="hint">尚未掌握科技</span>'}</div>${next?`<div class="tech-progress"><span>${next.name} ${Math.round(t.research[next.id]||0)}/${next.cost}</span><i><em style="width:${Math.min(100,(t.research[next.id]||0)/next.cost*100)}%"></em></i></div>`:''}<div class="dip-list">${relations}</div></article>`;
    }).join('')||'<p class="hint">暂无活跃部落</p>';
    $('heritageSummary').innerHTML=ancestries.map(a=>`<span><i class="dot" style="background:${a.color}"></i>${a.name} ${people.filter(p=>p.ancestry===a.id).length} · ${a.benefit}</span>`).join('');
    const milTech=new Set(['metal','fort','gunpowder','firearm','artillery','machinery','nuclear','nuke']),defTech=new Set(['greenhouse','quarantine','seismic']);
    $('techList').innerHTML=technology.map(k=>{const unlockedBy=tribes.filter(t=>t.knowledge.includes(k.id)).map(t=>t.name);const bldg=k.unlocks?buildingTypes[k.unlocks]?.name:null;const cat=milTech.has(k.id)?'<em style="color:#e2765f;font-style:normal">军事</em> · ':defTech.has(k.id)?'<em style="color:#8fbf7a;font-style:normal">防灾</em> · ':'';return `<div class="tech-node"><b>${k.name}</b><span>${cat}${k.effect}${bldg?` · 解锁「${bldg}」`:''}</span><small>${k.requires.length?'前置 '+k.requires.map(id=>technology.find(t=>t.id===id).name).join('、'):'基础科技'} · ${k.cost} 研究点${unlockedBy.length?` · ${unlockedBy.length} 个部落已掌握`:''}</small></div>`;}).join('');
    const log=$('civTimeline'), scroll=log.scrollTop, MAJOR=new Set(['重大事件','伟人','奇观','终局','文明胜利']);log.innerHTML=civilizationLog.map(m=>`<div class="log${MAJOR.has(m.type)?' major':''}"><span>第 ${m.day} 天 · ${escapeHTML(m.type)}</span>${escapeHTML(m.message)}</div>`).join('');log.scrollTop=scroll;
    }
    // 根据任意部落掌握科技情况，显示/隐藏科技解锁的建筑按钮
    const anyTech=(id)=>tribes.some(t=>t.knowledge.includes(id));
    for(const btn of document.querySelectorAll('.unlock-building'))btn.hidden=!anyTech(btn.dataset.unlock);
    for(const btn of document.querySelectorAll('[data-build]')){
     const type=btn.dataset.build;
     if(firstNeeds[type]){
      btn.disabled=!siteReady(type);
      btn.title=btn.disabled?'需掌握'+technology.find(k=>k.id===firstNeeds[type]).name:'';
     }
    }
    if($('pane-residents').classList?.contains?.('active'))renderActivityMonitor();renderWarPanel();
}
function residentCivilProfile(p){const t=tribeOf(p),a=ancestryOf(p);return `<div class="resident-civ" style="--tribe-color:${t?.color||'#777'}"><b>${escapeHTML(t?.name||'无部落')} · ${a.name}${t?.leader===p.id?' · 领袖':''}</b><span>健康 ${Math.round(p.health??100)}% · 血统 ${(p.lineage||[p.ancestry]).map(id=>ancestries.find(a=>a.id===id)?.name).filter(Boolean).join('、')}</span><span>${p.id===thinkingResident?'正在思考':p.plan?.remaining>0?`本人计划还剩 ${p.plan.remaining} 天`:'等待新计划'}</span></div>`;}
const activityVisual={
 '觅食':{color:'#b8df92',kind:'food'},'照顾家人':{color:'#f2d98d',kind:'chat'},'休息':{color:'#e7e6bd',kind:'rest'},
 '结识伴侣':{color:'#e8b4c8',kind:'chat'},'社交':{color:'#c6a1ef',kind:'chat'},'工作':{color:'#b8df92',kind:'build'},
 '探索':{color:'#9fd0d5',kind:'walk'},'建立部落':{color:'#f2c770',kind:'build'},'加入部落':{color:'#aacb75',kind:'walk'},
 '研究技术':{color:'#92d5f0',kind:'science'},'科学实验':{color:'#92d5f0',kind:'science'},'采矿':{color:'#b0a08a',kind:'build'},
 '采石':{color:'#c4bdab',kind:'build'},'教书':{color:'#d1b27a',kind:'teach'},'摆摊':{color:'#e0a860',kind:'trade'},
 '施舍':{color:'#f2d98d',kind:'chat'},'创作':{color:'#c9a8d9',kind:'build'},'祭祀':{color:'#b79ad6',kind:'teach'},
 '乞讨':{color:'#e0a860',kind:'idle'},'偷窃':{color:'#d98c7e',kind:'idle'},'抢劫':{color:'#fa7867',kind:'attack'},
 '外交':{color:'#c6a1ef',kind:'chat'},'疗养':{color:'#e7e6bd',kind:'rest'},'守卫':{color:'#fa7867',kind:'guard'},
 '袭击':{color:'#fa7867',kind:'attack'},'议和':{color:'#c6a1ef',kind:'chat'},'宣战':{color:'#fa7867',kind:'attack'},
 '上班':{color:'#b8df92',kind:'walk'},'建设城镇':{color:'#e8c06a',kind:'build'},'勘探':{color:'#9fd0d5',kind:'walk'},
 '拓荒':{color:'#e8c06a',kind:'build'},'就地补给':{color:'#b8df92',kind:'food'},'军事集结':{color:'#fa7867',kind:'walk'},
 '出征行军':{color:'#fa7867',kind:'walk'},'前线布防':{color:'#fa7867',kind:'guard'},'前线交战':{color:'#fa7867',kind:'attack'},
 '占领巩固':{color:'#fa7867',kind:'guard'},'反击夺回':{color:'#fa7867',kind:'attack'},'撤退整补':{color:'#fa7867',kind:'walk'}
};
function drawActivityMarker(ctx,p,x,y){const t=tribeOf(p);if(mapLayer==='terrain')return;ctx.save();ctx.fillStyle=t?.color||'#e6e5ca';ctx.fillRect(x-5,y-11,10,3);if(t?.leader===p.id){ctx.fillStyle='#f5d47e';ctx.fillRect(x-4,y-14,8,2);ctx.fillRect(x-4,y-17,2,5);ctx.fillRect(x+2,y-17,2,5);}if(mapLayer==='activity'){const col=p.id===thinkingResident?'#ffe598':(activityVisual[p.activity]?.color||'#b8df92');const pulse=3+1.5*Math.sin(Date.now()/420+p.id);ctx.fillStyle=col;ctx.beginPath();ctx.arc(x+6,y-7,pulse,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffffffaa';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(x+6,y-7,pulse+2.2,0,Math.PI*2);ctx.stroke();if(p.id===thinkingResident){ctx.strokeStyle='#ffe598';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.stroke();}}ctx.restore();}
function drawActivityLabels(ctx){
    if(mapLayer!=='activity')return;
    const showAll=$('nameMode')?.classList.contains('on');
    if(showAll||camera.zoom<2)return;
    const canvas=$('map'),used=new Set();
    ctx.save();ctx.textAlign='center';ctx.font='bold 11px Microsoft YaHei';
    const arr=[...people].sort((a,b)=>a.y-b.y);
    for(const p of arr){
        const pos=visualPosition(p),x=pos.x*20+10,y=pos.y*20+8;
        const sx=(x-camera.x*20)*camera.zoom*canvas.width/(W*20),sy=(y-camera.y*20)*camera.zoom*canvas.height/(H*20);
        if(sx<-40||sy<-40||sx>canvas.width+40||sy>canvas.height+40)continue;
        const act=residentActivityText26(p),col=activityVisual[p.activity]?.color||'#b8df92';
        const key=Math.round(sx/46)+','+Math.round(sy/16);
        if(used.has(key))continue;used.add(key);
        const w=act.length*11+10;
        ctx.fillStyle='rgba(12,22,16,.86)';
        ctx.fillRect(x-w/2,y-31,w,15);
        ctx.strokeStyle=col;ctx.lineWidth=1;ctx.strokeRect(x-w/2+.5,y-31+.5,w-1,14);
        ctx.fillStyle=col;ctx.fillText(act,x,y-20);
    }
    ctx.restore();
}
function drawEraAccents(ctx){
    const now=Date.now()/600, skip=new Set(['farm','wood','wall','market','mine','quarry','waterwheel','spaceport']);
    for(const b of buildings){
        if(skip.has(b.type))continue;
        const era=cityStage(b);if(era<5||b.type==='house')continue;
        const x=b.x*20,y=b.y*20,w=b.w*20;
        if(era===5){
            ctx.fillStyle='#4a3a36';ctx.fillRect(x+w-14,y-10,5,11);
            ctx.fillStyle='#2e2622';ctx.fillRect(x+w-16,y-11,9,4);
            for(let i=0;i<3;i++){const p=(now+i/3)%1;ctx.fillStyle=`rgba(180,180,180,${Math.max(0,.42-i*.11)*(1-p)})`;ctx.beginPath();ctx.arc(x+w-11,y-14-i*5+p*11,3.5+i*.8,0,Math.PI*2);ctx.fill();}
        }
        if(era>=6){
            ctx.fillStyle='rgba(120,220,255,.9)';ctx.fillRect(x+w/2-3,y+14,6,6);
            ctx.strokeStyle='rgba(120,220,255,.4)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+w/2,y+17,9+2.5*Math.sin(now*3+b.id),0,Math.PI*2);ctx.stroke();
        }
    }
}
function drawRocketLaunch(ctx){
    const pose=launchPose();
    if(!pose||replayFrame())return;
    const t=pose.seconds,x=pose.x*20+10,y=pose.z*20+10-pose.rise*20;
    ctx.save();
    for(let i=0;i<10;i++){const p=(t*1.5+i/10)%1;ctx.fillStyle=`rgba(200,200,200,${Math.max(0,.28*(1-p))})`;ctx.beginPath();ctx.arc(x+Math.sin(i+t*2)*14,y+30+i*10+p*26,4+(i%3)*2.4,0,Math.PI*2);ctx.fill();}
    const flame=8+4*Math.sin(t*30);
    ctx.fillStyle='#ff9d3a';ctx.beginPath();ctx.arc(x,y+10,flame*.8,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffe066';ctx.beginPath();ctx.arc(x,y+5,flame*.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e8e8e8';ctx.fillRect(x-3,y-36,6,36);
    ctx.fillStyle='#d9534f';ctx.beginPath();ctx.moveTo(x-3,y-36);ctx.lineTo(x+3,y-36);ctx.lineTo(x,y-46);ctx.closePath();ctx.fill();
    ctx.fillStyle='#5a87c9';ctx.fillRect(x-6,y-14,2,12);ctx.fillRect(x+4,y-14,2,12);
    ctx.restore();

}
function facilityEffect(type){return {academy:'研究员到此推进所属部落的科技。',council:'使者在此改善邦交或谈判停战。',clinic:'受伤居民在此疗养和恢复健康。',watchtower:'守卫在此积累部落防御力量。',waterwheel:'灌溉农田，提升周边食物恢复。',school:'教师在学堂授课，加速部落研究。',mine:'矿工在此采矿炼铁，强化工具军备。',wall:'增强部落防守实力，抵御入侵。',quarry:'石工在此采石，积累建材与财富。',greenhouse:'恒温种植，大幅减轻干旱与霜冻减产。',arsenal:'铸造火器，热兵器时代的核心军力来源。',foundry:'批量生产火炮，范围杀伤、摧毁城防。',spaceport:'航天器发射、卫星通信和航空邮运的基地。',reactor:'核设施，支撑核时代的终极威慑力量。'}[type];}
function setupCivilizationUI(){
    $('residentSearch').addEventListener('input',renderActivityMonitor);$('tribeFilter').addEventListener('change',renderActivityMonitor);$('activityFilter').addEventListener('change',renderActivityMonitor);
    $('activityRows').addEventListener('click',event=>{const row=event.target.closest('[data-resident-id]');if(row){inspectCitizen(+row.dataset.residentId);}});
    $('mapLayer').addEventListener('change',()=>{setLayer($('mapLayer').value);});$('warSelect').addEventListener('change',()=>{stopReplay();focusedCampaign=+$('warSelect').value||null;mapLayer='war';$('mapLayer').value='war';camera.follow=false;focusBattle();renderWarPanel();drawMap();});
    $('tensionEvent').onclick=()=>{if(aiBusy)return;const active=activeTribes();if(active.length<2)return;const pairs=[];for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++)pairs.push([active[i],active[j]]);const [a,b]=pairs.sort((x,y)=>relationOf(x[0].id,x[1].id).score-relationOf(y[0].id,y[1].id).score)[0];const rel=relationOf(a.id,b.id);rel.tension=clamp((rel.tension||0)+25,0,100);changeDiplomacy(a.id,b.id,-25,'资源争议');civilizationEvent('事件',`${a.name} 与 ${b.name} 因资源分配发生外交摩擦`);render();};
}

// Move sprites independently of the inference queue. Stop repainting once all moves finish.
const motions = new Map();
function visualPosition(p){
    const path=motions.get(p.id);
    if(!path||path.length<2)return {x:p.x,y:p.y,moving:false};
    const progress=movementPhase();
    if(progress>=1)return {x:p.x,y:p.y,moving:false};
    const s=progress*(path.length-1);
    const segment=Math.floor(s),u=s-segment;
    const [x,y]=path[segment],[nx,ny]=path[segment+1];
    return {x:x+(nx-x)*u,y:y+(ny-y)*u,moving:true,working:true,progress,
            fromX:x,fromY:y,bob:Math.sin(progress*Math.PI*8)*.045};
}
function queueMotion(p,x,y){
    if(!browserGame||valley3D?.active||p.x===x&&p.y===y)return;
    latestAnimatedResident=p.id;
    motions.set(p.id,p.turnRoute);
}
function drawResidentTrails(ctx){
    if(!$('showPaths')?.checked||mapLayer!=='activity')return;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    for(const p of people){const recent=p.actionHistory?.slice(0,p.id===selected?4:1)||[];for(const move of recent){if(!move.from||!move.to||move.from.join(',')===move.to.join(','))continue;
        const points=move.route?.length>1?move.route:[move.from,move.to];const isSelected=p.id===selected;ctx.strokeStyle=isSelected?'#fff3a4':'#f1db9e99';ctx.lineWidth=isSelected?2.8:1.2;ctx.setLineDash(isSelected?[]:[3,3]);ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x*20+10,y*20+10):ctx.moveTo(x*20+10,y*20+10));ctx.stroke();ctx.setLineDash([]);
        const [x,y]=move.to,previous=points[points.length-2],angle=Math.atan2(y-previous[1],x-previous[0]);ctx.beginPath();ctx.moveTo(x*20+10,y*20+10);ctx.lineTo(x*20+10-5*Math.cos(angle-.5),y*20+10-5*Math.sin(angle-.5));ctx.moveTo(x*20+10,y*20+10);ctx.lineTo(x*20+10-5*Math.cos(angle+.5),y*20+10-5*Math.sin(angle+.5));ctx.stroke();}}
    ctx.restore();
}
function drawResidentMovement(ctx,p,pos,x,y){if(p.id!==selected||mapLayer==='war')return;
    if(pos.working){ctx.save();ctx.strokeStyle=p.id===latestAnimatedResident?'#fff4a8':'#f7e3aa95';ctx.lineWidth=1.5;
        if(pos.moving){ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(pos.fromX*20+10,pos.fromY*20+8);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);}
        ctx.beginPath();ctx.arc(x,y+3,9+4*Math.sin(pos.progress*Math.PI),0,Math.PI*2);ctx.stroke();ctx.restore();}
    if(p.id===thinkingResident){ctx.save();ctx.font='bold 11px Microsoft YaHei';ctx.textAlign='center';const text=p.name+' · '+(p.id===thinkingResident?'思考中':p.activity);const width=ctx.measureText(text).width+10;ctx.fillStyle='#15251ee8';ctx.fillRect(x-width/2,y-29,width,15);ctx.fillStyle=p.id===thinkingResident?'#ffe598':'#fff4d0';ctx.fillText(text,x,y-18);ctx.restore();}
}

// Keep a single local save, with the partial-day cursor so no resident acts twice after reload.
const SAVE_KEY='creek-civilization-save-v17';
function worldSnapshot(){return {version:1,scienceUnits:2,continuation183:journeySave183(),W,H,economy,transport,launchHistory,victory,greatPeople,wondersBuilt,lastGreatDay,majorCooldowns,archiveId,warCampaigns,nextCampaignId,focusedCampaign,hybridLastDecision,hybridTargetDay,hybridLocalTurns,hybridModelTurns,hybridMoved,hybridLastMoved,randomState:random.state(),randomCallsI:random.calls(),day,nextId,births,deaths,trades,gifts,drought,plague,frost,disasterCooldown,marriages,friendships,conflicts,familyAids,buildPoints,selected,selectedBuilding,aiLastDay,aiSuccess,aiFallback,aiMessages,aiCalls,aiTokens,aiRequests,aiRound,conversationLog,peopleIds:people.map(p=>p.id),registry:[...registry.entries()].map(([id,p])=>[id,{...p,visited:[...p.visited]}]),cells,buildings,roads:[...roads],railways:[...railways],friendPairs:[...friendPairs],history:history.slice(-1000),logs,tribes,diplomacy,claims,nextTribeId,warsStarted,battles,techDiscoveries,civilizationLog,activityLog,latestCivilizationDay,mapLayer,settings:Object.fromEntries(['initial','regen','cooperation','birth','seed','speed'].map(id=>[id,$(id).value]))};}
function restoreWorld(state){
    WorldI.validate(state);
    running=false;cancelAI('已恢复文明存档',true);motions.clear();
    resetAtlas();W=state.W||96;H=state.H||64;economy=state.economy||newSociety();civilClockReset169();$("worldSize").value=String(W);$("landscape").value=economy.map||"valley";archiveId=state.archiveId||newArchiveId();warCampaigns=state.warCampaigns||[];nextCampaignId=state.nextCampaignId||1;focusedCampaign=state.focusedCampaign??null;hybridLastDecision=state.hybridLastDecision??-100;hybridTargetDay=state.hybridTargetDay??null;hybridLocalTurns=state.hybridLocalTurns||0;hybridModelTurns=state.hybridModelTurns||0;hybridMoved=state.hybridMoved||0;hybridLastMoved=state.hybridLastMoved||0;random=rng(state.randomState,state.randomCallsI||0);day=state.day;nextId=state.nextId;births=state.births;deaths=state.deaths;trades=state.trades;gifts=state.gifts;drought=state.drought;plague=state.plague||0;frost=state.frost||0;disasterCooldown=state.disasterCooldown||0;marriages=state.marriages;friendships=state.friendships;conflicts=state.conflicts;familyAids=state.familyAids;buildPoints=state.buildPoints;selected=state.selected;selectedBuilding=state.selectedBuilding;aiLastDay=state.aiLastDay;aiSuccess=state.aiSuccess;aiFallback=state.aiFallback;aiMessages=state.aiMessages;aiCalls=state.aiCalls;aiTokens=state.aiTokens;aiRequests=state.aiRequests;aiRound=state.aiRound;conversationLog=state.conversationLog;history=state.history;logs=state.logs;cells=state.cells;buildings=state.buildings;roads=new Set(state.roads);railways=new Set(state.railways||[]);friendPairs=new Set(state.friendPairs);registry=new Map(state.registry.map(([id,p])=>[id,{...p,visited:new Set(p.visited)}]));people=state.peopleIds.map(id=>registry.get(id)).filter(Boolean);tribes=state.tribes;tribesById=null;diplomacy=state.diplomacy;claims=state.claims;nextTribeId=state.nextTribeId;warsStarted=state.warsStarted;battles=state.battles;techDiscoveries=state.techDiscoveries;civilizationLog=state.civilizationLog;activityLog=state.activityLog;latestCivilizationDay=state.latestCivilizationDay;mapLayer=state.mapLayer||'activity';$('mapLayer').value=mapLayer;for(const [id,value] of Object.entries(state.settings||{}))if($(id))$(id).value=value;motions.clear();schedule();listedResidentIds='';thinkingResident=null;aiTotal=aiRound?.ids.length||0;aiDone=aiRound?.cursor||0;resetMilestones(state);resetUrban();$('origin').value=wilderness()?'wild':'town';
    if(!state.scienceUnits){
     // 旧档的实测记录保留原文，换算反算值，避免同一实验混用两套量纲。
     for(const t of tribes)for(const [id,factor] of Object.entries({electrostatics:1e8,gas:.082057/.02,orbital:25})){
      if(t.laws?.[id])t.laws[id].avg*=factor;
      for(const r of t.trials?.[id]||[]){r.value*=factor;r.reading+='（旧版读数，结果已折算）';}
     }
    }
    if(!economy.valley){for(const p of registry.values()){p.age=p.age<30?p.age:30+Math.round((p.age-30)*.22);p.lifespan=Math.max(p.age+2,Math.round(p.lifespan*.3));}lifeBook().year=civilYear169();}
    restoreTransport(state.transport);if(!state.economy?.evolutionI&&aiRound)WorldI.state().phase="opening";refreshLabels();updateTerritory();settleDeaths141(true);if(!economy.epochs)recordUrban();ensureWarCampaigns();$('saveStatus').textContent=`已读取 · 第 ${day} 天`;for(const p of people)finance(p);journeyRestore183(state.continuation183);render();return true;
}
function setupSaveUI(){$('saveWorld').onclick=()=>{saveWorld(true);render();};$('loadWorld').onclick=()=>loadWorld();}

function shipmentEvidence11(){
 const queue=[...transport.loads,...(lifeBook().orders||[])].filter(j=>j.blocked||j.congested||j.custodyWaiting);
 const rows=queue.slice().sort((a,b)=>a.depart-b.depart).slice(0,20).map(j=>({
  id:j.id,resource:j.resource||j.key,days:Math.max(0,day-(j.depart??day)),mode:j.mode||'walk',
  state:j.custodyWaiting?'待原接收方认领':j.blocked?'断路或接驳中断':'容量排队',
  reason:j.blockReason||(j.congested?'通行位不足或前序车辆等待':'未记录具体原因'),
  location:j.path?.[j.voyage?.leg||0]??null,edge:j.blockedRoad||j.trafficQueue?.key||null
 }));
 const noDispatch=economy.firms.filter(f=>f.lastDispatchBlocked!=null&&day-f.lastDispatchBlocked<=90)
  .map(f=>({name:f.name,day:f.lastDispatchBlocked,remaining:f.stock}));
 return {count:queue.length,rows,notDispatched:noDispatch};
}
// Store an append-only observation journal on the local server, independent of the ring buffers in the interface.
function archiveWorld(state){
    if(location.protocol==='file:'||typeof fetch!=='function')return;
    const observation={id:state.archiveId,day:state.day,cursor:state.aiRound?.cursor??null,
        summary:{...totals(),livelihood:branchStats(),outsideLearning:{sampling:roots11().totals.masonryNotes||0,mentoring:roots11().totals.crossCulture||0,foodArrived:lifeBook().externalRelief||0},bank:state.economy.bank,companies:state.economy.firms.map(f=>({id:f.id,name:f.name,town:f.tribe,stock:f.stock,money:f.money})),buildings:buildings.length,aiCalls,aiMessages,aiSuccess,aiFallback,aiRequests,hybridLocalTurns,hybridModelTurns,hybridMoved,hybridTargetDay,warsStarted,battles,techDiscoveries,warCampaigns:warCampaigns.filter(c=>c.phase!=='ended').map(c=>({id:c.id,pair:c.pair,attacker:c.attacker,defender:c.defender,started:c.started,phase:c.phase,attackerWins:c.attackerWins,defenderWins:c.defenderWins,casualties:c.casualties})),tribes:tribes.map(t=>({id:t.id,name:t.name,leader:t.leader,founded:t.founded,population:livingMembers(t).length,knowledge:(t.knowledge||[]).length,research:Object.keys(t.research||{}).length,masonry:masonryStatus(t),masonrySamples:t.trials?.foundation?.length||0,masonryNote:t.masonryNote11||null,industry:civilIndustryStatus11(t),academy:academyStatus11(t),budget:t.budget,election:t.election,report:t.report,prices:t.prices,fiscal161:fiscalBrief161(t)})),diplomacy},
        activity:state.activityLog.filter(e=>e.day===day),civilization:state.civilizationLog.filter(e=>e.day===day),events:state.logs.filter(e=>e.day===day),conversations:state.conversationLog.filter(e=>e.day===day),history:state.history.slice(-1)};
    observation.summary.heldShipments=shipmentEvidence11();
    observation.summary.industrialLife=industrialLifeSummary19();
    observation.summary.stateGovernance=stateGovernanceSummary23();
    observation.summary.crossHouseholds=crossKinCount24();
    observation.summary.polities=state.tribes.map(t=>polityStatus24(t));
    observation.summary.voluntaryAccession=voluntaryAccessionSummary25();
    observation.summary.politicalAccession=politicalAccessionSummary25();
    observation.summary.provincialAdministration=provinceAdministrationSummary25();
    if(typeof stateServicesSummary23==='function')observation.summary.stateServices=stateServicesSummary23();
    for(const row of observation.summary.tribes) if(row.population){const t=tribes.find(t=>t.id===row.id);row.mechanicalTrace=researchTrace19(t,'machinery');row.civilPowerLaboratory=civilPowerSummary22(t);}
    archivePending.push(JSON.stringify(observation));
    if(archiveSending)return;archiveSending=true;
    const send=async()=>{while(archivePending.length){const current=archivePending.shift();try{const response=await fetch('/api/observe',{method:'POST',headers:{'Content-Type':'application/json'},body:current});if(!response.ok)throw Error('journal');$('archiveStatus').textContent='● 本地纪年持续记录';}catch(_){$('archiveStatus').textContent='纪年连接中 · 已保留浏览器存档';}}archiveSending=false;};send();
}

// Campaigns use living residents as their forces. Orders change with the war and their health.
const campaignPhases={mobilizing:'军队集结',marching:'出征行军',clashing:'前线交战',occupying:'占领与巩固',retreating:'撤退整补',ended:'战役结束'};
function campaignForPair(a,b){return [...warCampaigns].reverse().find(c=>c.pair===pairKey(a,b)&&c.phase!=='ended')||null;}
function campaignName(c){const a=tribes.find(t=>t.id===c.attacker),b=tribes.find(t=>t.id===c.defender);return `${c.red||a?.name||'部落'} 对 ${c.blue||b?.name||'部落'}`;}
function campaignPoint(t){let watch=null,wd=Infinity;for(const b of buildings){if(b.type==='watchtower'&&territory[tileKey(b.x,b.y)]===t.id){const d=dist(t,b);if(d<wd){wd=d;watch=b;}}}const x=watch?watch.x:t.x,y=watch?watch.y:t.y;const cell=cellAt(x,y);if(cell&&!cell.water)return{x,y};let best=null,bd=Infinity;for(const c of cells){if(!c.water&&territory[tileKey(c.x,c.y)]===t.id){const d=dist(t,c);if(d<bd){bd=d;best=c;}}}return best?{x:best.x,y:best.y}:{x:0,y:0};}
function campaignObjective(attacker,defender,from){const enemy=tribes.find(t=>t.id===defender),base=from||tribes.find(t=>t.id===attacker);let best=null,bs=Infinity;for(const c of cells){if(c.water||territory[tileKey(c.x,c.y)]!==defender)continue;const s=dist(base,c)+dist(enemy,c)*.22-(c.food+c.wood)*.06;if(s<bs){bs=s;best=c;}}if(!best)return{x:enemy.x,y:enemy.y};return{x:best.x,y:best.y};}
function campaignEvent(c,type,message,point=null){c.events.push({day,type,message,point});c.events=c.events.slice(-120);civilizationEvent('战役',`${campaignName(c)} · ${message}`);}
function setCampaignPhase(c,phase,message){if(c.phase===phase)return;c.phase=phase;c.phaseDay=day;campaignEvent(c,campaignPhases[phase],message||campaignPhases[phase]);}
function campaignLiving(ids){return ids.map(id=>registry.get(id)).filter(p=>p?.alive&&p.health>0);}
function campaignAssignment(p){// 优先执行最接近交战的战役；忽略已结束/长期停滞的空战役
    const phaseRank={ended:-1,mobilizing:0,retreating:1,marching:2,clashing:3,occupying:3};
    return warCampaigns.filter(c=>c.phase!=='ended'&&((c.attacker===p.tribeId&&c.attackers.includes(p.id))||(c.defender===p.tribeId&&c.defenders.includes(p.id))))
        .sort((a,b)=>(phaseRank[b.phase]||0)-(phaseRank[a.phase]||0))[0]||null;}
function recruitCampaign(c,side){const t=tribes.find(t=>t.id===c[side]),key=side==='attacker'?'attackers':'defenders';if(!t)return;const members=livingMembers(t),adults=members.filter(p=>p.age>=30).length;
 const fronts=warCampaigns.filter(x=>x.phase!=='ended'&&(x.attacker===t.id||x.defender===t.id));
 const cap=Math.max(1,Math.floor(adults*(t.system==='cabinet'?.3:.2)));
 const fraction=Math.max(1,fronts.length),slot=Math.max(0,fronts.indexOf(c));
 const goal=Math.min(9,Math.floor(cap/fraction)+Number(slot<cap%fraction));
 const old=campaignLiving(c[key]).filter(p=>p.tribeId===t.id&&p.health>25).slice(0,goal);const oldIds=new Set(old.map(p=>p.id));const recruits=members.filter(p=>p.age>=30&&p.health>=(p.convalescing17?70:40)&&p.food>=1&&p.energy>.15&&!oldIds.has(p.id)&&!campaignAssignment(p)).sort((a,b)=>(b.ambition+b.kind*.25+(b.goal==='守护部落'?1:0)+b.tools*.1)-(a.ambition+a.kind*.25+(a.goal==='守护部落'?1:0)+a.tools*.1)).slice(0,Math.max(0,goal-old.length));c[key]=[...old,...recruits].map(p=>p.id);if(recruits.length){for(const p of recruits){delete p.convalescing17;if(finance(p).job)employmentEnd25(p,business(p.finance.job),'应征入伍');finance(p).search=0;memory(p,`应征加入${campaignName(c)}战役`);}campaignEvent(c,'征召',`${t.name} 动员 ${recruits.length} 位居民：${recruits.map(p=>p.name).join('、')}`);}}
function createWarCampaign(a,b,reason){if(campaignForPair(a.id,b.id))return;const rally=campaignPoint(a),defenseRally=campaignPoint(b),objective=campaignObjective(a.id,b.id,rally);const c={red:a.name,blue:b.name,frames:[],id:nextCampaignId++,pair:pairKey(a.id,b.id),attacker:a.id,defender:b.id,started:day,phase:'mobilizing',phaseDay:day,rally,defenseRally,objective,attackers:[],defenders:[],events:[],engagements:[],captures:[],attackerWins:0,defenderWins:0,casualties:0,wounded:0,reason};warCampaigns.push(c);focusedCampaign=c.id;campaignEvent(c,'动员',`战争开始，集结点 (${rally.x},${rally.y})，前线目标 (${objective.x},${objective.y})`);recruitCampaign(c,'attacker');recruitCampaign(c,'defender');snapshotFront(c);}
function endCampaign(c,reason){if(c.phase==='ended')return;c.ended=day;c.outcome=reason;setCampaignPhase(c,'ended',`军队解除动员：${reason}`);snapshotFront(c);}
function ensureWarCampaigns(){for(const [key,rel] of Object.entries(diplomacy)){if(rel.state!=='战争')continue;const [a,b]=key.split(':').map(Number).map(id=>tribes.find(t=>t.id===id));if(a&&b&&!campaignForPair(a.id,b.id))createWarCampaign(a,b,'延续现有战争');}}
function campaignOrder(p,c){
 const offensive=p.tribeId===c.attacker,home=offensive?c.rally:c.defenseRally,enemy=offensive?c.defender:c.attacker;
 const t=tribeOf(p),depot=ensureStock(t);
 const supply=supplyCampaign12(p,c,home);
 if(supply)return dutyPay12(p,c,supply);
 if(p.energy<.14)return {name:'休整',reason:'体力不足以继续行军',score:18,perform:()=>{p.energy=clamp(p.energy+.45,0,1);p.last='部队就地休整';}};
 const go=(point,text)=>{moveToward(p,point.x,point.y,hasTech(p,"machinery")?6:4);p.last=dist(p,point)<=2?`${text}（已抵达）`:text;};let name='军事集结',reason='执行部落动员',perform=()=>go(home,'前往集结点');
 if(c.phase==='marching'){name=offensive?'出征行军':'前线布防';reason='向战役前线推进';perform=()=>go(c.objective,offensive?'向前线出征':'前往前线布防');}
 else if(c.phase==='clashing'){
    name='前线交战';reason='参加正在进行的边境战斗';
    perform=()=>{
        // 先向共同前线集结，双方在 objective 相遇；靠近敌人则直接交战。
        const foes=campaignLiving(offensive?c.defenders:c.attackers).sort((a,b)=>dist(p,a)-dist(p,b));
        const nearFoe=foes[0];
        if(nearFoe&&dist(p,nearFoe)<=7){attackAction(p,{tribe_target:enemy},c);return;}
        if(dist(p,c.objective)>3){go(c.objective,'向前线集结');return;}
        if(nearFoe)attackAction(p,{tribe_target:enemy},c);else go(c.objective,'在前线列阵待敌');
    };
 }
 else if(c.phase==='occupying'){name=offensive?'占领巩固':'反击夺回';reason=offensive?'守住所控制的战场':'夺回失去的土地';perform=offensive?()=>go(c.objective,'守卫已占领的前线'):()=>{const foes=campaignLiving(c.attackers);if(foes.length&&dist(p,foes[0])<=7)attackAction(p,{tribe_target:enemy},c);else go(c.objective,'夺回前线');};}
 else if(c.phase==='retreating'){name=offensive?'撤退整补':'前线布防';reason='恢复部队状态';perform=()=>go(offensive?home:c.objective,offensive?'撤回本部集结点':'守住前线');}
 return dutyPay12(p,c,{name,score:16,reason,perform});}
function recordCampaignBattle(c,p,enemy,won,keys,ownDamage,enemyDamage){if(!c)return;const side=p.tribeId===c.attacker?'attacker':'defender',location={x:enemy.x,y:enemy.y};if(won){if(side==='attacker')c.attackerWins++;else c.defenderWins++;}else{if(side==='attacker')c.defenderWins++;else c.attackerWins++;}if(ownDamage>0||enemyDamage>0)c.wounded++;c.casualties+=Number(!p.alive)+Number(!enemy.alive);const entry={day,x:location.x,y:location.y,actor:p.id,opponent:enemy.id,side,won,tiles:keys.slice(),ownDamage:Math.round(ownDamage),enemyDamage:Math.round(enemyDamage)};c.engagements.push(entry);c.engagements=c.engagements.slice(-100);for(const key of keys){c.captures.push({day,key,owner:p.tribeId});}c.captures=c.captures.slice(-500);if(keys.length)campaignEvent(c,'攻占领地',`${p.name} 攻占 ${keys.length} 格领地（${location.x},${location.y}）`,location);if(won&&keys.length&&side==='attacker'&&c.phase==='clashing'){c.objective=location;setCampaignPhase(c,'occupying','攻击方取得前线控制，开始巩固占领区');}const rel=relationOf(c.attacker,c.defender);if(rel)rel.warScore=(rel.warScore||0)+(won?(side==='attacker'?1:-1):(side==='attacker'?-.5:.5));}
function advanceWarCampaigns(){ensureWarCampaigns();for(const c of warCampaigns){if(c.phase==='ended')continue;const rel=relationOf(c.attacker,c.defender),a=tribes.find(t=>t.id===c.attacker),b=tribes.find(t=>t.id===c.defender);if(rel?.state!=='战争'||!a||!b||!livingMembers(a).length||!livingMembers(b).length){endCampaign(c,'战争或参战部落已经结束');continue;}c.attackers=c.attackers.filter(id=>registry.get(id)?.tribeId===c.attacker);
 c.defenders=c.defenders.filter(id=>registry.get(id)?.tribeId===c.defender);
 // Release the wounded before the next round, including on non-recruitment days.
 for(const side of ['attackers','defenders']){
  c[side]=c[side].filter(id=>{
   const p=registry.get(id);
   if(!p?.alive)return false;
   if(p.health>=35)return true;
   p.convalescing17=true;p.rethink=true;
   memory(p,'因伤解除动员，恢复健康后才能再次应征');
   campaignEvent(c,'休养',p.name+' 因伤退出前线');
   return false;
  });
 }
 const smaller=Math.min(livingMembers(a).length,livingMembers(b).length);
 if(c.casualties>=Math.max(2,Math.ceil(smaller*.1))){
  peace(a,b,'前线阵亡达到小方人口的一成且至少两人，停止增援并议和');continue;
 }
 if(day%4===0){recruitCampaign(c,'attacker');recruitCampaign(c,'defender');}
 const attackers=campaignLiving(c.attackers),defenders=campaignLiving(c.defenders),elapsed=day-c.phaseDay;
 if(day-c.started>40){peace(a,b,'久战不下，双方停战');continue;}
 if(c.phase==='mobilizing'){if(elapsed===0||elapsed%2===0){recruitCampaign(c,'attacker');recruitCampaign(c,'defender');snapshotFront(c);}const ready=attackers.filter(p=>dist(p,c.rally)<=4);if(attackers.length&&(ready.length>=Math.max(1,Math.ceil(attackers.length*.4))||elapsed>=4)&&elapsed>=1)setCampaignPhase(c,'marching',`${ready.length} 位士兵完成集结，向 (${c.objective.x},${c.objective.y}) 出征`);}
 else if(c.phase==='marching'){if(attackers.some(p=>dist(p,c.objective)<=4||defenders.some(q=>dist(p,q)<=7)))setCampaignPhase(c,'clashing',`部队抵达前线 (${c.objective.x},${c.objective.y})，进入交战阶段`);else if(elapsed>=12&&!attackers.some(p=>p.food>=1&&p.health>35))setCampaignPhase(c,'retreating','前线补给不足，回撤整补');}
 else if(c.phase==='occupying'&&elapsed>=3){c.objective=campaignObjective(c.attacker,c.defender,c.objective);setCampaignPhase(c,'marching',`占领区已巩固，部队向下一前线 (${c.objective.x},${c.objective.y}) 推进`);}
 else if(c.phase==='retreating'&&elapsed>=3){recruitCampaign(c,'attacker');recruitCampaign(c,'defender');setCampaignPhase(c,'mobilizing','部队整补完成，重新集结');}
 if(['marching','clashing','occupying'].includes(c.phase)&&(!attackers.length||attackers.every(p=>p.health<35||p.food<.6&&ensureStock(a).food<1)))setCampaignPhase(c,'retreating','攻击方兵员或补给不足，撤回集结地');
 snapshotFront(c);
 }}
function snapshotFront(c){
 const unit=ids=>campaignLiving(ids).map(p=>[p.id,p.x,p.y,Math.round(p.health),Math.round(p.food*10)]);
 const frame={day,phase:c.phase,a:unit(c.attackers),b:unit(c.defenders),target:{...c.objective},
  score:[c.attackerWins,c.defenderWins],loss:c.casualties,formation:armyFrame169(c),clashes:c.engagements.filter(e=>e.day===day).map(e=>[e.x,e.y,e.actor,e.opponent,e.won,e.ownDamage,e.enemyDamage])};
 c.frames??=[];if(c.frames.at(-1)?.day===day)c.frames.pop();c.frames.push(frame);
 if(c.frames.length>50)c.frames.shift();
}
function drawDiplomacyOverlay(ctx){if(mapLayer!=='diplomacy')return;const active=activeTribes();if(active.length<1)return;ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 const pt=t=>({x:t.x*20+10,y:t.y*20+10});
 for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
  const a=active[i],b=active[j],rel=relationOf(a.id,b.id);if(!rel)continue;
  const A=pt(a),B=pt(b);
  const style=rel.state==='战争'?{c:'#ff6b5e',w:3,d:[9,4]}:rel.tributary?{c:'#e4c88f',w:2,d:[6,4]}:rel.state==='同盟'?{c:'#8fdb7f',w:3,d:[]}:rel.state==='敌对'?{c:'#e2905a',w:1.5,d:[3,4]}:null;
  if(!style)continue;
  ctx.strokeStyle=style.c;ctx.lineWidth=style.w;if(style.d.length)ctx.setLineDash(style.d);
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();ctx.setLineDash([]);
  if(rel.state==='同盟'){const mx=(A.x+B.x)/2,my=(A.y+B.y)/2;ctx.fillStyle='#8fdb7f';ctx.font='bold 12px Microsoft YaHei';ctx.textAlign='center';ctx.fillText('盟',mx,my-4);}
  if(rel.tributary){const vassal=rel.tributary===a.id?a:b,suz=vassal===a?b:a,V=pt(vassal),S=pt(suz);const ang=Math.atan2(S.y-V.y,S.x-V.x);ctx.strokeStyle='#e4c88f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(S.x,S.y);ctx.lineTo(S.x-8*Math.cos(ang-.5),S.y-8*Math.sin(ang-.5));ctx.moveTo(S.x,S.y);ctx.lineTo(S.x-8*Math.cos(ang+.5),S.y-8*Math.sin(ang+.5));ctx.stroke();}
 }
 for(const t of active){const P=pt(t),r=clamp(7+Math.sqrt(livingMembers(t).length)*2.2,9,26);
  ctx.fillStyle='#131c18d9';ctx.beginPath();ctx.arc(P.x,P.y,r+2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=t.color;ctx.beginPath();ctx.arc(P.x,P.y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#0c130e';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='bold 13px Microsoft YaHei';ctx.textAlign='center';ctx.fillText(t.name,P.x,P.y+r+16);
  ctx.font='10px Microsoft YaHei';ctx.fillStyle='#c6d3c6';ctx.fillText(`${livingMembers(t).length}人 · ${militaryEras[militaryEra(t)].name}`,P.x,P.y+r+28);
 }
 ctx.restore();}

// 公共预算与选举。税基是每人超过八枚的钱币余额，支出受实际库存约束。
const budgets=[
 {name:'轻税储备',rate:.005,aid:0,grain:0,works:.05},
 {name:'公共建设',rate:.02,aid:.12,grain:.4,works:.45},
 {name:'民生保障',rate:.04,aid:.6,grain:1.5,works:.08}
];
function preference(p){return support(p)??1;}
function electCouncil(t,adults,members){
 if(!adults.length){delete t.election;return members.slice().sort((a,b)=>b.age-a.age)[0];}
 const seats=[];
 for(const p of adults.slice().sort((a,b)=>leadership(b)-leadership(a))){
  const platform=preference(p);
  if(!seats.some(s=>s.platform===platform))seats.push({id:p.id,name:p.name,platform,votes:0});
 }
 for(const p of adults){
  const score=s=>(preference(p)===s.platform?.72:0)+(p.relations[s.id]??.5)*.65+
    (s.id===t.leader?(p.mood-.55)*1.6:0)+(isFamily(p,registry.get(s.id))?.32:0);
  const endorsed=s=>score(s)+partyEndorsement(p,s)+lobby14(p,s);
  const baseline=seats.reduce((a,b)=>score(b)>score(a)?b:a);
  const pick=seats.reduce((a,b)=>endorsed(b)>endorsed(a)?b:a);
  baseline.without=(baseline.without||0)+voteWeight(t,p);
  p.endorsedVote=pick!==baseline?day:null;
  pick.votes+=voteWeight(t,p);
  p.ballot=`第 ${day} 天投给 ${pick.name} · ${parties[pick.platform].name}`;
 }
 const independent=seats.slice().sort((a,b)=>(b.without||0)-(a.without||0))[0];
 seats.sort((a,b)=>b.votes-a.votes);
 t.election={day,seats,system:t.system,swing:adults.filter(p=>p.endorsedVote===day).length,independent:independent.id};t.budget=seats[0].platform;
 logCivicElection(t,independent);
 civilizationEvent('选举',`${t.name} · ${parties[seats[0].platform].name}的${seats[0].name} 获 ${seats[0].votes}/${totalOf(seats,s=>s.votes)} 票，执行${budgets[t.budget].name}预算`);
 return registry.get(seats[0].id);
}
function settleBudget(t,m,s){
 const voters=m.filter(p=>p.age>=30);
 processBills(t,m);
 if(t.motion!=null){
  const yes=voters.filter(p=>Math.abs(preference(p)-t.motion)<Math.abs(preference(p)-(t.budget??1))).length;
  const pass=yes>voters.length/2;
  t.result=`第 ${day} 天 · ${budgets[t.motion].name} ${pass?'通过':'未通过'} · 赞成 ${yes}/${voters.length}`;
  if(pass)t.budget=t.motion;
  civilizationEvent('表决',t.name+' '+t.result);delete t.motion;
 }
 const b=budgets[t.budget??1],rate=b.rate*(t.evo14?.law==='减税通商'?.74:t.evo14?.law==='生计保障'?1.12:1)*(t.policy==='light_tax'?.5:1);
 const report=t.report={day,corporate:0,tax:0,aid:0,grain:0,wages:0,rate};
 const cashRate=fiscalTaxPolicy166(t,m,s,rate).cash;
 for(const p of m){
  const tax=collectCashTax166(t,p,s,cashRate);
  report.tax+=tax;
  p.bill={day,tax,aid:0,grain:0,wage:0};
 }
 const reserve=fiscalCushion161(t,m);t.fiscalReserve141=reserve;
 // 有粮仓技术的聚落从秋收到冬末按粮税政策的三日线备荒，不阻止按需救济。
 const dailyNeed=totalOf(m,baselineFoodNeed);
 const reserveDays=calendarSeason169()>=2&&t.knowledge.includes('silos')?3:1;
 const grainHold=Math.min(Math.max(0,s.food),Math.max(m.length*.65,dailyNeed*reserveDays));
 let grainFree=Math.max(0,s.food-grainHold);
 for(const p of [...m].sort((a,b)=>Number(b.age<30)-Number(a.age<30)||a.food-b.food||a.money-b.money)){
  const g=Math.min(grainFree,Math.max(0,s.food),Math.max(b.grain,t.acts?.ration||t.evo14?.law==='生计保障'?1.2:0,s.food>m.length*4&&p.age<30?1.2:0),Math.max(0,(p.age<30?2.5:2)-p.food));
  grainFree-=g;p.bill.grain=g;p.food+=g;s.food-=g;report.grain+=g;
  const need=cashNeedsAid161(p,t);
  const a=need.urgent||need.strained?Math.min(Math.max(0,s.money-(need.urgent?0:reserve)),b.aid,Math.max(0,quote(t,'food')-p.money)):0;
  p.bill.aid=moveCash(s,p,a);report.aid+=p.bill.aid;
  fiscalRelief161(t,p,'财政常规救济',p.bill.aid,g);
 }
 // 每个部落独立记录治理目标，改选后延续。
 const stable=m.length>=4&&t.stability>=65&&m.filter(p=>p.food<2).length<=m.length*.1;
 t.streak=stable?(t.streak||0)+1:0;
 if(!t.milestone&&t.streak>=30){
  t.milestone=day;
  civilizationEvent('成就',t.name+' 连续 30 天维持安居，达成「长治久安」。');
 }
}
// 每人每天最多一份公薪。工作完成时登记，通勤、意向和另行结算的班次不登记。
function recordPublicWork182(p,t,kind){
 if(p.publicWork182?.day!==day)p.publicWork182={day,town:t.id,kind};
}
function publicWorkReceipt182(p,t){
 const r=p.publicWork182;
 return r?.day===day&&r.town===t.id&&!r.settled?r:null;
}
function settlePublicPayroll182(t,m,s){
 const report=t.report,reserve=fiscalCushion161(t,m),b=budgets[t.budget??1];

 const workers=m.filter(p=>p.age>=30&&!lineageInTransit(p)&&p.bill?.day===day&&p.lastWorkshopBuild142!==day&&
  p.schoolBuilt167!==day&&publicWorkReceipt182(p,t));
 const staple=Math.max(1,quote(t,'food'));
 const livingWage=staple*baselineFoodNeed({age:30})*1.25;
 const wageFor=p=>{
  const skilled=1+Math.min(.35,educationOf(p)*.045);
  const target=p.role>=3?livingWage*skilled:Math.max(.05,b.works);
  return Math.max(0,target-(p.finance?.paid||0));
 };
 const planned=totalOf(workers,wageFor),spendable=Math.max(0,s.money-reserve);
 const fraction=planned>0?Math.min(1,spendable/planned):0;
 for(const p of workers){
  const pay=moveCash(s,p,wageFor(p)*fraction);
  p.publicWork182.settled=true;p.bill.wage=pay;report.wages+=pay;
  if(pay){const account=finance(p);account.paid+=pay;account.earned+=pay;recordCash(p,pay,'公共劳务工资');}
 }

}

function quote(t,key){
 return t?.prices?.[key]??({food:1.5,wood:2,tools:5})[key];
}
function updatePrices(t,m){
 const targets={food:5,wood:2,tools:.45};
 t.prices??={};
 for(const key in targets){
  const inventory=totalOf(economy.firms.filter(f=>f.tribe===t.id&&f.sector===key),f=>f.stock);
  const base=quote(null,key),stock=(inventory+totalOf(m,p=>p[key]))/Math.max(1,m.length);
  const purchasing=totalOf(m,p=>p.money+(p.finance?.paid||0)+.4*(p.finance?.deposit||0))/Math.max(1,m.length);
  const pressure=clamp((purchasing-14)*.014,-.14,.28)+(key==='food'&&drought>0?.45:0)+Math.min(.4,(t.warFatigue||0)*.03);
  const market14=economy.firms.filter(f=>f.tribe===t.id&&f.sector===key);
  const target=base*clamp(2*targets[key]/(targets[key]+stock)+pressure+Math.max(0,...market14.map(f=>(f.share14||0)-.65))*.25,.55,2.8);
  t.prices[key]=Math.round((quote(t,key)*.7+target*.3)*100)/100;
 }
 (t.series??=[]).push(t.prices.food);if(t.series.length>30)t.series.shift();
}
// Public stock markets. A sale moves cash and creates a shipment; only a receipt
// makes cargo available to the importing settlement.
const TRADE_GOODS182=[
 {key:'food',label:'粮食'}, {key:'wood',label:'木材'}, {key:'metal',label:'金属'}
];
function publicTradeTarget182(t,key,m){
 if(key==='food')return 2*totalOf(m,baselineFoodNeed);
 if(key==='wood')return Math.max(2,t.project?.wood||0,m.length*.3);
 if(!t.knowledge.includes('metal'))return 0;
 return Math.max(civilMetalSellerReserve158(t),m.length*.18,1);
}
function publicTradeBook182(){
 return tradeBook12().publicTrade182??={sent:{},received:{},value:{},count:0,receipts:0};
}
function publicTradeRouteAllowed182(path,ex,im){
 return path.length>=2&&path.every(k=>{
  const c=cells[k],t=c&&cellTribe(c);
  return !!c&&(!t||t.id===ex||t.id===im||farmInputsTradeAllowed158(ex,t.id)&&farmInputsTradeAllowed158(im,t.id));
 });
}
function findResourceDeal182(a,b,metrics=null){
 if(!farmInputsTradeAllowed158(a.id,b.id))return null;
 if(metrics)metrics.eligible++;
 const ma=livingMembers(a),mb=livingMembers(b),candidates=[];
 for(const g of TRADE_GOODS182){
  for(const [ex,im,me,mi] of [[a,b,ma,mb],[b,a,mb,ma]]){
   const source=ensureStock(ex),buyer=ensureStock(im);
   const target=publicTradeTarget182(im,g.key,mi);
   if(target<=0)continue;
   const enRoute=totalOf(transport.loads.filter(j=>j.tribe===im.id&&j.resource===g.key),j=>j.amount||0);
   const available=Math.max(0,(source[g.key]||0)-publicTradeTarget182(ex,g.key,me));
   const shortage=target-(buyer[g.key]||0)-enRoute;
   if(available<.25||shortage<.25)continue;
   if(metrics)metrics.stockMatch++;
   const free=Math.max(0,buyer.money-fiscalCushion161(im,mi));
   const budget=Math.min(free,Math.max(1,free*.3));
   if(budget<.25)continue;
   const base=g.key==='metal'?3:quote(ex,g.key);
   const unit=base*clamp(1+(shortage/target-available/Math.max(1,target))*.2,.65,1.5);
   const n=Math.min(available,shortage,Math.max(2,mi.length*.12),budget/unit);
   if(n>=.25){if(metrics)metrics.funded++;candidates.push({...g,ex,im,n,unit,budget,importance:shortage/target});}
  }
 }
 for(const deal of candidates.sort((x,y)=>y.importance-x.importance)){
  const {ex,im}=deal;
  const road=streetFreight(ex,im);
  const path=publicTradeRouteAllowed182(road,ex.id,im.id)?road:retailRoute(ex,im);
  const caravan=path!==road;
  if(!publicTradeRouteAllowed182(path,ex.id,im.id)||caravan&&!farmInputsRecordedPath158(path,ex.id,im.id))continue;
  const unit=deal.unit+(path.length-1)*(caravan?.025:.012);
  const n=Math.min(deal.n,deal.budget/unit,caravan?6:12);
  if(n<.25)continue;
  if(metrics)metrics.routed++;
  return {...deal,n,price:n*unit,path,caravan};
 }
 return null;
}
function barterEligible144(a,b){return !!findResourceDeal182(a,b);}
function publicSaleEligible144(a,b){return !!findResourceDeal182(a,b);}
function publicTradeEligible144(a,b){return !!findResourceDeal182(a,b);}
function executeResourceTrade182(a,b){
 const book=publicTradeBook182(),metrics=book.attempts??={eligible:0,stockMatch:0,funded:0,routed:0};
 const deal=findResourceDeal182(a,b,metrics);if(!deal)return false;
 const {key,n,price,ex,im,label,path,caravan}=deal;
 const seller=ensureStock(ex),buyer=ensureStock(im);
 if(seller[key]<n||buyer.money<price)return false;
 if(caravan){
  transport.loads.push({id:'l'+(++transport.serial),tribe:im.id,tradePeer23:ex.id,publicTrade182:true,caravan182:true,
   resource:key,amount:n,mode:'porter',from:ex.name,to:im.name+'公库',depart:day,rate:7,path:path.slice()});
 }else if(!dispatchCargo(ex,im,im,key,n,ex.name,im.name+'公库',{tradePeer23:ex.id,publicTrade182:true}))return false;
 seller[key]-=n;
 const pay=moveCash(buyer,seller,price);
 fiscalNote161(ex,'资源出口收入',pay);fiscalNote161(im,'资源进口支出',-pay);
 if(key==='food')fiscalGrain161(ex,'跨政体粮食实际发货',-n);
 ex.exports=(ex.exports||0)+pay;im.imports=(im.imports||0)+pay;
 if(ex.report)ex.report.exports=(ex.report.exports||0)+pay;
 if(im.report)im.report.imports=(im.report.imports||0)+pay;
 book.count++;book.sent[key]=(book.sent[key]||0)+n;book.value[key]=(book.value[key]||0)+pay;
 movement12('跨境发货',ex.name,im.name,label,n,pay);
 worldTrace('跨境贸易',{subject:ex.name,action:'资源实际发货',reason:im.name+' 已付款，货物进入运输清单',delta:{[key]:n,cash:pay},links:{town:ex.id,other:im.id}});
 return {...deal,pay};
}
function publicTradeReceipt182(job,owner,supplier){
 const key=job.resource,book=publicTradeBook182();book.receipts++;book.received[key]=(book.received[key]||0)+job.amount;
 flow11('trade_'+key,job.amount);
 movement12('跨境签收',job.from,owner.name,cargoNames[key],job.amount);
 worldTrace('跨境贸易',{subject:owner.name,action:'资源实际签收',reason:job.from+' 的货物沿可通行路径到达',delta:{[key]:job.amount},links:{town:owner.id,order:job.id}});
 if(supplier&&supplier.id!==owner.id){
  const rel=relationOf(supplier.id,owner.id);
  rel.contactDay=day;rel.score=clamp(rel.score+.4,0,100);rel.tension=clamp((rel.tension||0)-.5,0,100);
 }
}
function barter(a,b){return executeResourceTrade182(a,b);}
function publicSale(a,b){return executeResourceTrade182(a,b);}

function showArchive(){
 document.querySelector('[data-tab="archive"]').click();
 $('pane-archive').scrollTop=0;
}
function inspectCitizen(id,fromMap=false){if(replay>=0)stopReplay();
 const who=registry.get(id);
 if(valley3D?.active&&who?.alive&&!fromMap)valley3D.focus(who.x,who.y,6.6);
 selected=id;selectedBuilding=null;selectBuild('inspect');showArchive();render();
}
function propose(i){
 const t=activeTribes().find(t=>t.id===+$('district').value);
 if(!t||!budgets[i]||t.motion!=null)return;
 t.motion=i;renderCouncil();saveWorld(false);
}
function renderCouncil(){
 if(!$('pane-budget')?.classList?.contains?.('active'))return;
 const all=activeTribes(),sel=$('district'),old=+sel.value;
 const menu=all.map(t=>`<option value="${t.id}">${escapeHTML(t.name)} · ${livingMembers(t).length} 人</option>`).join('');
 if(sel.innerHTML!==menu){sel.innerHTML=menu;if(all.some(t=>t.id===old))sel.value=old;}
 sel.hidden=!all.length;
 const t=all.find(t=>t.id===+sel.value)||all[0];renderGovernment(t);$('nationInfo').innerHTML=nationPanel(t);
 if(!t){$('accounts').innerHTML='<div class="ledger"><h3>居民尚在散居</h3><small>推进时间。至少四名成年人聚居并产生领袖后，就能向部落提交预算。</small><button onclick="$(\'step\').click()">推进一天</button></div>';return;}
 const m=livingMembers(t),s=ensureStock(t),r=t.report,e=t.election,b=t.budget??1;
 const series=t.series||[],lo=Math.min(...series),hi=Math.max(...series);
 const line=series.map((n,i)=>`${i*300/Math.max(1,series.length-1)},${48-42*(n-lo)/Math.max(.01,hi-lo)}`).join(' ');
 const row=(a,v)=>`<span>${a}</span><b>${v}</b>`;
 $('accounts').innerHTML=`<div class="ledger">
 <h3>${escapeHTML(t.name)} · ${budgets[b].name}</h3>
 ${row('领袖 · '+escapeHTML(registry.get(t.leader)?.name||'待选'),'距改选 '+Math.max(0,termOf(t)-day+t.lastElection)+' 天')}
 ${row('稳定度 '+Math.round(t.stability)+'%','缺粮 '+m.filter(p=>p.food<2).length+' 人')}
 <small>${t.milestone?'第 '+t.milestone+' 天达成长治久安':'长治久安 · '+(t.streak||0)+' / 30 天　至少 4 人，稳定度 ≥ 65%，存粮不足 2 份者不超过 10%'}</small>
 <small>${e?'第 '+e.day+' 天选举 · '+e.seats.map(a=>escapeHTML(a.name)+' '+budgets[a.platform].name+' '+a.votes+'票').join(' / '):'创始人执政，等待首次改选'}</small></div>
 <div class="ledger"><h3>公共账本 · 第 ${day} 天</h3>
 ${row('库款 / 存粮',s.money.toFixed(2)+' 币 / '+s.food.toFixed(1)+' 粮')}
 ${r?row('今日税收 · '+(100*r.rate).toFixed(2)+'%',r.tax.toFixed(2)+' 币')+row('企业利润税',moneyText(r.corporate)+' 币')+row('应急收粮',moneyText(r.procurement)+' 币')+row('劳务补贴',r.wages.toFixed(2)+' 币')+row('民生救济',r.aid.toFixed(2)+' 币 / '+r.grain.toFixed(1)+' 粮'):''}
 <small>每日对现金与存款合计超过 8 币的部分征税，轻税政策减半。先救济，再按当日劳动发放补贴并积累建设力。</small></div>
 <div class="ledger"><h3>预算提案</h3>
 ${budgets.map((v,i)=>`<span>${v.name} · ${v.rate*100}%</span><button onclick="propose(${i})" ${i===b||t.motion!=null?'disabled':''}>${t.motion===i?'待表决':i===b?'执行中':'提议'}</button><small>人均上限　救济 ${v.aid} 币 / ${v.grain} 粮　劳务 ${v.works} 币</small>`).join('')}
 <small>下一日由成年人表决，过半通过。按本地制度定期改选，当选者重订预算。</small>
 ${t.result?`<small>${t.result}</small>`:''}</div>
 <div class="ledger"><h3>本地行情 · 币 / 份</h3>${row('粮食',quote(t,'food'))}
 <svg viewBox="0 0 300 54" preserveAspectRatio="none"><polyline points="${line}" fill="none" stroke="#91e4bf" stroke-width="2"/></svg>
 <small>近 ${series.length} 天粮价 ${series.length?lo+' — '+hi:'待结算'} · 库存、干旱和战事影响报价</small>
 ${row('木材 / 工具',quote(t,'wood')+' / '+quote(t,'tools'))}</div>`;
}
