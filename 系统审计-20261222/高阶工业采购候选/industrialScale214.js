'use strict';
// Isolated after the normal game scripts; no change to existing facilities, cash,
// mineral stocks, utility allocations, statutory reserves, or original world files.
(()=>{
 if(window.industrialScale214)return;
 const powerSites=new Set(['wafer','electronics','computer']), ttl=14;
 const originalPlot=sitePlot16, originalReceipt=delivery16,originalShift=shift16,originalPlan=plantConstruction16;
 function energizedSources(t){
  const rows=districtIndex16().towns.get(t.id)||[];
  const local=rows.filter(b=>internetOwn148(t,b));
  // A costly plant needs physical access to a real commissioned source. Its operator
  // need not be on duty at the moment land is surveyed; power per actual shift remains mandatory.
  const gens=local.filter(b=>b.type==='waterwheel'||(b.facility16&&['wind','turbine','reactor','solar'].includes(b.facility16.key)&&plantState16(b)?.uses>0));
  return local.filter(distributionSite163).filter(s=>gens.some(g=>Number.isFinite(v10ConnectedUtility(s,g,22)))).map(s=>{
   const v=v10UtilitySite(s),p=registry.get(v.staff);
   return {s,duty:!!(v.day===day&&p?.alive&&commuteOnSite(p,s))};
  });
 }
 function plot(t,key,origin,a,compact=false){
  if(!powerSites.has(key))return originalPlot(t,key,origin,a,compact);
  const type=(compact?'plant16_compact_':'plant16_')+key,def=buildingTypes[type];
  if(!def)return null;
  const sources=energizedSources(t);
  if(!sources.length)return null;
  const deposits=new Set(Object.values(a.deposits).filter(d=>d.left>0).map(d=>d.key)), options=[];
  for(let y=Math.max(0,Math.round(origin.y)-16);y<=Math.min(H-def.h,Math.round(origin.y)+16);y++)for(let x=Math.max(0,Math.round(origin.x)-16);x<=Math.min(W-def.w,Math.round(origin.x)+16);x++){
   const k=tileKey(x,y),c=cells[k],p={x,y,type,w:def.w,h:def.h,id:'site214:'+t.id+':'+type+':'+k};
   if(a.sitingRejected214?.[type+':'+k]>=day||!c||c.water||c.building||territory[k]!==t.id||roads.has(k)||!urbanSiteLegal(t,p))continue;
   const foot=urbanLandFootprint(type,p);
   if(foot.some(c=>deposits.has(tileKey(c.x,c.y))||railways.has(tileKey(c.x,c.y))))continue;
   let road=false;for(let j=y-1;j<=y+def.h;j++)for(let i=x-1;i<=x+def.w;i++)if(cellAt(i,j)&&roads.has(tileKey(i,j)))road=true;
   const cost=dist(origin,p)+(road?0:5)+totalOf(foot,c=>c.foodCap||0)*.06;
   options.push({p,cost});
  }
  options.sort((x,y)=>x.cost-y.cost||x.p.y-y.p.y||x.p.x-y.p.x);
  // Preserve the original land cost ranking in each tier. Do not scan all pairs when
  // the first cheap feasible plot can be proved. Unique IDs prevent live utility-cache aliasing.
  for(const duty of [true,false]){
   const pool=sources.filter(o=>o.duty===duty);if(!pool.length)continue;
   for(const {p,cost} of options){
    const st=pool.find(o=>dist(o.s,p)<=22&&Number.isFinite(v10ConnectedUtility(o.s,p,22)));
    if(st&&Number.isFinite(urbanRoadWalk(origin,p)))return {type,x:p.x,y:p.y,cost,station214:st.s.id};
   }
  }
  if(!compact&&buildingTypes['plant16_compact_'+key])return plot(t,key,origin,a,true);
  return null;
 }
 sitePlot16=plot;
 plantConstruction16=function(t,a,primary,tasks,missing){
  const before={...a.estates?.retry},originalMake=makeBuilding;let r;
  makeBuilding=function(type,x,y,initial){
   const key=type.replace(/^plant16_(?:compact_)?/,'');
   if(!powerSites.has(key))return originalMake.apply(this,arguments);
   const footprint=urbanLandFootprint(type,{x,y}).map(c=>({c,building:c.building,food:c.food,wood:c.wood,foodCap:c.foodCap,woodCap:c.woodCap})),serial=economy.buildingSerial;
   const made=originalMake.apply(this,arguments);if(!made)return made;
   if(routesDirty)networkChanged();
   if(energizedSources(t).some(({s})=>Number.isFinite(v10ConnectedUtility(s,made,22))))return made;
   // The full footprint, unlike an empty plot, severed the actual route. This is
   // still inside planning, before construction materials, wages or ownership change.
   buildings.splice(buildings.indexOf(made),1);for(const {c,...v} of footprint)Object.assign(c,v);
   if(serial==null)delete economy.buildingSerial;else economy.buildingSerial=serial;
   routesDirty=true;networkChanged();
   a.sitingRejected214??={};for(const [k,until] of Object.entries(a.sitingRejected214))if(until<day)delete a.sitingRejected214[k];
   a.sitingRejected214[type+':'+tileKey(x,y)]=day+30;
   plantBook16(a).reasons[key]='厂房占地后馈线不通，已释放地块，另择厂址';return null;
  };
  try{r=originalPlan(t,a,primary,tasks,missing);}finally{makeBuilding=originalMake;}
  const b=a.estates;if(!b)return r;
  for(const k of powerSites)if(b.retry[k]>day&&b.retry[k]!==before[k]&&b.reasons?.[k]?.startsWith('缺可达用地'))b.reasons[k]='缺合规工业用地或现有电源→配电站→厂址的可达线路';
  return r;
 };
 const supported=new Set(recipes16.filter(([key])=>powerSites.has(key)).flatMap(r=>Object.keys(r[2])));
 function book(t){return t.modern16.saleBacklog214??={items:{}};}
 function current(t,g){const b=t.modern16?.saleBacklog214;if(!b||!b.items[g])return [];b.items[g]=b.items[g].filter(x=>x.day>=day-ttl+1&&x.n>0);return b.items[g];}
 function due(t,g){return totalOf(current(t,g),x=>x.n);}
 function clearUnits(t,g,n){
  if(!(n>0))return;
  for(const x of current(t,g)){const used=Math.min(x.n,n);x.n-=used;n-=used;if(!n)break;}
  current(t,g);
 }
 delivery16=function(o){
  const isReal=supported.has(o.goods)&&o.n>0&&o.money>0,oldMoney=o.money;
  const r=originalReceipt(o);if(r||!isReal)return r;
  const latest=shipments16().ledger[0],t=provinceAdministrationTown25(o.from);
  // Original delivery already revalidated the route, conveyed goods and paid the seller.
  // No shipment-in-flight or cancellation is treated as a second purchase request.
  if(t?.modern16&&latest?.id===o.id&&latest.action==='签收'&&oldMoney===o.price&&o.money===0){
   const inbound=provinceAdministrationTown25(o.to);if(inbound?.modern16)clearUnits(inbound,o.goods,o.n);
   const b=book(t),g=o.goods;current(t,g);(b.items[g]??=[]).push({id:o.id,day,n:o.n});
  }
  return r;
 };
 function feasible(t,a,j){
  if(j.kind!=='produce')return false;
  const [line,input,out,kw,water,,cap]=recipes16[j.key],s=a.sites[line];
  if(!powerSites.has(line)||!s?.uses||s.id!==j.site||kw<=0||a.power+1e-9<kw||a.water+1e-9<water||!plantPowered16(a,line)||!enough16(t,input)||cashFree15(t)<1.4)return false;
  const h=buildings.find(b=>b.id===j.site&&internetOwn148(t,b));
  if(!h||h.w*h.h<4||!h.facility16||h.facility16.open==null||s.extraWorked214===day)return false;
  return Object.entries(out).some(([g,n])=>due(t,g)>=n)&&Object.entries(out).every(([g,n])=>amount16(t,g)+n<=cap);
 }
 shift16=function(p,t,j){
  if(j?.kind!=='produce'||!powerSites.has(recipes16[j.key]?.[0]))return originalShift(p,t,j);
  const a=state16(t),[line,,outs]=recipes16[j.key],s=a.sites[line];
  if(j.overtime214&&(!p?.alive||p.tribeId!==t.id||p.age<30||!feasible(t,a,j)||s?.ordinaryPaid214!==day))return false;
  const before=Object.fromEntries(Object.keys(outs).map(g=>[g,amount16(t,g)])),cash=p.money;
  const ok=originalShift(p,t,j);if(!ok)return false;
  for(const g of Object.keys(outs))clearUnits(t,g,Math.max(0,amount16(t,g)-before[g]));
  if(j.overtime214){s.extraWorked214=day;metric16(t,'extraPaidShifts214');return true;}
  if(p.money-cash<1.4-1e-8)return true;
  s.ordinaryPaid214=day;
  if(s.extraOffered214!==day&&feasible(t,a,j)){
   a.jobs.push({...j,overtime214:true,label:j.label+' · 已售补产班',score:Math.max(j.score,12)});
   s.extraOffered214=day;
  }
  return true;
 };
 window.industrialScale214={due,plot,feasible,version:1};
})();