'use strict';
// Physical handoff at a shared-clock phase boundary (not on payment and not on a timer).
// The late ledger can consume this qualified work; it must still run every source,
// connection, capacity, actual load, currency, material and energy guard.
function infraAfterPhase212(phase){
 if(phase!=='day'&&phase!=='eve')return;
 const used=new Set();for(const b of buildings.filter(distributionSite163)){
  const s=v10UtilitySite(b),p=registry.get(s.staff);
  if(s.handoff212?.day===day){used.add(s.handoff212.person);continue;}
  if(s.day!==day||!p?.alive||used.has(p.id)||p.tribeId!==v9SiteTown(b)||!commuteOnSite(p,b))continue;
  // One physically completed shift per operator/day, no double credit across stations.
  if(p.gridHandoff212?.day===day&&p.gridHandoff212.site!==b.id)continue;
  s.handoff212={day,phase,site:b.id,person:p.id};p.gridHandoff212={day,site:b.id};
  used.add(p.id);
 }
 // The engine moves only real vehicles, bills only actual boardings and validates the driver.
 v10TransitClose();
}
function infraGridOnSite212(p,b,s){
 if(!p?.alive||s.day!==day||s.staff!==p.id)return false;
 if(p.gridHandoff212?.day===day&&p.gridHandoff212.site!==b.id)return false;
 return commuteOnSite(p,b)||s.handoff212?.day===day&&s.handoff212.site===b.id&&s.handoff212.person===p.id&&p.gridHandoff212?.site===b.id;
}