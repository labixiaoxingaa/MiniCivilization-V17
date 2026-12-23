()=>{const G=householdGroups(),out={day,yearDay:calendarDay(),pop:people.length,towns:{},totals:farmIndustrialMetrics22()},rng=random.state();
for(const t of activeTribes()){
 const a={tech:['farming','machinery','power'].every(k=>t.knowledge.includes(k)),shop:industrialWorkshopReady11(t),batch:!!farmIndustrialGate22(t),kwhGenerated:t.grid?.kwh||0,directKwh:t.grid?.delivered||0,farmResidual:t.farmPowerSpare22?.kwh||0,spareStations:t.farmPowerSpare22?.stations?.length||0,metalTools:t.stock?.metalTools||0,realInstall:0,actualRigHouses:0,houseSeason:0,laborDemand:0,skilledFed:0,toolsKit:0,physicallyConnected:0,allExceptPower:0,allExceptKit:0,siteReady:0},ex=[];
 for(const [id,m] of G){
  const h=lifeBook().houses[id],b=lineageDwelling(id);if(!h||!b)continue;
  const p=m.filter(p=>p.tribeId===t.id&&p.alive&&p.age>=30);if(!p.length)continue;
  if(h.land?.farmRig22)a.actualRigHouses++;
  if(!(h.crop>=5&&calendarDay()<=calendarEnd169(48)))continue;a.houseSeason++;
  if(farmVacancy(h)<2)continue;a.laborDemand++;
  const ok=p.filter(p=>!p.hunger&&p.food>=2*foodNeed(p)&&p.energy>=.4&&(p.role===2||p.skill>=3||(p.practice11?.field||0)>=4));
  if(!ok.length)continue;a.skilledFed++;
  const kit=ok.some(p=>farmKit182(p,h,b,3,2)),power=!!farmSparePower182(t,b),here=ok.some(p=>farmKit182(p,h,b,3,2)&&commuteOnSite(p,b)),status=ok.filter(p=>farmIndustrialStatus22(h,p,b)==='install');
  if(kit)a.toolsKit++;if(power)a.physicallyConnected++;if(kit&&a.batch)a.allExceptPower++;if(power&&a.batch)a.allExceptKit++;if(here&&power&&a.batch)a.siteReady++;if(status.length)a.realInstall++;if(ex.length<3&&(kit||power))ex.push({house:id,readyWorkers:ok.length,kit,reachablePower:power,eligibleWorkers:status.length});
 }
 a.examples=ex;out.towns[t.id]=a;
}if(random.state()!==rng)throw Error('observer changed RNG');return out;}