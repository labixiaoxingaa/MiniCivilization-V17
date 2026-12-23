()=>{
 const checks=[],ok=(v,k)=>{if(!v)throw Error(k);checks.push(k);return v;},eq=(a,b)=>Math.abs(a-b)<1e-6;
 const nation=activeTribes().sort((a,b)=>livingMembers(b).length-livingMembers(a).length)[0],t=nation,m=livingMembers(t),n0=people.length;
 for(const p of m){p.kind=1;p.trust=1;}ensureStock(t).money=300;ensureStock(t).wood=150;
 const positions=[];for(let y=2;y<H-10;y+=2)for(let x=2;x<W-11;x+=2){
  const center={x:x+3,y:y+2};if(dist(center,t)<16)continue;
  let free=true;for(let dy=-1;dy<=7&&free;dy++)for(let dx=-1;dx<=9;dx++){
   const c=cellAt(x+dx,y+dy);if(!c||c.water||c.building||roads.has(tileKey(c.x,c.y))||waterways().includes(c.x)||cellTribe(c)?.id!==t.id){free=false;break;}}
  if(free&&[['house',0,0],['workshop',2,0],['house',5,0],['well',2,2]].every(([type,dx,dy])=>urbanSiteLegal(t,{type,x:x+dx,y:y+dy})))positions.push({x,y,clear:Math.min(...buildings.map(b=>dist(center,b)))});
 }
 positions.sort((a,b)=>b.clear-a.clear);const B=positions[0],A=B&&(positions.find(v=>Math.max(Math.abs(v.x-B.x),Math.abs(v.y-B.y))>33)||positions.find(v=>dist(v,B)>35));
 if(!(A&&B&&B.clear>28))throw Error('selection '+JSON.stringify({W,H,seat:[t.x,t.y],pop:m.length,count:positions.length,top:B,span:B&&Math.max(...positions.map(q=>dist(B,q)))}));ok(A&&B&&B.clear>28,'two separate legal test neighborhoods; remote job patch farther than existing vacancies');
 function patch(q,well){const z={h:makeBuilding('house',q.x,q.y,true),firm:makeBuilding('workshop',q.x+2,q.y,true),h2:makeBuilding('house',q.x+5,q.y,true)};
  if(well)z.well=makeBuilding('well',q.x+2,q.y+2,true);
  ok(z.h&&z.firm&&z.h2&&(!well||z.well),'genuine touching, registered housing and workplace footprints');for(let dx=0;dx<8;dx++)roads.add(tileKey(q.x+dx,q.y+4));return z;}
 const a=patch(A,false),b=patch(B,true);networkChanged();const adult=m.filter(p=>p.age>=30&&!p.urbanMove&&!lineageInTransit(p)&&!publicDutyOf156(p));
 ok(adult.length>=10,'local workers, provider, applicant and builder available');const [w1,w2,w3,w4,op,app,crew,...others]=adult;
 const at=(p,b)=>{p.x=b.x;p.y=b.y;},home=(p,h)=>{p.home=h.id;at(p,h);};home(w1,a.h);home(w2,a.h2);home(w3,b.h);home(w4,b.h2);home(op,b.h);home(crew,b.h2);
 // Remaining B beds occupied by real existing households as a controlled spatial pressure. Existing population and jurisdictions never enlarged.
 const exclude=new Set([w1,w2,w3,w4,op,app,crew].map(p=>p.id));const fill=m.filter(p=>!exclude.has(p.id));
 for(const h of [b.h,b.h2])while(residentsAtHome182(h.id).length<homeSize(h)&&fill.length)home(fill.shift(),h);
 ok(residentsAtHome182(b.h.id).length===homeSize(b.h)&&residentsAtHome182(b.h2.id).length===homeSize(b.h2),'remote neighborhoods existing legal beds fully occupied');
 app.home=null;at(app,b.firm);app.money=30;app.food=8;app.hunger=0;app.urbanMove=null;
 // Diagonal travel may put a second patch inside the legal 28-step relocation radius. Do NOT bypass native vacancy priority:
 // controlled pre-existing residents (registrations unchanged) occupy the remaining reachable actual beds for the shortage trial.
 const holds=new Set([a.h.id,a.h2.id,b.h.id,b.h2.id]);const overflow=people.filter(p=>p.alive&&!exclude.has(p.id)&&!holds.has(p.home));
 for(const h of [a.h,a.h2])if(urbanRoadWalk(app,h)<=28){while(residentsAtHome182(h.id).length<homeSize(h)&&overflow.length)home(overflow.shift(),h);}
 const fa={id:79831,name:'西片区企业',tribe:t.id,x:a.firm.x,y:a.firm.y,owner:0,sector:'tools',money:120,stock:70,cost:0,shifts:0,maintenance:true,wage:1,output:0,inputs:10,posts:60};
 const fb={...fa,id:79832,name:'东片区企业',x:b.firm.x,y:b.firm.y};economy.firms.push(fa,fb);
 for(const [p,f] of [[w1,fb],[w2,fb],[w3,fa],[w4,fa]]){Object.assign(finance(p),{job:f.id,contract25:{state:'在岗'}});Object.assign(p,{x:f.x,y:f.y,energy:1,food:10,hunger:0});}
 const work=()=>{for(const [p,f] of [[w1,fb],[w2,fb],[w3,fa],[w4,fa]]){const cash=f.money,k=f.stock;shift(p,f);if(!eq(cash-f.money,1)||!eq(k-f.stock,2))throw Error('not a genuine payable shift');}};
 const region=(r,h)=>r.regions.find(v=>v.components.includes(h.id));const before=urbanSpatial213(t);
 ok(region(before,a.h)&&region(before,b.h)&&region(before,a.h)!==region(before,b.h),'two built components with same municipal registration are not one city by label');
 day++;work();let survey=urbanSpatial213(t);ok(region(survey,a.h)!==region(survey,b.h),'one day of real work still insufficient to join centers');
 day++;work();day++;work();survey=urbanSpatial213(t);const joined=region(survey,a.h);ok(joined&&joined===region(survey,b.h)&&joined.polycentric&&joined.employmentCenters===2&&joined.verifiedCrossCenterWorkers===4,'three dated two-way commutes join two physically distinct employed centers');
 const evHomes=[a.h,a.h2,b.h,b.h2],homeSet=new Set(evHomes.flatMap(h=>residentsAtHome182(h.id).filter(p=>p.alive).map(p=>p.id)));
 ok(joined.lawfullyHoused===homeSet.size&&joined.lawfullyHoused<n0&&Object.values(joined.registeredByTown).reduce((s,n)=>s+n,0)===homeSet.size,'metro count equals unique housed members only, not world or municipal total');
 let d=urbanLandDemand(t);ok(d.housing.flat().some(p=>p.id===app.id),'native planner recognizes an actual homeless applicant');
 ok(!urbanInfill213(t,d).length,'work and buildings alone do not authorize new fringe land without past delivered spare water');
 // Actual utility operating day: natural aquifer recharge, paid operator onsite, water delivered to occupied nearby homes.
 for(let aquifer=0;aquifer<3;aquifer++){day++;v10UtilityBegin();}day++;v10UtilityBegin();at(op,b.well);v10UtilityShift(op,b.well,t);v10UtilityClose();let w=urbanBook213().water[b.well.id];
 if(!w?.spare){day++;v10UtilityBegin();at(op,b.well);v10UtilityShift(op,b.well,t);v10UtilityClose();w=urbanBook213().water[b.well.id];}
 ok(w?.served>0&&w.spare>=1,'real paid well shift actually delivered water and retains measurable spare capacity');
 d=urbanLandDemand(t);const offer=urbanLandOffer(t),extra=urbanInfill213(t,d);
 if(!(extra.length&&offer?.land?.infill213&&offer.kind==='urbanHome'))throw Error('offerDebug '+JSON.stringify({extra:extra.length,sample:extra[0],choice:offer,wait:d.housing.map(z=>z.map(p=>p.id)),native:urbanOldSites213(t,'urbanHome',d).slice(0,1),water:w,actual:urbanCenters213(t).map(v=>v.id),B,A,clock:day,retry:urbanLandBook().regions[t.id]?.retry,app:[app.x,app.y],cash:ensureStock(t).money,cushion:fiscalCushion161(t,m)}));ok(extra.length&&offer?.land?.infill213&&offer.kind==='urbanHome','existing automatic construction offer selects a legal job-center plot beyond old central radius');
 ok(!urbanOldSites213(t,'urbanHome',d).some(v=>v.x===offer.land.x&&v.y===offer.land.y),'same remote parcel was unreachable by old candidate search');
 ok(offer.wood===5&&offer.money===8&&offer.labor===4&&!offer.land.rooms142,'one standard paid house, not free apartment capacity');
 const funds=ensureStock(t),oldFunds=funds.money;funds.money=0;ok(!urbanInfill213(t,d).length,'no treasury headroom: no infill');funds.money=oldFunds;
 const prevClaims=urbanLandFootprint('house',offer.land).map(c=>[tileKey(c.x,c.y),territory[tileKey(c.x,c.y)]]);for(const [k]of prevClaims)territory[k]=-1;
 ok(!urbanSiteLegal(t,offer.land),'outside jurisdiction excluded even when real jobs and utility exist');for(const [k,v]of prevClaims)territory[k]=v;
 // Exercise same governance and housing entry points as an ordinary pending/resident action, with no fabricated construction certificate.
 const g=civicProjects();if(g.open[t.id])throw Error('unexpected pre-existing public project');const sponsor=registry.get(t.leader)||crew;
 ok(govPropose(t,offer,sponsor),'original civic proposal accepted');const j=g.open[t.id];day=j.ballot;governanceTurn();
 if(j.phase==='funding')govFunds(t,j);ok(j.phase==='work'&&j.escrow.wood===5,'real vote and public appropriation cleared');
 const receiptsStart=urbanLandBook().projects[j.id];ok(!receiptsStart&&!buildingById182(cellAt(j.land.x,j.land.y).building),'no housing capacity until all shifts performed');
 const payerBefore=crew.money,baseStock=funds.money;for(let k=0;k<4;k++){day++;at(crew,j.land);if(j.assignee156!=null&&j.assignee156!==crew.id){const ass=registry.get(j.assignee156);at(ass,j.land);ok(govWork(ass,t,j),'authorized onsite paid labor '+k);}else ok(govWork(crew,t,j),'authorized onsite paid labor '+k);}
 governanceTurn();const receipt=urbanLandBook().projects[j.id],newHouse=receipt&&buildingById182(receipt.site);ok(newHouse&&receipt.wood===5&&receipt.paid===8&&receipt.labor===4&&newHouse.urban?.town===t.id,'materials and wages cleared; four shifts produced exactly one municipally registered house');
 ok(!residentsAtHome182(newHouse.id).length&&!app.home,'actual finish does not create phantom residents');
 const original=app.tribeId,group=urbanHousingGroup(app,t);for(const p of group){p.money=Math.max(10,p.money);p.food=Math.max(5,p.food);}
 ok(urbanApplyHousing(t,group,newHouse,null),'original whole-household reservation succeeds');const rentBefore=funds.money,peopleBefore=people.length;urbanHousingAdvance();ok(!app.home,'reservation or a distant household is not settled');
 for(const p of group){const z=urbanLandBook().moves[p.urbanMove],dest=buildingById182(z.house);let steps=0;while(!commuteOnSite(p,dest)&&steps++<45)moveToward(p,dest.x,dest.y,3,'walk');if(!commuteOnSite(p,dest))throw Error('resident could not physically reach housing');}
 urbanHousingAdvance();ok(app.home===newHouse.id&&app.tribeId===original&&people.length===peopleBefore&&funds.money>rentBefore,'occupied via real arrival with fee to local treasury; no newly invented citizen');
 return {checks,city:joined,newHome:{site:newHouse.id,beds:homeSize(newHouse),occupants:residentsAtHome182(newHouse.id).length,wood:receipt.wood,wages:receipt.paid,shifts:receipt.labor,fee:funds.money-rentBefore,legacyRadius:Math.min(24,9+Math.floor(Math.sqrt(m.length)/3)),distanceFromSeat:Math.max(Math.abs(newHouse.x-t.x),Math.abs(newHouse.y-t.y))},water:w,population:n0,day};
}