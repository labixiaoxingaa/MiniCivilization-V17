'use strict';
// In-world residue ledger. Straw isn't grain, never counts toward emergency food or seed.
function farmSoilBook21(h,create=false){
 if(!h)return null;
 return create?h.soilCycle21??={residue:0,returnQueue:[],lastDay:null,applied:0,loss:0,recovered:0}:h.soilCycle21||null;
}
function farmResidueRecord21(h,site,t,rows){
 const year=lifeBook().year;
 if(!site||!Array.isArray(rows)||h.soilCycle21?.lastHarvest===year)return;
 const grown=totalOf(rows,x=>Math.max(0,x.gross||0));
 if(grown<=0)return;
 const s=farmSoilBook21(h,true);
 const amount=Math.min(10,Math.floor(grown*.18*100+1e-9)/100);
 if(!amount)return;
 const added=Math.min(Math.max(0,14-s.residue),amount);
 s.lastHarvest=year;s.residue+=added;
 flow11('soilResidueFromHarvest',added);
}
function farmSoilDay21(h,site){
 const s=farmSoilBook21(h);
 if(!site||!s||s.lastDay===day||!(s.residue>0||s.returnQueue.length))return;
 s.lastDay=day;
 if(s.residue>0){
  const loss=Math.min(s.residue,s.residue*.006);
  s.residue-=loss;s.loss+=loss;flow11('soilResidueLost',loss);
 }
 const field=farmHydrologySite(h,site),p=economy.ecology?.plots?.[h.id];
 // The old plot's amendments never magically move if a road is built over it.
 if(!p||p.x!==field.x||p.y!==field.y)return;
 const next=[];
 for(const entry of s.returnQueue){
  if(entry.x!==field.x||entry.y!==field.y||day-entry.day>160){
   flow11('soilOrganicSpoiled',entry.left);continue;
  }
  if(day<=entry.day||calendarDay()>calendarEnd169(90)||frost||drought||(roots11().moist??0)<.46){
   next.push(entry);continue;
  }
  const decay=Math.min(entry.left,.25);
  const benefit=Math.min(decay*.045,Math.max(0,p.capacity-p.soil));
  p.soil+=benefit;s.recovered+=benefit;entry.left-=decay;
  flow11('soilOrganicDecayed',decay);flow11('soilRestored',benefit);
  if(entry.left>.0000001)next.push(entry);
 }
 s.returnQueue=next;
}
function farmSoilReturn21(p,h,site){
 const s=farmSoilBook21(h),d=calendarDay();
 if(!s||s.residue<1.8||s.lastApplied===day||h.crop>0||d<calendarGate169(64)||d>calendarEnd169(89)||
  !p.alive||p.age<30||p.home!==h.id||p.hunger||p.food<4.5||p.energy<.45||lineageInTransit(p)||p.transit10||
  s.returnQueue.length>=2||!site)return false;
 const field=farmHydrologySite(h,site),plot=economy.ecology?.plots?.[h.id];
 if(!plot||plot.x!==field.x||plot.y!==field.y||plot.soil>=plot.capacity*.83||
   p.x!==field.x||p.y!==field.y)return false;
 s.lastApplied=day;s.residue-=1.8;s.applied+=1.8;p.energy-=.18;
 s.returnQueue.push({day,x:field.x,y:field.y,left:1.8,worker:p.id});
 flow11('soilResidueReturned',1.8);
 farmNote(h,'秸秆还田','现场归还 1.8 份已收秸秆；要等暖湿天气逐步分解，今日地力不凭空上涨。',p.id);
 p.last='把收成留下的秸秆还到实际耕地';
 return true;
}
function farmSoilChoices21(p,choices){
 if(!p.home||!p.alive||p.age<30||p.hunger||p.food<4.5||p.energy<.45||lineageInTransit(p)||p.transit10||campaignAssignment(p))return;
 const d=calendarDay();if(d<calendarGate169(64)||d>calendarEnd169(89))return;
 const h=economy.valley?.houses?.[p.home],s=farmSoilBook21(h);
 if(!s||h.crop>0||s.residue<1.8||s.lastApplied===day||s.returnQueue.length>=2)return;
 const site=buildings.find(b=>b.id===p.home),plot=economy.ecology?.plots?.[p.home];
 if(!site||!plot||plot.soil>=plot.capacity*.83)return;
 const field=farmHydrologySite(h,site);
 if(!transportLocalReachable(p,field,8))return;
 choices.push({name:'农闲还田',fixedScore:true,score:7.3+(p.role===0?1.8:0)+(1-plot.soil/plot.capacity)*2,
  reason:'用已收秸秆修复贫瘠田地；耗当日劳动，不动粮仓和种仓',
  perform:()=>{if(p.x!==field.x||p.y!==field.y)moveToward(p,field.x,field.y,2,'walk');farmSoilReturn21(p,h,site);}});
}
function farmSoilSummary21(){
 const h=Object.values(economy.valley?.houses||{}),totals=economy.origins11?.totals||{};
 return {standing:totalOf(h,x=>x.soilCycle21?.residue||0),returned:totals.soilResidueReturned||0,
  collected:totals.soilResidueFromHarvest||0,decayed:totals.soilOrganicDecayed||0,
  soil:totals.soilRestored||0,awaiting:totalOf(h,x=>totalOf(x.soilCycle21?.returnQueue||[],r=>r.left))};
}
