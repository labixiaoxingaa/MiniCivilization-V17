'use strict';
// An already-created song or story is documented once, not copied into sale inventory.
function cultureLifeBook148(){return economy.cultureLife148??={next:1,works:{},shows:{},towns:{},history:[],performed:0,attendances:0,traditions:0,expired:0};}
function cultureLifeTown148(id){return cultureLifeBook148().towns[id]??={id:+id,works:0,performed:0,attendances:0,traditions:0,expired:0};}
function cultureArchiveWork148(p,t){
 if(!p?.alive||!t||p.tribeId!==t.id||p.age<18)return false;
 const b=cultureLifeBook148();
 if(Object.values(b.works).some(w=>w.author===p.id))return false;
 const id=b.next++,w=b.works[id]={id,author:p.id,town:t.id,created:day,name:p.name+'的乡土歌谣',last:-100,holders:{[p.id]:{practice:2,day}}};
 cultureLifeTown148(t.id).works++;
 cultureLifeTrace148(t,p,'登记既有作品','作者实际完成创作，仅登记一份可追溯的歌谣，不发放可交易物品。',w.id);
 return true;
}
function cultureLifeTrace148(t,p,action,reason,work,site=null,delta={}){
 const b=cultureLifeBook148();b.history.unshift({day,town:t?.id??null,person:p?.id??null,action,reason,work,site:site?.id??null,delta});
 b.history.length=Math.min(100,b.history.length);
 worldTrace('文化生活',{subject:p?.name||t?.name||'地方文化',action,reason,delta,links:{town:t?.id,person:p?.id,site:site?.id,work}});
}
function cultureAt148(p,site){
 return !!site&&['council','market','academy'].includes(site.type)&&buildings.includes(site)&&commuteOnSite(p,site);
}
function cultureFree148(p,need=.36){
 return culturalAvailable(p,need)&&p.health>=40&&!p.transit10&&!p.urbanMove;
}
function cultureArrange148(t){
 const b=economy.cultureLife148;if(!b||b.shows[t.id])return false;
 const m=livingMembers(t).filter(p=>p.age>=10&&cultureFree148(p)),performers=m.filter(p=>p.age>=18);
 if(m.length<3||!performers.length)return false;
 const sites=buildings.filter(site=>['market','council','academy'].includes(site.type)&&cellTribe(cellAt(site.x,site.y))?.id===t.id);
 for(const w of Object.values(b.works).filter(w=>day-w.last>=8).sort((a,c)=>a.last-c.last||a.id-c.id)){
  for(const p of performers.filter(p=>w.holders[p.id]?.practice>=2)){
   const venue=sites.filter(site=>dist(p,site)<=12&&lineagePath(p,site).length)
    .sort((a,c)=>dist(p,a)-dist(p,c)||a.id-c.id)
    .find(site=>m.filter(q=>q!==p&&dist(q,site)<=12&&lineagePath(q,site).length).length>=2);
   if(!venue)continue;
   b.shows[t.id]={town:t.id,work:w.id,host:p.id,site:venue.id,opened:day,until:day+7,ready:-1,requests:{},capacity:4};
   cultureLifeTrace148(t,p,'筹备公益展演','作品和传人均已存在；免费开放四席，只有当天到场并参与才记。',w.id,venue);
   return true;
  }
 }
 return false;
}
function cultureStage148(p,j){
 const s=buildings.find(b=>b.id===j.site),t=tribes.find(q=>q.id===j.town);
 if(!t||!cultureFree148(p)||!cultureAt148(p,s)||p.tribeId!==j.town||cellTribe(cellAt(s.x,s.y))?.id!==t.id||day>j.until)return false;
 if(p.id===j.host){j.ready=day;return true;}
 if(p.age<10||j.requests[p.id]===day||Object.values(j.requests).filter(d=>d===day).length>=j.capacity)return false;
 j.requests[p.id]=day;return true;
}
function cultureAuthorChoices148(p,choices){
 const t=tribeOf(p);if(!t||p.age<18||p.food<4||!cultureFree148(p,.53)||
   (p.curiosity||0)<.66&&p.goal!=='精进手艺'||!p.home||!creativeChoiceScore26(p))return;
 const b=economy.cultureLife148;
 if(b&&Object.values(b.works).some(w=>w.author===p.id))return;
 const home=lineageDwelling(p.home);
 if(!home||dist(p,home)>9||!lineagePath(p,home).length)return;
 choices.push({name:'排练乡土歌谣',score:7.4+(p.curiosity||0)*.95,reason:'有空余体力与口粮，在真实住所完成本班创作',perform:()=>{
  if(!commuteOnSite(p,home)){moveToward(p,home.x,home.y,3,'walk');p.last='步行回家准备创作';return;}
  createAction(p);
 }});
}
function cultureLifeChoices148(p,choices){cultureAuthorChoices148(p,choices);
 const j=economy.cultureLife148?.shows[p.tribeId];
 if(!j||day>j.until||day<=j.opened||!cultureFree148(p)||p.age<10)return;
 const s=buildings.find(b=>b.id===j.site);
 if(!s||dist(p,s)>12||!lineagePath(p,s).length)return;
 const host=p.id===j.host;
 const b=economy.cultureLife148,w=b.works[j.work],practice=w?.holders[p.id]?.practice||0;
 if(!host&&practice>=2&&day-(w.holders[p.id].day||0)<25)return;
 if(!host&&Object.values(j.requests).filter(d=>d===day).length>=j.capacity)return;
 choices.push({name:host?'公益展演':'到场练习歌谣',score:host?8.4:7.45+(p.curiosity||0)*.65,reason:'到场使用真实场地；听唱练习耗用本班时间，不扣票钱',perform:()=>{
  if(!cultureAt148(p,s)){moveToward(p,s.x,s.y,3,'walk');p.last='步行到公益展演';return;}
  if(cultureStage148(p,j))p.last=host?'在场准备主持':'在场报名参与';
 }});
}
function cultureLifeClose148(){
 const b=economy.cultureLife148;if(!b)return;
 for(const j of Object.values(b.shows)){
  const w=b.works[j.work],p=registry.get(j.host),site=buildings.find(s=>s.id===j.site),t=tribes.find(x=>x.id===j.town);
  if(!t||!w||!p?.alive||p.tribeId!==j.town||!site||cellTribe(cellAt(site.x,site.y))?.id!==t.id||day>j.until){
   delete b.shows[j.town];b.expired++;cultureLifeTown148(j.town).expired++;
   cultureLifeTrace148(t,p,'未举行','场地或主持失效，或期限内没有师生同日确实到场；不给参与记录。',j.work,site);
   continue;
  }
  if(j.ready!==day||!cultureFree148(p,.30)||!cultureAt148(p,site))continue;
  const attendees=Object.entries(j.requests).filter(([,d])=>d===day).map(([id])=>registry.get(+id)).filter(q=>
    q?.id!==p.id&&q?.tribeId===t.id&&cultureFree148(q,.27)&&cultureAt148(q,site)).slice(0,j.capacity);
  if(!attendees.length)continue;
  p.energy=Math.max(0,p.energy-.13);practice11(p,'culture');
  for(const q of attendees){
   q.energy=Math.max(0,q.energy-.08);
   const h=w.holders[q.id]??={practice:0,day};
   if(h.practice<2&&++h.practice===2){b.traditions++;cultureLifeTown148(t.id).traditions++;}
   h.day=day;practice11(q,'culture');
   memory(q,'在公共场地亲自练习 '+w.name);
  }
  w.last=day;b.performed++;b.attendances+=attendees.length;
  const stats=cultureLifeTown148(t.id);stats.performed++;stats.attendances+=attendees.length;
  cultureLifeTrace148(t,p,'实际展演与传习','作者或传人、听众在同日真正到场；每人消耗练习时间与体力，原作品仅有一份。',w.id,site,{attendees:attendees.length});
  delete b.shows[t.id];
 }
 if(day%5===0)for(const t of activeTribes())cultureArrange148(t);
}
function cultureLifeSummary148(){
 const b=economy.cultureLife148;
 return {works:Object.keys(b?.works||{}).length,open:Object.keys(b?.shows||{}).length,performed:b?.performed||0,
  attendances:b?.attendances||0,traditions:b?.traditions||0,expired:b?.expired||0,
  towns:Object.values(b?.towns||{}).map(x=>({...x})),recent:(b?.history||[]).map(x=>({...x,delta:{...x.delta}}))};
}
