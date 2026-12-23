'use strict';
// Isolated private equipment preorder. A real tool maker can (but need not)
// redirect its existing equipment purchase price to make-to-order production.
// No treasury advance, taxation, free output or operating electricity.
(()=>{
 if(window.equipmentAdvance216)return;
 const WAGE=1.4,COST=values16.chip+values16.part;
 const originalShift=shift16,originalFunding=shiftFunding162,originalPayroll=gridPayroll163,originalTasks=tasks16;
 const iSi=recipes16.findIndex(r=>r[0]==='wafer'&&r[2].silicon),iCh=recipes16.findIndex(r=>r[0]==='wafer'&&r[2].chip);
 function order(t){return t.modern16?.order216||null;}
 function wafer(t,a){const site=a.sites.wafer;return siteActive16(a,'wafer')&&buildings.find(h=>h.id===site.id&&internetOwn148(t,h));}
 function firmOf(t,o){const f=business(o.firm);return f?.tribe===t.id&&f.owner===o.owner?f:null;}
 function customer(t){return economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&!f.loan&&!f.capital16?.uses&&f.salesAvg>0&&f.money>=Math.max(12,6*(f.wage||1))+COST&&
  registry.get(f.owner)?.alive&&buildings.some(b=>b.type==='workshop'&&b.x===f.x&&b.y===f.y&&internetOwn148(t,b))).sort((x,y)=>y.salesAvg-x.salesAvg||x.id-y.id);}
 function start(t,a){
  if(a.order216||!t.knowledge.includes('chip16')||!siteActive16(a,'electronics')||amount16(t,'chip')>=1||!enough16(t,{part:1,rare:1}))return null;
  const h=wafer(t,a);if(!h||!plantPowered16(a,'wafer'))return null;
  for(const f of customer(t)){
   const previous=(a.wipClaims216||[]).find(c=>c.firm===f.id&&c.owner===f.owner&&c.site===h.id&&c.at==null&&(c.silicon>=1||c.chip>=1));
   const hasChip=!!previous?.chip,hasSi=!!previous?.silicon||amount16(t,'silicon')>=1,job={kind:'produce',key:hasSi?iCh:iSi};
   if(!hasChip&&(a.power<(hasSi?1.5:1)||a.water<(hasSi?1:.5)||!hasSi&&!enough16(t,{sand:2,carbon:1})||originalFunding(t,job)))continue;
   const path=farmMachineRoute1604(t,h,f);if(!path)continue;
   const paidBefore=Math.min(COST,previous?.wagesAlreadyPaid||0),deposit=COST-paidBefore;
   const o={id:(a.orderSerial216||0)+1,town:t.id,firm:f.id,owner:f.owner,site:h.id,price:COST,money:0,paid:paidBefore,part:1,si:0,chip:0,stage:hasChip?'dispatch':hasSi?'chip':'silicon',start:day,until:day+30};
   if(moveCash(f,o,deposit)!==deposit){moveCash(o,f,o.money);continue;}
   stock16(t,'part').part-=1;
   if(previous){o.si=previous.silicon||0;o.chip=previous.chip||0;a.wipClaims216.splice(a.wipClaims216.indexOf(previous),1);}
   else if(hasSi){stock16(t,'silicon').silicon-=1;o.si=1;}
   a.orderSerial216=o.id;a.order216=o;metric16(t,'equipmentOrder216',1);return o;
  }return null;
 }
 function match(t,o,j){return !!o&&j?.contract216===o.id&&j.site===o.site&&j.kind==='produce'&&((o.stage==='silicon'&&j.key===iSi)||(o.stage==='chip'&&j.key===iCh));}
 function ready(t,a,o,j){
  const f=firmOf(t,o),h=wafer(t,a);if(!match(t,o,j)||!f||f.capital16?.uses||!h||h.id!==o.site||o.money+1e-9<WAGE||day>o.until||!plantPowered16(a,'wafer'))return false;
  const [,input,,kw,w]=recipes16[j.key];return a.power>=kw&&a.water>=w&&Object.entries(input).every(([k,n])=>amount16(t,k)+(k==='silicon'?o.si:0)>=n);
 }
 shiftFunding162=function(t,j){
  const o=order(t);if(j?.contract216)return ready(t,state16(t),o,j)?{pay:WAGE,grain:0,firm:o,slot:'equipment216'}:null;
  return originalFunding.apply(this,arguments);
 };
 gridPayroll163=function(t,p,pay,payer,slot){
  if(slot!=='equipment216')return originalPayroll.apply(this,arguments);
  const o=order(t),f=o&&firmOf(t,o);if(!o||!f||payer!==o||o.money<WAGE)return 0;
  const n=moveCash(o,p,pay);o.paid+=n;f.cost=(f.cost||0)+n;metric16(t,'privateEquipmentWages216',n);return n;
 };
 function add(t,a,jobs){
  const o=a.order216;if(!o||!['silicon','chip'].includes(o.stage))return;
  const h=wafer(t,a);if(!h)return;const key=o.stage==='chip'?iCh:iSi;
  const j={kind:'produce',key,site:h.id,x:h.x,y:h.y,contract216:o.id,score:17,label:'工具企业订制 · '+(key===iCh?'控制芯片':'首批电子硅')};
  if(ready(t,a,o,j)&&!jobs.some(v=>v.contract216===o.id))jobs.push(j);
 }
 tasks16=function(t,a,hosts){const jobs=originalTasks.apply(this,arguments);add(t,a,jobs);return jobs;};
 shift16=function(p,t,j){
  if(!j?.contract216)return originalShift.apply(this,arguments);
  const a=state16(t),o=a.order216;if(!p?.alive||p.tribeId!==t.id||p.age<30||!a.jobs.includes(j)||!ready(t,a,o,j))return false;
  const line=a.sites.wafer,priorOffer=line.extraOffered214,priorOrdinary=line.ordinaryPaid214;
  const product=j.key===iSi?'silicon':'chip',beforeCredits=a.saleBacklog214?.items?.[product]?.map(r=>({...r})),had=amount16(t,product),stored=j.key===iCh&&o.si>0;
  if(stored)stock16(t,'silicon').silicon=amount16(t,'silicon')+1;
  let valid=false;
  try{valid=originalShift.apply(this,arguments);}finally{if(stored&&!valid)stock16(t,'silicon').silicon-=1;}
  if(!valid)return false;if(stored)o.si-=1;
  // The normal, fully powered and paid recipe ran. Only physically produced output can transfer.
  const obtained=amount16(t,product)-had;
  if(obtained>=1){
   stock16(t,product)[product]-=1;
   if(product==='silicon'){o.si+=1;o.stage='chip';}else{o.chip=1;o.stage='dispatch';}
  }
  // A unit earmarked to this customer did not replenish any unrelated past sale.
  // Keep ordinary co-products as replacements, and never clone a private contracted job
  // as an uncontracted second shift if the independent industrial-scale overlay is installed.
  if(beforeCredits&&a.saleBacklog214){
   let units=Math.max(0,obtained-(obtained>=1?1:0));
   a.saleBacklog214.items[product]=beforeCredits.filter(v=>v.day>=day-13).map(v=>{const n=Math.min(v.n,units);units-=n;return {...v,n:v.n-n};}).filter(v=>v.n>0);
  }
  a.jobs=a.jobs.filter(v=>!(v.contract216===o.id&&v.overtime214));
  if(priorOffer==null)delete line.extraOffered214;else line.extraOffered214=priorOffer;
  if(priorOrdinary==null)delete line.ordinaryPaid214;else line.ordinaryPaid214=priorOrdinary;
  return true;
 };
 function claims(t,a,o){
  const f=firmOf(t,o),payee=f||registry.get(o.owner);
  if(payee&&Number.isFinite(payee.money)){moveCash(o,payee,o.money);}else{
   (a.escrowClaims216??=[]).push({owner:o.owner,firm:o.firm,money:o.money});o.money=0;
  }
  // Paid workers keep wages. No claim of final equipment, sales or tax.
  // Claimant-owned work in progress stays at the named site/actual cargo tile,
  // never in two inventories. Unused supplier part returns only before shipment.
  const travelling=o.stage==='shipping'&&(o.voyage?.leg||0)>0;
  if(o.si||o.chip||travelling&&o.part)(a.wipClaims216??=[]).push({firm:o.firm,owner:o.owner,site:o.site,at:travelling?o.path[o.voyage.leg]:null,silicon:o.si,chip:o.chip,part:travelling?o.part:0,wagesAlreadyPaid:o.paid});
  if(o.part&&!travelling)stock16(t,'part').part=amount16(t,'part')+o.part;
  a.lastOrder216={id:o.id,status:'closed-unfulfilled',wages:o.paid,day};delete a.order216;
 }
 function advance(t,a){
  const o=a.order216;if(!o)return;
  const f=firmOf(t,o),h=wafer(t,a);
  if(!f||!h||h.id!==o.site||f.capital16?.uses||day>o.until||['silicon','chip'].includes(o.stage)&&o.money<WAGE){claims(t,a,o);return;}
  if(o.stage==='dispatch'){
   const path=farmMachineRoute1604(t,h,f);if(!path)return;
   o.path=path;o.depart=day;o.eta=day+Math.max(1,Math.ceil((path.length-1)/7));o.stage='shipping';return;
  }
  if(o.stage!=='shipping'||day<=o.depart)return;
  const leg=o.voyage?.leg||0,c=cells[o.path[leg]];
  if(!c||!farmMachinePath1604(t,o.path.slice(leg),c,f))return;
  if(!shipProgress(o,'walk'))return;
  if(o.chip!==1||o.part!==1)return;
  const cash=moveCash(o,ensureStock(t),o.money);f.cost=(f.cost||0)+cash;
  fiscalNote161(t,'实际交付订制设备尾款',cash);f.capital16={day,uses:30,order216:o.id};
  a.lastOrder216={id:o.id,status:'signed',buyer:f.id,day,wages:o.paid,receipt:cash,total:o.price};delete a.order216;metric16(t,'equipmentDelivered216',1);
 }
 // Keep ordinary farm retrofits and stocked equipment purchases at their established
 // price and cadence. Only the firm with an open order is barred from buying twice.
 reinvest16=function(t,a){
  farmMachineOrder1604(t,a);advance(t,a);
  if(day%10!==t.id%10||!a.sites.electronics)return;
  const firms=economy.firms.filter(f=>f.tribe===t.id&&f.sector==='tools'&&f.money>=12&&f.salesAvg>0);
  for(const f of firms){
   if(a.order216?.firm===f.id||f.capital16?.uses>0||f.loan||amount16(t,'chip')<1||amount16(t,'part')<1)continue;
   const amount=moveCash(f,ensureStock(t),COST);f.cost+=amount;fiscalNote161(t,'企业设备购置',amount);
   goodsMove16(t,{chip:1,part:1},-1);f.capital16={day,uses:30};note16(t,'企业更新设备',f.name+' 采购控制芯片与精密件');
  }
  start(t,a);
 };
 window.equipmentAdvance216={start,advance,add,version:1};
})();