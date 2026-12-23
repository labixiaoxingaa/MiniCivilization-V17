variant=>{
 const yes=variant==='candidate',ok=(c,s)=>{if(!c)throw Error(s)},out=[];
 for(const t of activeTribes().slice(0,2)){
  const a=t.modern16,host=hosts16(t).find(b=>b.type==='workshop')||hosts16(t).find(b=>b.facility16),old=buildings.find(b=>b.id===a.sites.wafer.id);
  const x0=old.x,y0=old.y,oldId=old.id,plan=sitePlot16(t,'wafer',host,a);
  const station=plan&&buildings.find(b=>b.id===plan.station214);
  const providers=buildings.filter(z=>distributionSite163(z)&&v9SiteTown(z)===t.id);
  const alternativeOrigins=[];
  if(t.id===2){
   const anchors=[old,...hosts16(t).filter(h=>h.facility16&&h.id!==old.id).sort((v,w)=>dist(v,old)-dist(w,old))].slice(0,4);
   for(const anchor of anchors){
    const p=sitePlot16(t,'wafer',anchor,a),v=p&&{...p,id:'verify214:'+tileKey(p.x,p.y)};
    const costs=v?providers.map(st=>v10ConnectedUtility(st,v,22)).filter(Number.isFinite):[];
    alternativeOrigins.push({origin:anchor.id,plot:p?[p.x,p.y]:null,poweredRoad:costs.length?Math.min(...costs):null});
   }
  }
  const beforeSite=a.sites.wafer.id;
  ok(old.x===x0&&old.y===y0&&old.id===beforeSite,'no automatic movement of old factory');
  // Isolated replacement-investment opportunity: leave original footprint standing;
  // mark its line retired and isolate that one contemplated commission. No new grant by the plugin.
  delete a.sites.wafer;old.facility16.displaced=true;
  const book=plantBook16(a);book.review=0;book.pending={};book.relocate={};book.retry=Object.fromEntries(Object.keys(lines16).filter(k=>k!=='wafer').map(k=>[k,day+100]));
  Object.assign(a.inventory,{part:1,wire:2,steel:1});const jobs=[];
  plantConstruction16(t,a,host,jobs,new Set());
  const job=jobs.find(j=>j.key==='wafer'),b=job&&buildings.find(b=>b.id===job.site);
  if(yes&&t.id===1)ok(!plan&&!job&&a.inventory.part===1&&a.inventory.steel===1&&a.inventory.wire===2,'no admissible serviced plot: no construction or resource debit');
  if(yes&&t.id===2)ok(station&&b&&v10ConnectedUtility(station,b,22)<Infinity&&a.inventory.steel===0&&a.inventory.wire===0&&a.inventory.part===0,'full footprint validated before bill of materials');
  ok(old.x===x0&&old.y===y0&&buildings.includes(old),'old factory never moved/disappeared');
  const actualCosts=b?providers.map(st=>v10ConnectedUtility(st,b,22)).filter(Number.isFinite):[];
  out.push({town:t.id,alternativeOrigins,old:oldId,plan:plan&&[plan.x,plan.y],station:station?.id??null,newProject:b?.id??null,verifiedRoute:actualCosts.length?Math.min(...actualCosts):null,materialAfter:[a.inventory.steel,a.inventory.wire,a.inventory.part],reason:book.reasons.wafer,oldStayed:true});
 }
 return out
}