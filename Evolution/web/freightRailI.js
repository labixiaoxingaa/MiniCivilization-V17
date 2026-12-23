'use strict';
// Adapted from frozen H freight_rail216.js (9ab0ff0a). I owns all payment and stock movements.
// H: a real firm-to-treasury purchase record is not a pre-existing freight station.
// Build two new public loading bays on separate lawful land, then lay a paid tile at a time.
(()=>{
 const MAX=RAIL_SCOPE210.maxGap,WAGE=RAIL_SCOPE210.wage,kind='fieldRail216',bay='freightBay216';
 Object.defineProperty(buildingTypes,kind,{value:Object.freeze({w:0,h:0,name:'货铁路段施工'}),enumerable:false});
 Object.defineProperty(buildingTypes,bay,{value:Object.freeze({w:1,h:1,cost:2,name:'公共货运装卸台',unlock:'rail'}),enumerable:false});
 const is=j=>j?.kind==='utility10'&&j.utility?.type===kind;
 const book=t=>t.freightRail216??={receipts:[],completed:[],history:[]};
 const state=(t,q,key)=>book(t).completed.find(l=>l.fromFirm===q.fromFirm&&l.a===q.a&&l.b===q.b&&(!key||l.id===key));
 const own=(t,k)=>Number.isInteger(k)&&cells[k]&&territory[k]===t.id&&(claims[k]==null||claims[k]===t.id);
 const isFirm=(t,id,site)=>{const f=business(id),b=buildings.find(b=>b.id===cells[site]?.building);
   return !!f&&f.tribe===t.id&&f.sector==='food'&&registry.get(f.owner)?.alive&&tileKey(f.x,f.y)===site&&b&&railFootprint210(t,b);};
 // Attach a sender/quantity proof only to cargo physically created or increased by the real farm dispatch.
 const grainDispatch=firmDelivery;firmDelivery=function(f,t,n,meta=null){
  if(f.sector!=='food'||f.tribe!==t.id||!(n>0)||meta?.publicGrain168!==f.id&&!f.maintenance)return grainDispatch(f,t,n,meta);
  const old=new Map(transport.loads.map(j=>[j.id,j.amount])),ok=grainDispatch(f,t,n,meta);if(!ok)return ok;
  for(const j of transport.loads){const diff=j.amount-(old.get(j.id)||0);
   if(!(diff>0)||j.resource!=='food'||j.tribe!==t.id||j.from!==f.name||j.to!==t.name+'公库'||j.fromSite!==tileKey(f.x,f.y)||j.toSite!==tileKey(t.x,t.y)||j.serviceSite!=null||j.factoryFirm!=null||j.tradePeer23!=null||j.lot12)continue;
   const type=meta?.publicGrain168===f.id?'paid purchase':'paid warehouse clearing shift';
   const p=j.realFarm216??={firm:f.id,town:t.id,type,amount:0};if(p.firm===f.id&&p.town===t.id&&p.type===type)p.amount+=diff;
  }return ok;};
 const oldReceipt=railReceipt210;railReceipt210=function(t,j){
  oldReceipt(t,j);
  const proof=j?.realFarm216,firm=Number.isInteger(j?.publicGrain168)?j.publicGrain168:proof?.firm;
  if(!t||!j||!t.knowledge.includes('rail')||!Number.isInteger(firm)||j.lot12||j.factoryFirm!=null||j.serviceSite!=null||j.tradePeer23!=null||
   j.resource!=='food'||j.toSite!==tileKey(t.x,t.y)||j.amount<=0||!isFirm(t,firm,j.fromSite)||!Number.isInteger(j.publicGrain168)&&(!proof||proof.town!==t.id||Math.abs(proof.amount-j.amount)>1e-7))return;
  const receipt=railRecent210(t).find(r=>r.id===j.id);if(!receipt)return;
  // Called by receiveCargo only after I has credited the physical destination.
  // Keep purchase references for tracing. A clearing shift has no purchase or second payout.
  const b=book(t);if(b.receipts.some(r=>r.id===j.id))return;
  b.receipts=b.receipts.filter(r=>WorldI.today()-r.day<RAIL_SCOPE210.age).slice(-119);
  b.receipts.push({...receipt,ordersI:j.ordersI?.slice()||[],path:receipt.path.slice(),firm,originType:Number.isInteger(j.publicGrain168)?'paid purchase':proof.type,resource:j.resource,treasury:t.id});
  if(receipt.kind==='train'){
   const l=b.completed.find(l=>l.fromFirm===firm&&l.from===j.fromSite&&l.to===j.toSite&&l.path.every(k=>railways.has(k))&&l.a===receipt.path[0]&&l.b===receipt.path.at(-1)&&j.dockIn216&&j.dockOut216&&receipt.path.every(k=>l.path.includes(k)));
   if(l){l.loads=(l.loads||0)+1;l.delivered=(l.delivered||0)+j.amount;l.last=WorldI.today();(l.arrivals??=[]).push({id:j.id,ordersI:j.ordersI?.slice()||[],day:WorldI.today(),n:j.amount,from:rStart216(receipt),to:receipt.path.at(-1),load:j.dockIn216,unload:j.dockOut216});if(l.arrivals.length>18)l.arrivals.shift();}
  }
 };
 const rStart216=r=>r.path[0];
 const terminal=(k,end)=>freightTerminalChoices(k).find(a=>a.key===end);
 function spot(t,at,banned){const c=cells[at],opts=[];for(let y=c.y-2;y<=c.y+2;y++)for(let x=c.x-2;x<=c.x+2;x++){
   const z=cellAt(x,y);if(!z||Math.abs(x-c.x)+Math.abs(y-c.y)>2||!own(t,tileKey(x,y))||banned.has(tileKey(x,y))||!urbanSiteLegal(t,{x,y,type:bay}))continue;
   const dock=terminal(tileKey(x,y),at);if(dock&&dock.depth<=2)opts.push({x,y,k:tileKey(x,y),depth:dock.depth,penalty:z.foodCap*.09+z.woodCap*.03});}
  return opts.sort((a,b)=>a.depth-b.depth||a.penalty-b.penalty||a.k-b.k)[0]||null;}
 function related(t,q){return (t.freightRail216?.receipts||[]).filter(r=>WorldI.today()-r.day<RAIL_SCOPE210.age&&r.day<=WorldI.today()&&r.kind!=='train'&&r.firm===q.fromFirm&&r.treasury===t.id&&r.from===q.from&&r.to===q.to&&r.path.join(',')===q.path.join(','));}
 function facts(t,q){const rows=related(t,q),volume=totalOf(rows,r=>r.n),dates=new Set(rows.map(r=>r.day)).size;
   // Distinct real purchasing dates, sufficient real carried tonnage, + at least one nominal loaded trip-day saved. No fictitious orders or projected revenue.
   return {total:volume,ids:rows.map(r=>r.id),dates,ok:dates>=3&&new Set(rows.map(r=>r.id)).size>=3&&volume>=Math.max(16,2*q.path.length)&&Math.ceil((q.path.length-1)/4)>Math.ceil((q.path.length-1)/9)};}
 function existing(t,firm,from,to){return (t.freightRail216?.completed||[]).some(l=>l.fromFirm===firm&&l.from===from&&l.to===to&&l.path.every(k=>railways.has(k))&&l.bays.every(id=>buildings.some(b=>b.id===id&&b.type===bay)||Object.values(t.freightRail216?.pads||{}).some(p=>p.id===id&&rightOfWay(t,p.harbour216.end,p.other))));}
 function fields(t,q){return t.knowledge.includes('rail')&&q.to===tileKey(t.x,t.y)&&own(t,q.to)&&isFirm(t,q.fromFirm,q.from)&&railPath210(t,q.path)&&
  q.a===q.path[0]&&q.b===q.path.at(-1)&&railRoad210(t,q.a,true)&&railRoad210(t,q.b,true)&&!cells[q.a]?.bridge&&!cells[q.b]?.bridge&&q.a!==q.b&&
  !!terminal(q.from,q.a)&&!!terminal(q.to,q.b);}
 function rightOfWay(t,at,neighbour){return own(t,at)&&own(t,neighbour)&&railRoad210(t,at,true)&&railRoad210(t,neighbour,true)&&!cells[at]?.bridge&&!cells[neighbour]?.bridge&&streetEdges[at]?.includes(neighbour)&&streetEdges[neighbour]?.includes(at)&&!cells[at].flyover14&&!cells[neighbour].flyover14;}
 const pad=(t,at)=>t.freightRail216?.pads?.[at];
 const made=(t,j,i)=>{const q=j.utility,at=i?q.b:q.a;if(q.kinds?.[i]==='signed curb'){const p=pad(t,at);return p?.harbour216?.issue===j.id&&rightOfWay(t,at,p.other)?p:null;}
 const k=j.utility.lots[i],b=buildings.find(b=>b.id===cells[k]?.building);return b?.type===bay&&b.harbour216?.issue===j.id&&b.harbour216.town===t.id&&b.harbour216.end===[j.utility.a,j.utility.b][i]?b:null;};
 function check(t,j){const q=j.utility,n=q.steps?.length;if(!n||!fields(t,q)||!facts(t,q).ok||q.lots.length!==2||q.lots[0]===q.lots[1]||j.money!==Math.round(n*WAGE*100)/100||j.labor!==n||j.wood!==n||j.food||q.tiles.length<1||q.tiles.length>MAX||q.steps.length!==4+q.tiles.length)return false;
  for(let i=0;i<2;i++){const k=q.lots[i],c=cells[k];if(!c||!own(t,k))return false;const b=made(t,j,i);
   if(q.kinds?.[i]==='signed curb'){const at=i?q.b:q.a;if(k!==at||!rightOfWay(t,at,i?q.path.at(-2):q.path[1])||pad(t,at)&&!b)return false;}
   else if(!b&&!urbanSiteLegal(t,{x:c.x,y:c.y,type:bay},j.id))return false;
   if(!terminal(k,i?q.b:q.a))return false;
   if(j.used>=(i+1)*2&&!b)return false;}
  for(let i=0;i<q.tiles.length;i++){const k=q.tiles[i];if(!q.path.includes(k)||railways.has(k)!==(j.used>4+i))return false;}return true;
 }
 function plan(t){if(!t.knowledge.includes('rail')||t.route12||t.cargoPlatformWork211)return null;
  const rec=t.freightRail216?.receipts||[],groups=new Map(),fits=[];for(const r of rec){if(r.kind==='train'||WorldI.today()-r.day>=RAIL_SCOPE210.age)continue;
   const k=r.firm+':'+r.from+':'+r.to+':'+r.path.join(',');if(!groups.has(k))groups.set(k,r);}
  for(const r of groups.values()){const q={type:kind,fromFirm:r.firm,from:r.from,to:r.to,path:r.path.slice(),a:r.path[0],b:r.path.at(-1)};
   if(existing(t,q.fromFirm,q.from,q.to)||!fields(t,q))continue;const evidence=facts(t,q);if(!evidence.ok)continue;
   q.tiles=q.path.filter(k=>!railways.has(k));if(!q.tiles.length||q.tiles.length>MAX)continue;
   const ban=new Set([...q.path,...terminal(q.from,q.a).local,...terminal(q.to,q.b).local,q.from,q.to]);
   const choose=(at,near)=>spot(t,at,ban)||(rightOfWay(t,at,near)&&!pad(t,at)?{k:at,x:cells[at].x,y:cells[at].y,curb:true}:null);
   const a=choose(q.a,q.path[1]);if(!a)continue;ban.add(a.k);const b=choose(q.b,q.path.at(-2));if(!b)continue;
   q.kinds=[a.curb?'signed curb':'offstreet',b.curb?'signed curb':'offstreet'];q.lots=[a.k,b.k];q.x=b.x;q.y=b.y;q.steps=[a.k,a.k,b.k,b.k,...q.tiles];q.backing=evidence;
   const n=q.steps.length,first=q.steps[0];
   if(!livingMembers(t).some(p=>railWorker210(p,t)&&dist(p,cells[first])<=20&&transportLocalReachable(p,cells[first],20)))continue;
   if(amount16(t,'wood')<1||amount16(t,'metal')<.5||cashFree15(t)+totalOf(livingMembers(t).filter(fieldEligibility215),p=>Math.min(2,Math.max(0,p.money-8)*.2))+1e-8<WAGE)continue;
   fits.push({kind:'utility10',utility:q,food:0,money:Math.round(n*WAGE*100)/100,wood:n,labor:n,why:'粮企#'+r.firm+' → 本镇公库有实名实收'+evidence.total+'单位、'+evidence.dates+'个交付日；两端用合法货场用地或表决划出两格公路限时装卸区，逐格施工，不征作私宅。'});
  }return fits.sort((a,b)=>b.utility.backing.total/b.labor-a.utility.backing.total/a.labor)[0]||null;}
 const propose=govOffer;govOffer=function(t){const prev=propose(t);
  if(!WorldI.due(6,t.id)||!polityCanGovern24(t)||WorldI.today()-(t.freightRail216?.lastProposal??-999)<42||prev&&(prev.kind==='reserve'||prev.clearance!=null||['maintenance','dryMaintenance'].includes(prev.kind)||prev.kind==='utility10'&&['well','sewage','clinic','substation'].includes(prev.utility?.type)))return prev;
  if(prev?.utility?.type==='fieldCable215'&&!(t.fieldGrid215?.history||[]).some(h=>h.kind==='cable'))return prev;
  return plan(t)||prev;};
 const makeGov=govPropose;govPropose=function(t,o,p){const ok=makeGov(t,o,p);if(ok&&is(o))book(t).lastProposal=WorldI.today();return ok;};
 const subtype=fieldStation215;fieldStation215=function(j){return is(j)||subtype(j);};
 const tranche=fieldTranche215;fieldTranche215=function(j){return is(j)?{money:WAGE,wood:1,metal:.5,wire:0}:tranche(j);};
 const val=v10UtilityProjectValid;v10UtilityProjectValid=function(t,j){return is(j)?check(t,j):val(t,j);};
 const funds=govFunds;govFunds=function(t,j){if(is(j)&&j.phase==='funding'&&j.votes?.yes>j.votes?.all/2&&check(t,j))j.stage215??={sources:[],lifetime:{},stages:[]};return funds(t,j);};
 const work=v10UtilityProjectWork;v10UtilityProjectWork=function(p,t,j){if(!is(j))return work(p,t,j);if(!check(t,j))return false;const k=j.utility.steps[j.used],c=cells[k];
  if(tileKey(p.x,p.y)===k)return true;moveToward(p,c.x,c.y,3,'walk');p.last='前往真实货运站台/铺轨工地';return false;};
 const govwork=govWork;govWork=function(p,t,j){if(!is(j))return govwork(p,t,j);
  if(!check(t,j)||p.health<44||p.food<3||p.energy<.28||p.railShift210===WorldI.today()||p.strikeUntil>=WorldI.today()||railHasCustody210(p)||publicDutyOf156(p,j))return false;
  const i=j.used,k=j.utility.steps[i];if(!govwork(p,t,j))return false;p.railShift210=WorldI.today();
  if(i===1||i===3){const slot=i===1?0:1,c=cells[k],curb=j.utility.kinds[slot]==='signed curb',other=slot?j.utility.path.at(-2):j.utility.path[1];
   const b=curb?{id:'curb:'+t.id+':'+k+':'+j.id,type:bay,x:c.x,y:c.y,other,handling:0,waits:0}:makeBuilding(bay,c.x,c.y);
   if(!b)throw Error('经验证的独立货台地块在同次工班内失效');if(curb)(book(t).pads??={})[k]=b;
   b.utilityTown=t.id;b.harbour216={town:t.id,issue:j.id,kind:slot?'treasury':'supplier',end:slot?j.utility.b:j.utility.a,customer:slot?t.id:j.utility.fromFirm,signedDay:WorldI.today()};networkChanged();}
  if(i>=4){railways.add(k);routesDirty=true;networkChanged();animatePaving([k],true);}
  return true;};
 const end=v10UtilityProjectFinish;v10UtilityProjectFinish=function(t,j){if(!is(j))return end(t,j);
  if(t.freightRail216?.completed?.some(line=>line.id===j.id))return false;
  if(!check(t,j)||j.used!==j.labor||j.stage215?.stages.length!==j.labor||!j.utility.path.every(k=>railways.has(k))||Math.abs(j.escrow.money)>1e-7||totalOf(Object.values(j.workers),n=>n)!==j.labor||
  !j.stage215.stages.every((s,i)=>s.site===j.utility.steps[i]&&s.wood===1&&s.metal===.5&&Math.abs(s.wage-WAGE)<1e-7))return false;
  const q=j.utility;book(t).completed.push({id:j.id,fromFirm:q.fromFirm,from:q.from,to:q.to,a:q.a,b:q.b,path:q.path.slice(),bays:[made(t,j,0).id,made(t,j,1).id],
   kinds:q.kinds,opened:WorldI.today(),backing:q.backing,crew:j.stage215.stages.slice(),funders:j.stage215.sources.map(x=>({who:x.who,n:x.amount})),loads:0,delivered:0});return true;};
 const railManager=railManage210;railManage210=function(t,j=null){if(!j&&is(economy.civicProjects?.open?.[t.id]))return;return railManager(t,j);};
 const station=railStation210;railStation210=function(t,k,passenger=false){const was=station(t,k,passenger);if(was||passenger)return was;
  const p=pad(t,k);if(p&&rightOfWay(t,k,p.other))return 'public-timed-loading-bay:'+p.id;
  const b=buildings.find(b=>b.type===bay&&b.harbour216?.town===t.id&&b.harbour216.end===k&&railFootprint210(t,b)&&terminal(tileKey(b.x,b.y),k));return b?'real-cargo-bay:'+b.id:null;};

 // A public curb is a real, exclusive timed apron on two owned road tiles. During a loading
 // window, the original mixed road/rail traffic controller must hold conflicting road traffic.
 function dock(t,k,j,tag){
  if(j[tag])return true;const p=pad(t,k);
  if(!p){const s=railStation210(t,k);if(!s)return false;j[tag]={day:WorldI.today(),pad:s};return true;}
  if(!rightOfWay(t,k,p.other))return false;const s=streetDay12(),spans=s.railCross148??={};
  const queue=()=>{if(p.waitDay216!==WorldI.today()||p.waitJob216!==j.id){p.waits++;p.waitDay216=WorldI.today();p.waitJob216=j.id;}j.blockReason='实际公路装卸区没有空闲时隙';return false;};
  if(p.dockDay===WorldI.today()&&p.dockTrain!==j.id)return queue();
  // Existing movements are not erased: book the first contiguous three-slot interval still
  // available on *both* owned road cells, or wait for the next shared day.
  const earliest=j.clock12?.day===WorldI.today()?j.clock12.end||0:0;let start=-1;
  for(let n=earliest;n+3<=slots12;n++)if([k,p.other].every(tile=>(spans[tile]||[]).every(x=>x.id===j.id||x.end<=n||x.start>=n+3))){start=n;break;}
  if(start<0)return queue();const end=start+3;
  for(const tile of [k,p.other]){const arr=spans[tile]??=[];arr.push({id:j.id,start,end,mode:'rail'});}
  p.dockDay=WorldI.today();p.dockTrain=j.id;p.handling++;j[tag]={day:WorldI.today(),pad:p.id,start,end};
  j.clock12={...(j.clock12||{}),day:WorldI.today(),end,n:0};return true;}
 const match=(l,path)=>((l.a===path[0]&&l.b===path.at(-1))||(l.b===path[0]&&l.a===path.at(-1)))&&path.every(k=>l.path.includes(k))&&l.path.every(k=>railways.has(k));
 const ship=shipProgress;shipProgress=function(j,kind){if(kind!=='street'||j.mode!=='train')return ship(j,kind);
  const t=tribes.find(t=>t.id===j.tribe),l=t?.freightRail216?.completed?.find(l=>match(l,j.path));
  if(!l)return ship(j,kind);const a=j.path[0],b=j.path.at(-1);if(WorldI.today()<=j.depart||!railStation210(t,a)||!railStation210(t,b)||!dock(t,a,j,'dockIn216'))return false;const ok=ship(j,kind);if(!ok)return false;return dock(t,b,j,'dockOut216');};
 const mode=freightMode;freightMode=function(t,path){const m=mode(t,path);if(m!=='train')return m;const pending=economy.civicProjects?.open?.[t.id],lines=t.freightRail216?.completed||[];
  const touched=is(pending)&&pending.utility.path.some(k=>path.includes(k))||lines.some(l=>path.some(k=>l.path.includes(k)));
  if(touched&&!lines.some(l=>match(l,path)&&railStation210(t,path[0])&&railStation210(t,path.at(-1))))return t.knowledge.includes('craft')?'cart':'porter';return m;};
 window.railProject216={plan,is,check,related,facts,tryDock:dock};
})();
