(candidate)=>{
 const checks=[];const ok=(x,s)=>{if(!x)throw Error(s);checks.push(s);return x;};
 const towns=activeTribes(), getter=t=>buildings.filter(b=>['market','council'].includes(b.type)&&cellTribe(cellAt(b.x,b.y))?.id===t?.id).sort((a,b)=>(a.type!=='council')-(b.type!=='council')||dist(a,t)-dist(b,t)||a.id-b.id)[0];
 // Controlled fixture input only: seed 2026 at D70 has no town office yet. Place one genuine legal council via normal building constructor so proposal can be isolated.
 let suppliedOffice=null;for(const t of towns){if(getter(t))break;const homes=buildings.filter(b=>b.type==='house'&&cellTribe(cellAt(b.x,b.y))?.id===t.id);for(const hb of homes){for(let dy=-5;dy<=5&&!suppliedOffice;dy++)for(let dx=-5;dx<=5&&!suppliedOffice;dx++){const x=hb.x+dx,y=hb.y+dy;if(x<0||y<0||x>=W-4||y>=H-4||cellTribe(cellAt(x,y))?.id!==t.id||!tileFree('council',x,y))continue;suppliedOffice=makeBuilding('council',x,y,true);}if(suppliedOffice)break;}if(suppliedOffice)break;}
 let h,g,office,home,p,q;
 for(const town of towns){const site=getter(town);if(!site||livingMembers(town).length<12)continue;
  for(const who of livingMembers(town)){const hb=buildings.find(b=>b.type==='house'&&b.id===who.home);
   if(who.age<30||who.urbanMove||lineageInTransit(who)||publicDutyOf156(who)||!hb||dist(hb,site)>18||dist(hb,town)>24||residentsAtHome182(hb.id).length>homeSize(hb)||!lineagePath(hb,site).length||!lineagePath(site,hb).length)continue;
   h=town;office=site;home=hb;p=who;break;}if(h)break;
 }
 if(!h)throw Error('fixture-selection '+JSON.stringify(towns.map(t=>({id:t.id,pop:livingMembers(t).length,office:getter(t)?.id,types:[...new Set(buildings.filter(b=>cellTribe(cellAt(b.x,b.y))?.id===t.id).map(b=>b.type))],adults:livingMembers(t).filter(p=>p.age>=30&&p.home).length}))));ok(h,'real host, legal office, protected guest household and footpaths located');
 const before=people.length;g=newTribe('互助验收小聚落',home.x,home.y);setResidentTown17(p,g.id);
 q=livingMembers(h).find(a=>a.age>=30);
 Object.assign(p,{x:home.x,y:home.y,food:3,hunger:0,ill11:false,kind:1,trust:1});
 (p.contacts??={})[q.id]=3;relationOf(h.id,g.id).contactDay=day;
 (lifeBook().houses[home.id]??={}).store=0;const purse=ensureStock(h);purse.food=2*livingMembers(h).length+12;purse.money=Math.max(3,purse.money);
 for(const a of livingMembers(h)){a.trust=1;a.kind=1;}
 ok(accessionGuarded25(g)&&accessionValidate25(g,h),'guardianship, peace, real contact, populations qualify');ok(accessionVote25(g,h,true).passed&&accessionVote25(h,g,false).passed,'two household majorities pass at baseline');
 ok(accessionQuota25(h,2),'host has grain and cash reserve');ok(!!accessionOffice25(office)===(office.type==='council'),'political council building predicate unchanged');
 if(!candidate){ok(accessionOffice25(h)===false,'baseline later global rejects town despite real office');ok(!accessionPropose25(g,h),'baseline despite valid votes and resources no case');return {checks,day,host:h.id,office:office.id,guest:g.id};}
 ok(voluntaryAccessionOffice25(h)?.id===office.id,'candidate resolves actual host office');ok(!voluntaryAccessionOffice25(g),'no-office town not given a fake office');
 const cash=purse.money;purse.money=2;ok(!accessionPropose25(g,h),'insufficient real reserve cannot register');purse.money=cash;
 for(const a of livingMembers(h)){a.trust=0;a.kind=0;}
 ok(!accessionPropose25(g,h)&&accessionBook25().cases[g.id]?.phase==='closed','lack of host majority vetoes actual proposal');let j=accessionBook25().cases[g.id];ok(!j.hostVote.passed&&j.guestVote.passed,'separate recorded votes');
 for(const a of livingMembers(h)){a.trust=1;a.kind=1;}day+=16;relationOf(h.id,g.id).contactDay=day;day+=((8-day%8)%8);voluntaryAccessionAdvance25();
 j=accessionBook25().cases[g.id];ok(j?.phase==='registered'&&j.carrier===p.id&&j.office===office.id,'production daily planner registers after refusal cooldown; same carrier and real office');
 const startFood=purse.food,startCash=purse.money,homeStock=lifeBook().houses[home.id].store;
 ok(!accessionAct25(p,j)&&purse.food===startFood,'cannot collect at home or mint cargo');
 let moves=0;
 function walkToPhase(phase){for(let k=0;k<60&&j.phase===phase;k++){const choices=[];voluntaryAccessionChoices25(p,choices);const c=choices.find(x=>x.name==='办理小聚落自治接入');if(!c)break;
   const x=p.x,y=p.y;c.perform();if(x!==p.x||y!==p.y)moves++;}}
 walkToPhase('registered');ok(j.phase==='returning'&&j.food===2&&purse.food===startFood-2,'walker physically reaches office; exactly 2 grain removed and carried');
 ok(!accessionAct25(p,j)&&lifeBook().houses[home.id].store===homeStock,'cannot deliver from host office');walkToPhase('returning');
 ok(j.phase==='active'&&g.affiliate25?.host===h.id&&g.affiliate25.until===day+60,'receipt from real home enables expiring public-service affiliation');ok(j.food===0&&lifeBook().houses[home.id].store===homeStock+2&&accessionBook25().delivered>=2,'physical grain conserved through delivery');
 ok(moves>=2&&purse.money===startCash,'real travel, no fabricated cash');ok(people.length===before&&p.tribeId===g.id&&p.home===home.id&&politicalSovereign25(g)===g.id,'no fabricated merger, people, titles or household move');
 day=j.end+1;voluntaryAccessionAdvance25();ok(j.phase==='closed'&&!g.affiliate25&&politicalSovereign25(g)===g.id,'expiry restores unaffiliated administration without altering sovereignty');
 return {checks,host:h.id,guest:g.id,office:office.id,home:home.id,moves,pop:before,grainRemoved:startFood-purse.food,grainDelivered:lifeBook().houses[home.id].store-homeStock,cashDelta:purse.money-startCash};
}