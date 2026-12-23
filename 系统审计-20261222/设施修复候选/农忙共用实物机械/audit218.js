'use strict';
const observeRig218={rows:[],activePeaks:[],work:[],meters:[]},peakSeen218=new Set();
function farmAssets218(){return economy.firms.filter(f=>['food','wood'].includes(f.sector)&&f.rig164?.uses>0&&f.rig164?.order1604>0);}
function farmProfile218(){
 let assets=farmAssets218(),row={day,d:calendarDay(),towns:[],assets:[],count:{},peaks:[]};const inc=k=>row.count[k]=(row.count[k]||0)+1;
 for(const t of activeTribes()){const a=t.modern16||{},i=a.totals||{};row.towns.push({t:t.id,ordered:i.rigOrders1604||0,sign:i.rigSales||0,used:i.rigShifts||0,part:a.inventory?.part||0});}
 for(const f of assets){const b=buildingById182(cellAt(f.x,f.y)?.building);const t=tribes.find(t=>t.id===f.tribe);row.assets.push({id:f.id,sector:f.sector,owner:f.owner,site:b?.id??null,t:f.tribe,uses:f.rig164.uses,order:f.rig164.order1604,lastInst:f.rig164.day,firmKwh:f.powerDelivered10||0,possibleWire:buildings.filter(x=>distributionSite163(x)&&v9SiteTown(x)===f.tribe&&b&&Number.isFinite(v10ConnectedUtility(x,b,20))).map(x=>x.id),workers:people.filter(p=>p.commute?.firm===f.id&&p.commute.day===day&&p.commute.status==='working').length});}
 for(const [id,m] of householdGroups()){const h=lifeBook().houses[id],b=buildingById182(id);if(!h||!b||h.crop<3||farmVacancy(h)<2)continue;inc('workGap');for(const p of m.filter(q=>q.alive&&q.age>=30&&!q.hunger&&q.food>=2*foodNeed(q)&&q.energy>=.4&&(q.role===2||q.skill>=3||(q.practice11?.field||0)>=4))){
 const t=tribeOf(p);if(!t||!farmIndustrialGate22(t))continue;inc('skilledWorker');const cash=discretionaryCash148(p);if(cash>=1)inc('canProtectAndPay');
 const basic=h.land?.implement,extra=basic?.uses>0?(basic.metal?2:1):0;const plots=assets.filter(f=>f.tribe===t.id&&dist(b,f)<=18).map(f=>{const path=farmMachineRoute1604(t,b,f);return {f:f.id,steps:path?path.length-1:null,firmKwh:f.powerDelivered10||0,wear:f.rig164.uses};}).filter(x=>x.steps!==null).sort((u,v)=>u.steps-v.steps);
 const actual=farmHydrologySite(h,b);row.peaks.push({h:id,p:p.id,t:t.id,crop:h.crop,def:Math.round(farmVacancy(h)*10)/10,extra,cash:Math.round(cash*1000)/1000,x:b.x,y:b.y,field:[actual.x,actual.y],on:commuteOnSite(p,b),day:day,plots});if(plots.length)inc('nearRun');if(plots.some(x=>x.steps<=12)&&cash>=1&&extra<2)inc('fundedNear');}}
 return row;
}
function monitor218(){
 const old=workField;workField=function(p,h){const b=buildingById182(h.id);observeRig218.work.push({day,h:h.id,p:p.id,t:p.tribeId,gap:farmVacancy(h),onsite:!!b&&commuteOnSite(p,b),cash:Math.round(discretionaryCash148(p)*1000)/1000,crop:h.crop});return old.apply(this,arguments);};
 const base=v10AllocatePower;v10AllocatePower=function(){const r=base.apply(this,arguments);for(const f of farmAssets218())if(f.powerDelivered10>0)observeRig218.meters.push({day,f:f.id,order:f.rig164.order1604,kwh:f.powerDelivered10});return r;};
}