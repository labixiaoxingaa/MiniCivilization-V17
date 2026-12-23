'use strict';

// One adjacent-reach compact per river. Towns bargain over an upstream daily
// withdrawal cap, paid by the downstream treasury only for additional water
// that the downstream town actually draws from the resulting flow.
function commonsWaterBook(){
 return economy.waterCompacts??={next:1,treaties:[],after:{},events:[],journal:[],today:null,
  counts:{proposed:0,signed:0,rejected:0,expired:0,breached:0},delivered:0,paid:0,unclaimedCash:0};
}
function commonsWaterEvent(p,state,reason,delta={}){
 const q=commonsWaterBook();
 const event={day,id:p.id,river:p.river,up:p.up,down:p.down,state,reason,delta};
 q.events.push(event);if(q.events.length>100)q.events.shift();
 if(typeof worldTrace==='function')worldTrace('水权',{subject:'水约 #'+p.id,action:state,reason,delta,
  links:{waterCompact:p.id,town:p.down,upstream:p.up,reach:p.downReach}});
}
function commonsReach(s){
 const m=String(s).match(/^(\d+):([0-2])$/);
 return m?{river:+m[1],reach:+m[2]}:null;
}
function commonsWaterTown(id){return activeTribes().find(t=>t.id===id);}
function commonsPairGood(a,b){
 return a&&b&&a.id!==b.id&&relationOf(a.id,b.id)?.state!=='战争';
}
function commonsPair(a,b){
 const works=economy.ecology?.works||{},aw=works[a?.id],bw=works[b?.id];
 const up=commonsReach(aw?.reach),down=commonsReach(bw?.reach);
 if(!commonsPairGood(a,b)||!up||!down||up.river!==down.river||up.reach+1!==down.reach||aw.condition<.13||bw.condition<.13)return null;
 return {river:up.river,upReach:aw.reach,downReach:bw.reach,aw,bw};
}
function commonsWaterPressure(id){
 const plots=Object.values(economy.ecology?.plots||{}).filter(p=>p.town===id&&p.lastActive>=day-1&&p.demand>0);
 return {size:plots.length,low:plots.filter(p=>p.adequacy<.72).length,
   deficit:plots.reduce((s,p)=>s+p.demand*(1-p.adequacy),0)};
}
function commonsProposeWater(a,b){
 const pair=commonsPair(a,b),q=commonsWaterBook();
 if(!pair||day<(q.after[pair.river]||0)||q.treaties.some(p=>p.river===pair.river&&['pending','signed'].includes(p.phase)))return false;
 const d=commonsWaterPressure(b.id);
 if(!d.low||d.deficit<.45||ensureStock(b).money<2)return false;
 const max=Math.min(1.25,pair.aw.claim*.36,d.deficit);
 if(!(max>=.35))return false;
 const p={id:q.next++,phase:'pending',river:pair.river,up:a.id,down:b.id,upReach:pair.upReach,downReach:pair.downReach,
  amount:max,price:.48,started:day,decision:day+2,expires:null,unfunded:0,delivered:0,paid:0};
 q.treaties.push(p);q.counts.proposed++;
 commonsWaterEvent(p,'下游提约',b.name+'有 '+d.low+' 块田缺水，请 '+a.name+' 在日取水限额内让出部分流量；只为实际多取得的水付款。',{requested:max,unitPrice:p.price});
 return true;
}
function commonsCloseWater(p,phase,reason){
 const q=commonsWaterBook();
 p.phase=phase;p.closed=day;q.after[p.river]=day+9;q.counts[phase]++;
 commonsWaterEvent(p,({rejected:'拒绝签约',expired:'期限结束',breached:'中止水约'})[phase],reason,{water:p.delivered,money:p.paid});
}
function commonsAcceptWater(p,a,b){
 const aw=commonsWaterPressure(a.id),bw=commonsWaterPressure(b.id);
 if(!bw.low||bw.deficit<.32)return '下游缺水已缓解，暂不承诺支出。';
 if(aw.low>=Math.max(2,Math.ceil(aw.size*.65))&&aw.deficit>bw.deficit*.84)return '上游自己的农户同样缺水，拒绝降低本地取水。';
 const workers=livingMembers(a).filter(x=>x.alive&&x.age>=30);
 if(workers.length<2)return '上游没有足够在籍成年人授权。';
 // No direct control by the observer: ordinary political support and actual
 // source/destination water need decide together.
 const all=workers.reduce((s,x)=>s+(typeof voteWeight==='function'?voteWeight(a,x):1),0);
 const yes=workers.reduce((s,x)=>{
  const risk=(x.hunger>0?.19:0)+(x.role===0&&aw.low?.14:0);
  const attitude=.42+.32*(x.kind??.5)+.15*(x.trust??.5)-risk;
  return attitude>=.53?s+(typeof voteWeight==='function'?voteWeight(a,x):1):s;
 },0);
 if(!(all>0&&yes>all/2))return '按现行票权，上游同意者未过半。';
 if(ensureStock(b).money<2)return '下游无力保留最初的水款。';
 return '';
}
function commonsReturnWaterEscrow(q,row,spent){
 const town=townsByWaterId(row.down);
 const back=Math.max(0,row.held-spent);
 if(town)ensureStock(town).money+=back;else q.unclaimedCash+=back;
}
function townsByWaterId(id){return tribes.find(t=>t.id===id);}
function commonsBeginDay(){
 const q=commonsWaterBook();
 if(q.today?.day===day)return;
 // If a persisted snapshot contains an unresolved tick, restore leftover funds,
 // not a fabricated water transfer. Normally engine runs all three phases synchronously.
 if(q.today&&!q.today.done)for(const row of Object.values(q.today.rows))commonsReturnWaterEscrow(q,row,0);
 q.today={day,done:false,rows:{}};
 const d=calendarDay();
 for(const p of q.treaties){
  if(!['pending','signed'].includes(p.phase))continue;
  const a=commonsWaterTown(p.up),b=commonsWaterTown(p.down);
  const pair=commonsPair(a,b);
  if(!pair||pair.upReach!==p.upReach||pair.downReach!==p.downReach){
   commonsCloseWater(p,p.phase==='signed'?'breached':'rejected','聚落、河段用水设施或通商条件已经改变。');continue;
  }
  if(p.phase==='pending'&&day>=p.decision){
   const no=commonsAcceptWater(p,a,b);
   if(no){commonsCloseWater(p,'rejected',no);continue;}
   p.phase='signed';p.signed=day;p.expires=day+18;q.counts.signed++;
   commonsWaterEvent(p,'缔结水约',a.name+'表决同意限额让水；'+b.name+'只为实际取得量付费。',{water:p.amount,unitPrice:p.price,expires:p.expires});
  }
  if(p.phase!=='signed')continue;
  if(day>=p.expires){commonsCloseWater(p,'expired','约定用水期限结束，双方恢复原配额。');continue;}
  if(d>calendarEnd169(60))continue;
  const cost=p.price*p.amount,stock=ensureStock(b);
  if(stock.money<cost){
   p.unfunded++;
   if(p.unfunded===1)commonsWaterEvent(p,'暂停履约','下游未能预留全部日水款，本日不上限，资金不扣。',{required:cost,available:stock.money});
   if(p.unfunded>=3)commonsCloseWater(p,'breached','下游连续三日不能预留水款。');
   continue;
  }
  p.unfunded=0;stock.money-=cost;
  q.today.rows[p.river]={id:p.id,up:p.up,down:p.down,upReach:p.upReach,downReach:p.downReach,held:cost,
   limit:p.amount,price:p.price,released:0,received:0};
 }
 if(d>calendarEnd169(5)&&d<=calendarEnd169(56)&&day%4===0){
  const candidates=activeTribes().slice().sort((a,b)=>a.id-b.id);
  for(const b of candidates){
   const bp=commonsWaterPressure(b.id);if(!bp.low||bp.deficit<.45)continue;
   for(const a of candidates)if(commonsProposeWater(a,b))break;
  }
 }
 // Limit inactive records, keeping active ones and chronological history.
 if(q.treaties.length>80)q.treaties=q.treaties.filter(p=>['pending','signed'].includes(p.phase)||day-p.closed<120).slice(-80);
}
function commonsRow(key){
 const r=commonsReach(key),today=economy.waterCompacts?.today;
 return r&&today?.day===day&&!today.done?today.rows[r.river]:null;
}
function commonsWaterCap(townId,key,nominal){
 const row=commonsRow(key);
 if(!row||row.up!==+townId||row.upReach!==key)return nominal;
 return Math.max(0,nominal-row.limit);
}
function commonsCounterflow(key){
 const row=commonsRow(key);
 return row?.downReach===key?row.released:0;
}
function commonsNoteReach(key,actual,baseline,claims){
 const row=commonsRow(key);
 if(!row)return;
 if(row.upReach===key){
  // If other upstream claimants absorb the unused entitlement, only the
  // measured reduction in TOTAL withdrawal physically proceeds downstream.
  row.released=Math.min(row.limit,Math.max(0,baseline-actual));
 }
 if(row.downReach===key){
  const target=(claims||[]).find(c=>+c.town===row.down);
  const extra=target?Math.max(0,target.actual-target.baseline):0;
  row.received=Math.min(row.released,extra);
 }
}
function commonsSettleWater(){
 const q=commonsWaterBook();
 if(q.today?.day!==day||q.today.done)return;
 q.today.done=true;
 for(const row of Object.values(q.today.rows)){
  const p=q.treaties.find(x=>x.id===row.id),a=commonsWaterTown(row.up);
  if(!p||!a){commonsReturnWaterEscrow(q,row,0);continue;}
  const received=row.received>1e-9?row.received:0,cost=Math.min(row.held,received*row.price);
  if(cost>0)ensureStock(a).money+=cost;
  commonsReturnWaterEscrow(q,row,cost);
  p.delivered+=received;p.paid+=cost;q.delivered+=received;q.paid+=cost;
  q.journal.push({day,id:p.id,river:p.river,released:row.released,received,paid:cost});
  if(q.journal.length>220)q.journal.shift();
  if(received>0&&(!p.lastTrace||day-p.lastTrace>=6)){
   p.lastTrace=day;
   commonsWaterEvent(p,'实际交水并付款','仅对下游实际多引到田的水结算；未用预留款退回。',{water:received,released:row.released,money:cost});
  }else if(!received&&(!p.lastNoDelivery||day-p.lastNoDelivery>=6)){
   p.lastNoDelivery=day;
   commonsWaterEvent(p,'无实际交付','可让水量或下游新增用水不足，今日水费为零。',{released:row.released,money:0});
  }
 }
}
function commonsWaterMetrics(){
 const q=economy.waterCompacts;
 if(!q)return {};
 return {...q.counts,active:q.treaties.filter(p=>p.phase==='signed').length,pending:q.treaties.filter(p=>p.phase==='pending').length,
  delivered:q.delivered,paid:q.paid,unclaimedCash:q.unclaimedCash,
  rows:q.treaties.filter(p=>['signed','pending'].includes(p.phase)).map(p=>({id:p.id,
   upstream:townsByWaterId(p.up)?.name??'#'+p.up,downstream:townsByWaterId(p.down)?.name??'#'+p.down,status:p.phase,
   river:p.river+1,upReach:p.upReach,downReach:p.downReach,limit:p.amount,price:p.price,
   expires:p.expires,delivered:p.delivered,paid:p.paid})),events:q.events.slice(-8)};
}

