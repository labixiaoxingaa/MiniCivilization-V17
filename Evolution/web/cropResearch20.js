'use strict';
// Fictional V12 crop model. A cultivar is an inventory lot, not an era-wide yield modifier.
const selectedRice20='researchRice';
function seedResearchCultivar(id){
 return id===selectedRice20?{label:'丰选稻（地方选育）',base:'rice',potential:1.32,water:1.36,dry:.72,chill:.82}:null;
}
function cropResearchBook20(t,create=false){
 if(!t)return null;
 return create?t.cropResearch20??={rows:[],shifts:[],series:[],created:0,shared:0,latest:null}:t.cropResearch20||null;
}
function cropResearchObserve20(h,site,t,detail){
 if(!t||!site||!Array.isArray(detail))return;
 const year=lifeBook().year,rows=detail.filter(x=>['rice',selectedRice20].includes(x.kind)&&x.sown>=(x.kind==='rice'?2:1)&&Number.isFinite(x.gross));
 if(!rows.length)return;
 const s=cropResearchBook20(t,true);
 const plot=ecoPlot(h,site,false);
 for(const x of rows){
  if(s.rows.some(r=>r.year===year&&r.field===h.id&&r.kind===x.kind))continue;
  s.rows.push({year,day,field:h.id,kind:x.kind,sown:x.sown,gross:x.gross,rate:x.gross/x.sown,
   work:(h.work||0)/Math.max(1,2*h.crop),water:x.moisture??plot?.adequacy??null,terrain:x.landType||farmCultivarTerrain(site)||''});
 }
 const a=s.rows.find(r=>r.year===year&&r.field===h.id&&r.kind==='rice'),b=s.rows.find(r=>r.year===year&&r.field===h.id&&r.kind===selectedRice20);
 if(a&&b&&b.sown>=2&&Math.min(a.work,b.work)>=.65&&!s.series.some(r=>r.year===year&&r.field===h.id)){
  s.series.push({year,day,field:h.id,control:a.rate,trial:b.rate,gain:b.rate-a.rate,water:b.water});
  if(s.series.length>30)s.series.shift();
  farmNote(h,'品种对照','同田普通稻每份种 '+a.rate.toFixed(1)+'，丰选稻 '+b.rate.toFixed(1)+'；仍以实收、实际留种为准。');
 }
 if(s.rows.length>72)s.rows.splice(0,s.rows.length-72);
}
function cropResearchEvidence20(s){
 if(!s)return [];
 return [...new Set(s.rows.filter(r=>r.kind==='rice'&&r.work>=.65&&r.gross>0&&r.terrain==='wetland').map(r=>r.year))];
}
function cropResearchReady20(t){return !!(t?.knowledge.includes('farming')&&t.knowledge.includes('irrigation')&&t.knowledge.includes('education'));}
function cropResearchAcademy20(p,t){
 return buildings.filter(b=>b.type==='academy'&&dist(p,b)<=14&&cellTribe(cellAt(b.x,b.y))?.id===t.id)
  .sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id)
  .find(b=>commuteOnSite(p,b)||transportLocalReachable(p,b,14));
}
function cropResearchReview20(p,t,academy){
 const s=cropResearchBook20(t);
 if(!s||s.verified||s.shifts.some(x=>x.day===day)||cropResearchEvidence20(s).length<2||
    !cropResearchReady20(t)||p.age<30||p.hunger||p.food<4.5||p.energy<.34||p.wood<.2||
    !academy||academy.type!=='academy'||!buildings.includes(academy)||
    cellTribe(cellAt(academy.x,academy.y))?.id!==t.id||!commuteOnSite(p,academy))return false;
 p.food-=.25;p.wood-=.2;p.energy-=.15;flow11('cropLabFood',.25);flow11('cropLabWood',.2);
 s.shifts.push({day,who:p.id,site:academy.id});
 p.last='在书院整理多季稻田记录';
 if(s.shifts.length>=2){
  s.verified={day,who:p.id,years:cropResearchEvidence20(s)};
  civilizationEvent('农艺',t.name+' 已整理两季湿田实收、完成两班现场选种研究；少量实体种子仍须在田间试种。');
 }
 return true;
}
function cropResearchConvert20(p,h,t,site){
 const s=cropResearchBook20(t),year=lifeBook().year,d=calendarDay();
 if(!s?.verified||!cropResearchReady20(t)||h.cropResearchSelected20===year||d<calendarGate169(57)||d>calendarEnd169(111)||
    p.home!==h.id||!p.alive||p.hunger||p.food<4.5||p.energy<.42||!site||!commuteOnSite(p,site)||
    farmCultivarTerrain(site)!=='wetland'||(farmSeedStock(h).rice||0)<2||
    (farmSeedStock(h)[selectedRice20]||0)>=2)return false;
 // Simulated seed selection keeps one lot out of two already-owned conventional lots.
 if(farmTakeSeed(h,'rice',2)!==2)return false;
 farmAddSeed(h,selectedRice20,1);
 h.cropResearchSelected20=year;p.energy-=.19;s.created++;
 p.last='从已有普通稻种中留下一小份丰选稻试验种';
 farmNote(h,'选育','实扣两份普通稻种，留下 1 份丰选稻试验种；其余淘汰损耗。',p.id);
 return true;
}
function cropResearchShareReady20(s){
 return s?.verified&&new Set(s.series.filter(x=>x.gain>0).map(x=>x.year)).size>=2;
}
function cropResearchLocalSeedRecipient20(p,t,source){
 const v=economy.valley;
 const candidates=buildings.filter(b=>b.type==='house'&&b.id!==source.id&&dist(b,source)<=8&&
  farmCultivarTerrain(b)==='wetland'&&cellTribe(cellAt(b.x,b.y))?.id===t.id&&v?.houses?.[b.id])
  .sort((a,b)=>dist(a,source)-dist(b,source)||a.id-b.id);
 return candidates.find(b=>{
  const h=v.houses[b.id];
  return registry.get(h.owner)?.alive&&registry.get(h.owner).home===b.id&&
   !(farmSeedStock(h)[selectedRice20]>0)&&transportLocalReachable(source,b,12);
 });
}
function cropResearchSeedTrip20(p,t,choices){
 const q=p.cropSeedPouch20,v=economy.valley;
 if(q){
  const destination=buildings.find(b=>b.id===q.destination),target=destination||buildings.find(b=>b.id===q.source);
  if(!target||!v?.houses?.[target.id]||!transportLocalReachable(p,target,16))return true;
  choices.push({name:'送交选育实种',score:10.1,reason:'提供自己已留的实体种子，实际到院才能入对方种仓',
   perform:()=>{
    if(!commuteOnSite(p,target))moveToward(p,target.x,target.y,2,'walk');
    if(!commuteOnSite(p,target)||p.cropSeedPouch20!==q)return;
    const h=v.houses[target.id];if(!h||!farmAddSeed(h,selectedRice20,q.n))return;
    delete p.cropSeedPouch20;
    if(destination){const s=cropResearchBook20(t,true);s.shared=(s.shared||0)+q.n;
     farmNote(h,'换种','实际收到 1 份同乡推广的丰选稻种，下次春播才能使用。',p.id);}
   }});
  return true;
 }
 const s=cropResearchBook20(t),h=v?.houses?.[p.home],year=v?.year;
 if(!cropResearchShareReady20(s)||!h||h.owner!==p.id||h.cropSeedExportYear20===year||
     calendarDay()<calendarGate169(63)||calendarDay()>calendarEnd169(111)||(farmSeedStock(h)[selectedRice20]||0)<4)return false;
 const b=buildings.find(b=>b.id===h.id);
 if(!b||!commuteOnSite(p,b))return false;
 const to=cropResearchLocalSeedRecipient20(p,t,b);
 if(to)choices.push({name:'带选育种去邻院',score:8.6,reason:'同田两季有实收优势，本院仍留至少三份才分给邻院',
  perform:()=>{
   if(p.cropSeedPouch20||!commuteOnSite(p,b)||h.cropSeedExportYear20===year||
      (farmSeedStock(h)[selectedRice20]||0)<4||farmTakeSeed(h,selectedRice20,1)!==1)return;
   h.cropSeedExportYear20=year;p.cropSeedPouch20={destination:to.id,source:b.id,n:1,day};
  }});
 return false;
}
function cropResearchChoices20(p,choices){
 if(!p.alive||p.age<30||p.hunger||p.food<4.5||p.energy<.34||lineageInTransit(p)||p.transit10||campaignAssignment(p))return;
 const t=tribeOf(p),s=cropResearchBook20(t);
 if(!s||!cropResearchReady20(t))return;
 if(cropResearchSeedTrip20(p,t,choices))return;
 if(!s.verified&&p.wood>=.2&&!s.shifts.some(x=>x.day===day)&&cropResearchEvidence20(s).length>=2&&
    (residentTalent19(p)==='科研'||p.role===5||educationOf(p)>=1.5)){
  const b=cropResearchAcademy20(p,t);
  if(b)choices.push({name:'书院选育研究',score:10.1+(residentTalent19(p)==='科研'?.7:0),
   reason:'比对不同季节的真实稻田记录，现场出工，不直接增加任何粮食',
   perform:()=>{if(!commuteOnSite(p,b))moveToward(p,b.x,b.y,2,'walk');cropResearchReview20(p,t,b);}});
 }
 if(!s.verified||calendarDay()<calendarGate169(57)||calendarDay()>calendarEnd169(111)||p.energy<.42||!p.home)return;
 const h=economy.valley?.houses?.[p.home],b=buildings.find(x=>x.id===p.home);
 if(!h||!b||h.cropResearchSelected20===lifeBook().year||farmCultivarTerrain(b)!=='wetland')return;
 const seed=farmSeedStock(h);
 if((seed.rice||0)>=2&&(seed[selectedRice20]||0)<2&&transportLocalReachable(p,b,6)){
  choices.push({name:'田间留选种',score:8.9,reason:'从本院现有普通稻种筛选，只保留少量实体试验种',
   perform:()=>{if(!commuteOnSite(p,b))moveToward(p,b.x,b.y,2,'walk');cropResearchConvert20(p,h,t,b);}});
 }
}
function cropResearchSummary20(){
 const list=tribes.map(t=>[t,cropResearchBook20(t)]).filter(([,s])=>s);
 return {programs:list.map(([t,s])=>({town:t.name,years:cropResearchEvidence20(s).length,work:s.shifts.length,
   verified:s.verified?.day??null,created:s.created,shared:s.shared||0,compared:s.series.length,positive:s.series.filter(x=>x.gain>0).length,
   latest:s.series.at(-1)||null}))};
}
