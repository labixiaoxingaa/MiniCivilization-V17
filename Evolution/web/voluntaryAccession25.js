'use strict';
// Small settlements may opt into nearby administration without changing residence,
// citizenship, family records, land title or original identity.
function accessionBook25(){return economy.accession25??={cases:{},history:[],picked:0,delivered:0,stranded:0};}
function accessionTown25(id){return tribes.find(t=>t.id===id&&livingMembers(t).length);}
function voluntaryAccessionOffice25(t){
 return buildings.filter(b=>['market','council'].includes(b.type)&&cellTribe(cellAt(b.x,b.y))?.id===t?.id)
  .sort((a,b)=>(a.type!=='council')-(b.type!=='council')||dist(a,t)-dist(b,t)||a.id-b.id)[0];
}
function accessionHouseholds25(t){
 const homes=new Map();
 for(const p of livingMembers(t))if(p.home&&buildings.some(b=>b.type==='house'&&b.id===p.home)){
  if(!homes.has(p.home))homes.set(p.home,[]);
  homes.get(p.home).push(p);
 }
 return homes;
}
function accessionGuarded25(guest){
 const homes=accessionHouseholds25(guest),m=livingMembers(guest);
 if(!m.length||[...homes.values()].reduce((n,x)=>n+x.length,0)!==m.length)return false;
 for(const [id,residents] of homes){
  const site=buildings.find(b=>b.id===id);
  if(!site||residentsAtHome182(id).length>homeSize(site))return false;
  if(residents.some(p=>p.age<30&&!((p.parents||[]).some(i=>{
    const q=registry.get(i);return q?.alive&&q.age>=30&&q.home===id&&!lineageInTransit(q);
   }))))return false;
 }
 return !m.some(p=>p.urbanMove||lineageInTransit(p));
}
function accessionTies25(a,b){
 const pair=pairKey(a.id,b.id),m=livingMembers(a),r=relationOf(a.id,b.id);
 const realTrade=(economy.stateGov23?.sales[pair]||[]).filter(d=>day-d<=44).length>=2;
 const kin=m.some(p=>[p.partner,...(p.parents||[]),...(p.children||[])].some(id=>registry.get(id)?.alive&&registry.get(id).tribeId===b.id));
 const contact=!!r.contactDay&&day-r.contactDay<=25&&m.some(p=>Object.entries(p.contacts||{}).some(([id,n])=>n>=2&&registry.get(+id)?.alive&&registry.get(+id).tribeId===b.id));
 const coResident=m.some(p=>p.home&&livingMembers(b).some(q=>q.home===p.home));
 return {realTrade,kin,contact,coResident,known:realTrade||kin||contact||coResident};
}
function accessionVote25(t,other,receiving){
 const homes=new Map(),otherMembers=livingMembers(other);
 for(const p of livingMembers(t).filter(p=>p.age>=30)){
  const k=p.home==null?'person:'+p.id:'home:'+p.home;
  if(!homes.has(k))homes.set(k,[]);homes.get(k).push(p);
 }
 let yes=0;
 for(const m of homes.values()){
  let inFavor=0;
  for(const p of m){
   const trusts=otherMembers.some(q=>(p.contacts?.[q.id]||0)>=2||p.partner===q.id||(p.parents||[]).includes(q.id));
   const support=p.kind*.37+p.trust*.38+(trusts?.13:0)+(receiving&&p.food<4?.15:0)+(!receiving&&p.food>=5?.07:0);
   if(support>=.49)inFavor++;
  }
  if(inFavor*2>m.length)yes++;
 }
 return {yes,all:homes.size,passed:homes.size>0&&yes*2>homes.size};
}
function accessionTrace25(j,action,reason,delta={}){
 const b=accessionBook25(),r={day,guest:j.guest,host:j.host,action,reason,delta};
 b.history.unshift(r);b.history.length=Math.min(100,b.history.length);
 worldTrace('自愿加入',{subject:accessionTown25(j.guest)?.name||String(j.guest),action,reason,delta,links:{town:j.guest,host:j.host,person:j.carrier??null}});
}
function accessionValidate25(guest,host){
 if(!guest||!host||livingMembers(guest).length>=10||livingMembers(host).length<10)return false;
 const rel=relationOf(guest.id,host.id);
 return rel.state!=='战争'&&(rel.tension||0)<55&&accessionTies25(guest,host).known&&accessionGuarded25(guest);
}
function accessionQuota25(host,n){
 const s=ensureStock(host);
 return s.food>=2*livingMembers(host).length+n&&s.money>=3;
}
function accessionPropose25(guest,host){
 if(!accessionValidate25(guest,host)||dist(guest,host)>24||!accessionQuota25(host,2))return false;
 const book=accessionBook25(),old=book.cases[guest.id],office=voluntaryAccessionOffice25(host);
 if(!office||old&&(old.phase!=='closed'||day-old.closed<14))return false;
 const homes=accessionHouseholds25(guest);
 const options=livingMembers(guest).filter(p=>p.age>=30&&!p.hunger&&p.food>=2&&!p.ill11&&!publicDutyOf156(p))
  .map(p=>({p,h:buildings.find(b=>b.id===p.home)}))
  .filter(x=>x.h&&(lifeBook().houses[x.h.id]?.store??0)<4&&homes.get(x.h.id)?.some(q=>q.food<4||q.hunger)&&dist(x.h,office)<=18&&lineagePath(x.p,office).length&&lineagePath(office,x.h).length)
  .sort((a,b)=>a.p.food-b.p.food||a.p.id-b.p.id);
 if(!options.length)return false;
 const guestVote=accessionVote25(guest,host,true),hostVote=accessionVote25(host,guest,false);
 const claim=book.cases[guest.id]={guest:guest.id,host:host.id,carrier:options[0].p.id,home:options[0].h.id,office:office.id,
  phase:'registered',food:0,opened:day,deadline:day+22,guestVote,hostVote,eligibleHomes:[...homes.keys()]};
 if(!guestVote.passed||!hostVote.passed){
  claim.phase='closed';claim.closed=day;accessionTrace25(claim,'未获两地同意','任一方成年住户未过半，保留原聚落与政策');return false;
 }
 accessionTrace25(claim,'两地授权试办','以成年住户分别表决；接入前必须实领并送达本地互助粮');
 return true;
}
function accessionClose25(j,reason){
 if(j.phase==='closed')return;
 const b=accessionBook25(),g=accessionTown25(j.guest),p=registry.get(j.carrier);
 if(j.food>0){
  b.stranded+=j.food;
  if(typeof stranded12==='function')stranded12('加入试办互助粮',j.food,p?(p.x+','+p.y):String(j.office),p?.id||j.carrier,reason);
  j.food=0;
 }
 if(g?.affiliate25?.host===j.host)delete g.affiliate25;
 j.phase='closed';j.closed=day;accessionTrace25(j,'试办结束或退出',reason);
}
function accessionAct25(p,j){
 const guest=accessionTown25(j.guest),host=accessionTown25(j.host);
 if(!guest||!host||!p?.alive||p.id!==j.carrier||p.tribeId!==guest.id||p.home!==j.home||day>j.deadline)return false;
 if(j.phase==='registered'){
  const site=voluntaryAccessionOffice25(host),rel=relationOf(guest.id,host.id);
  if(!site||site.id!==j.office||!commuteOnSite(p,site)||rel.state==='战争'||!accessionValidate25(guest,host)||!accessionQuota25(host,2))return false;
  // The host's signed civic office need not change anybody's registration.
  ensureStock(host).food-=2;fiscalGrain161(host,'自愿接入互助粮现场提取',-2);accessionBook25().picked+=2;j.food=2;j.phase='returning';
  accessionTrace25(j,'现场领到公粮','近邻公库真扣粮；须把实物带回原聚落',{grain:2});return true;
 }
 if(j.phase==='returning'){
  const home=buildings.find(b=>b.id===j.home&&b.type==='house');
  if(!home||!commuteOnSite(p,home)||!accessionValidate25(guest,host))return false;
  const target=lifeBook().houses[j.home];if(!target)return false;
  target.store=(target.store||0)+j.food;accessionBook25().delivered+=j.food;
  const established=guest.affiliate25?.host===j.host;
  if(!established){guest.affiliate25={host:j.host,since:day,until:day+60,seat:j.office};j.end=day+60;}
  j.nextSupport=day+12;j.phase='active';
  accessionTrace25(j,established?'续送实际补给':'原地接入行政区','实物已回到原户仓；住址、部落身份、财产、监护和人数均不改变',{grain:j.food});
  j.food=0;return true;
 }
 return false;
}
function voluntaryAccessionChoices25(p,choices){
 const cases=economy.accession25?.cases;if(!cases||p.hunger||p.food<1.5||lineageInTransit(p)||p.urbanMove)return;
 const j=cases[p.tribeId];if(!j||j.carrier!==p.id||!['registered','returning'].includes(j.phase)||p.home!==j.home||relationOf(j.guest,j.host).state==='战争')return;
 const b=buildings.find(b=>b.id===(j.phase==='registered'?j.office:j.home));if(!b)return;
 choices.push({name:'办理小聚落自治接入',score:9.5,reason:'两地已授权，必须沿路领取并运到原家仓',perform:()=>{
  if(!commuteOnSite(p,b)){moveToward(p,b.x,b.y,3,'walk');p.last='步行办理本地自治接入';return;}
  accessionAct25(p,j);
 }});
}
function voluntaryAccessionAdvance25(){
 const book=economy.accession25;
 for(const j of Object.values(book?.cases||{})){
  if(j.phase==='closed')continue;
  const g=accessionTown25(j.guest),h=accessionTown25(j.host),p=registry.get(j.carrier);
  if(!g||!h||livingMembers(h).length<10||relationOf(j.guest,j.host).state==='战争'){
   accessionClose25(j,'近邻服务资格或和平往来已中止；仍保留本地身份');continue;
  }
  if(j.end!=null&&(day>j.end||day%12===0&&!accessionVote25(g,h,true).passed)){
   accessionClose25(j,'期限已满或小聚落住户撤回授权');continue;
  }
  if(j.phase==='active'){
   const low=lifeBook().houses[j.home]?.store<4&&livingMembers(g).some(q=>q.hunger||q.food<3);
   const office=voluntaryAccessionOffice25(h);
   if(day>=j.nextSupport&&day+6<=j.end&&p?.alive&&p.home===j.home&&!p.hunger&&p.food>=2&&low&&
     office?.id===j.office&&accessionQuota25(h,2)&&accessionValidate25(g,h)){
      j.phase='registered';j.deadline=Math.min(j.end,day+16);
      accessionTrace25(j,'受理续送请求','余粮低于门槛且仍有困难户；下一批仍需要实际去领和送回');
   }
  }else if(day>j.deadline||!p?.alive||p.home!==j.home||p.tribeId!==j.guest){
   accessionClose25(j,'运送失效或过期，未生效；不能产生凭空粮食或居民');
  }
 }
 if(day%8)return;
 const towns=activeTribes();
 for(const g of towns.filter(t=>livingMembers(t).length<10)){
  if(economy.accession25?.cases[g.id]?.phase&&economy.accession25.cases[g.id].phase!=='closed')continue;
  const options=towns.filter(t=>t!==g&&livingMembers(t).length>=10).sort((a,b)=>dist(g,a)-dist(g,b)||a.id-b.id);
  for(const h of options.slice(0,3))if(accessionPropose25(g,h))break;
 }
}
function voluntaryAccessionSummary25(){
 const b=economy.accession25,x=Object.values(b?.cases||{});
 return {active:x.filter(j=>j.phase!=='closed'&&j.end>=day).length,pending:x.filter(j=>['registered','returning'].includes(j.phase)).length,
  picked:b?.picked||0,delivered:b?.delivered||0,stranded:b?.stranded||0,cargo:x.reduce((n,j)=>n+j.food,0),
  cases:x.map(j=>({...j,guestVote:{...j.guestVote},hostVote:{...j.hostVote},eligibleHomes:j.eligibleHomes.slice()}))};
}
