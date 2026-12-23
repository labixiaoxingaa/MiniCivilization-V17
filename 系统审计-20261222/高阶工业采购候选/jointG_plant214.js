()=>{
 const ok=(x,m)=>{if(!x)throw Error(m)},near=(x,y)=>Math.abs(x-y)<1e-7;
 const t=provinceAdministrationTown25(2),s=provinceAdministrationTown25(5),a=t.modern16;
 const old=buildings.find(b=>b.id===a.sites.wafer.id),primary=hosts16(t).find(b=>b.type==='workshop')||hosts16(t).find(b=>b.facility16),station=buildings.find(b=>b.id===223);
 const gen=buildings.find(b=>b.type==='waterwheel'&&v9SiteTown(b)===t.id&&Number.isFinite(v10ConnectedUtility(station,b,22)));
 ok(old&&primary&&station&&gen&&window.industrialScale214,'D1830 town 2 & real source-station pair');
 const oldXY=[old.x,old.y],stationRoute=v10ConnectedUtility(station,gen,22);
 // A replacement project is deliberately contemplated; retire the old production slot
 // in this disposable checkpoint while leaving its real footprint/roads/territory standing.
 delete a.sites.wafer;old.facility16.displaced=true;
 const b=plantBook16(a);b.review=0;b.pending={};b.relocate={};
 b.retry=Object.fromEntries(Object.keys(lines16).filter(k=>k!=='wafer').map(k=>[k,day+100]));
 b.reasons.wafer='待料';a.missing=['steel'];a.inventory.steel=0;
 ok(amount16(t,'part')>=1&&amount16(t,'wire')>=2,'actual original machine parts and wire');
 const townXY=[t.x,t.y],sellXY=[s.x,s.y];if(routesDirty)networkChanged();
 const open=c=>c&&!c.water&&!c.building&&!roads.has(tileKey(c.x,c.y))&&dist(c,station)>26&&dist(c,primary)>26&&dist(c,gen)>26;
 const dst=cells.find(c=>open(c)&&(walkingEdges[tileKey(c.x,c.y)]||[]).some(e=>open(cells[e.key])&&dist(c,cells[e.key])<=1.01));
 ok(dst,'connected natural ground for the controlled supplier/buyer public stores');
 const c=cells[walkingEdges[tileKey(dst.x,dst.y)].find(e=>open(cells[e.key])&&dist(dst,cells[e.key])<=1.01).key];
 const k1=tileKey(c.x,c.y),k2=tileKey(dst.x,dst.y),territories=[territory[k1],territory[k2]];
 const quiet=buildings.filter(b=>['market','workshop'].includes(b.type)&&[s.id,t.id].includes(cellTribe(cellAt(b.x,b.y))?.id)).map(b=>[b,b.type]);
 for(const [b] of quiet)b.type='house';Object.assign(s,{x:c.x,y:c.y});Object.assign(t,{x:dst.x,y:dst.y});territory[k1]=s.id;territory[k2]=t.id;
 diplomacy[pairKey(s.id,t.id)]={state:'中立',score:50,since:0,tension:0};
 const sv=state16(s);sv.inventory.steel=4;const as=ensureStock(t),bs=ensureStock(s),supplierCash=bs.money;
 const pre={part:amount16(t,'part'),wire:amount16(t,'wire'),steel:0};economy.exports16={serial:0,active:[],ledger:[]};
 // Real cash sources for both procurement and wages are controlled separately from
 // power: no generation, station, fuel, feeder, station operator or industrial allocation is injected.
 as.money=fiscalCushion161(t,livingMembers(t))+13;const treasury0=as.money;
 while((day+t.id)%6)day++;offers16(t,[t,s]);const o=shipments16().active[0];ok(o&&o.goods==='steel'&&o.n===1&&o.money===o.price&&o.price>0,'actual priced one-unit consignment');
 ok(amount16(t,'steel')===0&&sv.inventory.steel===3,'seller debited without early receipt');
 for(let i=0;shipments16().active.length&&i<18;i++){day++;shipments16().active=shipments16().active.filter(delivery16);}
 ok(!shipments16().active.length&&amount16(t,'steel')===1&&near(bs.money-supplierCash,o.price),'cash revenue and cargo signed');
 Object.assign(t,{x:townXY[0],y:townXY[1]});Object.assign(s,{x:sellXY[0],y:sellXY[1]});territory[k1]=territories[0];territory[k2]=territories[1];for(const [v,type] of quiet)v.type=type;
 b.review=0;const jobs=[];plantConstruction16(t,a,primary,jobs,new Set());
 const j=jobs.find(v=>v.kind==='build'&&v.key==='wafer'),site=j&&buildings.find(v=>v.id===j.site);ok(site,'signed steel unlocks an actually reachable worksite');
 const route=v10ConnectedUtility(station,site,22);ok(Number.isFinite(route)&&Number.isFinite(v10ConnectedUtility(station,gen,22)),'real source-station-physical new site');
 ok(amount16(t,'steel')===0&&amount16(t,'wire')===pre.wire-2&&amount16(t,'part')===pre.part-1,'real construction debit');
 const worker=livingMembers(t).find(p=>p.alive&&p.age>=30),c0=worker.money;
 for(let k=0;k<12&&!a.sites.wafer;k++){day++;Object.assign(worker,{x:site.x,y:site.y});a.jobs=[j];ok(shift16(worker,t,j),'funded on-location construction shift');}
 const wages=worker.money-c0;ok(a.sites.wafer?.id===site.id&&near(wages,site.facility16.need*1.4),'full paid site commissioned');
 ok(near(treasury0-as.money,wages+o.price)&&old.x===oldXY[0]&&old.y===oldXY[1]&&buildings.includes(old),'cash conservation and no free movement');
 return {fixedDay:1830,steelOrder:o.id,steelPrice:o.price,steelSigned:1,realPartsUsed:1,realWireUsed:2,source:gen.id,station:station.id,newPlant:site.id,sourceToStation:stationRoute,stationToNewBuiltPlant:route,crew:worker.id,shifts:site.facility16.done,wages,oldSiteUnmoved:true,industrialEnergyInjected:0,siliconProducedByFixture:0,boundary:'planned import, physical construction and reachability; current site staffing, electricity delivered and production are not claimed'};
}