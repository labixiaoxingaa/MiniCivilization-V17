'use strict';
// 结社的依据取自家庭和个人经历。组织不绑定政党，成员可同时归属两个社团。
const associationKinds={
 workers:{name:'劳工会',color:'#71c7ef',goal:'争取稳定班薪，筹集停工津贴',issue:'wage',side:1,min:3},
 business:{name:'工商会',color:'#e9b675',goal:'维持企业周转，反对统一抬高班薪',issue:'wage',side:-1,min:2},
 tenant:{name:'佃户会',color:'#a3d98e',goal:'限制地租，保护收成与居住权',issue:'rent',side:1,min:3},
 estate:{name:'田主会',color:'#ce9ee3',goal:'保留议租权，维护田契收入',issue:'rent',side:-1,min:2},
 farm:{name:'农户水利会',color:'#6fdac5',goal:'共筹灌渠，减少农田旱损',issue:'canal',side:1,min:3},
 relief:{name:'街坊互助会',color:'#f18f80',goal:'救济失业与缺粮住户，推动口粮保障',issue:'ration',side:1,min:3},
 craft:{name:'匠人行会',color:'#bec4fc',goal:'支持开拓基金，扩大本地建造需求',issue:'pioneer',side:1,min:3}
};
const associationIssues={wage:'最低班薪',rent:'地租上限',ration:'口粮保障',pioneer:'开拓基金',canal:'合资修渠'};
function civicState(){
 return economy.associations??={serial:0,groups:[],news:[],rolls:[],talks:[],settled:0,stoppages:0,closed:0,changed:0,spent:0,aid:0,dues:0,returned:0};
}
function civicLog(g,type,msg,important=false){
 const s=civicState(),t=tribes.find(t=>t.id===g.town);
 s.news.unshift({day,type,group:g.id,town:g.town,name:g.name,msg});
 if(s.news.length>200)s.news.length=200;
 if(important)lifeEvent(type,(t?t.name+' · ':'')+g.name+' · '+msg);
}
function societyMembers(g){
 return g.ids.map(id=>registry.get(id)).filter(p=>p?.alive&&p.tribeId===g.town);
}
function societyGroups(p){
 return (economy.associations?.groups||[]).filter(g=>g.town===p.tribeId&&g.ids.includes(p.id));
}
function socialBond(a,b){
 if(a.id===b.id)return '';
 if(a.home&&a.home===b.home)return '同院';
 if(a.finance?.job&&a.finance.job===b.finance?.job)return '同事';
 if(a.partner===b.id||a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(x=>b.parents.includes(x)))return '亲属';
 if((a.relations[b.id]??0)>.62||(b.relations[a.id]??0)>.62)return '熟人';
 if((a.contacts[b.id]||0)+(b.contacts[a.id]||0)>=3)return '往来';
 if(a.home&&b.home&&a.home!==b.home&&dist(a,b)<=4&&a.lastActDay===day&&b.lastActDay===day&&a.activity===b.activity&&a.activity!=='休息')return '同地劳作';
 if(a.role===2&&b.role===2&&a.skill>=1&&b.skill>=1&&dist(a,b)<=6)return '同行切磋';
 if(a.finance?.owner&&b.finance?.owner&&business(a.finance.owner)?.tribe===business(b.finance.owner)?.tribe)return '同市经营';
 return '';
}
function associationMotive(p,land){
 const f=p.finance||{},h=lifeBook().houses[p.home],out=[];
 const household=land.get(p.id)||0;
 const enterprise=business(f.owner),job=business(f.job);
 const stress=Math.min(1,(p.hardship||0)/6)+(p.loan?.late?.5:0);
 if(enterprise)out.push(['business',1.32+p.ambition*.4+(enterprise.loan?.3:0),'经营'+enterprise.name]);
 if(household)out.push(['estate',1.35+.13*household+p.ambition*.4,'持有 '+household+' 处外租田']);
 if(h&&registry.get(h.owner)?.home!==p.home&&registry.get(h.owner)?.alive){
  out.push(['tenant',1.22+stress*.3+(p.role===0?.18:0)+(h.land?.form==='fixed'?.2:0),p.home+' 号院向外居田主交租']);
 }
 if(!enterprise&&(job||p.lastEmployeeDay>=day-10)){
  const burden=job?quote(tribeOf(p),'food')/Math.max(.1,job.wage):1;
  out.push(['workers',.86+.58*burden+stress*.3+(p.unpaidRuns||0)*.07,job?job.name+' 的雇员':'近期失去岗位']);
 }
 if(h&&(h.owner===p.id||h.land?.workers?.[p.id]||p.role===0&&h.crop)){
  out.push(['farm',.85+(h.owner===p.id?.34:0)+(h.stress>2?.4:0)+p.kind*.23,'家田耕作或持有自耕田']);
 }
 if(p.hardship>0||f.search>=4||p.kind>.73&&p.trust>.42)
  out.push(['relief',.66+p.kind*.63+stress*.48+(f.search>=4?.27:0),p.hardship?'近期有缺餐经历':f.search>=4?'长期求职':'愿意照顾邻里']);
 if(!enterprise&&(p.role===2||job?.sector==='tools'||job?.sector==='wood'||p.rebuild))
  out.push(['craft',1+p.curiosity*.36+Math.min(.35,p.skill*.04)+(job?.sector==='tools'?.15:0),'从事木工、器械或建造']);
 return out;
}
function electSteward(g,peopleHere){
 if(!peopleHere.length)return;
 const running=peopleHere.slice().sort((a,b)=>b.outgoing+b.trust+b.ambition-a.outgoing-a.trust-a.ambition||a.id-b.id).slice(0,4);
 const votes=new Map(running.map(p=>[p,0]));
 for(const p of peopleHere){
  const score=q=>q.trust*.48+q.outgoing*.31+(p.relations[q.id]??.5)*.72+(socialBond(p,q)?.1:0)+(q.id===g.leader?(g.confidence-.5)*.6:0);
  const winner=running.reduce((x,y)=>score(x)>=score(y)?x:y);
  votes.set(winner,votes.get(winner)+1);
 }
 const [winner,count]=[...votes.entries()].sort((a,b)=>b[1]-a[1])[0];
 if(g.leader!==winner.id){
  g.leader=winner.id;memory(winner,'当选'+g.name+'代表');
  civicLog(g,'改选',`${winner.name} 获 ${count}/${peopleHere.length} 票，当选代表。`);
 }
 g.ballot={day,count,total:peopleHere.length};g.electDay=day+24;
 endorsementBallot(g,peopleHere);
}
function admitMember(g,p,why,via){
 g.ids.push(p.id);
 g.roster[p.id]={since:day,why,via};
 memory(p,'加入'+g.name+' · '+why);
}
function foundAssociation(t,kind,founders){
 const s=civicState(),meta=associationKinds[kind],first=founders[0].p;
 const g={id:++s.serial,town:t.id,kind,name:first.name.split(' ')[0]+meta.name,started:day,ids:[],roster:{},
  confidence:.56,money:0,dues:0,expenses:0,won:0,lost:0,agendaDay:day+7,round:0};
 s.groups.push(g);
 for(const {p,why,via} of founders)admitMember(g,p,why,via);
 civicLog(g,'结社',`${first.name} 等 ${g.ids.length} 人发起结社，${meta.goal}。`,true);
 electSteward(g,societyMembers(g));
 return g;
}
function dissolveAssociation(g){
 const s=civicState(),m=societyMembers(g);
 const beneficiaries=m.length?m:g.ids.map(id=>registry.get(id)).filter(p=>p?.alive);
 const recipients=beneficiaries.length?beneficiaries:people.filter(p=>p.tribeId===g.town).slice(0,1);
 if(!recipients.length&&people.length)recipients.push(people[0]);
 const amount=g.money;
 for(let i=0;i<recipients.length;i++){
  const p=recipients[i],paid=moveCash(g,p,g.money/(recipients.length-i));
  recordCash(p,paid,g.name+' 清算');s.returned+=paid;
 }
 if(g.money>0){s.unclaimed=(s.unclaimed||0)+g.money;g.money=0;}
 civicLog(g,'解散',`成员不足，结清会款 ${moneyText(amount)} 币。`,true);
 s.groups=s.groups.filter(a=>a!==g);s.closed++;
}
function associationReview(){
 const s=civicState(),leased=new Map(),roles=new Map(),slots=new Map(),preferred=new Map();
 for(const h of Object.values(lifeBook().houses)){
  const q=registry.get(h.owner);
  if(q?.alive&&q.home!==h.id)leased.set(q.id,(leased.get(q.id)||0)+1);
 }
 const towns=new Map();
 for(const p of people){
  if(!p.tribeId||p.age<30)continue;
  if(!towns.has(p.tribeId))towns.set(p.tribeId,[]);
  towns.get(p.tribeId).push(p);
  const current=societyGroups(p);
  const rank=associationMotive(p,leased);
  for(const row of rank){
   const g=current.find(g=>g.kind===row[0]);
   if(g)row[1]+=.05+g.confidence*.16;
   if(row[0]==='estate'||row[0]==='tenant')row[1]+=.18;
  }
  rank.sort((a,b)=>b[1]-a[1]);
  roles.set(p.id,rank);preferred.set(p.id,rank.slice(0,2).map(row=>row[0]));
 }
 for(const g of [...s.groups]){
  const kept=[];
  for(const id of g.ids){
   const p=registry.get(id),r=g.roster[id];
   const role=roles.get(id)?.find(a=>a[0]===g.kind);
   if(role){r.why=role[2];r.last=day;}
   const shifting=role&&!preferred.get(id).includes(g.kind)&&day-r.since>=12;
   const disenchanted=g.confidence<.26&&p?.trust<.5&&p?.kind<.52;
   if(!p?.alive||p.tribeId!==g.town||shifting||disenchanted||!role&&day-(r.last??r.since)>=8){
    if(p?.alive&&disenchanted){p.quitClub??={};p.quitClub[g.id]=day+24;}
    if(p?.alive)memory(p,'退出'+g.name+' · '+(disenchanted?'对代表失去信心':'迁居或利益改变'));
    delete g.roster[id];continue;
   }
   kept.push(id);slots.set(id,(slots.get(id)||0)+1);
  }
  if(kept.length)g.ids=kept;
  if(!kept.length||kept.length<2&&day-(g.smallSince??day)>=8){dissolveAssociation(g);continue;}
  g.smallSince=kept.length<2?g.smallSince??day:null;
  if(!kept.includes(g.leader)||day>=g.electDay)electSteward(g,societyMembers(g));
 }
 for(const t of activeTribes()){
  const adults=towns.get(t.id)||[],buckets=new Map();
  for(const p of adults){
   if((slots.get(p.id)||0)>=2)continue;
   const sorted=roles.get(p.id).sort((a,b)=>b[1]-a[1]);
   for(const [kind,need,why] of sorted.slice(0,2)){
    const inclination=need+p.outgoing*.32+p.trust*.25-(p.money<1?.13:0);
    if(inclination<1.48+.16*(1-p.trust)||s.groups.some(g=>g.kind===kind&&g.town===t.id&&g.roster[p.id]))continue;
    if(!buckets.has(kind))buckets.set(kind,[]);
    buckets.get(kind).push({p,why,score:inclination});
   }
  }
  const free=o=>(slots.get(o.p.id)||0)<2;
  function use(o){slots.set(o.p.id,(slots.get(o.p.id)||0)+1);}
  for(const [kind,pool] of buckets){
   const candidates=pool.filter(free).sort((a,b)=>b.score-a.score||a.p.id-b.p.id);
   const local=s.groups.filter(g=>g.kind===kind&&g.town===t.id);
   for(const o of candidates){
    for(const g of local){
     const sponsor=societyMembers(g).find(q=>socialBond(o.p,q));
     if(!sponsor||g.confidence<.3||o.p.quitClub?.[g.id]>day)continue;
     admitMember(g,o.p,o.why,sponsor.name+' · '+socialBond(o.p,sponsor));use(o);break;
    }
   }
   // 只能由彼此有联系的居民发起。互不相识的几批人可成立同业的不同社团。
   const unassigned=new Set(candidates.filter(o=>free(o)&&!local.some(g=>g.roster[o.p.id])));
   while(unassigned.size>=associationKinds[kind].min){
    const seed=unassigned.values().next().value;
    unassigned.delete(seed);if(seed.p.outgoing+seed.p.trust<.62)continue;
    seed.via='发起人';const group=[seed];
    for(let i=0;i<group.length;i++)for(const o of unassigned){
     const why=socialBond(group[i].p,o.p);if(!why)continue;
     o.via=group[i].p.name+' · '+why;group.push(o);unassigned.delete(o);
    }
    if(group.length<associationKinds[kind].min)continue;
    group.forEach(use);foundAssociation(t,kind,group);
   }
  }
 }
}

function associationPay(g,to,amount,reason){
 const paid=moveCash(g,to,amount);
 if(!paid)return 0;
 const s=civicState();g.expenses+=paid;s.spent+=paid;
 if(to.finance){recordCash(to,paid,g.name+' · '+reason);s.aid+=paid;}
 return paid;
}
function associationOutcome(g,ok){
 if(!g)return;
 g[ok?'won':'lost']++;g.confidence=clamp(g.confidence+(ok?.085:-.07),.16,.93);
}
function associationDues(g,m){
 const s=civicState();
 if((day-g.started)%8===0){
  for(const p of m){
   if(p.money<3||p.hunger)continue;
   const paid=moveCash(p,g,Math.min(.45,(p.money-2)*.025));
   g.dues+=paid;s.dues+=paid;recordCash(p,-paid,g.name+' 会费');
  }
 }
 if(g.kind==='relief'&&g.money>=.5){
  const q=m.filter(p=>p.hunger||p.money<2&&p.food<3).sort((a,b)=>b.hunger-a.hunger||a.food-b.food)[0];
  if(q){
   const n=associationPay(g,q,Math.min(g.money,1.5),'困难补助');
   civicLog(g,'互助',`${q.name} 领取 ${moneyText(n)} 币困难补助。`);
   q.trust=clamp(q.trust+.016,0,1);
  }
 }
 if(g.kind==='business'&&g.money>=2){
  const firm=m.map(p=>business(p.finance?.owner)).find(f=>f&&f.money<f.wage&&f.salesAvg>0);
  if(firm){
   const n=associationPay(g,firm,Math.min(firm.wage,3),'周转');
   civicLog(g,'周转',`为 ${firm.name} 赠付 ${moneyText(n)} 币周转金，帮助维持岗位。`);
  }
 }
}
function endorsementBallot(g,m){
 const counts=parties.map(()=>0);
 for(const p of m)counts[support(p)]++;
 const elected=counts.findIndex(n=>n*2>m.length);
 const old=g.endorsement;
 g.endorsement={day,counts,elected};
 if(!old||old.elected!==elected)civicLog(g,'背书',`会员票数 ${counts.join(' / ')}，${elected<0?'未过半，本届不背书':'决定支持'+parties[elected].name}。`);
}
function civicPlatform(g){return g.endorsement?.elected??-1;}
function endorsedParty(g){return parties[civicPlatform(g)]?.name||'暂无背书';}
function canvass(p,issue,yes,protectedVote=false){
 if(protectedVote)return yes;
 const t=tribeOf(p);if(!t)return yes;
 let pressure=0;
 for(const g of economy.associations?.groups||[]){
  const k=associationKinds[g.kind];
  if(g.town!==t.id||k.issue!==issue||g.ids.length<2)continue;
  const rep=registry.get(g.leader);if(!rep?.alive||rep.tribeId!==t.id)continue;
  const allied=civicPartner(g);
  const affinity=g.roster[p.id]?.why?1:allied?.roster[p.id]?.why?.82:(p.relations[rep.id]||0)>.6?.63:p.home&&p.home===rep.home?.45:0;
  pressure+=k.side*affinity*(g.confidence+(g.heardUntil>=day?.36:0)+(allied?.12:0));
 }
 const threshold=.42+p.ambition*.32+(1-p.trust)*.2;
 return Math.abs(pressure)>threshold?pressure>0:yes;
}
function partyEndorsement(p,seat){
 let strength=0;
 for(const g of societyGroups(p)){
  if(g.ids.length<2||civicPlatform(g)!==seat.platform)continue;
  const affinity=p.relations[g.leader]??.5;
  strength+=(.76*g.confidence+(g.heardUntil>=day?.23:0))*affinity+(g.leader===seat.id?.15:0);
 }
 return Math.min(.52,strength);
}
function logCivicVote(t,issue,enable,before,yes,all){
 const s=civicState(),changed=(before>all/2)!==(yes>all/2);
 s.rolls.unshift({town:t.id,day,issue,enable,before,yes,all,changed});
 if(s.rolls.length>80)s.rolls.pop();
 if(changed)s.changed++;
 for(const g of s.groups){
  const k=associationKinds[g.kind];
  if(g.town!==t.id||k.issue!==issue)continue;
  const success=(yes>all/2)===enable;
  associationOutcome(g,success===(k.side===1));
  civicLog(g,'表决',`${enable?'实施':'撤销'}${associationIssues[issue]} · 赞成 ${yes}/${all}，不计动员时 ${before}。${changed?'动员改变了结果。':''}`);
 }
}
function societyMotion(g,t,force=false){
 const k=associationKinds[g.kind],issue=k.issue,enable=k.side===1;
 if(!t||societyMembers(g).length<2||day<(g.motionAfter||0))return false;
 if(issue==='rent'){
  if((t.rentLaw==='ceiling')===enable||day<(t.nextRentVote||0))return false;
  if(!fieldLaw(t,householdGroups()))return false;
 }else if(issue==='canal'){
  const offer=ecologyGovernanceOffer(t),delegate=registry.get(g.leader);
  if(!offer||!govPropose(t,offer,delegate))return false;
  civicLog(g,'提案','代表提交水渠工程；须依票权过半、国库筹资与实际施工后生效。',true);
 }else{
  if(t.bill||!!t.acts?.[issue]===enable||day<(t.lobbyAfter||0))return false;
  t.bill={id:issue,enable,start:day,sponsor:g.id};t.lobbyAfter=day+14;
 }
 g.motionAfter=day+36;
 civicLog(g,'提案',`${force?'经听证列入议程':'自主提请审议'} · ${enable?'实施':'撤销'}${associationIssues[issue]}。`,true);
 return true;
}
// 同一企业只接受一项劳资协商。工会不能代非会员投票，也不能从空的会费账支付罢工补助。
function openBargain(g,t){
 const s=civicState();
 if(g.kind!=='workers'||day<(g.nextTalk||0))return false;
 const seats=new Map();
 for(const p of societyMembers(g)){
  const f=business(p.finance?.job);
  if(!f||f.tribe!==t.id||f.pact?.end>=day||s.talks.some(a=>a.firm===f.id))continue;
  if(!seats.has(f))seats.set(f,[]);
  seats.get(f).push(p);
 }
 const match=[...seats].filter(([f,m])=>m.length>=2).sort((a,b)=>b[1].length-a[1].length)[0];
 if(!match)return false;
 const [f,staff]=match,price=quote(t,'food');
 const worried=staff.filter(p=>p.hardship>0||p.unpaidRuns>=2||p.loan||p.money<7||f.wage<price*1.65);
 if(worried.length*2<staff.length)return false;
 const ask=Math.ceil((f.wage+Math.min(.55,.2+price*.15))*100)/100;
 const talk={group:g.id,town:t.id,firm:f.id,name:f.name,base:f.wage,ask,start:day,due:day+4,phase:'talk',
  signatures:worried.map(p=>p.id),rep:g.leader,participants:staff.map(p=>p.id),strike:[],benefits:0};
 s.talks.push(talk);g.nextTalk=day+26;
 civicLog(g,'协商',`${worried.length} 名会员要求 ${f.name} 班薪从 ${moneyText(f.wage)} 调至 ${moneyText(ask)} 币，第 ${talk.due} 天答复。`,true);
}
function bargainingPosition(talk){
 const s=civicState(),f=business(talk.firm),g=s.groups.find(g=>g.id===talk.group);
 if(!f||!g||f.tribe!==talk.town)return null;
 const staff=companyJobs(f),union=staff.filter(p=>g.roster[p.id]&&p.tribeId===g.town);
 const chamber=s.groups.find(a=>a.kind==='business'&&a.town===g.town&&a.roster[f.owner]);
 const cover=union.length/Math.max(1,staff.length);
 const readiness=f.money/Math.max(1,staff.length*talk.ask);
 const resistance=chamber?.confidence||0;
 const leverage=cover*.62+Math.min(.45,readiness*.12)+(talk.phase==='strike'?.24:0)+(talk.mediated?.17:0)-resistance*.24;
 const offer=leverage>=.8&&readiness>=.75?talk.ask:leverage>=.48&&readiness>=.38?
   Math.round(100*(talk.base+(talk.ask-talk.base)*.55))/100:talk.base;
 return {f,g,staff,union,chamber,cover,readiness,offer};
}
function finishBargain(talk,msg,ok){
 const s=civicState(),g=s.groups.find(a=>a.id===talk.group);
 if(g){associationOutcome(g,ok);civicLog(g,ok?'签约':'谈判结束',talk.name+' · '+msg,true);}
 for(const id of talk.strike){
  const p=registry.get(id);if(p?.walkout?.firm===talk.firm)delete p.walkout;
 }
 s.talks=s.talks.filter(x=>x!==talk);
}
function approvePact(talk,pos,floor){
 const {f,g}=pos;
 const vote=offerVote(talk,pos);
 if(!vote.pass||floor!==pos.offer)return false;
 f.pact={start:day+1,end:day+18,floor,group:g.id,shifts:0,extra:0,base:talk.base};
 civicLog(g,'会员表决',`${f.name} · 原薪 ${moneyText(talk.base)}，要求 ${moneyText(talk.ask)}，最终 ${moneyText(floor)}。${talk.mediated?'经公开调解。':'双方自行协商。'}${talk.benefits?'停工津贴 '+moneyText(talk.benefits)+' 币。':''}`);
 civicState().settled++;
 finishBargain(talk,`会员赞成 ${vote.yes}/${vote.all}，达成 18 天集体合同，最低班薪 ${moneyText(floor)} 币，次日生效。`,true);
}
function processBargain(talk){
 const pos=bargainingPosition(talk);
 if(!pos)return finishBargain(talk,'企业或组织已经解散。',false);
 const {f,g,union,offer}=pos;
 if(union.length<2)return finishBargain(talk,'在职会员不足两人，撤回诉求。',false);
 if(talk.phase==='strike'){
  const picket=union.filter(p=>talk.strike.includes(p.id)&&p.walkout?.firm===f.id);
  const benefit=Math.min(.35,g.money/Math.max(1,picket.length));
  for(const p of picket){
   const n=associationPay(g,p,benefit,'停工津贴');talk.benefits+=n;
  }
 }
 if(day<talk.due)return;
 if(offerVote(talk,pos).pass)
  return approvePact(talk,pos,offer);
 if(talk.phase==='strike')return finishBargain(talk,`三天停工未换得加薪，发出津贴 ${moneyText(talk.benefits)} 币，会员复工。`,false);
 const yes=union.filter(p=>p.food>=1&&p.money+g.money/union.length>=1&&
   (p.ambition+p.trust*.6+(p.hardship||0)*.05+(p.loan?.15:0)+g.confidence*.4>.9));
 if(yes.length*2<=union.length||g.money<yes.length*.35){
  return finishBargain(talk,`停工票 ${yes.length}/${union.length}，未过半或会款不足一天津贴，维持原薪。`,false);
 }
 talk.phase='strike';talk.due=day+3;talk.strike=yes.map(p=>p.id);
 civicState().stoppages++;
 for(const p of yes){
  p.walkout={firm:f.id,end:talk.due};memory(p,'响应'+g.name+'，暂停为'+f.name+'出工三天');
 }
 civicLog(g,'停工',`${f.name} 在职会员表决 ${yes.length}/${union.length}。赞成者停工三天，他人可照常工作。`,true);
}
function refusesShift(p,f){return !!f&&p.walkout?.firm===f.id&&p.walkout.end>=day;}
function contractPay(f,amount){
 if(f.pact?.start<=day&&day<=f.pact.end){
  f.pact.shifts++;f.pact.extra+=Math.max(0,amount-f.marketWage);
 }
}
function updateAssociations(){
 const s=civicState();
 for(const p of people){
  const a=p.finance;if(!a?.job)continue;
  p.lastEmployeeDay=day;p.unpaidRuns=a.paid>0?0:Math.min(8,(p.unpaidRuns||0)+1);
 }
 for(const f of economy.firms)if(f.pact?.end===day)closeCollectiveContract(f,'到期');
 if(day%4===0)associationReview();
 for(const talk of [...s.talks])processBargain(talk);
 for(const g of [...s.groups]){
  const t=tribes.find(t=>t.id===g.town),m=societyMembers(g);
  if(!t||!m.length){dissolveAssociation(g);continue;}
  if(!m.some(p=>p.id===g.leader))electSteward(g,m);
  if(day%6===0&&m.length>=2)reviewAlliance(g);
  if(!g.endorsement||day-g.endorsement.day>=12)endorsementBallot(g,m);
  associationDues(g,m);
  if(m.length<2||day<g.agendaDay)continue;
  g.agendaDay=day+9;
  if(g.kind==='workers')openBargain(g,t);
  if(g.confidence>=.32&&day>=g.started+12)societyMotion(g,t);
 }
}

function civicPartner(g){
 if(!g?.ally||day>g.ally.end)return null;
 return economy.associations?.groups.find(a=>a.id===g.ally.id&&a.ally?.id===g.id&&a.ids.length>=2);
}
function reviewAlliance(g){
 const current=civicPartner(g);
 if(current){
  if(g.id<current.id&&(!g.ids.some(id=>current.roster[id])||current.confidence<.27||g.confidence<.27||civicPlatform(g)<0||civicPlatform(g)!==civicPlatform(current))){
   delete current.ally;delete g.ally;
   civicLog(g,'分裂','与'+current.name+' 失去共同基础，解除联盟。',true);
  }
  return;
 }
 if(g.confidence<.4||civicPlatform(g)<0||day<(g.allianceAfter||0))return;
 const choices=civicState().groups.filter(o=>o.town===g.town&&o!==g&&o.kind!==g.kind&&o.ids.length>=2&&
  civicPlatform(g)===civicPlatform(o)&&!civicPartner(o)&&o.confidence>=.4&&day>=(o.allianceAfter||0))
  .map(o=>({o,shared:g.ids.filter(id=>o.roster[id]).length})).filter(x=>x.shared>=2).sort((a,b)=>b.shared-a.shared);
 if(!choices.length)return;
 const {o,shared}=choices[0];
 g.ally={id:o.id,end:day+19};o.ally={id:g.id,end:day+19};
 g.allianceAfter=o.allianceAfter=day+30;
 civicLog(g,'结盟',`与 ${o.name} 有 ${shared} 名共同会员，互助动员 20 天。`,true);
 civicLog(o,'结盟',`与 ${g.name} 互助动员 20 天。`);
}
function civicAction(id,action){
 if(lifeBusy||aiRound)return;
 const s=civicState(),g=s.groups.find(g=>g.id===id);if(!g)return;
 const t=tribes.find(t=>t.id===g.town),m=societyMembers(g);
 if(!t||m.length<2)return;
 const talk=s.talks.find(a=>a.group===g.id);
 let ok=false;
 if(action==='mediate'&&talk&&!talk.mediated&&talk.phase==='talk'){
  talk.mediated=true;ok=true;
  civicLog(g,'调解',`聚落主持劳资调解，${talk.name} 和会员重新评估报价。`,true);
 }
 if(action==='hearing'&&day>=(t.nextHearing||0)){
  g.heardUntil=day+6;t.nextHearing=day+10;ok=true;
  civicLog(g,'听证',`代表获得七天公开发言机会。下一次听证最早在第 ${t.nextHearing} 天举行。`,true);
 }
 if(action==='motion'&&g.heardUntil>=day)ok=societyMotion(g,t,true);
 if(action==='compromise'&&talk?.phase==='talk'){
  const pos=bargainingPosition(talk);
  if(pos&&offerVote(talk,pos).pass){approvePact(talk,pos,pos.offer);ok=true;}
 }
 lifeMessage=ok?s.news[0].msg:'条件已变或提案正在冷却，未改变账目。';
 if(ok){saveWorld(false,true);render();}
 paintLife();
}

// 议事厅按聚落展示组织、争议和票权。查看不会触发招募或表决。
let civicSelected=null,civicPage='groups';
function inspectSociety(id){
 const g=economy.associations?.groups.find(a=>a.id===id);if(!g)return;
 if(!$('lifePanel').open)openLife('power');
 lifeDistrict=g.town;lifeTab='power';civicSelected=g.id;civicPage='groups';lifeMessage='';paintLife();
}
function societyPerson(p){
 return societyGroups(p).map(g=>`<button onclick="inspectSociety(${g.id})">${escapeHTML(g.name)} · ${g.leader===p.id?'代表':'会员'} ↗</button>`).join(' ');
}
function civicNav(town,page='groups'){
 lifeTab='power';lifeDistrict=Number(town);civicPage=page;civicSelected=null;lifeMessage='';paintLife();
}
function civicButton(g,label,action,disabled=false){
 return `<button onclick="civicAction(${g.id},'${action}')" ${disabled||aiRound?'disabled':''}>${label}</button>`;
}
function politicalList(list){
 return list.map(e=>`<div class="lf-event"><small>第 ${e.day} 天 · ${escapeHTML(e.name)} ／ ${escapeHTML(e.type)}</small>${escapeHTML(e.msg)}</div>`).join('')||'<p>暂无公开记录。</p>';
}
function civicTalkView(talk,g){
 const pos=bargainingPosition(talk);if(!pos)return '<p>协商方已离开，等待结案。</p>';
 const {f,union,staff,chamber,offer}=pos;
 const strike=talk.phase==='strike',vote=offerVote(talk,pos);
 return `<div class="cv-talk"><h3>${escapeHTML(f.name)} · ${strike?'停工中':'协商中'}</h3>
 <small>第 ${talk.due} 天${strike?'复议':'答复'}　工会覆盖 ${union.length}/${staff.length} 个岗位</small>
 <div class="cv-offer">${[['原班薪',talk.base],['资方可接受',offer],['工会诉求',talk.ask]].map(([k,n])=>`<div><small>${k}</small><b>${moneyText(n)}</b></div>`).join('')}</div>
 <p>当前报价获 ${vote.yes} / ${vote.all} 名在职会员支持。企业现金 ${moneyText(f.money)} 币，够付 ${pos.readiness.toFixed(1)} 轮全员新薪。${chamber?'业主受到 '+escapeHTML(chamber.name)+' 支持。':'业主未获工商会支持。'}</p>
 ${strike?`<p>${talk.strike.length} 人表决停工，会款已发 ${moneyText(talk.benefits)} 币。仍在职的参与者仅拒绝本企业的班次。</p>`:
 `<div class="lf-buttons">${civicButton(g,talk.mediated?'已启动调解':'主持调解','mediate',talk.mediated)}
 ${civicButton(g,'按当前报价签约','compromise',!vote.pass)}</div>
 <small>调解可提高双方让步意愿，签约仍需在职会员过半赞成。未达成协议时，会员自行决定是否停工。</small>`}</div>`;
}
function civicGroupDetail(t,g,s){
 const k=associationKinds[g.kind],m=societyMembers(g),rep=registry.get(g.leader),ally=civicPartner(g);
 const talk=s.talks.find(x=>x.group===g.id);
 const contracts=economy.firms.filter(f=>f.pact?.group===g.id&&f.pact.end>=day);
 const canHear=day>=(t.nextHearing||0)&&m.length>=2;
 const cooldown=Math.max(g.motionAfter||0,k.issue==='rent'?t.nextRentVote||0:k.issue==='canal'?0:t.lobbyAfter||0);
 const adopted=k.issue==='rent'?t.rentLaw==='ceiling':k.issue==='canal'?!!t.commons?.canal:!!t.acts?.[k.issue];
 const pending=!['rent','canal'].includes(k.issue)&&!!t.bill;
 const reason=adopted===(k.side===1)?'现行制度符合诉求':pending?'已有法案在审':day<cooldown?'第 '+cooldown+' 天可再提案':g.heardUntil>=day?'提请审议':'须先公开听证';
 return `<section class="cv-detail">
 <div class="lf-line"><h3 style="color:${k.color}">${escapeHTML(g.name)}</h3><small>第 ${g.started} 天成立</small></div>
 <p>${k.goal}。${civicPlatform(g)<0?'暂无背书':'支持'+endorsedParty(g)}。${ally?'与 '+escapeHTML(ally.name)+' 结盟至第 '+g.ally.end+' 天。':''}</p>
 <details><summary>背书表决 · ${endorsedParty(g)}</summary>
 <p>第 ${g.endorsement?.day||day} 天 · ${parties.map((p,i)=>p.name+' '+(g.endorsement?.counts[i]||0)+' 票').join('，')}。每十二天重投，须过半。个人在聚落选举中可以另投他人。</p></details>
 <div class="cv-leader">代表　<b>${escapeHTML(rep?.name||'待选')}</b>　上次得票 ${g.ballot?.count||0}/${g.ballot?.total||0}　信任 ${Math.round(g.confidence*100)}%</div>
 <div class="cv-offer">${[['会费收入',g.dues],['累计开支',g.expenses],['结余',g.money]].map(([k,n])=>`<div><small>${k}</small><b>${moneyText(n)}</b></div>`).join('')}</div>
 ${talk?civicTalkView(talk,g):''}
 ${contracts.map(f=>`<div class="lf-notice">${escapeHTML(f.name)} · 合同至第 ${f.pact.end} 天，保底 ${moneyText(f.pact.floor)} 币。已执行 ${f.pact.shifts} 班，比当日市场班薪多付 ${moneyText(f.pact.extra)} 币。</div>`).join('')}
 <h4>议事诉求 · ${k.side>0?'推行':'取消'}${associationIssues[k.issue]}</h4>
 <div class="lf-buttons">${civicButton(g,g.heardUntil>=day?'听证至第 '+g.heardUntil+' 天':canHear?'安排公开听证':'第 '+(t.nextHearing||day)+' 天可听证','hearing',!canHear)}
 ${civicButton(g,reason,'motion',reason!=='提请审议')}</div>
 <p>聚落每十天一个听证席位。七天内有更大机会说服熟人，仍需依法计票。${k.issue==='canal'?'合资修渠需会款至少 1 币，最多承担 3 币，另需公库补足 6 币和 6 木。':''}</p>
 <details><summary>会员名册 · ${m.length} 人，查看入会缘由</summary>
 ${m.map(p=>`<button class="lf-person" onclick="visitLife(${p.id})">${escapeHTML(p.name)} ↗　${escapeHTML(laborState(p))} · 第 ${g.roster[p.id].since} 天加入<small>${escapeHTML(g.roster[p.id].why)} ／ ${escapeHTML(g.roster[p.id].via)}</small></button>`).join('')}</details>
 <h4>组织纪事</h4>${politicalList(s.news.filter(e=>e.group===g.id).slice(0,7))}</section>`;
}
function civicVotesView(t,s){
 const r=t.election,rolls=s.rolls.filter(x=>x.town===t.id);
 return `<div class="lf-split"><section><h3>最近一次选举</h3>
 ${r?`<p>第 ${r.day} 天，${constitutions[r.system||'clan'][0]}。组织背书使 ${r.swing||0} 名选民改变选择。${r.independent!=null?(r.seats[0].id===r.independent?'当选者不变。':'改变了当选者。'):''}</p>
 <table><thead><tr><th>候选人</th><th>无背书</th><th>实际票权</th></tr></thead><tbody>
 ${r.seats.map(a=>`<tr><td>${escapeHTML(a.name)}<br><small>${parties[a.platform].name}</small></td><td>${r.swing==null?'—':a.without||0}</td><td>${a.votes}</td></tr>`).join('')}</tbody></table>`:'<p>尚未选举。</p>'}
 <h4>历届选举</h4>
 ${(s.elections||[]).filter(e=>e.town===t.id).slice(0,5).map(e=>`<div class="lf-event"><small>第 ${e.day} 天 · ${e.swing} 人改投</small>${escapeHTML(e.winner)} 当选${e.changed?' · 若无背书则由 '+escapeHTML(e.other)+' 当选':''}</div>`).join('')}
 <h4>谁在组织选票</h4>
 ${s.groups.filter(g=>g.town===t.id).map(g=>`<button class="lf-person" onclick="inspectSociety(${g.id})">${escapeHTML(g.name)} ↗　${endorsedParty(g)}<small>${societyMembers(g).length} 名会员，共有 ${totalOf(societyMembers(g),p=>voteWeight(t,p))} 票权</small></button>`).join('')}
 </section><section><h3>政策表决</h3>
 <p>不计动员时，保留同一天的家庭、身份与经济状况。两列只隔离本次游说的直接影响。地租公决一人一票，其他法案按当地制度计算。会员可以交叉，票权不能相加。</p>
 ${rolls.map(r=>`<div class="lf-event"><small>第 ${r.day} 天 · ${r.enable?'实施':'撤销'}${associationIssues[r.issue]}</small>赞成票从 ${r.before} 变为 <b>${r.yes} / ${r.all}</b> · ${r.yes*2>r.all?'通过':'未通过'}${r.changed?' · <b>改变结果</b>':''}</div>`).join('')||'<p>暂无表决记录。</p>'}</section></div>`;
}
function civicView(t,active){
 if(!t)return '<p>等待居民建立聚落。</p>';
 const s=economy.associations||{groups:[],talks:[],news:[],rolls:[]};
 const local=s.groups.filter(g=>g.town===t.id&&societyMembers(g).length);
 const pending=g=>s.talks.some(x=>x.group===g.id);
 local.sort((a,b)=>Number(pending(b))-Number(pending(a))||b.ids.length-a.ids.length);
 const selected=local.find(g=>g.id===civicSelected)||local[0];
 const members=new Set(local.flatMap(g=>societyMembers(g).map(p=>p.id)));
 const adult=livingMembers(t).filter(p=>p.age>=30).length;
 const top=`<div class="cv-control"><select aria-label="组织所在聚落" onchange="civicNav(this.value,'${civicPage}')">
 ${active.map(a=>`<option value="${a.id}" ${a.id===t.id?'selected':''}>${escapeHTML(a.name)} · ${s.groups.filter(g=>g.town===a.id).length} 个社团${s.talks.some(q=>q.town===a.id)?' · 劳资争议':''}</option>`).join('')}</select>
 <div class="lf-buttons">${[['groups','社团'],['vote','票权'],['class','阶级'],['log','纪事']].map(([key,name])=>`<button class="${key===civicPage?'chosen':''}" onclick="civicNav(${t.id},'${key}')">${name}</button>`).join('')}</div></div>`;
 if(civicPage==='class')return top+mandateView(t);
 if(civicPage==='vote')return top+civicVotesView(t,s);
 if(civicPage==='log')return top+politicalList(s.news.filter(e=>e.town===t.id));
 const total=totalOf(local,g=>g.money);
 return top+`<div class="lf-split"><section>
 <div class="lf-line"><h3>地方组织</h3><small>入会 ${members.size} / ${adult} 名成人</small></div>
 <p>会款共 ${moneyText(total)} 币。每人最多加入两个组织。发起人需要找到有共同诉求且相识的居民。</p>
 <div class="cv-list">${local.map(g=>{
 const k=associationKinds[g.kind],m=societyMembers(g),a=civicPartner(g);
 return `<button class="lf-person ${g===selected?'chosen':''}" onclick="inspectSociety(${g.id})"><div class="lf-line"><b style="color:${k.color}">${escapeHTML(g.name)}</b><span>${m.length} 人</span></div>
 <div class="cv-meter"><i style="width:${100*m.length/Math.max(1,adult)}%;background:${k.color}"></i></div>
 <small>${pending(g)?'劳资协商 · ':''}${a?'结盟 · ':''}${g.won} 次成功 / ${g.lost} 次受挫　${moneyText(g.money)} 币</small></button>`;
 }).join('')||'<p>每四天检查一次结社条件。没有共同经历或联系，居民就不会成团。</p>'}</div>
 <details><summary>会费、换届与解散规则</summary><p>每八天向有余钱、没挨饿的会员收取余款的一小部分，每次最多 0.45 币。代表每 24 天改选。利益改变、迁居或长期失望可能导致退会。只剩一人持续八天即解散并清算。</p></details>
 </section>${selected?civicGroupDetail(t,selected,s):'<section><h3>从第一个社团开始</h3><p>先推进数天，查看居民如何从同院、同事、亲属与邻里往来中组织起来。聚落之间可以有完全不同的组织结构。</p></section>'}</div>`;
}

// 成员根据备粮、家庭开支、代表信任和可承担的停工风险判断报价。
function offerVote(talk,pos){
 const {union,g,offer}=pos;
 const gain=(offer-talk.base)/Math.max(.01,talk.ask-talk.base);
 const supporters=union.filter(p=>{
  if(offer<=talk.base)return false;
  const urgent=p.food<3||p.money<4||p.loan||p.children.some(id=>registry.get(id)?.hunger>0);
  const target=.39+p.ambition*.4+(g.confidence-.5)*.22-(urgent?.19:0)-(talk.mediated?.15:0)-(talk.phase==='strike'?.16:0);
  return gain>=target;
 });
 return {yes:supporters.length,all:union.length,pass:union.length>=2&&supporters.length*2>union.length};
}
function mandateView(t){
 const adults=livingMembers(t).filter(p=>p.age>=30);
 const offices=new Set((t.officers||[]).map(o=>o.id).concat(t.leader));
 const leased=new Set(Object.values(lifeBook().houses).filter(h=>registry.get(h.owner)?.home!==h.id).map(h=>h.owner));
 const roles=[
  ['企业业主',p=>p.finance?.owner],['外租田主',p=>leased.has(p.id)],
  ['受雇工人',p=>p.finance?.job],['租种住户',p=>{const h=lifeBook().houses[p.home];return h&&registry.get(h.owner)?.home!==p.home;}],
  ['自耕住户',p=>{const h=lifeBook().houses[p.home];return h&&registry.get(h.owner)?.home===p.home;}],
  ['求职者',p=>p.finance?.search>0&&!p.finance?.job&&!p.finance?.owner],
  ['未入社者',p=>!societyGroups(p).length],['全体成人',()=>true]
 ];
 const total=totalOf(adults,p=>voteWeight(t,p));
 return `<h3>${escapeHTML(t.name)} · 利益与权力</h3>
 <p>现行${constitutions[t.system||'clan'][0]} · ${constitutions[t.system||'clan'][1]}。关注各群体的人口占比、票权占比与担任公职的人数。</p>
 <div class="cv-table"><table><thead><tr><th>身份</th><th>人数</th><th>人口占比</th><th>票权占比</th><th>入社</th><th>公职</th><th>人均净资产</th><th>缺餐</th></tr></thead>
 <tbody>${roles.map(([label,test])=>{
 const a=adults.filter(test),w=totalOf(a,p=>voteWeight(t,p)),pct=n=>Math.round(n*100)+'%';
 return `<tr><td>${label}</td><td>${a.length}</td><td>${pct(a.length/Math.max(1,adults.length))}</td><td>${pct(w/Math.max(1,total))}</td><td>${a.filter(p=>societyGroups(p).length).length}</td><td>${a.filter(p=>offices.has(p.id)).length}</td><td>${a.length?moneyText(totalOf(a,netAssets)/a.length):'—'}</td><td>${a.filter(p=>p.hunger).length}</td></tr>`;
 }).join('')}</tbody></table></div>
 <p>同一人可以在多行出现。公职包括首领和兼职官员，每行按人数去重。净资产沿用经济页口径，不含土地估值。缺餐统计当日未吃足口粮的成人。</p>
 <h4>谁代表谁</h4>
 ${adults.filter(p=>offices.has(p.id)).map(p=>`<button class="lf-person" onclick="visitLife(${p.id})"><b>${escapeHTML(p.name)}</b> · ${[p.id===t.leader?'首领':'',...(t.officers||[]).filter(o=>o.id===p.id).map(o=>o.title)].filter(Boolean).join(' / ')}<small>${roles.slice(0,-2).filter(([label,test])=>test(p)).map(([label])=>label).join(' · ')||'自营'}　${societyGroups(p).map(g=>escapeHTML(g.name)+(g.leader===p.id?'代表':'')).join(' / ')||'未入社'}</small></button>`).join('')}`;
}

function logCivicElection(t,independent){
 const s=civicState(),winner=t.election.seats[0],changed=winner.id!==independent.id;
 const a=s.elections??=[];
 a.unshift({town:t.id,day,winner:winner.name,other:independent.name,changed,swing:t.election.swing});
 a.length=Math.min(80,a.length);
 if(changed){
  s.leadersChanged=(s.leadersChanged||0)+1;
  lifeEvent('改选',`${t.name} · ${t.election.swing} 人因背书改投，${winner.name} 胜出。若去掉本次背书，${independent.name} 将当选。`);
 }
}
function closeCollectiveContract(f,reason){
 const a=f.pact;if(!a||a.closed)return;
 a.closed=true;
 const s=civicState(),g=s.groups.find(g=>g.id===a.group);
 s.premium=(s.premium||0)+a.extra;
 const msg=`${f.name} · ${reason}，最低班薪 ${moneyText(a.floor)}，完成 ${a.shifts} 班。以同日基础班薪计，共多付 ${moneyText(a.extra)} 币。`;
 civicLog(g||{town:f.tribe,id:a.group,name:'原签约组织'},'合约结算',msg);
}
