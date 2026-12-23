variant=>{
 const ok=(v,msg)=>{if(!v)throw Error(msg)},near=(a,b)=>Math.abs(a-b)<1e-7;
 const [t,s,u]=activeTribes();ok(t&&s&&u,'three actual towns');const res={};
 // Fixture supplies the two depots, a neutral trade treaty and declared material orders.
 // Terrain, walking graph, prices, escrow, dispatch and receipt use the production rules.
 const originalMarkets=buildings.filter(b=>['market','workshop'].includes(b.type));
 for(const b of originalMarkets)b.original1716=b.type,b.type='house';
 const open=c=>c&&!c.water&&!c.building&&!roads.has(tileKey(c.x,c.y))&&c.x>12&&c.x<W-12&&c.y>12&&c.y<H-12;
 if(routesDirty)networkChanged();
 const basin=cells.filter(open),dst=basin.find(c=>(walkingEdges[tileKey(c.x,c.y)]||[]).some(e=>open(cells[e.key])&&dist(c,cells[e.key])<=1.01));
 ok(dst,'ordinary passable endpoint');const dk=tileKey(dst.x,dst.y),src=cells[walkingEdges[dk].find(e=>open(cells[e.key])&&dist(dst,cells[e.key])<=1.01).key],sk=tileKey(src.x,src.y);
 const bad=basin.find(c=>dist(c,dst)>27&&dist(c,dst)<50);
 for(const c of cells)if(Math.abs(c.x-dst.x)<=13&&Math.abs(c.y-dst.y)<=13)territory[tileKey(c.x,c.y)]=t.id;
 Object.assign(s,{x:src.x,y:src.y});Object.assign(t,{x:dst.x,y:dst.y});
 territory[sk]=s.id;territory[dk]=t.id;
 const bk=tileKey(bad.x,bad.y);territory[bk]=s.id;
 for(const e of walkingEdges[bk]||[])territory[e.key]=u.id;
 diplomacy[pairKey(s.id,t.id)]={score:50,state:'中立',since:0,tension:0};
 diplomacy[pairKey(s.id,u.id)]={score:0,state:'中立',embargo14:true,since:0,tension:0};
 const foreignDepot={id:987611,type:'market',x:bad.x,y:bad.y};
 const attachBad=()=>{if(!buildings.includes(foreignDepot))buildings.push(foreignDepot)};
 const detachBad=()=>{if(buildings.includes(foreignDepot))buildings.splice(buildings.indexOf(foreignDepot),1)};
 const allow=tradePath16(src,dst),closed=tradePath16(bad,dst);
 ok(farmInputsRecordedPath158(allow,s.id,t.id),'control route legally open');
 ok(!farmInputsRecordedPath158(closed,s.id,t.id),'third-town ring genuinely impassable');
 res.routes={openEdges:allow.length-1,firstPairLegal:false};
 t.knowledge=['trade','chip16'];s.knowledge=['trade','chip16','materials16'];
 delete t.modern16;delete s.modern16;const a=state16(t),b=state16(s);plantBook16(a);
 const reset=(budget=5,stock=4,deficit='steel')=>{
  while((day+t.id)%6)day++;economy.exports16={serial:0,active:[],ledger:[]};
  a.sites={};a.inventory={part:1,wire:2};b.inventory={};b.inventory[deficit]=stock;
  a.missing=[deficit];a.estates={pending:{},relocate:{},retry:{},reasons:{wafer:'待料'},retired:[]};
  ensureStock(t).money=fiscalCushion161(t,livingMembers(t))+budget;
  ensureStock(s).money=18;detachBad();
 };
 const buy=()=>offers16(t,[t,s]);
 const record=()=>{const o=shipments16().active[0];return o?{n:o.n,price:o.price,purpose:o.purpose1716||null,source:o.source,goods:o.goods}:null};
 const positive=variant==='candidate';
 reset(1.8);buy();res.oneAffordable=record();ok(positive?res.oneAffordable?.n===1:!res.oneAffordable,'affordable partial lot baseline/repair');
 reset(20);buy();res.oneNeeded=record();ok(res.oneNeeded?.n===(positive?1:2),'posted gap size');
 reset(20,2);buy();ok(!record(),'private two-unit reserve');res.noSaleableInventory=true;
 reset(0);buy();ok(!record(),'no money');res.noCash=true;
 reset(20,0);buy();ok(!record(),'empty supplier');res.empty=true;
 reset(20);territory[sk]=u.id;attachBad();buy();ok(!record(),'impassable single endpoint');res.unreachable=true;
 territory[sk]=s.id;reset(20);attachBad();buy();res.alternate=record();ok(positive?!!res.alternate:!res.alternate,'real second depot bypasses embargoed ring, not the border');
 if(!positive)return res;
 reset(1.8);buy();const interrupted=shipments16().active[0],esc=interrupted.money,post=ensureStock(t).money;
 diplomacy[pairKey(s.id,t.id)].embargo14=true;day++;
 shipments16().active=shipments16().active.filter(delivery16);
 ok(!shipments16().active.length&&near(ensureStock(t).money,post+esc)&&amount16(t,'steel')===0&&b.inventory.steel===4,'interruption before departure refunds both sides');
 delete diplomacy[pairKey(s.id,t.id)].embargo14;res.fullReversalBeforeTravel=true;
 reset(1.8);const cb=ensureStock(t).money,cs=ensureStock(s).money;buy();
 const o=shipments16().active[0];ok(o.n===1&&a.inventory.steel===undefined&&b.inventory.steel===3,'real inventory not delivered early');
 ok(near(ensureStock(t).money,cb-o.price)&&near(ensureStock(s).money,cs)&&near(o.money,o.price),'escrow at dispatch');
 buy();ok(shipments16().active.length===1&&b.inventory.steel===3,'no duplicate');
 const same=delivery16(o);ok(same&&amount16(t,'steel')===0,'no same-day receipt');
 for(let ticks=0;shipments16().active.length&&ticks<15;ticks++){day++;shipments16().active=shipments16().active.filter(delivery16);}
 ok(!shipments16().active.length&&amount16(t,'steel')===1&&b.inventory.steel===3&&near(ensureStock(s).money,cs+o.price)&&near(o.money,0),'physical receipt and cash conservation');
 ok(near(ensureStock(t).money+ensureStock(s).money,cb+cs),'aggregate conservation');
 res.receipt={ledger:[...shipments16().ledger],n:1,sourceBefore:4,sourceAfter:3,buyerBefore:0,buyerAfter:1,sellerGain:ensureStock(s).money-cs,duplicatePrevented:true};
 res.boundary='Paid steel received; no claim that this small fixture has a commissioned electric source or a plant site.';return res;
}