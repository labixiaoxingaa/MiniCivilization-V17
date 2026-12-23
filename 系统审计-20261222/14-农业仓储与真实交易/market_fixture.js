()=>{const C=cellarWorks217,ck=(k,v)=>{if(!v)throw Error(k);checks.push(k)},checks=[],a=[...householdGroups()].map(([id,m])=>[lifeBook().houses[id],m,lineageDwelling(id)]).find(([h,m,s])=>s&&h&&!h.tenancy?.active&&m.some(p=>p.id===h.owner&&p.age>=30&&!lineageInTransit(p)&&!p.transit10&&!campaignAssignment(p)&&!publicDutyOf156(p)&&hasTech(p,'silos')));if(!a)throw Error('missing resident owner');const [h,m,site]=a,p=registry.get(h.owner),b=C.book(),oldId=h.id,baseWood=b.consumed,baseCash=p.money,basePop=people.length,prior=day;
for(const q of m){q.food=0;q.hunger=0;}p.food=14;if(p.finance)p.finance.job=null;const d=property=>{if(property&&typeof property==='object')return JSON.stringify(property);};p.strikeUntil=day-1;p.energy=.9;p.wood=4;p.x=site.x;p.y=site.y;delete h.cellarWorks217;h.cellar=false;h.crop=0;h.store=220;const f0=h.store;
ck('lawful title/stock and geometry allow work',C.inspect(p,h)?.kind==='deposit'&&commuteOnSite(p,site));
const own=h.owner;h.owner=-77;ck('absentee or nonexistent title cannot be overridden',!C.inspect(p,h));h.owner=own;
const past=h.tenancy;h.tenancy={active:{form:'share'}};ck('working tenant not displaced for cellar',!C.inspect(p,h));h.tenancy=past;
p.hunger=1;ck('hunger pre-empts construction',!C.inspect(p,h));p.hunger=0;
h.store=1;ck('no real remaining food at risk blocks works',!C.inspect(p,h));h.store=f0;
const rules=p.money;p.wood=0;p.money=0;ck('undersupplied house may not buy timber without unpledged cash',!C.inspect(p,h));p.money=rules;p.wood=4;
ck('first real two wood enter personal earmark, no completed building',C.act(p,h)&&p.wood===2&&h.cellarWorks217.lots[p.id]===2&&!h.cellar);ck('no duplicate action same resident on same date',!C.act(p,h));
h.owner=-55;ck('right to reclaim stranded personal stock, physical pickup only',C.inspect(p,h)?.kind==='reclaim'&&C.act(p,h)&&p.wood===4&&!h.cellarWorks217);h.owner=own;day++;
ck('restart legitimate deposit',C.act(p,h)&&p.wood===2);day++;ck('all four real units present, none teleport to completed building',C.act(p,h)&&p.wood===0&&h.cellarWorks217.lots[p.id]===4&&!h.cellar);day++;
ck('first distinct onsite workday',C.act(p,h)&&h.cellarWorks217.shifts.length===1&&!h.cellar);ck('same-day second work forbidden',!C.act(p,h));day++;
ck('second actual day finishes; four wood destroyed from stock only once',C.act(p,h)&&h.cellar&&b.consumed-baseWood===4&&!h.cellarWorks217);
ck('house keeps receipts with named owner and two signed shifts',h.cellarBuild217.contributors[p.id]===4&&new Set(h.cellarBuild217.shifts.map(s=>s.day)).size===2&&h.cellarBuild217.shifts.every(s=>s.worker===p.id));
ck('no instant grain, income, tax, or population materialized',h.store===f0&&p.money===baseCash&&people.length===basePop);
ck('completed cellar cannot be built twice',!C.act(p,h));return {checks,workDays:2,wood:4,grainCreated:0,notes:'Post-run throwaway controlled conditions; only the earlier snapshots describe natural outcomes.'};}