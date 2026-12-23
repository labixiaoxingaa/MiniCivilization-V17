'use strict';
const practiceNames11={hunt:'追猎',food:'采集',wood:'伐木',tools:'制器',field:'耕种',market:'交易',care:'护理',study:'研习',stone:'采石',ore:'冶炼',teach:'传授'};
const craftUse11={farming:'field',woodcraft:'wood',craft:'tools',medicine:'care',education:'teach',trade:'market',metal:'ore',masonry:'stone',irrigation:'field',machinery:'tools'};
function practice11(p,key,n=1){
 if(!p||!(n>0))return;
 const book=p.practice11??={};book[key]=Math.min(100,(book[key]||0)+n);
 const t=tribeOf(p);if(!t)return;
 const a=t.work11??={};a[key]=(a[key]||0)+n;
 const topic=Object.keys(craftUse11).find(k=>craftUse11[k]===key&&t.knowledge.includes(k));
 if(topic&&book[key]>=5)(p.lore11??={})[topic]=1;
}
function curiosity11(t,k){
 const a=t.work11||{},key=craftUse11[k.id]||'study';
 const experience=(a[key]||0)+(k.id==='farming'?(a.food||0)*.5:0)+(k.id==='craft'?(a.wood||0)*.18:0);
 const need=t.pressure11||{};
 const problem=({farming:need.hungry,medicine:need.sick,sanitation:need.sick,trade:need.jobless,census:need.discontent,irrigation:1-roots11().moist,woodcraft:need.crowd})[k.id]||0;
 return Math.min(5,Math.log1p(experience))+9*problem;
}
function insight11(p,t,k){
 practice11(p,'study');
 const a=p.practice11,key=craftUse11[k.id]||'study';
 const experience=(a[key]||0)+(k.id==='farming'?(a.food||0):0);
 return .72+(p.rite14==='求知社'?.04:0)+Math.min(.5,experience*.04)+Math.min(.36,curiosity11(t,k)*.04);
}
function learned11(p,t,k){
 (p.lore11??={})[k.id]=1;
 const x=t.transmission11??={};x[k.id]={since:day,founder:p.id,empty:0};
 trace11(t,'发明',p.name+' 完成 '+k.cost+' 点研究，已满足观测和前置条件','掌握'+k.name+'，需传授或存档');
}
function apprentice11(p,near,choices){
 const t=tribeOf(p);if(!t||p.age<6||p.food<3||p.energy<.22)return;
 const book=p.lore11||{};
 let best=null;
 for(const q of near){
  if(q.age<18||q.energy<.15||dist(p,q)>2||q.transit10||q.hunger||q.lesson11===day||q.tribeId!==t.id)continue;
  const kin=p.parents.includes(q.id)||q.partner===p.id;
  const topic=Object.keys(q.lore11||{}).find(id=>q.lore11[id]>=1&&!(book[id]>=1)&&t.knowledge.includes(id));
  const skill=Object.keys(q.practice11||{}).find(k=>q.practice11[k]>(p.practice11?.[k]||0)+3);
  if(!topic&&!skill)continue;
  const score=(topic?2.4:.6)+(kin?1.15:0)+(p.age<30?3.8:1.4)+p.curiosity+(topic&&t.transmission11?.[topic]?.keepers===1?1.8:0);
  if(!best||score>best.score)best={q,topic,skill,score};
 }
 if(best){
  const {q,topic,skill,score}=best;
  choices.push({name:'跟师学艺',score,reason:'向附近的 '+q.name+' 学习',perform:()=>{
   q.lesson11=day;q.energy=Math.max(0,q.energy-.055);practice11(q,'teach');relation(p,q,.035);
   if(skill)practice11(p,skill,.85);
   p.mentor11=q.id;flow11('lessons',1);p.skill+=.035;
   if(!topic){p.last='跟随 '+q.name+' 练习'+practiceNames11[skill];return;}
   const lore=p.lore11??={},name=technology.find(k=>k.id===topic)?.name||topic;
   lore[topic]=Math.min(1,(lore[topic]||0)+(q.role===6?.55:.34));p.last='学习'+name+' · '+Math.round(lore[topic]*100)+'%';
   if(lore[topic]>=1){memory(p,'从 '+q.name+' 学会'+name);trace11(t,'师承',q.name+' 当面传授',p.name+' 学会'+name,'teach:'+topic);}
  }});
 }
 const b=cellAt(p.x,p.y)?.building;
 if(!b||!t.knowledge.includes('education')||!buildings.some(x=>x.id===b&&['academy','school'].includes(x.type)))return;
 const id=t.knowledge.find(k=>book[k]>=1&&!t.transmission11?.[k]?.archive);
 if(id&&p.wood>=.25)choices.push({name:'编录手稿',score:6.2,reason:'保存本地技艺',perform:()=>{
  const all=t.transmission11??={},entry=all[id]??={since:day,empty:0};
  p.wood-=.25;entry.archive=b;p.last='在学堂编录 '+technology.find(k=>k.id===id)?.name;flow11('books',1);
 }});
 const read=t.knowledge.find(k=>t.transmission11?.[k]?.archive===b&&!(book[k]>=1));
 if(read)choices.push({name:'研读手稿',score:5.9,reason:'从馆藏恢复知识',perform:()=>{
  const l=p.lore11??={};l[read]=Math.min(1,(l[read]||0)+.5);practice11(p,'study');p.last='研读 '+technology.find(k=>k.id===read)?.name;
 }});
}
function continuity11(t,m){
 const all=t.transmission11??={},n={};
 for(const p of m)for(const [k,v] of Object.entries(p.lore11||{}))if(v>=1)n[k]=(n[k]||0)+1;
 for(const id of [...t.knowledge]){
  const a=all[id]??={since:day,empty:0};
  if(a.archive&&!buildings.some(b=>b.id===a.archive&&['school','academy'].includes(b.type)))delete a.archive;
  a.keepers=n[id]||0;
  if(a.keepers||a.archive){a.empty=0;a.practiceGap153=false;continue;}
  a.empty++;
  const k=technology.find(x=>x.id===id);if(!k)continue;
  if(a.empty===1)trace11(t,'传承风险',k.name+' 缺少传人和有效馆藏','已掌握知识保留，仍须满足使用条件');
  if(a.empty>=60&&!a.practiceGap153){
   a.practiceGap153=true;
   trace11(t,'传承中断',k.name+' 连续 '+a.empty+' 天没有传人和有效馆藏','科技不重锁；实际生产仍取决于工人、设备与材料。');
  }
 }
}
// One documented civilian sample can travel with any actual contact.
function openMasonryNote11(t,u,p,q){
 if(!t||!u||!p?.alive||!q?.alive||t.id===u.id||
   t.knowledge.includes('masonry')||t.laws?.foundation||t.laws?.elastic||
   !u.laws?.foundation||p.hunger||q.hunger||p.transit10||q.transit10||
   p.age<18||q.age<18||dist(p,q)>2||campaignAssignment(p)||campaignAssignment(q)||!transportLocalReachable(p,q,3))return false;
 const books=t.trials??={},rows=books.foundation??[];
 if(rows.length>0||t.masonryNote11)return false;
 const sample=(u.trials?.foundation||[]).find(r=>Number.isFinite(r.value)&&r.value>0&&typeof r.reading==='string');
 if(!sample)return false;
 books.foundation=[{...sample,day,id:q.id,x:q.x,y:q.y,reading:'异地实测副本 · '+sample.reading}];
 t.masonryNote11={day,source:u.id,author:sample.id,sourceDay:sample.day,carrier:q.id,reader:p.id};
 flow11('masonryNotes',1);
 civilizationEvent('公开科学',u.name+' 的砌体实验记录由 '+q.name+' 分享给 '+t.name+'；尚需两条本地观测。');
 worldTrace('公开科学',{subject:t.name,action:'研读外地砌体记录',reason:'实际见面；只接收一份带来源的民用实测记录。',links:{town:t.id,person:p.id,mentor:q.id}});
 return true;
}
function masonryExchangeChoice11(p,near,choices){
 const t=tribeOf(p);
 if(!t||p.age<18||p.food<4||p.energy<.35||p.hunger||p.transit10||p.strikeUntil>=day||
    t.knowledge.includes('masonry')||t.laws?.foundation||t.laws?.elastic||
    t.masonryNote11||t.trials?.foundation?.length)return;
 for(const q of near){
  if(q.age<18||q.hunger||q.transit10||dist(p,q)>2||q.tribeId===t.id)continue;
  const u=tribeOf(q);
  if(!u?.laws?.foundation||!u.trials?.foundation?.length||!transportLocalReachable(p,q,3)||
     campaignAssignment(p)||campaignAssignment(q))continue;
  choices.push({name:'交换石工记录',score:t.knowledge.includes('metal')?12.4:11.2,
    reason:'附近居民愿公开实测资料；科研前置不因借阅而解锁',
    perform:()=>{if(openMasonryNote11(t,u,p,q))p.last='研读 '+u.name+' 的砌体实验';}});
  break;
 }
}
function contacts11(a,b,delta){
 if(delta<=0||a.tribeId==null||b.tribeId==null||a.tribeId===b.tribeId||dist(a,b)>2)return;
 for(const [q,p] of [[a,b],[b,a]]){
  const t=tribeOf(p),u=tribeOf(q);if(!t||!u)continue;
  openMasonryNote11(t,u,p,q);
  if((q.kind>=.55||(p.contacts?.[q.id]||0)>=2)&&q.energy>=.52&&p.energy>=.4&&
      culturalQualified(q)&&!culturalQualified(p)&&!q.transit10&&!p.transit10&&
      !campaignAssignment(p)&&!campaignAssignment(q)&&culturalMentorContact(q,p)){
   q.energy=Math.max(0,q.energy-.08);p.energy=Math.max(0,p.energy-.04);
   civilizationEvent('文化互学',p.name+' 向 '+u.name+' 的 '+q.name+' 当面练习晾种。');
  }
  if(relationOf(t.id,u.id)?.state==='战争')continue;
  const s=roots11(),key=q.id+'>'+t.id;if(s.contacts[key])continue;
  const k=availableTechnology(t).find(x=>u.knowledge.includes(x.id)&&q.lore11?.[x.id]>=1);
  if(!k)continue;
  s.contacts[key]=true;
  t.research[k.id]=Math.min(Math.max(k.cost*.75,t.research[k.id]||0),(t.research[k.id]||0)+.65);
  trace11(t,'交流',q.name+' 与 '+p.name+' 当面交流','获得'+k.name+'线索，仍需本地研究','contact:'+k.id);
 }
}
function split11(old,t,group){
 if(!old)return;
 // A departing household carries private possessions, never a copy of the treasury.
 const keys=new Set(group.flatMap(p=>Object.keys(p.lore11||{}).filter(id=>p.lore11[id]>=1)));
 function add(id){
  if(!old.knowledge.includes(id)||t.knowledge.includes(id))return;
  const k=technology.find(x=>x.id===id);if(!k)return;
  for(const dep of k.requires)add(dep);
  t.knowledge.push(id);
  for(const law of needed(k))if(old.laws?.[law])(t.laws??={})[law]={...old.laws[law]};
 }
 for(const id of keys)add(id);
 trace11(t,'迁出',group.length+' 人从 '+old.name+' 迁出','随身带来 '+t.knowledge.length+' 项技艺，原公库留在当地');
}
function custom11(t,m){
 const a=t.work11||{},scores={'山林猎户':(a.hunt||0)*3,'河谷耕作':(a.field||0)*4,'木作聚落':(a.wood||0)+(a.tools||0)*4,'河畔商贸':(a.market||0)*3,'口传学社':(a.teach||0)*2,'采集营地':a.food||0};
 const [name,score]=Object.entries(scores).sort((x,y)=>y[1]-x[1])[0];
 if(score>Math.max(6,(scores[t.culture]||0)*1.25)&&name!==t.culture){
  trace11(t,'风俗',t.culture+' 的劳动重心转变','形成「'+name+'」传统');t.culture=name;
 }
 for(const k in a)a[k]*=.98;
}
