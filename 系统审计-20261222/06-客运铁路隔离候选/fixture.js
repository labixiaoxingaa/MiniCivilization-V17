()=>{
 const checks=[];const ok=(v,k)=>{if(!v)throw Error(k);checks.push(k);return v;};const approx=(a,b)=>Math.abs(a-b)<1e-6;
 const out={fixture:'Controlled existing town, real map and production entry points. Demand, capital, jobs, technologies and directed labor are fixture inputs; no station, track, train or ticket is injected.',checks,openingDay:day};
 let t,h,site,path,commuters,driver,builder,mechanic,f;
 for(const town of activeTribes()){
  const hs=buildings.filter(b=>b.type==='house'&&railFootprint210(town,b)),bs=buildings.filter(b=>railFootprint210(town,b));
  for(const home of hs)for(const dest of bs){
   if(t||home===dest||dist(home,dest)<6)continue;const a=streetStop(home),b=streetStop(dest),r=passengerSurveyPath211(town,a,b);
   if(r.length<8||!passengerPlot211(town,a)||!passengerPlot211(town,b))continue;
   const adults=livingMembers(town).filter(p=>p.age>=30&&!p.urbanMove&&!lineageInTransit(p)&&!campaignAssignment(p)&&!p.finance?.owner);
   if(adults.length<6)continue;t=town;h=home;site=dest;path=r;
   const free=adults.slice().sort((a,b)=>Number(!!careerCommitment143(a))-Number(!!careerCommitment143(b)));
   [mechanic,builder,driver,...commuters]=free;commuters=commuters.slice(0,3);break;
  }
  if(t)break;
 }
 ok(t,'existing legal corridor found');const a=path[0],b=path.at(-1);out.stops=[a,b];out.town=t.id;
 ok(!path.some(x=>railways.has(x))&&!railStation210(t,a,true)&&!railStation210(t,b,true),'starts with no rail and no passenger platforms');
 for(const k of ['rail','craft','machinery','woodcraft'])if(!t.knowledge.includes(k))t.knowledge.push(k);
 const s=ensureStock(t);Object.assign(s,{money:180,wood:110,metal:45});
 const setAt=(p,k)=>{p.x=cells[k].x;p.y=cells[k].y;};
 const workers=[...commuters,builder,mechanic,driver];for(const p of workers){Object.assign(p,{energy:.95,hunger:0,food:14,health:98,money:24,transit10:null});}
 f={id:99001,tribe:t.id,x:site.x,y:site.y,sector:'tools',name:'受控通勤岗位',money:180,wage:4,workers:commuters.map(p=>p.id),production:0,posts:8,shifts:0};
 economy.firms.push(f);for(const p of commuters){p.home=h.id;const n=finance(p);n.job=f.id;n.contract25={state:'在职'};}
 for(const p of livingMembers(t)){p.kind=.95;p.trust=.95;} // explicit civic support fixture; govVote still counts actual voters.
 const g=civicProjects();delete g.open[t.id];g.after[t.id]=0;delete t.route12;
 const book=v10TransitBook();book.demand={};book.lines={};
 const surveys=()=>{for(const p of commuters){
   setAt(p,a);const x=p.x,y=p.y;moveToward(p,f.x,f.y,3,'walk');
   if(x!==p.x||y!==p.y)commuteState(p,f,'walking','在受控工单中沿真实路线通勤');
  }v10TransitObserve();};
 day++;surveys();ok(!passengerPlatformOffer211(t,commuters28(t)),'one observed day cannot justify stations');
 day++;surveys();const rows=commuters28(t),offer=v10TransitOffer(t);
 ok(offer?.line?.mode===PAX211.mode,'two dated observed commutes qualify a station proposal '+JSON.stringify({rows:rows.map(r=>[r.a,r.b,r.people,r.days]),offer,preview:rows.map(r=>passengerSurvey211(t,r))}));
 ok(offer.line.builds.length===2,'two distinct legal station plots');
 const crooked=JSON.parse(JSON.stringify(offer));crooked.line.builds[0].x=cells[a].x;crooked.line.builds[0].y=cells[a].y;
 ok(!v10TransitProjectValid(t,crooked),'road track tile cannot double as station land');
 const wronglyPriced={...offer,wood:0};ok(!v10TransitProjectValid(t,wronglyPriced),'zero-cost fabricated station offer rejected');
 const m=s.money;s.money=0;ok(!passengerPlatformOffer211(t,rows),'no public cash => no platform proposal');s.money=m;
 const seedCash=s.money,seedWood=s.wood,seedMetal=s.metal;
 const selectWork=(p,k)=>{if(tileKey(p.x,p.y)!==k){const q=travelPath(tileKey(p.x,p.y),k,0);if(q.length)moveToward(p,cells[k].x,cells[k].y,3,'walk');}return tileKey(p.x,p.y)===k;};
 function build(offer,what){
  g.after[t.id]=0;ok(govPropose(t,offer,builder),what+' real public proposal');const j=g.open[t.id];
  day+=3;govVote(t,j);ok(j.phase==='funding',what+' voted '+JSON.stringify(j.votes));
  const money=s.money,wood=s.wood;ok(govFunds(t,j)&&j.phase==='work',what+' funded from inventory');
  ok(approx(s.money,money-j.money)&&approx(s.wood,wood-j.wood),what+' escrow debits');
  const start=builder.money;let tries=0;
  while(j.used<j.labor&&tries++<45){day++;surveys();const k=j.line.mode===PAX211.mode?j.line.builds[Math.floor(j.used/PAX211.labor)].stop:j.used<Math.ceil(j.labor/2)?j.line.a:j.line.b;
   selectWork(builder,k);govWork(builder,t,j);}
  ok(j.used===j.labor&&approx(builder.money-start,j.money),what+' workers actually paid '+JSON.stringify({used:j.used,tries,labor:j.labor,worker:builder.id,at:[builder.x,builder.y],target:j.line.b}));
  governanceTurn();
  ok(g.open[t.id]?.id!==j.id&&j.escrow.wood===0,what+' formally closed');
  return {id:j.id,wood:j.wood,paid:j.money,labor:j.used,workers:{...j.workers}};
 }
 setAt(builder,a);out.platformProject=build(offer,'station');
 ok(railStation210(t,a,true)&&railStation210(t,b,true)&&railStation210(t,a,true)!==railStation210(t,b,true),'two commissioned identities');
 ok(!railStation210(t,a)&&!railStation210(t,b),'passenger stations are not freight hubs');
 ok(!Object.values(book.lines).some(l=>l.mode==='train')&&!path.some(x=>railways.has(x)),'stations are not tracks and not a train');
 for(const p of [builder,mechanic,driver]){p.food=14;p.energy=1;p.hunger=0;p.health=98;}
 const available=livingMembers(t).filter(p=>railWorker210(p,t)&&!commuters.includes(p));
 ok(available.length,'real worker available to build track');mechanic=available[0];setAt(mechanic,a);
 const metal=s.metal;s.metal=0;railManage210(t);ok(!t.route12,'no metal => no rail works');s.metal=metal;
 railManage210(t);const r=t.route12;ok(r?.cert210?.passenger211,'first-track authorised on passenger certificates');
 const nm=r.need,oldmoney=mechanic.money;
 let i=0;while(t.route12&&i++<70){day++;surveys();const opts=[];routeWork12(mechanic,opts);opts.find(o=>o.name==='铺设轨道')?.perform();}
 ok(!t.route12&&path.every(k=>railways.has(k)),'complete continuous greenfield rail '+JSON.stringify({remaining:t.route12?.used,stage:t.railStatus210,worker:railWorker210(mechanic,t),at:tileKey(mechanic.x,mechanic.y)}));
 ok(approx(s.metal,seedMetal-.5*nm)&&approx(mechanic.money-oldmoney,.8*nm),'metal and individual rail wages reconcile');
 out.track={newTiles:nm,wood:nm,metal:.5*nm,wages:.8*nm,evidence:t.railWorks210[0].receipts.length,terminals:t.railWorks210[0].endpoints};
 ok(v10TransitPath(a,b,'train').length>=5&&!Object.values(book.lines).some(l=>l.mode==='train'),'connected rail not yet a passenger service');
 surveys();const service=v10TransitOffer(t);ok(service?.line.mode==='train','separate train operating project '+JSON.stringify(service));
 setAt(builder,a);out.trainProject=build(service,'train');
 const line=Object.values(book.lines).find(l=>l.mode==='train');ok(line?.boarded===0&&line.completed===0,'new line has zero fabricated riders');
 const p=commuters[0];for(const q of [driver,p]){setAt(q,a);q.food=12;q.energy=1;q.hunger=0;q.money=24;q.health=98;}
 const pay0=driver.money,fee0=p.money,tr0=s.money;
 day++;trafficDayBegin();v10TransitBegin();ok(v10TryCommute(p,f),'first queuing without driver');v10TransitClose();ok(line.boarded===0&&line.fares===0&&p.money===fee0,'absent driver means no ride and no fare');
 for(let n=0;n<6&&!line.completed;n++){day++;trafficDayBegin();v10TransitBegin();
  if(!n)ok(v10TryCommute(p,f),'real rider queues');v10TransitDuty(driver,line,t);v10TransitClose();}
 ok(line.boarded===1&&line.completed===1&&tileKey(p.x,p.y)===b,'physical passenger arrived '+JSON.stringify({line:line.status,boarded:line.boarded,completed:line.completed,driver:driver.id,career:careerCommitment143(driver),fares:line.fares,waiting:line.waiting142}));
 ok(approx(fee0-p.money,line.fares)&&approx(driver.money-pay0,line.wages)&&approx(s.money-tr0,line.fares-line.wages),'fare, driver wages and town treasury balance');
 out.passenger={boarded:line.boarded,arrived:line.completed,fare:line.fares,driverWages:line.wages,stop:tileKey(p.x,p.y)};
 out.budgets={woodUsed:seedWood-s.wood,metalUsed:seedMetal-s.metal,cashChange:s.money-seedCash};
 const stationBuilding=buildingById182(t.passengerStations211[a].site),valid=stationBuilding.passengerPlatform211;
 delete stationBuilding.passengerPlatform211;day++;trafficDayBegin();v10TransitBegin();
 ok(line.dormant143&&line.boarded===1&&line.completed===1&&line.status.includes('客站失效'),'destroyed registration suspends service without inventing trips');
 stationBuilding.passengerPlatform211=valid;out.line=line.id;render();return out;
}