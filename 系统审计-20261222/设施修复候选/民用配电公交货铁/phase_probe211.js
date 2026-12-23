(()=>{
 const book=window.phaseEvidence211={gridGate:{},gridDuty:{},busDuty:{},boardLoss:{},pickups:{},examples:[]},when={};
 const inc=(obj,k,n=1)=>obj[k]=(obj[k]||0)+n;
 let dates={},gridDaily=new Map(),busDaily=new Map();
 function capture(stage){
  if(dates.day!==day){dates={day};gridDaily=new Map();busDaily=new Map();}
  if(dates[stage])return;dates[stage]=true;
  for(const b of buildings.filter(distributionSite163)){
   const s=v10UtilitySite(b),p=registry.get(s.staff);if(s.day===day&&p?.alive&&commuteOnSite(p,b)){const z=gridDaily.get(b.id)||{};z[stage]=p.id;gridDaily.set(b.id,z);}
  }
  for(const l of Object.values(economy.transit10?.lines||{})){if(!l.active||l.dormant143)continue;const z=busDaily.get(l.id)||{};
   const driver=registry.get(l.driver),standby=registry.get(l.standby17?.id);
   z[stage]={driving:!!(l.dutyDay===day&&driver?.alive&&tileKey(driver.x,driver.y)===l.at),standby:!!(l.standby17?.day===day&&standby?.alive&&tileKey(standby.x,standby.y)===l.at),
   waits:Object.values(l.waiting142||{}).filter(w=>w.day===day&&w.stop===l.at&&registry.get(w.id)?.alive&&tileKey(registry.get(w.id).x,registry.get(w.id).y)===w.stop).length};busDaily.set(l.id,z);}
 }
 const turn=residentPhase182;residentPhase182=function(t,ph,cfg){if(ph==='eve')capture('day');if(ph==='night')capture('eve');return turn(t,ph,cfg);};
 let early=false;if(typeof infraAfterPhase212==='function'){const after=infraAfterPhase212;infraAfterPhase212=function(ph){early=true;try{return after(ph);}finally{early=false;}};}const close=v10TransitClose;v10TransitClose=function(){if(early)return close();capture('night');for(const l of Object.values(economy.transit10?.lines||{})){
   if(l.dutyDay!==day)continue;const z=busDaily.get(l.id)||{};inc(book.busDuty,'paidDays');
   if(v10PhysicalDriver142(l))inc(book.busDuty,'atClose');else {inc(book.busDuty,'absentAtClose');if(z.day?.driving||z.eve?.driving)inc(book.busDuty,'atPriorPhase');}
   if((z.day?.waits||z.eve?.waits)&&!z.night?.waits)inc(book.busDuty,'paidDay_realQueueDispersed');
   if((z.day?.driving&&z.day.waits||z.eve?.driving&&z.eve.waits)&&(!z.night?.driving||!z.night?.waits))inc(book.busDuty,'missedPhysicalRendezvous');}
  return close();};
 const boarding=v10Board142;v10Board142=function(l,dep,drv){
  for(const w of Object.values(l.waiting142||{}).filter(w=>w.day===day)){const p=registry.get(w.id),f=business(w.firm);
   const reason=w.stop!==dep||w.target!==l.target?'otherStop':!p?.alive?'dead':tileKey(p.x,p.y)!==dep?'leftStop':!f||p.finance?.job!==w.firm?'jobChanged':!shiftAvailable17(p,f)&&w.home17==null?'shiftUnavailable':p.hunger||p.food<2?'hungry':p.money<v10Fare142(l)?'fare':'atBoardingOpportunity';inc(book.pickups,reason);}
  return boarding(l,dep,drv);};
 const drop=v10DropPassenger;v10DropPassenger=function(l,p,ok){if(!ok){const q=p.transit10;inc(book.boardLoss,p.food<1.5||p.hunger?'food':lineageInTransit(p)||p.urbanMove?'residenceMove':q&&day-(q.lastMoved||q.boardDay)>3?'stalled':campaignAssignment(p)?'otherDuty':'lineOrContract');}return drop(l,p,ok);};
 const power=v10AllocatePower;v10AllocatePower=function(){for(const t of activeTribes()){if(!t.knowledge.includes('power')||!(t.grid?.kwh>0))continue;const bs=buildings.filter(b=>distributionSite163(b)&&v9SiteTown(b)===t.id);
   if(!bs.length){inc(book.gridGate,'positiveGenNoStation');if(t.stock.money<13)inc(book.gridGate,'cashBelow13');if(t.stock.wood<8)inc(book.gridGate,'woodBelow8');
     const issue=economy.civicProjects?.open?.[t.id];inc(book.gridGate,'open_'+(issue?issue.kind+(issue.kind==='utility10'?'_'+(issue.utility?.type||'?'):'')+'_'+issue.phase:'none'));continue;}
   for(const b of bs){const s=v10UtilitySite(b);if(s.day!==day||s.staff==null){inc(book.gridDuty,'noPaidShift');continue;}
    inc(book.gridDuty,'paidShifts');const p=registry.get(s.staff);if(p?.alive&&commuteOnSite(p,b))inc(book.gridDuty,'atClose');else {inc(book.gridDuty,'absentAtClose');const z=gridDaily.get(b.id);if(z?.day===s.staff||z?.eve===s.staff)inc(book.gridDuty,'physicallyAtPriorPhase');}}
 }return power();};
})();