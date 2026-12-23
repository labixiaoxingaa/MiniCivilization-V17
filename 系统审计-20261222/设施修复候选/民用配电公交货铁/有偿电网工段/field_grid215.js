'use strict';
// Civilian paid distribution works, persisted inside the world. No free feeder or new source.
// All functions are prefixed field215; the public vote/real receipts remain authoritative.
function fieldWirePlan215(t,st,load,max=22){
 if(!st||!load||st.id===load.id||!internetOwn148(t,st)||!internetOwn148(t,load))return null;
 const start=tileKey(st.x,st.y),end=tileKey(load.x,load.y);
 if(Math.abs(st.x-load.x)+Math.abs(st.y-load.y)>max)return null;
 const q=[start],parent=new Map([[start,-1]]),depth=new Map([[start,0]]);let head=0;
 while(head<q.length){const k=q[head++];if(k===end){const a=[];for(let n=k;n!==-1;n=parent.get(n))a.push(n);return a.reverse();}
  if(depth.get(k)>=max)continue;
  for(const e of walkingEdges[k]||[]){const z=e.key,c=cells[z];if(parent.has(z)||!c||territory[z]!==t.id||c.water||c.building&&c.building!==st.id&&c.building!==load.id||Math.abs(c.x-cells[k].x)+Math.abs(c.y-cells[k].y)!==1||!shipCanStep(k,z,'walk',start,end))continue;
   parent.set(z,k);depth.set(z,depth.get(k)+1);q.push(z);}
 }return null;
}
// A buried utility is not an occupiable building or a selectable site: zero temporary land footprint.
if(!buildingTypes.fieldCable215)Object.defineProperty(buildingTypes,'fieldCable215',{value:Object.freeze({w:0,h:0,name:'地下支线工段'}),enumerable:false});
const FIELD215={span:32,perShift:4,wage:1.4,kw:2};
function fieldStore215(t){return t.fieldGrid215??={links:{},history:[],delivered:0};}
function fieldOwners215(t,f,z){return f&&z&&internetOwn148(t,f)&&internetOwn148(t,z)&&v9SiteTown(f)===t.id&&v9SiteTown(z)===t.id;}
function fieldValidPath215(t,st,b,path){
 if(!fieldOwners215(t,st,b)||!distributionSite163(st)||!b.facility16||!path||path.length<2||path.length>FIELD215.span+1||
  path[0]!==tileKey(st.x,st.y)||path.at(-1)!==tileKey(b.x,b.y)||new Set(path).size!==path.length)return false;
 return path.every((k,i)=>{const c=cells[k];return c&&!c.water&&territory[k]===t.id&&(!c.building||c.building===st.id||c.building===b.id)&&
  (!i||Math.abs(c.x-cells[path[i-1]].x)+Math.abs(c.y-cells[path[i-1]].y)===1&&shipCanStep(path[i-1],k,'walk',path[0],path.at(-1)));});
}
function fieldStation215(j){return j?.kind==='utility10'&&j.utility?.type==='substation';}
function fieldCable215(j){return j?.kind==='utility10'&&j.utility?.type==='fieldCable215';}
function fieldSites215(q){return [buildings.find(b=>b.id===q.from),buildings.find(b=>b.id===q.to)];}
function fieldStages215(q){return Math.ceil((q.path.length-1)/FIELD215.perShift);}
function fieldLink215(t,a,b){return t.fieldGrid215?.links[a+':'+b];}
function fieldComplete215(t,l){if(!l||l.stages?.length!==fieldStages215(l))return false;const [st,b]=fieldSites215(l);
 return fieldValidPath215(t,st,b,l.path)&&l.stages.every((x,i)=>x.site===l.path[Math.min((i+1)*FIELD215.perShift,l.path.length-1)]&&x.worker!=null&&x.wire===1&&x.wood===1&&x.metal===.25&&Math.abs(x.wage-FIELD215.wage)<1e-6);}
function fieldRecords215(t,item){const a=fieldStore215(t);a.history.unshift({day,...item});a.history.length=Math.min(48,a.history.length);}
function fieldWireOffer215(t){
 if(!t.knowledge.includes('power')||!(t.grid?.kwh>0))return null;const a=t.modern16;if(!a)return null;
 const st=buildings.filter(b=>distributionSite163(b)&&v9SiteTown(b)===t.id);
 if(!st.length)return null;
 const sources=buildings.filter(b=>v9SiteTown(b)===t.id&&(b.type==='waterwheel'||['wind','solar','turbine','reactor'].includes(b.facility16?.key)&&siteActive16(a,b.facility16.key)));
 let result=null;for(const [key,input,out,kw,water,,cap] of recipes16){
  if(!kw||kw>FIELD215.kw||!siteActive16(a,key)||!enough16(t,input)||a.water<water||!Object.keys(out).some(x=>amount16(t,x)<cap))continue;
  const b=buildings.find(x=>x.id===a.sites[key].id);if(!b||st.some(p=>Number.isFinite(v10ConnectedUtility(p,b,22))))continue;
  for(const p of st){if(!sources.some(g=>Number.isFinite(v10ConnectedUtility(p,g,22))))continue;
   const path=fieldWirePlan215(t,p,b,FIELD215.span);if(!path||!fieldValidPath215(t,p,b,path))continue;
   const q={type:'fieldCable215',x:b.x,y:b.y,from:p.id,to:b.id,path},n=fieldStages215(q);
   // Missing essential intermediate output has precedence; a shorter tie costs less.
   const score=(Object.keys(out).some(k=>amount16(t,k)<=0)?8:0)-n*.3;
   if(!result||score>result.score)result={kind:'utility10',utility:q,money:Math.round(n*FIELD215.wage*100)/100,wood:n,labor:n,food:0,
     why:'实体配电支线 '+p.id+'→'+b.id+'，'+(path.length-1)+'格、'+n+'段；每段消耗1电缆、1木、0.25金属及实名工薪，未验收不送电。',score};
  }
 }return result;
}
function fieldStationOffer215(t){if(!t.knowledge.includes('power')||!(t.grid?.kwh>0)||!(t.grid?.demand>0)||buildings.some(b=>distributionSite163(b)&&v9SiteTown(b)===t.id))return null;
 const q=v10UtilityProjectSite(t,'substation');if(!q)return null;const d=V10_UTILITIES.substation;return {kind:'utility10',utility:q,wood:d.wood,money:d.money,labor:d.labor,food:0,why:'有实际发电与用电需求但无配电站，提请按已决预算分期托管。'};}
function fieldTranche215(j){const n=j.labor,i=j.used,wage=j.money/n;
 return {money:wage,wood:Math.floor((i+1)*j.wood/n)-Math.floor(i*j.wood/n),wire:fieldCable215(j)?1:0,metal:fieldCable215(j)?.25:0};}
function fieldEligibility215(p){return p?.alive&&!p.hunger&&p.food>=3&&!p.loan&&!p.transit10&&!lineageInTransit(p);}
function fieldNetConnect215(t,st,b){const l=fieldLink215(t,st.id,b.id);return fieldComplete215(t,l)?l:null;}
(()=>{
 const original={offer:govOffer,valid:v10UtilityProjectValid,onSite:v10UtilityProjectWork,finish:v10UtilityProjectFinish,fund:govFunds,work:govWork,close:govClose,connected:v10ConnectedUtility,shift:shift16};
 v10UtilityProjectValid=function(t,j){if(!fieldCable215(j))return original.valid(t,j);
  const q=j.utility,[p,b]=fieldSites215(q),n=fieldStages215(q);return fieldValidPath215(t,p,b,q.path)&&!fieldComplete215(t,fieldLink215(t,p.id,b.id))&&j.money===Math.round(n*FIELD215.wage*100)/100&&j.wood===n&&j.labor===n&&!j.food;};
 v10UtilityProjectWork=function(p,t,j){if(!fieldCable215(j))return original.onSite(p,t,j);
  if(!v10UtilityProjectValid(t,j))return false;const path=j.utility.path,k=path[Math.min((j.used+1)*FIELD215.perShift,path.length-1)],c=cells[k];
  if(tileKey(p.x,p.y)===k)return true;moveToward(p,c.x,c.y,3,'walk');p.last='步行前往配电支线工段';return false;};
 // The council can only see an offer when its existing docket is free. A date-modulo
 // rotation permanently misses utilities when open projects outlive that arbitrary slot.
 // Rotate on *real accepted proposals*, retaining precedence of emergency water/food/repairs.
 const turn215=governanceTurn,propose215=govPropose;let council=false;
 governanceTurn=function(){council=true;try{return turn215();}finally{council=false;}};
 govPropose=function(t,o,p){const ok=propose215(t,o,p);if(ok&&council){const book=t.fieldAgenda215??={reviews:[],other:0,last:-999};
  if(fieldCable215(o)||fieldStation215(o)){book.last=day;book.other=0;}else book.other++;}return ok;};
 govOffer=function(t){const old=original.offer(t);if(!polityCanGovern24(t)||day%6!==t.id%6)return old;
  const book=t.fieldAgenda215??={reviews:[],other:0,last:-999};
  const record=(reason,plan=null)=>{if(council){book.reviews.unshift({day,reason,old:old?.kind,new:plan?.utility?.type});book.reviews.length=Math.min(16,book.reviews.length);}return plan||old;};
  if(day-book.last<30&&book.other<2)return record('rotation');
  if(old&&(old.kind==='reserve'||old.clearance!=null||old.kind==='maintenance'||old.kind==='dryMaintenance'||old.kind==='utility10'&&['well','sewage','clinic'].includes(old.utility?.type)))return record('emergency');
  const plan=fieldStationOffer215(t)||fieldWireOffer215(t);if(!plan)return record('no feasible unserved site and load');
  const first=fieldTranche215({...plan,used:0});if(ensureStock(t).wood<first.wood||amount16(t,'metal')<first.metal||amount16(t,'wire')<first.wire)return record('missing real first-stage material');
  // An election is not a pledge. Before voting, only check that a first tranche is conceivable.
  const possible=cashFree15(t)+totalOf(livingMembers(t).filter(fieldEligibility215),p=>Math.min(2,Math.max(0,p.money-8)*.2));return possible+1e-8>=first.money?record('offered eligible project',plan):record('insufficient real first-stage funding');};
 function cashIn(t,j,owner,who,amount){if(!(amount>1e-8))return 0;const n=moveCash(owner,j.escrow,amount);if(!n)return 0;
  j.stage215.sources.push({who,amount:n,left:n});if(who==='town')fiscalNote161(t,'配电工程分段托管',-n);else{recordCash(owner,-n,'表决支持的配电工程合资');j.stage215.lifetime[who]=(j.stage215.lifetime[who]||0)+n;}return n;}
 govFunds=function(t,j){
  if(!fieldCable215(j)&&!fieldStation215(j)||!j.stage215&&!fieldCable215(j)&&cashFree15(t)+1e-8>=j.money&&ensureStock(t).wood+1e-8>=j.wood)return original.fund(t,j);
  if(j.phase!=='funding'||!j.votes||j.votes.yes<=j.votes.all/2||!polityCanGovern24(t))return false;
  if(!v10UtilityProjectValid(t,j)){govClose(t,j,'受阻结束','配电支线或站址失效；已嵌入材料和实际工班不退款。');return false;}
  const z=j.stage215??={sources:[],lifetime:{},stages:[]},e=j.escrow??={money:0,wood:0,metal:0,wire:0,food:0};if(j.used>=j.labor)return false;
  const next=fieldTranche215(j),s=ensureStock(t);if(z.fundingDay!==day){z.fundingDay=day;let need=Math.max(0,next.money-e.money);
   need-=cashIn(t,j,s,'town',Math.min(need,cashFree15(t),Math.max(0,researchBudgetAvailable146(t,j,s))));
   for(const id of new Set(j.support17||[])){const p=registry.get(id);if(need<=1e-8)break;if(p?.tribeId!==t.id||!fieldEligibility215(p))continue;
    const n=Math.max(0,Math.min(need,2-(z.lifetime[id]||0),Math.max(0,p.money-8)*.2));need-=cashIn(t,j,p,id,n);}
  }
  // Do not tie up scarce materials before wage is collectible; move a maximum of one stage.
  if(e.money+1e-8<next.money)return false;
  if(['wood','metal','wire'].some(k=>e[k]+amount16(t,k)+1e-8<next[k]))return false;
  for(const k of ['wood','metal','wire']){const n=Math.max(0,next[k]-e[k]);if(n){goodsMove16(t,{[k]:n},-1);e[k]+=n;}}
  j.phase='work';j.started??=day;if(!z.stages.length&&!z.begun){z.begun=true;govHistory(t,j,'开工','首个实体工段的全部工薪和材料已托管；剩余工段尚未拨款。',{money:next.money,wood:next.wood});}return true;};
 govWork=function(p,t,j){if(!j.stage215)return original.work(p,t,j);if(!p?.alive||p.tribeId!==t.id||p.age<30||p.hunger||p.food<2||p.energy<.28||p.urbanMove||p.transit10||lineageInTransit(p)||campaignAssignment(p))return false;
  if(!v10UtilityProjectValid(t,j)||j.phase!=='work')return false;const next=fieldTranche215(j),e=j.escrow;
  if(!e||['money','wood','metal','wire'].some(k=>e[k]+1e-8<next[k]))return false;
  const before=j.used;if(!original.work(p,t,j)||j.used!==before+1)return false;let paid=next.money;
  for(const src of j.stage215.sources){const n=Math.min(src.left,paid);src.left-=n;paid-=n;if(paid<=1e-8)break;}
  for(const k of ['wood','wire','metal'])e[k]-=next[k];const site=tileKey(p.x,p.y);
  j.stage215.stages.push({day,worker:p.id,site,wage:next.money,wood:next.wood,wire:next.wire,metal:next.metal});
  if(j.used<j.labor)j.phase='funding';return true;};
 v10UtilityProjectFinish=function(t,j){if(!j.stage215)return original.finish(t,j);
  if(!v10UtilityProjectValid(t,j)||j.used!==j.labor||j.stage215.stages.length!==j.labor||Math.abs(j.escrow.money)>1e-7||totalOf(Object.values(j.workers),n=>n)!==j.labor||totalOf(j.stage215.stages,x=>x.wood)!==j.wood)return false;
  if(fieldStation215(j)){const proof={...j,escrow:{...j.escrow,wood:totalOf(j.stage215.stages,x=>x.wood)}};const ok=original.finish(t,proof);if(ok)fieldRecords215(t,{kind:'station',site:j.utility,stages:j.stage215.stages,issue:j.id});return ok;}
  const q=j.utility,l={...q,approved:j.id,opened:day,stages:j.stage215.stages.slice(),kwh:0};
  if(!fieldComplete215(t,l))return false;fieldStore215(t).links[q.from+':'+q.to]=l;fieldRecords215(t,{kind:'cable',from:q.from,to:q.to,issue:j.id,segments:l.stages.length});return true;};
 govClose=function(t,j,state,why,delta={}){if(j.stage215&&j.escrow){const e=j.escrow,z=j.stage215;
  for(const k of ['metal','wire']){const n=e[k]||0;if(n){goodsMove16(t,{[k]:n},1);e[k]=0;}}
  for(const src of z.sources){if(src.left<=1e-8)continue;let owner=src.who==='town'?ensureStock(t):registry.get(src.who);
   if(!owner){const a=fieldStore215(t);owner=(a.unclaimed??={})[src.who]??=( {money:0} );}
   const n=moveCash(e,owner,src.left);src.left-=n;if(src.who==='town')fiscalNote161(t,'配电工程退回未花资金',n);else if(owner.id!=null)recordCash(owner,n,'退回未用配电工程合资');}
  if(state!=='执行'&&z.stages.length)fieldRecords215(t,{kind:'abandoned works',issue:j.id,stages:z.stages.slice(),why});
 }return original.close(t,j,state,why,delta);};
 v10ConnectedUtility=function(st,b,r){const old=original.connected(st,b,r);if(Number.isFinite(old)||r!==22||!st||!b?.facility16||!distributionSite163(st))return old;
  const t=tribes.find(t=>t.id===v9SiteTown(st)),l=t&&fieldNetConnect215(t,st,b);return l?l.path.length-1:old;};
 shift16=function(p,t,j){const a=state16(t),receipt=j?.kind==='produce'&&recipes16[j.key],key=receipt&&receipt[0],site=key&&a.sites[key],f=site&&a.feeders?.find(x=>x.to===site.id&&x.live);
  const st=f&&buildings.find(b=>b.id===f.from),b=site&&buildings.find(b=>b.id===site.id),l=st&&b&&!Number.isFinite(original.connected(st,b,22))?fieldLink215(t,st.id,b.id):null;
  if(!l)return original.shift(p,t,j);
  if(!fieldComplete215(t,l)||l.meterDay===day&&(l.usedToday||0)+receipt[3]>FIELD215.kw+1e-8||receipt[3]>FIELD215.kw)return false;
  const before=a.power,ok=original.shift(p,t,j);if(ok&&before>a.power){if(l.meterDay!==day){l.meterDay=day;l.usedToday=0;}const n=before-a.power;l.usedToday+=n;l.kwh+=n;fieldStore215(t).delivered+=n;}return ok;};
})();