'use strict';
// This is the local simulation's civil administration. It never changes
// residents' allegiance, titles, houses, maps or the external accession ledger.
const PROVINCE_DUTY_GAP25=4, PROVINCE_TERM25=24, PROVINCE_WAGE25=.8;
function provinceAdministrationBook25(){
 return economy.provinceAdmin25??={day:-1,cases:{},events:[],paid:0,appropriated:0,shifts:0,replacements:0,localReview:0};
}
function provinceAdministrationTown25(id){return tribes.find(t=>t.id===id)||null;}
function provinceAdministrationSignal25(local){
 const a=economy.politicalAccession25?.wards?.[local.id]||local.accession25;
 const host=a?.sovereign??a?.host??a?.parent??a?.central;
 if(host&&host!==local.id&&!a.closed&&!a.ended&&!['ended','closed','released','withdrawn','解除','结束'].includes(a.status??a.phase)&&
    (a.until==null||a.until>=day))return {host,local:local.id,kind:'charter',since:a.since??a.day??a.registered??0,
      seat:a.formerCouncil??a.seat??a.office??null,memberIds:a.memberIds??a.residents??null,appointments:a.officials??[]};
 const f=local.affiliate25;
 if(f?.host&&f.host!==local.id&&f.until>=day)return {host:f.host,local:local.id,kind:'voluntary',since:f.since??0,seat:f.seat??null,memberIds:null};
 return null;
}
function provinceAdministrationLocals25(c){
 const e=Array.isArray(c.memberIds)?new Set(c.memberIds.map(x=>typeof x==='object'?x.id:x)):null;
 return people.filter(p=>p.alive&&p.age>=30&&(p.tribeId===c.local||p.provinceOrigin25===c.local||e?.has(p.id)));
}
function provinceAdministrationSeat25(c){
 const local=provinceAdministrationTown25(c.local);
 if(!local)return null;
 const office=b=>b&&['council','market'].includes(b.type)&&cellAt(b.x,b.y)&&!cellAt(b.x,b.y).water;
 const valid=b=>office(b)&&(b.localTown===local.id||cellTribe(cellAt(b.x,b.y))?.id===local.id||dist(local,b)<=6);
 const direct=buildings.find(b=>b.id===c.seat);
 return office(direct)?direct:buildings.filter(valid)
   .sort((a,b)=>(a.type!=='council')-(b.type!=='council')||dist(a,local)-dist(b,local)||a.id-b.id)[0]||null;
}
function provinceAdministrationMark25(c,state,why,p=null,delta={}){
 c.status=state;c.reason=why;c.updated=day;
 const b=provinceAdministrationBook25();
 b.events.unshift({day,host:c.host,local:c.local,state,why,person:p?.id??c.officer??null,delta});
 b.events.length=Math.min(120,b.events.length);
 worldTrace('省务',{subject:provinceAdministrationTown25(c.local)?.name||'地方议事署',action:state,reason:why,
   delta,links:{town:c.host,province:c.local,person:p?.id??c.officer??undefined}});
}
function provinceAdministrationEligible25(p,c){
 const host=provinceAdministrationTown25(c.host);
 if(!p?.alive||p.age<30||p.tribeId!==c.host||lineageInTransit(p)||p.transit10||campaignAssignment(p))return false;
 return host?.leader===p.id||!!host?.officers?.some(o=>o.id===p.id&&o.funded);
}
function provinceAdministrationAppoint25(c,host,seat){
 const b=provinceAdministrationBook25(),leader=registry.get(host.leader),old=c.previousOfficer;
 if(!leader?.alive||leader.tribeId!==host.id||!seat||day<(c.retry||0))return false;
 const pledged=new Set(Object.values(b.cases).filter(j=>j!==c&&!j.closed&&!j.localRule&&j.officer).map(j=>j.officer));
 const officials=[...new Set([...(host.officers||[]).filter(o=>o.funded).map(o=>o.id),host.leader])].map(id=>registry.get(id))
  .filter(p=>p?.id!==old&&!pledged.has(p?.id)&&provinceAdministrationEligible25(p,c))
  .filter(p=>commuteOnSite(p,seat)||retailRoute(p,seat).length>0)
  .sort((a,b)=>Number(c.appointments?.includes(b.id)||false)-Number(c.appointments?.includes(a.id)||false)||Number(a.id===host.leader)-Number(b.id===host.leader)||dist(a,seat)-dist(b,seat)||a.id-b.id);
 const p=officials[0];if(!p)return false;
 c.officer=p.id;c.appointed=day;c.appointer=leader.id;c.term=day+PROVINCE_TERM25;c.seat=seat.id;
 if(old)b.replacements++;
 c.previousOfficer=null;provinceAdministrationMark25(c,'任命待到岗',leader.name+' 将现职官员 '+p.name+' 任命到省署；尚未付薪或记为履职。',p);
 return true;
}
function provinceAdministrationActive25(c){
 const signal=provinceAdministrationSignal25(provinceAdministrationTown25(c.local)||{});
 const host=provinceAdministrationTown25(c.host);
 return !c.closed&&!c.localRule&&!!host&&livingMembers(host).length>0&&signal?.host===c.host&&signal.since===c.since&&signal.kind===c.kind;
}
function provinceAdministrationFund25(c){
 const host=provinceAdministrationTown25(c.host);
 const federal=host?.nation?.fund,stock=host?.stock;
 return Number(federal?.money||0)>=PROVINCE_WAGE25?federal:stock||federal||null;
}
function provinceAdministrationDuty25(p,c){
 const seat=provinceAdministrationSeat25(c),local=provinceAdministrationTown25(c.local),fund=provinceAdministrationFund25(c);
 if(!provinceAdministrationActive25(c)||!provinceAdministrationEligible25(p,c)||p.id!==c.officer||!local||!seat||
   !commuteOnSite(p,seat)||(c.lastDuty!=null&&day-c.lastDuty<PROVINCE_DUTY_GAP25)||!(fund?.money>=PROVINCE_WAGE25))return false;
 // Wages clear from the actual central account, not from a new money source.
 const amount=moveCash(fund,p,PROVINCE_WAGE25),book=provinceAdministrationBook25();
 if(fund===provinceAdministrationTown25(c.host)?.stock)fiscalNote161(provinceAdministrationTown25(c.host),'省署班薪',-amount);
 book.paid+=amount;book.shifts++;c.paid+=amount;c.shifts++;c.lastDuty=day;
 recordCash(p,amount,'省署现场履职');finance(p).paid+=amount;finance(p).earned+=amount;
 p.energy=Math.max(0,p.energy-.09);
 // A concise civil appropriation clears an actual recorded local petition.
 // Without funds, the petition stays open and no benefit is posted.
 let allocation=0;
 const open=c.petitions.filter(q=>q.heard==null&&day-q.day<=20);
 if(open.length&&fund.money>=.6&&day-(c.lastGrant??-99)>=8){
  const purse=ensureStock(local);
  if(purse!==fund){
   allocation=moveCash(fund,purse,.6);c.lastGrant=day;c.appropriated+=allocation;book.appropriated+=allocation;
   for(const q of open)q.heard=day;
  }
 }
 c.failures=0;provinceAdministrationMark25(c,'到岗办事',allocation?'已现场受理申诉，并把真实中央拨款转入当地公库。':'已现场办理登记，记实付班薪；本日无额外拨款。',p,{wage:amount,allocation});
 return true;
}
function provinceAdministrationPetition25(p,c){
 const seat=provinceAdministrationSeat25(c);
 if(!seat||!commuteOnSite(p,seat)||!provinceAdministrationActive25(c)||!provinceAdministrationLocals25(c).some(q=>q.id===p.id)||
    day-(c.lastDuty??c.created)<9||c.petitions.some(q=>q.id===p.id&&q.heard==null&&day-q.day<=20))return false;
 c.petitions=c.petitions.filter(q=>q.heard==null&&day-q.day<=20);
 c.petitions.push({id:p.id,day,heard:null});
 provinceAdministrationMark25(c,'已收地方请愿','当地居民到省署登记长期未兑现的行政服务。',p);
 return true;
}
function provinceAdministrationClose25(){
 const b=provinceAdministrationBook25();if(b.day===day)return;
 b.day=day;
 for(const local of tribes){
  const a=provinceAdministrationSignal25(local),old=b.cases[local.id];
  if(!a){
   if(old&&!old.closed){old.closed=day;old.officer=null;provinceAdministrationMark25(old,'任命终止','原管辖文件已结束；省务记录仅作历史保留。');}
   continue;
  }
  const host=provinceAdministrationTown25(a.host);
  if(!host||!livingMembers(host).length){
   if(old&&!old.closed&&old.status!=='中央任命中止'){old.officer=null;provinceAdministrationMark25(old,'中央任命中止','中央已无可用居民，不再发起离任权限或支出；原政治记录仍保留。');}
   continue;
  }
  let c=old;
  if(!c||c.host!==a.host||c.since!==a.since||c.kind!==a.kind){
   c=b.cases[local.id]={...a,created:day,officer:null,shifts:0,paid:0,appropriated:0,failures:0,petitions:[],status:'待任命'};
   provinceAdministrationMark25(c,'省署设立','沿用当地行政设施与住民名册，不重建住处、不改变地契。');
  }
  if(c.closed||c.localRule)continue;
  const seat=provinceAdministrationSeat25(c),p=registry.get(c.officer),fund=provinceAdministrationFund25(c);
  const elapsed=day-(c.lastDuty??c.created);
  const residents=provinceAdministrationLocals25(c),eligible=new Set(residents.map(r=>r.id));
  const unresolved=c.petitions.filter(q=>q.heard==null&&day-q.day<=20&&eligible.has(q.id)).length;
  const majority=residents.length>=2&&unresolved>=Math.max(2,Math.floor(residents.length/2)+1);
  const plural=residents.length>=2&&unresolved>=Math.max(2,Math.ceil(residents.length*.33));
  if(elapsed>=24&&majority){
   c.localRule=day;c.officer=null;b.localReview++;
   provinceAdministrationMark25(c,'恢复地方自理','长期无到岗履职，过半在地成年人已登记请愿；终止本模块的中央任命和支出，居民及地契照旧。',null,{petitions:unresolved});
   continue;
  }
  const lost=p&&!provinceAdministrationEligible25(p,c),expired=p&&day>c.term;
  if(p&&(lost||expired||elapsed>=12&&plural&&day-c.appointed>=7)){
   c.previousOfficer=p.id;c.officer=null;c.failures++;c.retry=day+2;
   provinceAdministrationMark25(c,'省务换官','任期、资格或长期未响应请愿已触发换官；旧官员停止领受省务报酬。',p,{petitions:unresolved});
   continue;
  }
  if(!c.officer){
   if(provinceAdministrationAppoint25(c,host,seat))continue;
   const state=!seat?'暂无省署':!fund?.money?'公库告急':'暂无合格官员';
   if(c.status!==state)provinceAdministrationMark25(c,state,'没有足以开展现场履职的地点、人员或库存；没有记入完成。');
  }else if(fund?.money<PROVINCE_WAGE25&&elapsed>=PROVINCE_DUTY_GAP25&&c.status!=='公库告急'){
   provinceAdministrationMark25(c,'公库告急','中央拨款不足，未记到岗履职或虚发工资。');
  }
 }
}
function provinceAdministrationChoices25(p,choices){
 if(!p?.alive||p.age<30||p.transit10||lineageInTransit(p)||campaignAssignment(p))return;
 const b=economy.provinceAdmin25;if(!b)return;
 for(const c of Object.values(b.cases)){
  if(!provinceAdministrationActive25(c))continue;
  const seat=provinceAdministrationSeat25(c);if(!seat)continue;
  if(c.officer===p.id&&provinceAdministrationEligible25(p,c)&&(c.lastDuty==null||day-c.lastDuty>=PROVINCE_DUTY_GAP25)&&
     (provinceAdministrationFund25(c)?.money||0)>=PROVINCE_WAGE25){
   choices.push({name:'省署履职',score:p.hunger||p.food<3||p.energy<.26?7.2:13.6,reason:'本人须抵达省署，现场值班后由真实中央账户付薪',
    perform:()=>{
     if(!commuteOnSite(p,seat)){moveToward(p,seat.x,seat.y,2,'walk');p.last='赴省署履职，尚未办理';return;}
     provinceAdministrationDuty25(p,c);
    }});
   break;
  }
  if(day-(c.lastDuty??c.created)>=9&&!c.petitions.some(q=>q.id===p.id&&q.heard==null&&day-q.day<=20)&&
     provinceAdministrationLocals25(c).some(q=>q.id===p.id)&&
     (commuteOnSite(p,seat)||retailRoute(p,seat).length>0)){
   choices.push({name:'省务请愿',score:7.9,reason:'本人到省署登记行政服务停摆，供复核与换官',
    perform:()=>{
     if(!commuteOnSite(p,seat)){moveToward(p,seat.x,seat.y,2,'walk');return;}
     provinceAdministrationPetition25(p,c);
    }});
   break;
  }
 }
}
function provinceAdministrationControl25(local){
 const c=economy.provinceAdmin25?.cases?.[typeof local==='object'?local.id:local];
 if(!c)return null;
 return {host:c.host,local:c.local,central:provinceAdministrationActive25(c),status:c.status,localRule:c.localRule||null};
}
function provinceAdministrationSummary25(town=null){
 const b=economy.provinceAdmin25;
 if(!b)return {paid:0,appropriated:0,shifts:0,replacements:0,localReview:0,rows:[],events:[]};
 const id=typeof town==='object'?town?.id:town,match=c=>id==null||c.host===id||c.local===id;
 return {paid:b.paid,appropriated:b.appropriated,shifts:b.shifts,replacements:b.replacements,localReview:b.localReview,
  rows:Object.values(b.cases).filter(match).map(c=>({host:c.host,local:c.local,kind:c.kind,officer:c.officer,seat:c.seat,
   status:c.status,reason:c.reason,shifts:c.shifts,paid:c.paid,appropriated:c.appropriated,lastDuty:c.lastDuty??null,
   petitions:c.petitions.filter(q=>q.heard==null&&day-q.day<=20).length,central:provinceAdministrationActive25(c),localRule:c.localRule??null})),
  events:b.events.filter(match).slice(0,20)};
}

// Domestic districts do not change citizenship or international sovereignty.
// The local allocation is spending authority, never a second cash balance.
function domestic164(t,m){
 const d=t.domestic164??={rows:[],spent:0,served:0};
 if(day>=(d.review||0)){
  d.review=day+30;
  const homes=new Map(),byId=new Map(buildings.map(b=>[b.id,b]));
  for(const p of m){
   const b=byId.get(p.home);
   if(b?.type==='house'&&internetOwn148(t,b))homes.set(b,(homes.get(b)||0)+1);
  }
  const anchors=[...homes.keys()].sort((x,y)=>dist(t,x)-dist(t,y)||x.id-y.id);
  const centers=[];
  const limit=Math.min(6,Math.floor(m.length/40));
  if(limit&&anchors.length)centers.push(anchors[0]);
  while(centers.length<limit){
   let best,score=6;
   for(const b of anchors){
    const n=Math.min(...centers.map(c=>dist(c,b)));
    if(n>score){score=n;best=b;}
   }
   if(!best)break;
   centers.push(best);
  }
  const rows=centers.map((b,i)=>({seat:b.id,x:b.x,y:b.y,homes:[],name:i?'第'+i+'省':'首府区',pop:0,spent:0,served:0}));
  if(rows.length)for(const [b,n] of homes){
   const row=rows.reduce((a,r)=>dist(a,b)<=dist(r,b)?a:r);
   row.homes.push(b.id);row.pop+=n;
  }
  d.rows=rows;
  d.area=territory.reduce((n,id,i)=>n+Number(id===t.id&&!cells[i].water),0);
  d.claims=Object.values(claims).filter(id=>id===t.id).length;
 }
 if(!d.rows.length)return;
 const s=ensureStock(t),tax=(t.report?.day===day?(t.report.tax||0)+(t.report.corporate||0):0);
 for(const row of d.rows){
  row.limit=Math.min(row.pop*.3,(row.limit||0)+tax*.12*row.pop/m.length);
  if(row.limit<.2||s.money<2.2||!row.homes.length)continue;
  const needy=m.filter(p=>p.hunger>0&&p.food<foodNeed(p)&&p.money<quote(t,'food')&&row.homes.includes(p.home)&&
    p.localAid164!==day&&dist(p,row)<=8&&cellTribe(cellAt(p.x,p.y))?.id===t.id)
    .sort((a,b)=>b.hunger-a.hunger||a.money-b.money)[0];
  if(!needy)continue;
  const paid=moveCash(s,needy,Math.min(s.money-2,row.limit,.8,quote(t,'food')-needy.money));
  if(!paid)continue;
  needy.localAid164=day;recordCash(needy,paid,'辖区应急购粮补助');fiscalNote161(t,'辖区救济',-paid);
  row.limit-=paid;row.spent+=paid;row.served++;d.spent+=paid;d.served++;
 }
}
function domesticPanel164(t){
 const d=t.domestic164;if(!d)return '';
 return '<h3>国土与国内辖区</h3><p>上次普查 '+(d.review-30)+' 日 · 陆地 '+d.area+' 格 · 登记地块 '+d.claims+' 格 · 累计救济 '+d.served+' 人次</p>'+
 table15(['辖区','中心','在籍住户','居住人口','可用额度','期内救济'],d.rows.map(r=>[r.name,r.x+'，'+r.y,r.homes.length,r.pop,r.limit||0,r.spent]),'尚未形成集中居住区')+
 '<small>按本地住宅分区，每 30 日重新划分。额度从当期税收划定，付款时从国库扣除。跨国归附另行登记。</small>';
}
