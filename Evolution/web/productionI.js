'use strict';
// Snapshot the affected wallets and stores, not the entire world, around each physical job.
const ProductionI=(()=>{
 function capture(t,a,p,job,payment){
  if(!['mine','produce','smelt','compute'].includes(job.kind))return null;
  const line=job.kind==='produce'?recipes16[job.key][0]:job.key;
  return {line,payer:(payment.firm||t.stock).money,cash:p.money,food:p.food,grain:t.stock.food,
   uses:a.sites[line]?.uses,power:a.power,water:a.water,compute:a.compute,inventory:{...a.inventory,
   metal:amount16(t,'metal'),wood:amount16(t,'wood')},deposit:a.deposits[job.key]?.left};
 }
 function finish(b,t,a,p,job,payment,wage){
  if(!b)return;
  const W=WorldI,who='person:'+p.id,source='town:'+t.id,plant='site:'+t.id+':'+(job.site??b.line),
   payer=payment.firm?'firm:'+payment.firm.id:source,ref=plant+'/'+p.id+'/'+day;
  const inputs={},outputs={},flows=[],grain=payment.grain||0;
  for(const key of new Set([...Object.keys(a.inventory),...Object.keys(b.inventory)])){
   const delta=amount16(t,key)-(b.inventory[key]||0);
   if(!Number.isFinite(delta)){W.issue('无效库存',{key,ref});continue;}
   if(delta>0){
    outputs[key]=delta;flows.push([key,job.kind==='mine'?'deposit:'+a.deposits[job.key].key:plant,source,delta]);
    W.sum('output.'+key,delta);
   }else if(delta<0){
    inputs[key]=-delta;flows.push([key,source,plant,-delta]);W.sum('input.'+key,-delta);
   }
  }
  const energy=b.power-a.power,water=b.water-a.water,wear=(b.uses??0)-(a.sites[b.line]?.uses??0);
  if(energy>0)flows.push(['power',source,plant,energy]);
  if(water>0)flows.push(['water',source,plant,water]);
  if(wage>0)flows.push(['money',payer,who,wage]);
  if(grain>0)flows.push(['food',source,who,grain]);
  W.check('实付班薪',b.payer-(payment.firm||t.stock).money,payment.pay,ref);
  W.check('工人到账',p.money-b.cash,payment.pay,ref);
  W.check('工粮出库',b.grain-t.stock.food,grain,ref);W.check('工粮领取',p.food-b.food,grain,ref);
  const batch=job.kind==='produce'&&wear===1;
  if(job.kind==='mine')W.check('矿床扣减',b.deposit-a.deposits[job.key].left,outputs[job.key],ref);
  if(job.kind==='produce'){
   const [key,input,out,kwh,cooling]=recipes16[job.key],manual=key==='machine'&&energy===0;
   W.check('耗电',energy,manual?0:kwh,ref);W.check('冷却',water,manual?0:cooling,ref);
   W.check('设备使用',wear,manual&&a.sites[key].manualShifts1604===1?0:1,ref);
   for(const [id,n] of Object.entries(input))W.check('投料 '+id,inputs[id]||0,batch?n:0,ref);
   if(manual&&batch)W.check('手动机架',inputs.wood,.5,ref);
   if(batch)for(const id in out)W.check('成品 '+id,outputs[id]||0,a.sites[key].lastBatch[id],ref);
  }
  W.sum('wages',wage);W.sum('grainWages',grain);W.sum('energy',energy);W.sum('water',water);W.sum('wear',wear);
  const kind=job.kind==='produce'&&!batch?'preparation':job.kind;
  const result=Object.keys(outputs).filter(k=>k!=='scrap').join('+');
  W.post('industry.'+kind,{ref,town:t.id,person:p.id,site:job.site,at:[p.x,p.y],line:b.line,
   recipe:job.key,task:job.label,inputs,outputs,energy,water,wear,wage,grain,compute:a.compute-b.compute,
   tech:lines16[b.line]?.[1]||null},flows,result?'output:'+t.id+':'+result:null);
 }
 return {capture,finish};
})();
