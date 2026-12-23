variant=>{
 const yes=variant==='candidate',near=(x,y)=>Math.abs(x-y)<1e-7,ok=(v,s)=>{if(!v)throw Error(s)};
 const [b1,t,b2]=activeTribes(),a=t.modern16,h=buildings.find(b=>b.id===a.sites.computer.id),line=a.sites.computer;ok(h&&h.w*h.h>=4,'full-size actual computer factory');
 const workers=livingMembers(t).filter(p=>p.alive&&p.age>=30).slice(0,2);ok(workers.length===2,'two actual citizens');
 // Physical public depot endpoints on adjacent walkable tiles; not a fake route predicate.
 for(const b of buildings)if(['market','workshop'].includes(b.type))b.type='house';
 if(routesDirty)networkChanged();
 const open=c=>c&&!c.water&&!c.building&&!roads.has(tileKey(c.x,c.y))&&dist(c,h)>22;
 const src=cells.find(c=>open(c)&&(walkingEdges[tileKey(c.x,c.y)]||[]).filter(e=>open(cells[e.key])&&dist(c,cells[e.key])<=1.01).length>=2);
 ok(src,'depot trim');const ends=walkingEdges[tileKey(src.x,src.y)].filter(e=>open(cells[e.key])&&dist(src,cells[e.key])<=1.01).slice(0,2).map(e=>cells[e.key]);
 Object.assign(t,{x:src.x,y:src.y});territory[tileKey(src.x,src.y)]=t.id;a.inventory={server:6};
 economy.exports16={serial:0,ledger:[],active:[]};ensureStock(t).money=fiscalCushion161(t,livingMembers(t));const s0=ensureStock(t).money;
 const receipts=[];
 for(const [i,buyer] of [b1,b2].entries()){
  const d=ends[i];Object.assign(buyer,{x:d.x,y:d.y});territory[tileKey(d.x,d.y)]=buyer.id;
  const b=state16(buyer);b.missing=[];b.inventory={};buyer.knowledge=['trade','materials16','cloud16'];
  diplomacy[pairKey(t.id,buyer.id)]={score:55,state:'中立',since:0,tension:0};
  if(yes&&i===0)b.saleBacklog214={items:{server:[{id:-1,day,n:2}]}};
  ensureStock(buyer).money=fiscalCushion161(buyer,livingMembers(buyer))+32;
  while((day+buyer.id)%6)day++;
  offers16(buyer,[buyer,t]);const o=shipments16().active[0];ok(o&&o.goods==='server'&&o.n===2,'real two-server prepayment');
  if(yes)ok(industrialScale214.due(t,'server')===i*2,'no demand credit before signature');
  day++;shipments16().active=shipments16().active.filter(delivery16);
  ok(!shipments16().active.length&&amount16(buyer,'server')===2&&shipments16().ledger[0].action==='签收','physical paid receipt');
  if(yes&&i===0)ok(industrialScale214.due(buyer,'server')===0,'received goods clear buyer replacement credits too');
  receipts.push({n:o.n,price:o.price,id:o.id});
 }
 const paidSum=receipts.reduce((v,o)=>v+o.price,0);ok(near(ensureStock(t).money,s0+paidSum)&&amount16(t,'server')===2,'receipts back wages, ledger conservative');
 if(yes)ok(industrialScale214.due(t,'server')===4,'only four actually sold');
 day++;line.powerDay=day;a.power=2.4;a.allocated=day;a.water=1;Object.assign(a.inventory,{part:2,chip:4});plantBook16(a).review=day+30;
 delete line.extraWorked214;delete line.extraOffered214;delete line.ordinaryPaid214;
 a.jobs=tasks16(t,a,hosts16(t));const j=a.jobs.find(j=>j.kind==='produce'&&recipes16[j.key]?.[2]?.server);ok(j,'real server recipe');
 for(const p of workers)Object.assign(p,{x:h.x,y:h.y});
 const c0=workers.map(p=>p.money),uses=line.uses;ok(shift16(workers[0],t,j),'ordinary shift');
 const extra=a.jobs.find(j=>j.overtime214);ok(!!extra===yes,'only candidate allows paid second worker');
 const before={power:a.power,server:a.inventory.server,chips:a.inventory.chip,warehouse:a.inventory.part,stock:ensureStock(t).money};
 const guard={};
 if(yes){
  const can=()=>industrialScale214.feasible(t,a,extra);
  a.power=0;guard.noPower=!can();a.power=before.power;
  a.inventory.chip=0;guard.noInputs=!can();a.inventory.chip=before.chips;
  const bank=ensureStock(t).money;ensureStock(t).money=fiscalCushion161(t,livingMembers(t));guard.noCash=!can()&&!shift16(workers[1],t,extra);ensureStock(t).money=bank;
  a.inventory.server=6;guard.fullStock=!can();a.inventory.server=before.server;
  const outstanding=a.saleBacklog214.items.server;a.saleBacklog214.items.server=[];guard.noDemand=!can();a.saleBacklog214.items.server=outstanding;
  const hp=line.powerDay;line.powerDay=day-3;guard.noFeeder=!can();line.powerDay=hp;
  const oldUses=line.uses;line.uses=0;guard.broken=!can();line.uses=oldUses;
  const w=h.w;h.w=1;guard.smallFloor=!can();h.w=w;
  guard.sameWorker=!shift16(workers[0],t,extra);
  // Boundary-only known prior receipts for a different water-cooled physical line.
  // The measured server sale and payroll above do not depend on these temporary test inputs.
  const wafer=a.sites.wafer,oldDay=wafer.powerDay,sand=a.inventory.sand,coal=a.inventory.carbon,oldWater=a.water;
  const si=recipes16.findIndex(z=>z[2].silicon),sj={kind:'produce',key:si,site:wafer.id};
  wafer.powerDay=day;a.inventory.sand=2;a.inventory.carbon=1;a.saleBacklog214.items.silicon=[{id:-2,n:4,day}];a.water=.5;
  ok(industrialScale214.feasible(t,a,sj),'water-cooled line positive control');a.water=0;guard.noCooling=!industrialScale214.feasible(t,a,sj);
  wafer.powerDay=oldDay;a.water=oldWater;delete a.saleBacklog214.items.silicon;
  if(sand==null)delete a.inventory.sand;else a.inventory.sand=sand;if(coal==null)delete a.inventory.carbon;else a.inventory.carbon=coal;
  a.saleBacklog214.items.silicon=[{id:-3,n:4,day:day-14}];guard.staleSalesExpire=industrialScale214.due(t,'silicon')===0;
  ok(Object.values(guard).every(Boolean),'negative guards: '+JSON.stringify(guard));ok(shift16(workers[1],t,extra),'second worker paid');
  ok(industrialScale214.due(t,'server')===0&&!a.jobs.some(j=>j.overtime214),'sale units settled exactly once');
 }
 const shifts=yes?2:1;
 ok(near(c0.reduce((v,z,i)=>v+workers[i].money-z,0),shifts*1.4)&&near(ensureStock(t).money,s0+paidSum-shifts*1.4),'cash conserving payroll');
 ok(near(a.power,2.4-shifts*1.2)&&a.inventory.part===2-shifts&&a.inventory.chip===4-shifts*2&&line.uses===uses-shifts&&a.inventory.server===2+2*shifts,'actual inputs/output/wear');
 return {receipts,paidSales:paidSum,sellerCashBefore:s0,sellerCashAfter:ensureStock(t).money,shifts,wages:shifts*1.4,workers:workers.slice(0,shifts).map(p=>p.id),serverMade:2*shifts,sellerServerAfter:a.inventory.server,chipsUsed:4-a.inventory.chip,partsUsed:2-a.inventory.part,powerUsed:2.4-a.power,wear:uses-line.uses,negativeGuards:guard};
}