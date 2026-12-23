'use strict';
function residencyBook26(){return economy.residency26??={adults:0,children:0,last:[]};}
function residencyRemnant26(p){const old=tribeOf(p);if(!old)return null;let n=0;for(const q of people)if(q.alive&&q.tribeId===old.id&&++n===3)return null;return old;}
function residencyUnattached26(p){return p?.alive&&(p.tribeId==null||residencyRemnant26(p))&&p.health>20&&!p.urbanMove&&!p.transit10&&!lineageInTransit(p);}
function residencyLink26(p,q){
 if(q.age<30||q.hunger||q.health<35||q.food<1.5||q.transit10||lineageInTransit(q)||!q.tribeId||!q.alive)return null;
 const same=!!p.home&&p.home===q.home;
 const family=p.partner===q.id||isFamily(p,q);
 const t=tribeOf(q),home=lineageDwelling(p.home);
 const local=home?cellTribe(cellAt(home.x,home.y)):cellTribe(cellAt(p.x,p.y));
 const remnant=p.tribeId!=null;
 if(!t||local&&local.id!==t.id&&!family&&local.id!==p.tribeId||dist(p,q)>18&&!same)return null;
 const contacts=Math.max(p.contacts?.[q.id]||0,q.contacts?.[p.id]||0);
 const good=(q.relations?.[p.id]??.5)>=.62;
 if(!(same&&(family||contacts>=3||q.trust>=.52)||family&&dist(p,q)<=12||(remnant||local?.id===t.id)&&contacts>=4&&good)||!polityCanGovern24(t))return null;
 return {t,q,label:same&&family?'同住亲属担保':family?'亲属担保':same?'同住居民担保':'长期往来的邻里担保',rank:(same?5:0)+(family?7:0)+(local?.id===t.id?2:0)-dist(p,q)*.2};
}
function residencyApply26(p,offer){
 if(!residencyUnattached26(p)||p.age<30||p.hunger>=2||p.food<1.6||p.energy<.22)return false;
 const link=residencyLink26(p,offer.q);
 if(!link||link.t.id!==offer.t.id)return false;
 const {t,q}=link,from=tileKey(p.x,p.y),to=tileKey(q.x,q.y);
 const path=from===to?[from]:travelPath(from,to,1);
 if(!path.length||path.length>24){p.last='投靠受阻：没有可达的担保人';return false;}
 if(path.length>3){
  moveToward(p,q.x,q.y,3,'walk');p.last='前往本地担保人处办理登记';return false;
 }
 const b=residencyBook26(),joined=[];
 const accept=(r,kind)=>{
  const old=tribeOf(r);
  if(old){const origin=r.formerSettlements26??=[];if(!origin.some(x=>x.id===old.id))origin.push({id:old.id,name:old.name,day});}
  setResidentTown17(r,t.id);r.rethink=true;r.plan=null;
  r.residency26={day,town:t.id,sponsor:q.id,home:r.home??null,kind,former:old?.id??null};
  joined.push(r.id);b[kind]++;
 };
 accept(p,'adults');
 for(const r of people){
  if(!residencyUnattached26(r)||r.age>=30||!r.home||r.home!==p.home||!r.parents?.includes(p.id))continue;
  const guardians=r.parents.map(id=>registry.get(id)).filter(g=>g?.alive);
  if(guardians.some(g=>g.tribeId!==t.id||g.home!==r.home||g.urbanMove||lineageInTransit(g)))continue;
  accept(r,'children');
 }
 p.last='由 '+q.name+' 担保，加入 '+t.name;
 b.last.unshift({day,town:t.id,sponsor:q.id,joined,home:p.home??null});if(b.last.length>20)b.last.length=20;
 worldTrace('归属',{subject:t.name,action:'居民自愿登记归属',reason:link.label+'；身份登记不改住所、地契或库存。',delta:{residents:joined.length},links:{town:t.id,person:p.id,sponsor:q.id,home:p.home??null}});
 return true;
}
function residencyChoices26(p,choices){
 if(day<=5||!residencyUnattached26(p)||p.age<30||p.hunger>=2||p.food<1.6||p.energy<.22)return;
 const options=people.map(q=>residencyLink26(p,q)).filter(Boolean).sort((a,b)=>b.rank-a.rank||a.q.id-b.q.id);
 for(const offer of options.slice(0,6)){
  const from=tileKey(p.x,p.y),to=tileKey(offer.q.x,offer.q.y);
  if(from!==to){const path=travelPath(from,to,1);if(!path.length||path.length>24)continue;}
  choices.push({name:'投靠聚落',score:p.hunger?6.1:Math.min(13.1,9.5+.28*offer.rank),fixedScore:true,
   reason:offer.label+'，本人自愿登记，不要求搬家',perform:()=>residencyApply26(p,offer)});
  return;
 }
}
function residencySummary26(){
 const b=economy.residency26;
 return {adults:b?.adults||0,children:b?.children||0,unattached:people.filter(p=>p.alive&&p.tribeId==null).length,
  remnants:activeTribes().map(t=>livingMembers(t).length).filter(n=>n<3).reduce((n,m)=>n+m,0)};
}
