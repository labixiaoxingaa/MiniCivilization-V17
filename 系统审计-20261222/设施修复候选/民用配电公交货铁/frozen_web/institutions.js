'use strict';
const constitutions={
 clan:['氏族议事会','长者票权加倍，依靠家户互助',18],
 guild:['商人共和国','业主票权加倍，鼓励商贸和器械生产',16],
 commune:['合作公社','一人一票，盈余分配给劳动者',12],
 assembly:['议会共和国','一人一票，文教与公共工程优先',15],
 scholars:['技术理事会','有研究贡献的居民票权加倍，科研加速',18],
 cabinet:['战时内阁','在役者票权加倍，优先补给与防御',10]
};
const branches=[
 ['农林','farming irrigation greenhouse silos rotation woodcraft'],
 ['工商','trade accounting sailing craft masonry automation navigation machinery rail steam14 engine14 logic14 network14'],
 ['医教','medicine education quarantine astronomy sanitation university chemistry biology'],
 ['治理','ritual census law insurance seismic'],
 ['国防','fort metal gunpowder firearm artillery nuclear nuke'],
 ['航天','rocketry satellite moon']
];
technology.push(...[
 ['silos','粮仓管理',34,['farming'],'懂得保护粮食；付费建仓、实际装架才减少有限仓粮的损耗'],
 ['rotation','轮作',60,['silos','irrigation'],'粮食地块恢复提高 25%'],
 ['accounting','复式记账',45,['trade'],'企业贷款每日利率减 0.1 个百分点'],
 ['automation','机械工坊',95,['craft','metal','accounting'],'民用工具与用品机械化；新路线需现场试产，有动力时可再提升工具产量'],
 ['sanitation','公共卫生',42,['medicine'],'卫生部门治疗能力提高一倍'],
 ['university','大学',90,['astronomy','education'],'研究产出提高 30%'],
 ['census','户籍统计',25,[],'公共工程所需工日减少 1 天'],
 ['law','成文法',39,['census'],'增强治安，解锁议会共和'],
 ['steam14','蒸汽机',90,['machinery','irrigation'],'机械工坊可用木材驱动蒸汽生产'],
 ['engine14','内燃动力',122,['steam14','metal'],'提高汽车有效行程'],
 ['logic14','电子计算',148,['power','university'],'缩短工业研究周期'],
 ['network14','信息网络',174,['logic14','accounting'],'通过实际贸易伙伴传播生产知识'],
 ['insurance','互助保险',63,['law','trade'],'从库款向求职者发放津贴']
].map(([id,name,cost,requires,effect])=>({id,name,cost,requires,effect})));
const techBranch=new Map();
function branchOf(k){
 if(!techBranch.has(k.id))techBranch.set(k.id,branches.findIndex(a=>a[1].split(' ').includes(k.id)));
 return techBranch.get(k.id);
}
function termOf(t){return constitutions[t.system||'clan'][2];}
function voteWeight(t,p){
 return 1+Number(!!({clan:p.age>=85,guild:p.finance?.owner,scholars:p.science>=5,cabinet:campaignAssignment(p)})[t.system]);
}
// A small paid civil research post is a budgeted job, not a technology bonus.
const academyTopics11=new Set(['woodcraft','farming','irrigation','silos','rotation','education','astronomy','sanitation','medicine','masonry','seismic','automation','metal','craft','machinery','rail','power','steam14','engine14','logic14','network14']);
// Stable individual aptitudes are independent of action RNG and available to old saves.
function residentAptitude19(p,salt=0){
 let v=Math.imul((p?.id||0)+salt+1,0x9e3779b1);v=Math.imul(v^(v>>>16),0x85ebca6b);
 return ((v^(v>>>13))>>>0)/4294967296;
}
function residentTalent19(p){
 const scores=[['科研',7],['农作',37],['工艺',67],['社交',97]].map(([name,key])=>[name,residentAptitude19(p,key)]);
 return scores.sort((a,b)=>b[1]-a[1])[0][0];
}
function academyTalentWork19(p,tech,site){
 if(site?.type!=='academy'||cellAt(p.x,p.y)?.building!==site.id||!academyTopics11.has(tech.id)||residentTalent19(p)!=='科研'||p.hunger||p.food<2.5||p.energy<.26)return 1;
 return 1+.18*Math.min(1,.20+(p.practice11?.study||0)*.032);
}
function academySupport11(t,m=livingMembers(t)){
 const s=ensureStock(t),reserve=academyReserve28(t,m);
 return m.length>=5&&(s.food>=reserve+.6||m.some(p=>p.age>=30&&!p.hunger&&p.food>=4.5&&p.energy>=.3));
}
function academyRoster30(q){return q?.roster30||(q?.person!=null?[{person:q.person,site:q.site,until:q.until,last:q.lastShift,hired:q.hired28}]:[]);}
const academyCivil30=new Set(['medicine','astronomy','woodcraft','farming','irrigation','rotation','trade','accounting','law','insurance','education','craft','metal','masonry','greenhouse','silos','sanitation','census','university','power','machinery','steam14','engine14','automation','rail','quarantine']);
function academyTreasuryFloor145(t){return 4+(typeof publicCashReserve141==='function'?Math.max(0,publicCashReserve141(t,livingMembers(t))):0);}
function academyCredentialReady145(p){const c=typeof educationCredential145==='function'?educationCredential145(p):null;return typeof c==='number'?c>=2:c&&typeof c==='object'?c.practical===true||['senior','college','graduate','university'].includes(c.level):['practical','senior','college','graduate','university'].includes(c);}
function academyRecruitEmployee145(p,t,site){
 const a=finance(p),f=business(a.job),s=ensureStock(t);
 if(!f||f.tribe!==t.id||a.owner||careerCommitment143(p)!=='firm'||p.urbanMove||p.strikeUntil>=day||publicOfficerPrimary144(p,t)||Object.values(economy.transit10?.lines||{}).some(l=>l.active!==false&&!l.dormant143&&v10Primary143(l)?.id===p.id)||
   day-(p.academySwitch145??-100)<60||(!academyAssignmentReady11(p,t)&&!academyChemistryRecruitable164(p,t,site))||p.food<2.5||
   !(p.role===5||residentTalent19(p)==='科研'||p.curiosity>=.62||academyCredentialReady145(p))||
   !commuteOnSite(p,site)&&!retailRoute(p,site).length)return 0;
 const wage=Math.max(.8,Math.ceil((f.wage+.12)*20)/20);
 if(!Number.isFinite(wage)||wage>5||s.money<academyTreasuryFloor145(t)+12*wage||s.food<academyReserve28(t)+7.2)return 0;
 return wage;
}
function academyOffice11(t,m){
 const held=t.academyOffice;
 if(held?.check===day)return;
 const sites=buildings.filter(b=>b.type==='academy'&&cellTribe(cellAt(b.x,b.y))?.id===t.id);
 if(!sites.length||!(t.knowledge.includes('education')||t.knowledge.includes('craft')&&t.knowledge.includes('woodcraft'))){
  if(held){held.person=null;held.site=null;held.roster30=[];held.idle='尚无可用研究院或研究所需的基础技艺';held.check=day;}
  return;
 }
 const q=t.academyOffice??={worked:0,paid:0,food:0,lastShift:null};
 q.check=day;
 const present=p=>p?.alive&&p.tribeId===t.id&&p.age>=30&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p);
 const budget=academySupport11(t,m);
 if(!budget){q.idle='缺少公仓余粮和自备口粮的研究员';return;}
 const stock=ensureStock(t), surplus=stock.food-academyReserve28(t,m);
 const max=surplus>=1.2&&stock.money>=5&&m.length>=9?Math.max(1,Math.min(sites.length*3,Math.floor(m.length/5),Math.floor(surplus/.6),Math.floor((stock.money-4)/.5))):1;
 const minimum28=surplus>=.6?2.5:4.5,roster=[],used=new Set(),old=[...academyRoster30(q),...(q.paused30||[])];
 const pool=m.filter(p=>{const job=careerCommitment143(p);return (!job||job==='academy')&&present(p)&&p.food>=minimum28&&!p.hunger&&p.energy>=.26&&(p.role===5||p.curiosity>=.62||educationOf(p)>=1.5&&residentTalent19(p)==='科研'||academyCredentialReady145(p)&&professionAcademyRank158(p)>=2);}).sort((a,b)=>professionAcademyRank158(b)-professionAcademyRank158(a)||Number(b.role===5)-Number(a.role===5)||a.id-b.id);
 for(const row of old){
  const p=registry.get(row.person),job=careerCommitment143(p);
  if(roster.length>=max||used.has(row.person)||roster.filter(r=>r.site===row.site).length>=3||!present(p)||job&&job!=='academy'||!sites.some(b=>b.id===row.site))continue;
  if(row.until<day){if(day-(row.last??row.hired??-100)>21)continue;row.until=day+44;}
  roster.push(row);used.add(row.person);
 }
 for(const p of pool){
  if(roster.length>=max)break;
  if(used.has(p.id))continue;
  const count=b=>roster.filter(r=>r.site===b.id).length; const b=sites.slice().sort((a,b)=>count(a)-count(b)||dist(p,a)-dist(p,b)||a.id-b.id).find(b=>count(b)<3&&(commuteOnSite(p,b)||retailRoute(p,b).length>0));
  if(b){roster.push({person:p.id,site:b.id,until:day+44,hired:day,last:null});used.add(p.id);}
 }
 if(roster.length<max){
  let offered=0;let promised=roster.reduce((n,r)=>n+(r.wage145||.5),0);
  const employees=m.filter(p=>present(p)&&!used.has(p.id)&&!p.hunger&&p.energy>=.35)
   .sort((a,b)=>professionAcademyRank158(b)-professionAcademyRank158(a)||Number(b.role===5)-Number(a.role===5)||b.curiosity-a.curiosity||a.id-b.id);
  for(const p of employees){
   if(roster.length+offered>=max||surplus<7.2*(roster.length+offered+1))break;
   const site=sites.filter(b=>roster.filter(r=>r.site===b.id).length<3).sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id)
    .find(b=>academyRecruitEmployee145(p,t,b)>0);
   if(!site)continue;
   const wage=academyRecruitEmployee145(p,t,site);
   if(stock.money<academyTreasuryFloor145(t)+12*(promised+wage))continue;
   if(!p.academyOffer145||p.academyOffer145.until<day){
    const route=commuteOnSite(p,site)?[]:retailRoute(p,site);
    if(!commuteOnSite(p,site)&&p.food<2.5+.8*Math.ceil(route.length/3))continue;
    p.academyOffer145={town:t.id,site:site.id,until:day+12};
   }
   promised+=wage;offered++;
  }
 }
 q.paused30=old.filter(r=>!used.has(r.person)&&r.until>=day&&present(registry.get(r.person))&&sites.some(b=>b.id===r.site));q.roster30=roster;q.person=roster[0]?.person??null;q.site=roster[0]?.site??null;q.until=roster[0]?.until??null;
 q.publicPosts145={day,authorized:max,filled:roster.length,payroll:roster.reduce((n,r)=>n+(r.wage145||.5),0),reserveFloor:academyTreasuryFloor145(t),grainFloor:academyReserve28(t,m)};
 q.idle=roster.length?'按现场完成研究计酬':'暂无合格研究员';
}
function academyShift11(p,t){
 const q=t?.academyOffice,r=academyRoster30(q).find(r=>r.person===p.id);if(!r||r.until<day||r.last===day||!academySupport11(t)||
  !p.alive||p.hunger||p.food<2.5||(ensureStock(t).food<academyReserve28(t)+.6&&p.food<4.5)||p.energy<.26||p.transit10||lineageInTransit(p)||campaignAssignment(p))return false;

 const site=buildings.find(b=>b.id===r.site&&b.type==='academy');
 if(!site||cellTribe(cellAt(site.x,site.y))?.id!==t.id)return false;
 const plan=academyProject150(t,p),beforeStock28=ensureStock(t).food;
 if(!plan){q.idle='等待前置科技、实验材料或可用观测点';return false;}
 const bridge=!plan.frontier&&['materials16','machinery'].includes(plan.tech?.id);
 const reserved=bridge?bridgeFunding162(t,r.wage145||.5):null;
 if(bridge&&!reserved){q.idle='工业研究缺当班资金';return false;}
 if(!bridge&&r.wage145&&(plan.frontier?!civilResearchFunding161(t,r.wage145):ensureStock(t).money<academyTreasuryFloor145(t)+r.wage145))return false;
 const onField=plan.law==='fluids';
 if(onField){
  const target=fieldSite(t,p,'fluids');
  if(!target||!retailRoute(p,target).length&&dist(p,target)>1)return false;
  if(dist(p,target)>1||!transportLocalReachable(p,target,2)){moveToward(p,target.x,target.y,2,'walk');p.last='前往水文实测点';return false;}
 }
 if(!onField&&cellAt(p.x,p.y)?.building!==site.id){
  if(!retailRoute(p,site).length){q.idle='研究院道路不可达';return false;}
  moveToward(p,site.x,site.y,3,'walk');p.last='前往书院当值';return false;
 }
 const candidates=unlockedCandidates(t);
 let changed=false;
 if(plan.frontier){
  const delta=civilFrontierStudy159(t,p,r,site);changed=delta>0;
  if(changed)q.lastWork150={day,kind:'民用科研',name:'原子时代民用研究',delta};
 }else if(plan.tech){
  const k=plan.tech,before=t.research[k.id]||0;
  researchAction(p,{research:k.id},site);
  changed=t.knowledge.includes(k.id)||(t.research[k.id]||0)>before;
  if(changed)q.lastWork150={day,kind:'研究',name:k.name,delta:(t.research[k.id]||0)-before};
 }else{
  const before=p.science||0;
  conduct(p,t,plan.law);changed=(p.science||0)>before;
  if(changed){
   if(ensureStock(t).food>=academyReserve28(t)+.6&&p.food<=8.4){ensureStock(t).food-=.6;p.food+=.6;fiscalGrain161(t,'书院本地实测班口粮',-.6);}
   q.lastWork150={day,kind:'本地实测',name:principles[plan.law][0]};
  }
 }
 if(!changed){q.idle=candidates.length?'缺少可在现场验证的前置实验或材料':'当前技术前置条件未满足';return false;}
 const s=ensureStock(t),wage=r.wage145||.5,funding=plan.frontier?civilResearchFunding161(t,wage,site.id):reserved;
 const paid=funding?moveCash(funding.account,p,wage):!plan.frontier&&s.money>=(r.wage145?academyTreasuryFloor145(t):4)+wage?moveCash(s,p,wage):0;
 if(funding?.pledge&&paid>0){funding.pledge.left--;funding.pledge.paid+=paid;funding.pledge.last=day;}
 if(paid){recordCash(p,paid,'书院研究津贴');finance(p).paid+=paid;finance(p).earned+=paid;}
 researchPaid15(t,funding,p,paid);
 q.paid=(q.paid||0)+paid;q.worked=(q.worked||0)+1;q.food=(q.food||0)+Math.max(0,beforeStock28-s.food);(q.roster30??=academyRoster30(q));(q.roster30.find(x=>x.person===p.id)||r).last=day;q.lastShift=day;q.idle='已完成现场研究';
 p.energy=Math.max(0,p.energy-.075);
 if(q.worked===1)civilizationEvent('书院',t.name+' 的研究员 '+p.name+' 完成首个有经费的研究工班。');
 return true;
}
function academyAssignmentReady11(p,t){
 return !!academyProject150(t,p);
}
function academyChoices11(p,choices){
 const t=tribeOf(p);if(!t)return;
 academyProjectChoices164(p,t,choices);
 civilSponsorChoices161(p,t,choices);
 academyExchangeChoices150(t,p,choices);
 const q=t.academyOffice,r=academyRoster30(q).find(r=>r.person===p.id);
 academyRecovery155(p,t,r,choices);
 if(!r){
  const offer=p.academyOffer145,site=offer&&buildings.find(b=>b.id===offer.site&&b.type==='academy');
  if(!offer||offer.town!==t?.id||!site||offer.until<day||!academyRecruitEmployee145(p,t,site))return;
  choices.push({name:'赴书院面试',score:12.4,reason:'保留现职，实际抵达且确认有资助才换岗',perform:()=>{
   if(!commuteOnSite(p,site)){moveToward(p,site.x,site.y,3,'walk');return;}
   const roster=academyRoster30(q),m=livingMembers(t),s=ensureStock(t),wage=academyRecruitEmployee145(p,t,site);
   const surplus=s.food-academyReserve28(t,m);
   const max=Math.floor(Math.min(m.length/5,surplus/.6,(s.money-4)/.5));
   const committed=roster.reduce((n,r)=>n+(r.wage145||.5),0);
   if(!wage||!q||roster.length>=max||roster.filter(r=>r.site===site.id).length>=3||
     surplus<7.2*(roster.length+1)||s.money<academyTreasuryFloor145(t)+12*(committed+wage))return;
   const f=business(finance(p).job);employmentEnd25(p,f,'本人到院接受固定研究岗位');
   p.academySwitch145=day;delete p.academyOffer145;
   roster.push({person:p.id,site:site.id,until:day+44,hired:day,last:null,wage145:wage,from145:f.id});
   q.roster30=roster;q.person=roster[0].person;q.site=roster[0].site;q.until=roster[0].until;
   academyShift11(p,t);
  }});return;
 }
 if(!r||r.until<day||r.last===day||p.hunger||p.food<2.5||(ensureStock(t).food<academyReserve28(t)+.6&&p.food<4.5)||p.energy<.26||
    p.transit10||!academySupport11(t)||!academyAssignmentReady11(p,t))return;
 choices.push({name:'书院当值',score:14.0+(residentTalent19(p)==='科研'?1.0:0),reason:'本职出工；完成民用研究才发放实际津贴',perform:()=>academyShift11(p,t)});
}
function academyPostsNote191(a){
 const p=a.publicPosts,h=a.lastPublicPosts;
 if(p)return '今日核准 '+p.authorized+' 个编制，名册每班预算 '+Number(p.payroll||0).toFixed(2)+' 币';
 const prior=h?'；上次编制记录 第 '+h.day+' 天（核准 '+h.authorized+'、当时填报 '+h.filled+'）':'；无可核实的历史编制记录';
 return (a.governanceEligible?'今日编制未核实':'无今日有效编制')+prior;
}
function academyRosterNote191(a){return a.person||(a.rosterKnown?'无人列入有效名册':'今日名册未核实');}
function academyAttendLabel191(a){return a.attendance==null&&a.attendanceLowerBound>0?'至少 '+a.attendanceLowerBound:researchDisplayNumber191(a.attendance);}
function academyAmount191(n){return n==null?'未记录':moneyText(n);}
function researchDisplayNumber191(v){return v==null?'未核实':String(v);}
function academyStatus11(t){
 const q=t?.academyOffice,m=t?livingMembers(t):[],can=!!t&&polityCanGovern24(t,m);
 const validDay=d=>Number.isInteger(d)&&d>=0&&d<=day;
 const last=q?.publicPosts145,validBudget=!!last&&validDay(last.day)&&Number.isFinite(last.authorized)&&Number.isFinite(last.filled)&&Number.isFinite(last.payroll);
 const currentBudget=can&&validBudget&&last.day===day?{...last}:null;
 const checked=validDay(q?.check)?q.check:null,clockToday=checked===day;
 const source=q?(Array.isArray(q.roster30)?q.roster30:q.person!=null?academyRoster30(q):null):null;
 const rosterKnown=!can||clockToday&&Array.isArray(source);
 const rows=rosterKnown&&can?(source||[]).filter(r=>{const p=registry.get(r.person),site=buildings.find(b=>b.type==='academy'&&b.id===r.site);return p?.alive&&p.tribeId===t.id&&r.until>=day&&site&&cellTribe(cellAt(site.x,site.y))?.id===t.id;}).map(r=>({...r,name:registry.get(r.person).name})):[];
 const verify=[...(source||[]),...(Array.isArray(q?.paused30)?q.paused30:[])];
 const present=new Set(verify.filter(e=>e?.last===day&&e.person!=null).map(r=>r.person)).size;
 // A recorded shift survives today's dissolution. If its researcher is no longer identifiable do not turn it into zero.
 const attendance=present||((q?.lastShift===day)?null:q&&(validDay(q.lastShift)&&q.lastShift<day||clockToday&&q.worked===0)?0:null);
 let reason;if(!can)reason='现有 '+m.length+' 人，低于 3 人治理门槛，今日不编排公职研究';
 else if(clockToday)reason=q.idle||'今天已核查，未记录具体原因';
 else reason=checked==null?'今日没有可核实的书院状态':'今日书院状态未核实；上次核查在第 '+checked+' 天';
 return {person:rows.length?rows.map(r=>r.name).join('、'):null,headcount:rosterKnown?rows.length:null,attendance,roster:rosterKnown?rows:null,site:rows[0]?.site??null,worked:q?.worked??null,paid:q?.paid??null,food:q?.food??null,
 publicPosts:currentBudget,lastPublicPosts:validBudget?{...last}:null,officeChecked:checked,governanceEligible:can,rosterKnown,asOf:day,attendanceLowerBound:Math.max(present,q?.lastShift===day?1:0),civilScience:civilScienceStatus159(t),reason,lastShift:q?.lastShift??null,lastWork:q?.lastWork150??null,provision:q?.relief155||0};
}
function publicOfficeLegal144(p,t){
 return !!(p?.alive&&p.health>0&&p.age>=30&&p.tribeId===t.id&&!(p.disqualified14>day)&&p.withdrawOffice144!==true);
}
function publicOfficerPrimary144(p,t=tribeOf(p)){
 return !!(t&&publicOfficeLegal144(p,t)&&t.officers?.some(o=>o.id===p.id&&Number.isFinite(o.termEnd144)&&
   (o.unreadySince144==null||day-o.unreadySince144<14)));
}
function publicOfficeReady144(p,t){
 if(!publicOfficeLegal144(p,t)||p.hunger||p.energy<=.2||p.food<=1||p.transit10||p.urbanMove||lineageInTransit(p)||campaignAssignment(p))return false;
 if(t.academyOffice?.person===p.id&&t.academyOffice.until>=day)return false;
 if(p.finance?.owner&&business(p.finance.owner)||p.finance?.job&&business(p.finance.job)||p.finance?.paid>0)return false;
 return !Object.values(economy.transit10?.lines||{}).some(l=>l.active!==false&&
   (l.driver===p.id&&l.dutyDay===day||l.assignedDriver141===p.id&&day-(l.lastDuty141??-100)<3));
}
function offices(t,m){
 if(t.officesDay144===day)return;
 t.officesDay144=day;
 if(!polityCanGovern24(t,m)){t.services=0;return;}
 academyOffice11(t,m);
 const adults=m.filter(p=>p.age>=30);
 const war=warCampaigns.some(c=>c.phase!=='ended'&&[c.attacker,c.defender].includes(t.id));
 const unemployed=adults.filter(p=>p.finance?.search>2).length;
 const enterprise=economy.firms.filter(f=>f.tribe===t.id);
 const hunger=m.filter(p=>p.food<3).length;
 if(!t.system||day-t.review>=12||war&&t.system!=='cabinet'){
  const old=t.system;
  const [system,why]=t.evo14?.emergency&&day-t.evo14.upheaval<45?[t.evo14.emergency,'政权交替，临时执政期']:war?['cabinet','战争触发紧急动员']:
   t.knowledge.includes('law')&&m.length>=10&&t.stability>=55?['assembly','成文法确立，人口与稳定度达标']:
   t.knowledge.includes('education')&&(t.budget===1||t.knowledge.includes('university'))?['scholars','学者与建设派取得支持']:
   unemployed>adults.length*.6||hunger>m.length*.54||t.budget===2&&unemployed>adults.length*.25?['commune','就业或温饱压力推动互助']:
   enterprise.length>=2&&(t.budget===0||t.knowledge.includes('trade')||t.culture==='河畔商贸')?['guild','本地商会参与治理']:
   ['clan','家户仍是主要组织'];
  t.system=system;t.why=why;t.review=day;
  if(old!==system)civilizationEvent('制度',`${t.name} 采用${constitutions[system][0]} · ${why}`);
 }
 const k=t.knowledge;
 t.path=t.directive??(war?4:hunger>m.length*.3?0:plague||m.some(p=>p.health<55)?2:
   t.system==='guild'?1:t.system==='scholars'?2:t.system==='assembly'?3:t.system==='commune'?0:
   ['河谷耕作','山林猎户','采集营地'].includes(t.culture)?0: t.culture==='坞堡军事'?4:t.culture==='木作聚落'?1:t.culture==='口传学社'?2:0);
 const s=ensureStock(t);
 const held=t.officers||[];
 const pool=adults.filter(p=>publicOfficeLegal144(p,t));
 t.officers=[];t.services=0;t.construction??=0;
 let worker11;const roles=[
  ['财政',p=>p.trust+p.ambition,()=>{t.construction+=.35;}],
  ['卫生',p=>p.kind+p.skill*.07,()=>{const q=m.filter(p=>p.health<95&&dist(p,worker11)<=2).sort((a,b)=>a.health-b.health)[0];if(q)q.health=Math.min(100,q.health+(k.includes('sanitation')?6:3));}],
  ['教育',p=>p.curiosity+p.science*.05,()=>{for(const q of m)if(q.age<30&&dist(q,worker11)<=2)q.skill+=.04;}],
  ['治安',p=>p.energy+p.trust,()=>{t.guards+=k.includes('law')?.65:.28;}],
  ['工务',p=>p.skill+p.ambition,()=>{t.construction+=t.system==='assembly'?1.6:.8;}]
 ];
 const eligibleRoles=roles.filter(([title])=>title==='卫生'?k.includes('medicine'):title==='教育'?k.includes('education'):title==='财政'?k.includes('census'):title==='治安'?war||k.includes('law'):k.includes('woodcraft'));
 const assigned=new Set(),appointed=new Map();
 // Normalize a legacy roster in place: valid incumbents get their first tracked term.
 for(const [title] of eligibleRoles){
  const old=held.find(o=>o.title===title),p=registry.get(old?.id);
  if(!old||!publicOfficeLegal144(p,t)||assigned.has(p.id))continue;
  const ready=publicOfficeReady144(p,t);
  const unreadySince=ready?null:(old.unreadySince144??day);
  if(unreadySince!=null&&day-unreadySince>=14)continue;
  const termEnd=Number.isFinite(old.termEnd144)?old.termEnd144:day+60;
  appointed.set(title,{...old,id:p.id,title,from144:old.from144??day,termEnd144:termEnd<=day&&ready?day+60:termEnd,unreadySince144:unreadySince});
  assigned.add(p.id);
 }
 for(const [title,rank,act] of eligibleRoles){
  let post=appointed.get(title);
  if(!post){
   const p=pool.filter(p=>!assigned.has(p.id)&&publicOfficeReady144(p,t)).sort((a,b)=>rank(b)-rank(a)||a.id-b.id)[0];
   if(!p)continue;
   post={title,id:p.id,from144:day,termEnd144:day+60,unreadySince144:null};
   assigned.add(p.id);
   civilizationEvent('任命',t.name+' 任 '+p.name+' 为'+title+'官，任期 60 天，合格者可续任。');
  }
  const person=registry.get(post.id);
  const ready=publicOfficeReady144(person,t);
  post.funded=ready&&s.money>=2.12;
  post.status144=!ready?'暂时无法到岗':!post.funded?'等待公库拨款':'完成值勤';
  if(post.funded){
   worker11=person;person.energy=Math.max(0,person.energy-.04);
   const pay=moveCash(s,person,.12);fiscalNote161(t,'官员津贴',-pay);recordCash(person,pay,title+'津贴');
   act();t.services+=pay;post.lastService144=day;
  }
  t.officers.push(post);
 }
 if(k.includes('insurance'))for(const p of adults.filter(p=>p.finance?.search>=3&&p.money+(p.finance?.deposit||0)<8)){
  const pay=moveCash(s,p,Math.min(.2,Math.max(0,s.money-fiscalCushion161(t,m))));if(pay){fiscalNote161(t,'求职津贴',-pay);recordCash(p,pay,'求职津贴');t.services+=pay;}
 }
}
function nextInvention(t,list){
 const weights=new Map();
 // 优先解决本路线的前置技术，避免跨学科项目长期停滞。
 function prefer(k,v){if(!k||t.knowledge.includes(k.id)||(weights.get(k.id)||0)>=v)return;
  weights.set(k.id,v);for(const r of k.requires)prefer(technology.find(j=>j.id===r),v-.5);}
 for(const k of technology)if(branchOf(k)===t.path)prefer(k,10);
 for(const [id,n] of Object.entries(t.evo14?.demands||{}))if(n>0)prefer(technology.find(k=>k.id===id),Math.min(18,6+n));
 if(t.knowledge.includes('materials16')){
  const tech=id=>technology.find(k=>k.id===id);
  if(!(t.modern16?.electricDays>0))prefer(tech('power'),19);
  prefer(tech('chip16'),16);prefer(tech('network14'),15);prefer(tech('fiber16'),14);
  if(t.modern16?.totals?.queries)prefer(tech('cloud16'),17);
 }
 const value=k=>curiosity11(t,k)+(weights.get(k.id)||0)+(t.research[k.id]||0)/k.cost*6-k.cost*.025;
 return list.sort((a,b)=>value(b)-value(a))[0];
}
function planTown(t,m,hostile){
 const adults=m.filter(p=>p.age>=30&&!campaignAssignment(p));if(!adults.length)return;
 const s=ensureStock(t);
 const local=buildings.filter(b=>cellTribe(cellAt(b.x,b.y))===t);
 const count=type=>type==='academy'?academyCount(t):local.filter(b=>b.type===type).length;
 const priorities=[];
 const add=(type,weight,why)=>{
  const d=buildingTypes[type];
  if(observerMode&&type==='house')return; // New homes/workspaces require the land and funding pipeline.
  if(weight>0&&siteReady(type,t)&&(!d.unlock||t.knowledge.includes(d.unlock)))priorities.push({type,weight,why});
 };
 if(wilderness()){
  if(!count('farm'))add('farm',s.food>=m.length*2?12:20,'结束野外采集，开垦耕地');
  if(!count('workshop'))add('workshop',16,'农具与木器');
  if(!count('academy'))add('academy',15,'建立观测场所');
  if(!count('market'))add('market',13,'固定交易地点');
  if(t.knowledge.includes('irrigation')&&!local.some(b=>b.type==='waterwheel'&&cellTribe(cellAt(b.x,b.y))===t))add('waterwheel',13,'利用河流动力');
  if(m.length>=18&&count('academy')<2&&t.knowledge.includes('education'))add('academy',9,'扩大研究规模');
  if(t.urban>=1&&count('house')<Math.min(34,Math.ceil(m.length/4)))add('house',t.urban<3?5:8,'安置进城家庭，扩建街区');
 }
 if(t.knowledge.includes('rocketry')&&!spaceBase(t))add('spaceport',25,'为火箭和卫星任务建造发射台');
 const food=t.foodSupply28;
 if(m.some(q=>!q.home)||housing()-people.length<6)add('house',12,'住房紧张');
 if(hostile&&!count('watchtower'))add('watchtower',11,'边境受威胁');
 // Residents spend and replenish food every day. Expand farmland when meals
 // actually go unmet and the available reserves cannot bridge the shortage.
 if(food&&food.coverageTrend<.98&&food.reserveTrend<2&&count('farm')<1+Math.floor(m.length/8)){
  const missing=Math.max(0,1-food.coverageTrend);
  add('farm',8+Math.min(14,missing*m.length),'持续缺餐且粮食储备不足，增加耕地');
 }
 const timber=unmetInputs182(t,'wood'),parts=unmetInputs182(t,'tools');
 if(!count('wood'))add('wood',7+Math.min(8,2*timber),timber?'农户或工坊有未满足的木料求购':'补充建筑木料');
 if(parts&&!count('workshop'))add('workshop',9+Math.min(6,2*parts),'农户求购耕具部件');
 for(const [key,type] of [['food','farm'],['wood','wood']]){
  const localFirms=economy.firms.filter(f=>f.tribe===t.id&&f.sector===key);
  if(localFirms.length&&localFirms.length>=count(type)&&localFirms.every(f=>f.cashTrend11>0&&f.stock<3)&&sectorDemand11(t,m,key)>localFirms.length*6)
   add(type,9,'本地连续盈利且库存偏低，补充生产场地');
 }
 if(!count('clinic')&&(t.careDemand182?.days>=7||m.some(q=>q.health<60)))
  add('clinic',10,'近期持续有居民需要照料或出现重伤');
 if(!count('market')&&economy.firms.some(f=>f.tribe===t.id))add('market',6,'企业需要销路');
 for(const [type,branch] of [['school',2],['council',3],['academy',2],['workshop',1],['waterwheel',0],['greenhouse',0],['mine',1],['wall',4],['temple',3],['quarry',1],['arsenal',4],['foundry',4],['reactor',4]]){
  if(type!=='school'&&!count(type))add(type,(branch===t.path?5:2)+(v9Policy(t)==='education'&&['school','clinic','academy'].includes(type)?7:0),'发展'+branches[branch][0]);
 }
 const school=schoolExpansion167(t,m,s);
 if(school)priorities.push(school);
 const freight=freightCorridor142(t);
 if(freight&&!freightWorkshop142(t,freight.terminal).length&&!freightAccess160(t).offer){
  const site=freightWorkshopPlot142(t,freight.terminal);
  if(site)priorities.push({type:'workshop',weight:18,site,why:'持续实际货运，工坊可接入已通行干线',freightSite:freight.terminal});
 }
 const candidate=priorities.sort((a,b)=>b.weight-a.weight).find(item=>(item.schoolBuild167?.private||t.construction>=(item.schoolBuild167?.annex?8:buildingTypes[item.type].cost))&&(item.site||!wilderness()||findBuildSite(t,item.type)));
 if(!candidate)return;
 const {type,why}=candidate;
 const site=candidate.site||findBuildSite(t,type);if(!site)return;
 const by=adults.filter(p=>!p.hunger&&p.health>=48)
  .sort((a,b)=>dist(a,site)-dist(b,site)||a.id-b.id)
  .find(p=>transportLocalReachable(p,site,24));
 if(!by)return;
 const cost=candidate.schoolBuild167?.annex?8:buildingTypes[type].cost,wood=Math.ceil(cost/8);
 t.project={...site,type,why,id:by.id,wood,done:0,freightSite:candidate.freightSite,schoolBuild167:candidate.schoolBuild167,need:Math.max(2,wood+1-Number(t.knowledge.includes('census'))),cost,start:day,builders:[]};
 civilizationEvent('规划',`${by.name} 提议为${t.name}兴建${buildingTypes[type].name} · ${why}`);
}
function civicTurn(t,m){
 settleOutpost(t); // Established parties may finish old commitments; no new expansion below quorum.
 if(!polityCanGovern24(t,m))return;
 if(polityCanExpand24(t,m))frontier12(t,m);
 const hostile=activeTribes().some(q=>['战争','敌对'].includes(relationOf(t.id,q.id).state));
 if(t.project?.type==='farm'&&!t.project.request&&!t.project.done&&day-t.project.start>=12&&ensureStock(t).food>=m.length*2){
  const f=freightCorridor142(t);
  if(f&&!freightWorkshop142(t,f.terminal).length&&!freightAccess160(t).offer&&freightWorkshopPlot142(t,f.terminal)){
   t.deferredFarm142={x:t.project.x,y:t.project.y,day};delete t.project;
  }
 }
 if(!t.project&&t.orders?.length)t.project=t.orders.shift();
 if(!t.project)planTown(t,m,hostile);
 const j=t.project;if(!j)return;
 const annex=j.schoolBuild167?.annex?buildings.find(b=>b.id===j.schoolBuild167.annex&&courseCampus155(t,b)&&!b.schoolAnnex167):null;
 if((j.schoolBuild167?.annex?!annex:!tileFree(j.type,j.x,j.y))||j.freightSite!=null&&cellTribe(cellAt(j.x,j.y))?.id!==t.id||j.schoolBuild167&&!annex&&!schoolPlotOwned167(t,j)||(!j.request&&day-j.start>(j.schoolBuild167?48:24))){
  if(j.request){buildPoints=Math.min(120,buildPoints+j.request);civilizationEvent('停工','地块已被占用，退回建设点。');}
  delete t.project;return;
 }
 const s=ensureStock(t);
 if(!j.schoolBuild167?.private&&s.wood<j.wood){
  for(const p of m.filter(p=>p.wood>=1)){
   const amount=Math.min(1,j.wood-s.wood,Math.max(0,s.money-.18)/.8);if(amount<1e-8)break;p.wood-=amount;s.wood+=amount;
   const pay=moveCash(s,p,amount*.8);fiscalNote161(t,'建材收购',-pay);if(pay)recordCash(p,pay,'出售建材');
   if(s.wood>=j.wood)break;
  }
  if(s.wood<j.wood){
   const order={sector:'public',money:s.money,inputs:0,cost:0};
   if(buyGoods(order,t,'wood',Math.ceil(j.wood-s.wood))){s.wood+=order.inputs;fiscalNote161(t,'工坊建材采购',order.money-s.money);s.money=order.money;}
  }
 }
 const privateOwner=j.schoolBuild167?.private?registry.get(j.schoolBuild167.owner):null;
 const material=j.schoolBuild167?.private?(privateOwner?.alive&&privateOwner.tribeId===t.id?privateOwner:null):s;
 if(j.done>=j.need&&material?.wood>=j.wood&&(j.schoolBuild167?.private||t.construction>=j.cost)){
  const b=annex||makeBuilding(j.type,j.x,j.y);if(!b)return;
  material.wood-=j.wood;if(!j.schoolBuild167?.private)t.construction-=j.cost;
  if(annex)annex.schoolAnnex167={opened:day,town:t.id};
  if(j.schoolBuild167){
   const row=t.schoolBuild167??={};
   if(privateOwner){b.privateSchool167={owner:privateOwner.id,opened:day,fees:0,wages:0};row.privateFinished=(row.privateFinished||0)+1;}
   else row.finished=(row.finished||0)+1;
   row.status='校舍竣工，待安排教师、分班和实到';
  }
  const completed={...j,end:day};
  if(annex)b.schoolAnnex167.project=completed;else{b.project=completed;b.stage=Math.min(2,t.urban||0);}
  t.lastProject=completed;
  if(b.type==='spaceport'){b.spaceOwner=t.id;launchRocket(t,'rocketry');}
  if(j.type==='house')for(const q of people)if(!q.home)assignHome(q);
  if(j.type==='farm'){t.cleared=(t.cleared||0)+b.w*b.h;}
  civilizationEvent('竣工',`${t.name} · ${j.builders.map(id=>registry.get(id)?.name).join('、')} 完成${buildingTypes[j.type].name}，用木 ${j.wood}、建设力 ${j.cost}`);
  delete t.project;
 }
}
function projectWork(p,t){
 const j=t.project;
 if(!j||j.done>=j.need||p.civicBuilt182===day)return;
 if(j.schoolBuild167){
  if(j.done>=j.need||p.schoolBuilt167===day)return;
  const material=j.schoolBuild167.private?registry.get(j.schoolBuild167.owner):ensureStock(t);
  if(!material||material.wood<j.wood)return;
  if(!commuteOnSite(p,{...buildingTypes.school,...j})){
   moveToward(p,j.x,j.y,3,'walk');p.last='前往学校施工现场';return;
  }
  const payer=schoolBuildPayer167(t,j,livingMembers(t));
  if(!payer||payer===p)return;
  const wage=moveCash(payer,p,.8);
  if(j.schoolBuild167.private)recordCash(payer,-wage,'私校施工工资');
  else fiscalNote161(t,'公立学校施工工资',-wage);
  recordCash(p,wage,'学校现场施工工资');p.schoolBuilt167=p.civicBuilt182=day;
  p.scene={kind:'build',site:[j.x,j.y]};p.last='学校现场施工 '+(++j.done)+'/'+j.need;
  (j.shifts??=[]).push({day,id:p.id,x:p.x,y:p.y});if(!j.builders.includes(p.id))j.builders.push(p.id);return;
 }
 if(j.freightSite!=null){
  const d=buildingTypes.workshop,s=ensureStock(t);
  if(j.done>=j.need||p.lastWorkshopBuild142===day||s.money<1||s.wood<j.wood)return;
  if(p.x<j.x||p.x>=j.x+d.w||p.y<j.y||p.y>=j.y+d.h){
   moveToward(p,j.x,j.y,3,'walk');p.last='前往货运工坊施工地';return;
  }
  const wage=moveCash(s,p,1);fiscalNote161(t,'货运工坊工资',-wage);recordCash(p,wage,'货运工坊现场工钱');p.lastWorkshopBuild142=day;
  p.civicBuilt182=day;
  p.scene={kind:'build',site:[j.x,j.y]};p.last='货运工坊工程 · '+(++j.done)+'/'+j.need+' 班';
  (j.shifts??=[]).push({day,id:p.id,x:p.x,y:p.y});if(!j.builders.includes(p.id))j.builders.push(p.id);return;
 }
 if(dist(p,j)>2||waterways().some(x=>(p.x-x)*(j.x-x)<0)){moveToward(p,j.x,j.y,3);p.last='赶往'+buildingTypes[j.type].name+'工地';return;}
 if(ensureStock(t).wood<j.wood&&p.wood<1){forage(p,'wood');p.last='筹集建材 · '+p.last;return;}
 p.civicBuilt182=day;
 recordPublicWork182(p,t,'建设城镇');p.scene={kind:'build',site:[j.x,j.y]};j.done++;
 (j.shifts??=[]).push({day,id:p.id,x:p.x,y:p.y});if(!j.builders.includes(p.id))j.builders.push(p.id);
 p.last=`${j.type==='farm'?'清地开荒':'施工'} · ${buildingTypes[j.type].name} ${j.done}/${j.need} 工日`;
}
function submitPublicWork(p,choices){
 const t=tribeOf(p),j=t?.project;
 if(!polityCanGovern24(t)||!j||j.done>=j.need||p.civicBuilt182===day||p.age<30||campaignAssignment(p)||p.food<2||p.energy<.22)return;
 const assigned=j.id===p.id||t.officers?.some(s=>s.id===p.id&&s.title==='工务');
 if(j.schoolBuild167){
  const payer=schoolBuildPayer167(t,j,livingMembers(t)),source=j.schoolBuild167.private?payer:ensureStock(t);
  if(!payer||payer===p||source.wood<j.wood||p.hunger||p.health<48||p.schoolBuilt167===day||dist(p,j)>20||!transportLocalReachable(p,j,24))return;
  choices.push({name:'学校施工',score:12+Number(assigned)*1.2-Math.min(2,dist(p,j)*.12),reason:j.why,perform:()=>projectWork(p,t)});
  return;
 }
 const freight=j.freightSite!=null;
 if(freight&&(p.lastWorkshopBuild142===day||p.hunger||p.food<3||p.health<48||ensureStock(t).money<1||ensureStock(t).wood<j.wood||!transportLocalReachable(p,j,22)))return;
 choices.push({name:'建设城镇',score:freight?11.6+Number(assigned)*.6-Math.min(2,dist(p,j)*.1):assigned?10.8:finance(p).search?8.4:4.2,reason:`${j.why}，${registry.get(j.id)?.name} 提议兴建${buildingTypes[j.type].name}`,perform:()=>projectWork(p,t)});
}
function revealAround(p,r=3){
 for(let x=Math.max(0,p.x-r);x<=Math.min(W-1,p.x+r);x++)for(let y=Math.max(0,p.y-r);y<=Math.min(H-1,p.y+r);y++){
  const c=cellAt(x,y);if(!c.seen&&dist(c,p)<=r){c.seen=true;economy.explored=(economy.explored||0)+1;}
 }
}
function frontierChoice(p,choices){
 const t=tribeOf(p);if(!t||p.age<30||campaignAssignment(p))return;
 if(pioneerAction(t,p,choices))return;
 if(p.expedition&&(p.expedition.end<day||cellAt(p.expedition.x,p.expedition.y)?.seen))delete p.expedition;
 if(!p.expedition&&(p.curiosity>.74||p.goal==='探索小镇'||p.goal==='拓荒建国')&&p.food>=4&&p.energy>.32&&day%4===p.id%4){
  const targets=[];
  for(let a=0;a<24;a++){
   const c=cellAt(Math.round(p.x+12*Math.sin(a*.262)),Math.round(p.y+12*Math.cos(a*.262)));
   if(c&&!c.seen&&!c.water)targets.push(c);
  }
  const dest=targets.sort((a,b)=>b.food+b.wood-a.food-a.wood)[0];
  if(dest)p.expedition={x:dest.x,y:dest.y,end:day+10};
 }
 const site=p.expedition;
 if(site&&p.food>=2&&p.energy>.2)choices.push({name:'勘探',score:8.2+p.curiosity,reason:`寻找新耕地与矿脉，前往 (${site.x}, ${site.y})`,perform:()=>{
  moveToward(p,site.x,site.y,t.knowledge.includes('sailing')?4:3);revealAround(p,5);
  p.last='勘察'+terrainNames[cellAt(p.x,p.y).terrain]+' · 更新测绘图';
  if(dist(p,site)<=5){p.skill+=.1;t.construction+=.6;delete p.expedition;}
 }});
}
const terrainNames={plain:'草原',forest:'林地',hill:'丘陵',mine:'矿脉',desert:'荒漠',wetland:'湿地'};

function waterways(){return economy.map==='delta'?[Math.floor(.26*W),W/2,Math.floor(.75*W)]:[W/2];}

// 拓荒队携带共用建材，途中仍有食物、健康、战争等个人约束。
let pickingSite=null;
function pioneerCrew(t){
 return (t.outpost?.crew||[]).map(id=>registry.get(id)).filter(p=>p?.alive&&p.tribeId===t.id);
}
function pickSite(id){
 const t=tribes.find(t=>t.id===id);if(!t)return;
 pickingSite=id;running=false;camera.follow=false;selectBuild('inspect');zoomMap(1);setLayer('survey');render();
}
function validOutpost(x,y){
 return tileFree('farm',x,y)&&tileFree('house',x+4,y+1)&&!activeTribes().some(t=>
  dist(t,{x,y})<7||[t.project,t.outpost].some(j=>j&&Math.abs(j.x-x)<6&&Math.abs(j.y-y)<4));
}
function sendPioneers(t,x,y){
 if(!polityCanExpand24(t))return '至少有十位存续居民的部落才可发起公家拓荒';
 if(t.outpost)return '聚落已派出拓荒队';
 if(buildPoints<22)return '需要 22 点建设力';
 if(!validOutpost(x,y))return '请选距聚落至少 7 格、可容纳农田和民居的 6 × 3 空地';
 const m=livingMembers(t);
 const crew=m.filter(p=>p.age>=30&&p.health>40&&!campaignAssignment(p)&&!p.transit10&&!lineageInTransit(p)&&!p.finance?.owner&&p.id!==t.leader)
  .sort((a,b)=>b.curiosity+b.food*.2+b.wood*.4-a.curiosity-a.food*.2-a.wood*.4).slice(0,3);
 if(crew.length<2)return '至少需要两名成年居民留出时间拓荒';
 const s=ensureStock(t);let need=4;
 if(s.wood+totalOf(m,p=>p.wood)<need)return '需要筹齐 4 份木料，请等待林业生产';
 const taken=Math.min(need,s.wood);s.wood-=taken;need-=taken;
 for(const p of m){
  const n=Math.min(need,p.wood);p.wood-=n;need-=n;
  if(need<=0)break;
 }
 buildPoints-=22;
 for(const p of crew){const n=Math.min(2,s.food);s.food-=n;p.food+=n;fiscalGrain161(t,'农庄拓荒队启程口粮',-n);if(finance(p).job)employmentEnd25(p,business(p.finance.job),'加入拓荒队');}
 t.outpost={x,y,start:day,crew:crew.map(p=>p.id),done:0};
 civilizationEvent('拓荒',`${t.name} 派 ${crew.map(p=>p.name).join('、')} 携 4 份木材向 (${x}, ${y}) 出发`);
 return '';
}
function pioneerAction(t,p,choices){
 const j=t.outpost;if(!j||!j.crew.includes(p.id))return false;
 if(p.food<1.7||p.health<30||p.energy<.14)return true;
 choices.push({name:'拓荒',score:14,reason:`为${t.name}建设新农庄，目标 (${j.x}, ${j.y})`,perform:()=>{
  if(dist(p,j)>3){moveToward(p,j.x,j.y,3);p.last='携带物资前往新址';revealAround(p,5);}
  else{p.scene={kind:'build',site:[j.x,j.y]};j.done=Math.min(6,j.done+1);p.last=(j.done<=3?'平整耕地':'搭建民居')+' · '+j.done+'/6 工日';}
 }});
 return true;
}
function settleOutpost(t){
 const j=t.outpost;if(!j)return;
 const crew=pioneerCrew(t);
 if(!crew.length||day-j.start>80||!tileFree('farm',j.x,j.y)||!tileFree('house',j.x+4,j.y+1)){
  ensureStock(t).wood+=4;t.construction+=j.paid12||0;buildPoints=Math.min(120,buildPoints+22);delete t.outpost;
  civilizationEvent('拓荒',t.name+' 拓荒中断，撤销营建计划，退回建材');return;
 }
 if(j.done<6||crew.some(p=>dist(p,j)>4))return;
 const farm=makeBuilding('farm',j.x,j.y),home=makeBuilding('house',j.x+4,j.y+1);
 if(!farm||!home)return;
 for(const p of crew){
  p.home=home.id;memory(p,'在新农庄安家');
 }
 for(let y=j.y;y<j.y+3;y++)for(let x=j.x;x<j.x+6;x++){
  const c=cellAt(x,y);const k=tileKey(x,y);
  if(!c.water&&(!c.building||c.building===farm.id||c.building===home.id)&&
     (claims[k]==null||claims[k]===t.id))claims[k]=t.id;
 }
 t.cleared=(t.cleared||0)+12;t.settlements=(t.settlements||0)+1;
 t.lastColony={...j,end:day};delete t.outpost;
 civilizationEvent('拓荒',`${t.name} 在 (${j.x}, ${j.y}) 建成农庄，新增 12 格农田与 8 个床位`);
}


const acts=[
 {id:'wage',name:'最低班薪',effect:'最低班薪提高到 2.20 币，企业按支付能力设岗',
  favors:p=>!finance(p).owner&&(!!p.finance.job||p.finance.search>0||p.kind>.55)},
 {id:'ration',name:'口粮保障',effect:'库粮优先补助缺粮者，每人每日最多 1.2 份',
  favors:p=>p.food<4||p.kind>.46||p.children.some(id=>registry.get(id)?.food<3)},
 {id:'pioneer',name:'开拓基金',effect:'每日本地公库最多投入 1 币购买木料，并积累建设力',
  favors:p=>p.ambition>.4||p.curiosity>.66||p.role===1}
];
function processBills(t,m){
 if(!polityCanGovern24(t,m))return;
 t.acts??={};
 const adults=m.filter(p=>p.age>=30);
 // 换届时由多数组阁党提案。与直接预算表决不同，法案按现行制度计票。
 if(t.lastElection===day&&t.election?.day===day&&!t.bill){
  const policy=['pioneer','wage','ration'][t.election.seats[0].platform];
  if(!t.acts[policy])t.bill={id:policy,start:day,enable:true};
 }
 if(t.bill&&day>t.bill.start&&adults.length){
  const act=acts.find(a=>a.id===t.bill.id);
  const all=totalOf(adults,p=>voteWeight(t,p));let yes=0,before=0;
  for(const p of adults){
   const natural=act.favors(p);
   if(natural===t.bill.enable)before+=voteWeight(t,p);
   const protectedVote=act.id==='wage'&&!!p.finance?.owner||act.id==='ration'&&p.hunger>0;
   const like=canvass(p,act.id,natural,protectedVote)===t.bill.enable;
   if(like)yes+=voteWeight(t,p);
   p.lawVote=`第 ${day} 天 · ${like?'赞成':'反对'}${t.bill.enable?'实施':'废止'}${act.name}`;
  }
  const pass=yes>all/2;
  logCivicVote(t,act.id,t.bill.enable,before,yes,all);
  if(pass)t.acts[act.id]=t.bill.enable;
  t.verdict=`第 ${day} 天 · ${t.bill.enable?'实施':'废止'}${act.name} ${pass?'通过':'未通过'}，赞成票权 ${yes}/${all}`;
  civilizationEvent('立法',t.name+' '+t.verdict.replace(/^第\s*\d+\s*天\s*·\s*/,''));
  delete t.bill;
 }
 const s=ensureStock(t);
 if(t.acts.pioneer&&s.money>=3&&s.wood<8){
  const supplier=m.filter(p=>p.wood>=1).sort((a,b)=>b.wood-a.wood)[0];
  if(supplier){supplier.wood--;s.wood++;recordCash(supplier,moveCash(s,supplier,1),'开拓基金采购');fiscalNote161(t,'开拓基金采购',-1);t.construction+=.7;t.services+=1;}
 }
}
function fileBill(id){
 const t=tribes.find(t=>t.id===+$('district').value);
 if(!polityCanGovern24(t)||t.bill)return;
 t.bill={id,start:day,enable:!t.acts?.[id]};renderCouncil();saveWorld(true);
}
function legislature(t){
 return box('法案表决',acts.map(a=>pair(a.name+' · '+(t.acts?.[a.id]?'已施行':'未施行'),
  `<button class="link" onclick="fileBill('${a.id}')" ${t.bill?'disabled':''}>${t.bill?.id===a.id?'审议中':t.acts?.[a.id]?'提议废止':'提交法案'}</button>`)+`<small>${a.effect}</small>`).join('')+
  `<p>${t.verdict||'次日按本地选举票权表决，过半通过。'}</p>`);
}

function milestones(t){
 return [
  ['安居',t.streak||0,30,'连续稳定且缺粮率不超过 10%'],
  ['博学',t.knowledge.length,20,'掌握 20 项技术'],
  ['开拓',t.cleared||0,60,'新增 60 格农田'],
  ['商都',t.turnover||0,800,'本地企业累计销售 800 币'],
  ['同盟',activeTribes().filter(q=>relationOf(t.id,q.id).state==='同盟').length,2,'同时维持两份盟约']
 ];
}
function achievements(){
 for(const t of activeTribes()){
  t.awards??={};
  for(const [label,value,goal] of milestones(t)){
   if(value>=goal&&!t.awards[label]){
    t.awards[label]=day;
    civilizationEvent('里程碑',t.name+' 达成「'+label+'」');
   }
  }

 }
}


/* Regional civilian academies: experiments and records, never remote unlocks. */
const academyBridge150=new Set(['metal','masonry','machinery']);
function academyProject150(t,p){
 const list=unlockedCandidates(t).filter(k=>academyCivil30.has(k.id));
 const frontier=civilFrontierPlan159(t,p);
 if(frontier&&(!list.length||day%3===p.id%3))return {frontier:true};
 const eligible=list.filter(k=>certified(t,k));
 const alloy=eligible.find(k=>k.id==='materials16');
 if(alloy)return {tech:alloy};
 const priority=k=>academyBridge150.has(k.id)||(k.id==='medicine'&&t.careDemand182?.days>=7);
 const critical=eligible.filter(priority);
 if(critical.length)return {tech:nextInvention(t,critical)};
 const pending=list.filter(priority);
 const candidate=pending.length?nextInvention(t,pending):null;
 const law=candidate&&missingLaw(t,candidate);
 if(law&&t.trials?.[law]?.at(-1)?.day!==day&&
    (fieldSite(t,p,law)||!eligible.length&&principles[law][4]==='wood'))return {law};
 if(eligible.length)return {tech:nextInvention(t,eligible)};
 if(list.some(k=>missingLaw(t,k)==='fluids')&&t.trials?.fluids?.at(-1)?.day!==day&&fieldSite(t,p,'fluids'))return {law:'fluids'};
 return frontier?{frontier:true}:null;
}
const academyExchangeTopic150=['metal','masonry'];
function academyExchangePeace150(t,u){
 const r=relationOf(t?.id,u?.id);
 return !!t&&!!u&&t!==u&&r.state!=='战争'&&r.state!=='敌对'&&(r.state==='同盟'||r.score>=58);
}
function academyOwnSite150(t,b){return !!b&&cellTribe(cellAt(b.x,b.y))?.id===t.id;}
function academyTripAdult150(p,t){
 return !!p?.alive&&p.tribeId===t.id&&p.age>=30&&!p.hunger&&p.food>=3&&p.energy>=.3&&
  !p.transit10&&!p.urbanMove&&!lineageInTransit(p)&&!campaignAssignment(p);
}
function academyTripMentor150(q,u,b,k){
 return academyTripAdult150(q,u)&&commuteOnSite(q,b)&&q.lore11?.[k]>=1&&q.academyVisitorDay150!==day;
}
function academyTripEvent150(t,p,r,status){
 const h=t.academyExchange150??={history:[],notes:{},returned:0};
 h.history.unshift({day,person:p.id,host:r.host,site:r.site,topic:r.topic,mentor:r.mentor??null,status});
 h.history=h.history.slice(0,24);
}
function academyReturnSite150(t,p){
 const home=buildings.find(b=>b.id===p.home&&academyOwnSite150(t,b));
 return buildings.filter(b=>b.type==='academy'&&academyOwnSite150(t,b)).sort((a,b)=>dist(p,a)-dist(p,b)).find(b=>retailRoute(p,b).length)??home;
}
function academyCloseTrip150(t,p,r,status){
 academyTripEvent150(t,p,r,status);delete p.academyVisit150;p.academyNextVisit150=day+36;
}
function academyRunVisit150(t,p){
 const r=p.academyVisit150;if(!r||r.home!==t.id||r.turn===day)return;
 r.turn=day;
 const u=tribes.find(o=>o.id===r.host),site=buildings.find(b=>b.id===r.site),ret=buildings.find(b=>b.id===r.returnSite&&academyOwnSite150(t,b))||academyReturnSite150(t,p);
 const canMeet=academyExchangePeace150(t,u)&&academyOwnSite150(u,site)&&u.knowledge.includes(r.topic);
 if(!r.phase&&(day>r.until||!canMeet||t.knowledge.includes(r.topic)))r.phase='cancelled';
 if(day>r.until+26){academyCloseTrip150(t,p,r,'未完成回程');return;}
 if(r.phase){
  if(!ret||!retailRoute(p,ret).length)return;
  if(!commuteOnSite(p,ret)){moveToward(p,ret.x,ret.y,3,'walk');p.last='携研究记录返乡';return;}
  if(r.phase==='learned'){
   t.academyExchange150.notes[r.topic]={day,host:r.host,mentor:r.mentor,person:p.id,site:r.site};
   t.academyExchange150.returned++;
   p.last='带回民用实验笔记，仍需本地复验';
   civilizationEvent('公开科学',p.name+' 回到 '+t.name+'，登记异地民用研究笔记。');
  }
  academyCloseTrip150(t,p,r,r.phase==='learned'?'回国登记，待本地应用':'访问取消，已回国');return;
 }
 if(!retailRoute(p,site).length){r.phase='cancelled';return;}
 if(!commuteOnSite(p,site)){moveToward(p,site.x,site.y,3,'walk');p.last='步行赴外地书院';return;}
 r.waiting=day;
 const q=livingMembers(u).find(q=>academyTripMentor150(q,u,site,r.topic));
 const s=ensureStock(t);
 // The visiting polity pays for a real seminar, without touching emergency reserves.
 if(!q||s.money<academyTreasuryFloor145(t)+.5){p.last='已到外地书院，等待导师或经费';return;}
 const paid=moveCash(s,q,.5);if(paid<.5-1e-8)return;
 recordCash(q,paid,'跨国民用研讨津贴');q.academyVisitorDay150=day;q.energy=Math.max(0,q.energy-.055);
 p.energy=Math.max(0,p.energy-.045);r.mentor=q.id;r.phase='learned';
 academyTripEvent150(t,p,r,'导师到场，完成研讨');p.last='与导师当面核对民用实验记录';
}
function academyExchangeChoices150(t,p,choices){
 if(academyTextbookChoices158(t,p,choices))return;
 const old=p.academyVisit150;
 if(old?.home===t.id&&day>old.until+26){academyCloseTrip150(t,p,old,'访问逾期，未完成报名或回程');return;}
 if(!academyTripAdult150(p,t))return;
 const meeting=academyExchangeTopic150.some(k=>p.lore11?.[k]>=1)&&people.find(v=>{
  const r=v.academyVisit150;
  return v.alive&&r?.host===t.id&&!r.phase&&r.until>=day&&r.waiting>=day-2&&p.lore11?.[r.topic]>=1;
 });
 if(meeting&&p.academyVisitorDay150!==day&&p.health>=40){
  const r=meeting.academyVisit150,home=tribes.find(o=>o.id===r.home),site=buildings.find(b=>b.id===r.site);
  if(academyExchangePeace150(t,home)&&academyOwnSite150(t,site)&&commuteOnSite(meeting,site)&&
     !commuteOnSite(p,site)&&dist(p,site)<=6&&retailRoute(p,site).length){
   choices.push({name:'赴书院接待访学者',score:14.5,reason:'附近的外地研究员已在书院等候',perform:()=>{
    moveToward(p,site.x,site.y,3,'walk');p.last='赴书院接待访学者';
   }});
  }
 }
 if(p.academyVisit150?.home===t.id){
  if(p.academyVisit150.turn!==day)choices.push({name:'书院借学行程',score:16.5,reason:'当面向外国导师学习并步行返乡',perform:()=>academyRunVisit150(t,p)});
  return;
 }
 if(p.academyVisit150)delete p.academyVisit150;
 if(publicDutyOf156(p)||p.academyNextVisit150>day||p.food<4.5||p.energy<.42||(day+p.id)%7||
   !(p.role===5||p.curiosity>=.66||educationOf(p)>=1.5&&residentTalent19(p)==='科研'))return;
 const job=careerCommitment143(p);if(job&&job!=='academy')return;
 const k=academyExchangeTopic150.find(id=>!t.knowledge.includes(id)&&!t.academyExchange150?.notes?.[id]&&
   technology.find(k=>k.id===id)?.requires.every(dep=>t.knowledge.includes(dep)));
 if(!k||livingMembers(t).some(q=>q.academyVisit150?.home===t.id))return;
 const s=ensureStock(t),grain=1.2;
 if(p.food>7.8||s.food<academyReserve28(t)+grain||s.money<academyTreasuryFloor145(t)+.5)return;
 const back=academyReturnSite150(t,p);if(!back||!retailRoute(p,back).length)return;
 const host=buildings.filter(b=>b.type==='academy'&&dist(p,b)<=18).map(site=>({site,u:cellTribe(cellAt(site.x,site.y))}))
  .filter(({site,u})=>academyExchangePeace150(t,u)&&u.knowledge.includes(k)&&livingMembers(u).some(q=>q.alive&&q.lore11?.[k]>=1))
  .sort((a,b)=>dist(p,a.site)-dist(p,b.site)||a.site.id-b.site.id)
  .find(({site})=>{const route=retailRoute(p,site);return route.length>0&&route.length<=24;});
 if(!host)return;
 choices.push({name:'申请外地书院借学',score:15.6,reason:'公仓有余粮、国库有预算，且有可达的友好书院与导师',perform:()=>{
  if(!academyTripAdult150(p,t)||!academyExchangePeace150(t,host.u)||livingMembers(t).some(q=>q.academyVisit150?.home===t.id)||
    s.food<academyReserve28(t)+grain||s.money<academyTreasuryFloor145(t)+.5||p.food>7.8)return;
  const path=retailRoute(p,host.site);if(!path.length||path.length>24)return;
  s.food-=grain;p.food+=grain;
  fiscalGrain161(t,'外地书院借学启程口粮',-grain);
  const r=p.academyVisit150={home:t.id,host:host.u.id,site:host.site.id,returnSite:back.id,topic:k,until:day+26};
  academyTripEvent150(t,p,r,'公仓拨口粮，启程');academyRunVisit150(t,p);
 }});
}
function academyExchangeFactor150(t,k){
 const doc=t.textbook158?.docs?.[k.id]; if(doc?.studied!=null&&certified(t,k))return 1.10; return academyExchangeTopic150.includes(k.id)&&t.academyExchange150?.notes?.[k.id]?1.2:1;
}

// Civilian course documents circulate separately from technical certification.
const academyTexts158={irrigation:'fluids',education:'light',accounting:'balance'};
function academyTextSource158(t,k){
 const law=Object.hasOwn(academyTexts158,k)?academyTexts158[k]:null;
 const tech=technology.find(x=>x.id===k),src=t?.trials?.[law];
 if(!law||!tech||!t?.knowledge.includes(k)||!certified(t,tech)||!Array.isArray(src))return null;
 const row=src.filter(r=>Number.isFinite(r.day)&&Number.isFinite(r.id)&&Number.isFinite(r.value)&&Number.isFinite(r.x)&&Number.isFinite(r.y)).at(-1);
 return row?{town:t.id,topic:k,law,observer:row.id,measured:row.day,position:[row.x,row.y]}:null;
}
function academyTextbookSummary158(t){
 const b=t?.textbook158;
 return {arrivals:b?.arrivals||0,studied:b?.studied||0,paid:b?.paid||0,docs:Object.values(b?.docs||{}).map(r=>({...r,source:{...r.source,position:r.source.position.slice()}}))};
}
function academyTextbookVisit158(p,t){
 const r=p.textbookTrip158;if(!r||r.home!==t.id||r.turn===day)return false;r.turn=day;
 const u=tribes.find(x=>x.id===r.host),dest=buildings.find(b=>b.id===(r.source?r.homeSite:r.hostSite)),fee=.7;
 if(day>r.until||!u||!dest||dest.type!=='academy'||!academyOwnSite150(r.source?t:u,dest)||!academyExchangePeace150(t,u)||
    !commuteOnSite(p,dest)&&!retailRoute(p,dest).length){
  if(r.source)stranded12('民用课本',1,p.x+','+p.y,t.id,'课程实物未送达，保留在现场待领');
  delete p.textbookTrip158;p.textbookNext158=day+20;return false;
 }
 if(!commuteOnSite(p,dest)){moveToward(p,dest.x,dest.y,3,'walk');p.last=r.source?'携民用课本回国':'前往友好书院采购课本';return false;}
 if(!r.source){
  const source=academyTextSource158(u,r.topic),payer=ensureStock(t),cash=ensureStock(u);
  const q=livingMembers(u).find(q=>academyTripMentor150(q,u,dest,r.topic));
  if(!source||!q||payer.money<academyTreasuryFloor145(t)+fee||cash.wood<.25||cash===payer)return false;
  const paid=moveCash(payer,cash,fee);cash.wood-=.25;q.energy=Math.max(0,q.energy-.04);q.academyVisitorDay150=day;
  r.source=source;r.mentor=q.id;r.paid=paid;
  p.last='已购实体课本，未送达前不能使用';
  return true;
 }
 const b=t.textbook158??={docs:{},arrivals:0,studied:0,paid:0};
 if(!b.docs[r.topic]){
  b.docs[r.topic]={source:r.source,mentor:r.mentor,received:day,receiver:p.id,site:dest.id,paid:r.paid,studied:null};
  b.arrivals++;b.paid+=r.paid;
  civilizationEvent('民用课本',p.name+' 将外地实测课本交至 '+t.name+' 的书院，仍需本地复验与学习。');
 }
 delete p.textbookTrip158;p.textbookNext158=day+28;return true;
}
function academyTextbookStudy158(p,t,row){
 const k=technology.find(x=>x.id===row.source.topic),site=buildings.find(b=>b.id===row.site&&b.type==='academy');
 if(!k||!academyTripAdult150(p,t)||!academyOwnSite150(t,site)||!commuteOnSite(p,site)||row.studied!=null||row.received>=day||
   !academyRoster30(t.academyOffice).some(x=>x.person===p.id&&x.site===site.id&&x.until>=day)||
   !certified(t,k)||!t.trials?.[row.source.law]?.some(x=>Number.isFinite(x.value))||p.food<3.25||
   p.textbookStudyDay158===day)return false;
 // Paid in local labor and a fraction of the learner's actual food, not in invention points.
 p.food-=.25;flow11('study12',.25);p.energy=Math.max(0,p.energy-.10);
 p.textbookStudyDay158=day;row.studied=day;row.student=p.id;t.textbook158.studied++;
 p.last='以本地实验核对外地课本，完成实体书院学习';
 return true;
}
function academyTextbookChoices158(t,p,choices){
 if(p.textbookTrip158?.until<day){if(p.textbookTrip158.source)stranded12('民用课本',1,p.x+','+p.y,t.id,'民用课本回程超时，在实际地点保管');delete p.textbookTrip158;p.textbookNext158=day+20;}
 if(!academyTripAdult150(p,t)||p.academyVisit150)return false;
 if(p.textbookTrip158){
  choices.push({name:'民用课本行程',score:16.1,reason:'到达实体书院，当面付费并实际送回课本',perform:()=>academyTextbookVisit158(p,t)});return true;
 }
 const study=Object.values(t.textbook158?.docs||{}).find(x=>x.studied==null&&x.received<day&&t.trials?.[x.source.law]?.length&&
   certified(t,technology.find(k=>k.id===x.source.topic))&&academyRoster30(t.academyOffice).some(r=>r.person===p.id&&r.site===x.site&&r.until>=day));
 if(study){
  const site=buildings.find(b=>b.id===study.site);
  if(site&&(commuteOnSite(p,site)||retailRoute(p,site).length)){
   choices.push({name:'本地研读民用课本',score:14.9,reason:'须经本地实测与到场学习，不能凭进口书解锁',perform:()=>{if(!commuteOnSite(p,site)){moveToward(p,site.x,site.y,3,'walk');return;}academyTextbookStudy158(p,t,study);}});
   return true;
  }
 }
 if(publicDutyOf156(p)||p.textbookNext158>day||p.food<5||p.energy<.42||(day+p.id)%8||
 !(p.role===5||p.curiosity>=.66||academyCredentialReady145(p))||livingMembers(t).some(q=>q.textbookTrip158||q.academyVisit150?.home===t.id))return false;
 const job=careerCommitment143(p),s=ensureStock(t);
 if(job&&job!=='academy'||s.money<academyTreasuryFloor145(t)+.7||s.food<academyReserve28(t)+1.2)return false;
 const home=academyReturnSite150(t,p);if(home?.type!=='academy')return false;
 for(const k of Object.keys(academyTexts158)){
  if(t.knowledge.includes(k)||t.textbook158?.docs?.[k]||!technology.find(x=>x.id===k)?.requires.every(x=>t.knowledge.includes(x)))continue;
  const row=buildings.filter(b=>b.type==='academy'&&dist(p,b)<=12).map(b=>({b,u:cellTribe(cellAt(b.x,b.y))}))
   .filter(({u,b})=>u&&academyExchangePeace150(t,u)&&academyTextSource158(u,k)&&ensureStock(u).wood>=.25&&
    livingMembers(u).some(q=>q.lore11?.[k]>=1&&q.alive)&&retailRoute(p,b).length>0&&retailRoute(p,b).length<=17&&retailRoute(b,home).length>0)
   .sort((a,b)=>dist(p,a.b)-dist(p,b.b)||a.b.id-b.b.id)[0];
  if(!row)continue;
  choices.push({name:'申请购买民用课本',score:14.6,reason:'仅真实民用档案；领少量口粮，实际步行两程',perform:()=>{
   if(!academyTripAdult150(p,t)||p.textbookTrip158||p.academyVisit150||s.food<academyReserve28(t)+1.2||s.money<academyTreasuryFloor145(t)+.7||
     !academyExchangePeace150(t,row.u)||!academyTextSource158(row.u,k)||livingMembers(t).some(q=>q.textbookTrip158))return;
   s.food-=1.2;p.food+=1.2;
   fiscalGrain161(t,'民用课本采购行程口粮',-1.2);
   p.textbookTrip158={home:t.id,host:row.u.id,homeSite:home.id,hostSite:row.b.id,topic:k,until:day+28};
   academyTextbookVisit158(p,t);
  }});return true;
 }
 return false;
}

// Civilian era credential: abstract civic research only; no shared technology
// IDs, capabilities, facilities, or military branch unlocks are written.
const CIVIL_ATOMIC_THRESHOLD159=260;
function civilScienceStatus159(t){
 const a=t?.civilAtomic159,stock=t?.stock||{},n=t?livingMembers(t).length:0;
 const missing=['machinery','education','university'].filter(k=>!t?.knowledge?.includes(k));
 const labs=t?buildings.filter(b=>b.type==='academy'&&academyOwnSite150(t,b)):[];
 const evidence=['quantum','decay'].filter(k=>!t?.laws?.[k]||!t?.trials?.[k]?.some(r=>Number.isFinite(r.day)&&Number.isFinite(r.value)));
 const assigned=academyRoster30(t?.academyOffice).filter(r=>r.until>=day&&labs.some(b=>b.id===r.site)&&civilScientistEligible159(registry.get(r.person),t));
 const ready=n>=20&&labs.length>0&&!missing.length&&!evidence.length;
 const reason=a?.earned!=null?'民用原子时代已通过':missing.length?'缺少既有民用前置：'+missing.join('、'):
  evidence.length?'尚无本地已验证观测':!labs.length?'没有可用的本地书院':n<20?'人口未达20':
  !assigned.length?'尚无合格的本地排班':!civilResearchFunding161(t,.5)?'真实公库不能覆盖一班':
  (stock.wood||0)<.08?'缺书院记录用料':'等待实际到岗并完成抽象研究';
 return {done:a?.earned!=null,earned:a?.earned??null,progress:a?.points||0,target:CIVIL_ATOMIC_THRESHOLD159,
  shifts:a?.shifts||0,materials:a?.wood||0,sponsor:t?.civilSponsor161?{...t.civilSponsor161}:null,last:a?.last??null,ready,assigned:assigned.map(r=>r.person),reason};
}
function civilScientistEligible159(p,t){
 return !!p?.alive&&p.tribeId===t?.id&&p.age>=30&&(p.role===5||academyCredentialReady145(p)||(p.science||0)>=3);
}
function civilFrontierPlan159(t,p){
 if(!civilScientistEligible159(p,t)||t.civilAtomic159?.earned!=null||
   !['machinery','education','university'].every(k=>t.knowledge.includes(k))||
   !['quantum','decay'].every(k=>t.laws?.[k]&&t.trials?.[k]?.some(r=>Number.isFinite(r.day)&&Number.isFinite(r.value)))||
   livingMembers(t).length<20||!buildings.some(b=>b.type==='academy'&&academyOwnSite150(t,b)))return false;
 const s=ensureStock(t);
 const post=academyRoster30(t.academyOffice).find(r=>r.person===p.id&&r.until>=day);
 return s.wood>=.08&&!!civilResearchFunding161(t,post?.wage145||.5,post?.site);
}
function civilFrontierStudy159(t,p,r,site){
 const s=ensureStock(t);
 if(!civilFrontierPlan159(t,p)||!r||r.last===day||r.until<day||site?.type!=='academy'||
    !academyOwnSite150(t,site)||!commuteOnSite(p,site)||p.food<2.5||p.hunger||p.energy<.26||
    !civilResearchFunding161(t,r.wage145||.5,site.id))return 0;
 const a=t.civilAtomic159??={points:0,shifts:0,wood:0,earned:null,last:null};
 const usesPublic=s.food>=academyReserve28(t)+.6&&p.food<=8.4;
 if(!usesPublic&&p.food<4.5)return 0;
 if(usesPublic){s.food-=.6;p.food+=.6;fiscalGrain161(t,'民用前沿研究现场口粮',-.6);}
 else{p.food-=.25;flow11('study12',.25);}
 s.wood-=.08;flow11('civilScienceWood159',.08);
 const delta=Math.min(CIVIL_ATOMIC_THRESHOLD159-a.points,Math.max(.5,Math.min(2.5,1.1+(p.skill||0)*.035)));
 a.points+=delta;a.shifts++;a.wood+=.08;a.last={day,person:p.id,site:site.id,delta};
 p.science=(p.science||0)+delta;p.last='到岗完成民用前沿研究记录';
 if(a.points>=CIVIL_ATOMIC_THRESHOLD159){
  a.earned=day;
  civilizationEvent('民用科研',t.name+' 的实际书院班次完成民用原子时代里程碑；该认证不改变武器、设施或军事科技。');
 }
 return delta;
}

function civilResearchFunding161(t,wage=.5,site=null){
 const domestic=ensureStock(t);
 if(domestic.money>=academyTreasuryFloor145(t)+wage)return {account:domestic,town:t.id,pledge:null};
 const company=researchFirm15(t,wage);
 if(company)return company;
 const g=t.civilSponsor161,u=g&&tribes.find(o=>o.id===g.host);
 if(!u||site!=null&&g.site!==site||g.left<1||g.until<day||wage>g.perShift||!academyExchangePeace150(t,u))return null;
 const a=ensureStock(u);
 return a.money>=academyTreasuryFloor145(u)+wage+6?{account:a,town:u.id,pledge:g}:null;
}
function civilSponsorQualified161(p,t){
 return academyTripAdult150(p,t)&&(t.leader===p.id||t.officers?.some(o=>o.id===p.id&&o.funded)||
  academyRoster30(t.academyOffice).some(r=>r.person===p.id&&r.until>=day));
}
function civilSponsorSign161(p,host,guest,site){
 if(!host||!guest||!civilSponsorQualified161(p,host)||!academyExchangePeace150(guest,host)||
    !academyOwnSite150(guest,site)||site?.type!=='academy'||!commuteOnSite(p,site)||p.wood<.32||
    p.civilSponsorDay161===day||(guest.civilSponsor161?.until??-99)>=day)return false;
 const w=civilScienceStatus159(guest),s=ensureStock(host),g=ensureStock(guest),perShift=Math.max(.75,...academyRoster30(guest.academyOffice).filter(r=>w.assigned.includes(r.person)).map(r=>r.wage145||.5));
 if(!w.ready||w.done||!w.assigned.length||g.money>=academyTreasuryFloor145(guest)+.5||
    s.money<academyTreasuryFloor145(host)+6+4*perShift)return false;
 // The diplomat physically hands over existing record materials at the
 // recipient academy. Cash is paid directly only for a completed shift.
 p.wood-=.32;g.wood+=.32;p.civilSponsorDay161=day;p.energy=Math.max(0,p.energy-.06);
 guest.civilSponsor161={host:host.id,signer:p.id,site:site.id,day,until:day+24,left:4,perShift,paid:0,wood:.32};
 p.last='在友好书院签署有限的民用科研合作，并交接记录用料';
 civilizationEvent('民用科研合作',host.name+' 在 '+guest.name+' 的书院交付用料，按实付班薪赞助最多四班，仅民用研究。');
 return true;
}
function civilSponsorChoices161(p,t,choices){
 if((day+p.id)%4||!civilSponsorQualified161(p,t)||p.wood<.32||p.food<4||p.energy<.38||
   ensureStock(t).money<academyTreasuryFloor145(t)+9)return;
 const rows=buildings.filter(b=>b.type==='academy'&&dist(p,b)<=10)
  .map(site=>({site,guest:cellTribe(cellAt(site.x,site.y))})).filter(({site,guest})=>
   guest&&academyExchangePeace150(guest,t)&&(guest.civilSponsor161?.until??-99)<day&&
   ensureStock(guest).money<academyTreasuryFloor145(guest)+.5&&civilScienceStatus159(guest).ready&&
   !civilScienceStatus159(guest).done&&civilScienceStatus159(guest).assigned.length>0&&retailRoute(p,site).length)
  .sort((a,b)=>dist(p,a.site)-dist(p,b.site)||a.site.id-b.site.id);
 const j=rows[0];if(!j)return;
 choices.push({name:'访问友好书院谈合作',score:12.5,reason:'到场交接真实用料；保留本国公共储备，研究实际完成才付薪',perform:()=>{
  if(!commuteOnSite(p,j.site)){moveToward(p,j.site.x,j.site.y,3,'walk');return;}
  civilSponsorSign161(p,t,j.guest,j.site);
 }});
}
