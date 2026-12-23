'use strict';
// 溪谷经济。货币只在账户之间转移。存款是银行负债，贷款是银行资产。
const parties=[
 {name:'商贸同盟',color:'#e7b567',goal:'轻税、低用工成本、鼓励投资',floor:.65},
 {name:'建设党',color:'#68b9eb',goal:'基础建设、公共岗位、扩大生产',floor:.95},
 {name:'民生党',color:'#76d4ae',goal:'提高工资底线、优先救济',floor:1.35}
];
const sectors={food:'粮社',wood:'林业社',tools:'器械厂'};
const goods={food:'粮食',wood:'木材',tools:'工具'};
const totalOf=(rows,fn)=>rows.reduce((s,r)=>s+fn(r),0);
const moneyText=n=>Number(n||0).toFixed(2);
function newSociety(){
 return {firms:[],serial:1,bank:{money:0,loss:0,issued:0,fees:0,bias:0,rate:.004,paid:0},
  basket:[],inflation:0,cpi:100,news:[],history:[]};
}
let economy=newSociety();
function netAssets(p){
 const equity=economy.firms.reduce((n,f)=>f.owner===p.id?n+Math.max(0,f.money-(f.loan?.left||0)):n,0);
 return Math.max(0,p.money+(p.finance?.deposit||0)+equity-(p.loan?.left||0));
}
function businessNews(msg){
 economy.news.unshift({day,msg});economy.news.length=Math.min(40,economy.news.length);
}
let businessIndex182=null;
function business(id){
 if(!id)return null;
 const firms=economy.firms;
 if(businessIndex182?.source!==firms||businessIndex182.size!==firms.length){
  businessIndex182={source:firms,size:firms.length,byId:new Map(firms.map(f=>[f.id,f]))};
 }
 return businessIndex182.byId.get(id)||null;
}
function finance(p){
 return p.finance??={deposit:0,paid:0,earned:0,job:null,owner:null,search:0,book:[],interest:0};
}
function recordCash(p,amount,what){
 const a=finance(p);
 a.book.unshift([day,what,Math.round(amount*100)/100]);
 if(a.book.length>10)a.book.pop();
}
function moveCash(a,b,n){
 n=Math.max(0,Math.min(a.money,n));a.money-=n;b.money+=n;return n;
}
function bankSheet(){
 const bank=economy.bank,deposits=totalOf(people,p=>p.finance?.deposit||0);
 const loans=[...people,...economy.firms].filter(x=>x.loan);
 const principal=totalOf(loans,x=>x.loan.left);
 return {deposits,principal,loans,equity:bank.money+principal-deposits,liquid:Math.max(0,bank.money-deposits*.25)};
}
function liquidity(p,need){
 const a=finance(p),x=moveCash(economy.bank,p,Math.min(a.deposit,Math.max(0,need-p.money)));
 if(x){a.deposit-=x;recordCash(p,x,'支取存款');}
}
function lend(borrower,amount,term,purpose){
 const b=economy.bank,book=bankSheet(),relief=!borrower.sector&&purpose==='应急口粮';
 if(relief&&bankReliefRow209(borrower)?.unresolved>BANK_RELIEF_EPS209)return false;
 if(!(borrower.sector?tribes.find(t=>t.id===borrower.tribe):tribeOf(borrower))?.knowledge.includes("trade"))return false;
 if(borrower.loan||borrower.blocked>day||amount<1||book.liquid<amount||book.equity < -book.deposits*.15)return false;
 const risk=borrower.sector?.001:borrower.finance.job?.002:.005;
 const rate=b.rate+risk-(borrower.sector&&tribes.find(t=>t.id===borrower.tribe)?.knowledge.includes('accounting')?.001:0);
 if(rate>.018&&purpose!=='应急口粮')return false;
 moveCash(b,borrower,amount);b.issued+=amount;
 borrower.loan={left:amount,instalment:amount/term,rate,start:day,due:day+term,late:0,purpose,arrears:0};
 if(relief)borrower.loan.origin209=amount;
 if(!borrower.sector)recordCash(borrower,amount,purpose+'贷款');
 businessNews(`${borrower.name} 获${purpose}贷款 ${moneyText(amount)} 币，分 ${term} 天偿还`);
 return true;
}
// B1: only legally issued resident emergency food loans enter this account.
// This memo never becomes a liquid asset or spends deposits, public money or goods.
const BANK_RELIEF_EPS209=1e-8;
function bankReliefRow209(p,create=false){
 const b=economy.bank;
 const a=b.relief209||(create?(b.relief209={next:0,people:{}}):null);
 if(!a||p==null)return null;
 const id=String(p.id);
 return a.people[id]||(create?(a.people[id]={resident:p.id,unresolved:0,defaults:0,actualPrincipal:0,actualInterest:0,retained:[]}):null);
}
function bankReliefBill209(p,l,create=false){
 if(l.ledger209||!create)return l.ledger209||null;
 const measured=Number.isFinite(l.origin209)&&l.origin209>=l.left&&l.origin209>0&&Number.isFinite(l.instalment)&&l.instalment>0;
 const legacyNominal=l.due===l.start+18&&Number.isFinite(l.instalment)&&l.instalment>0?18*l.instalment:null;
 const legacy=legacyNominal!=null&&legacyNominal+1e-8>=l.left;
 const origin=measured?l.origin209:legacy?Math.max(legacyNominal,l.left):null;
 const row=bankReliefRow209(p,true);
 return l.ledger209={id:++economy.bank.relief209.next,origin,verified:measured?'原始合同':legacy?'旧18日合同核对':'旧档无可核实分期数据',
  before:origin==null?null:Math.max(0,origin-l.left),principal:0,interest:0,last:null,late:0,nextNotice:null};
}
function bankReliefSummary209(){
 const rows=Object.values(economy.bank.relief209?.people||{});
 return {n:rows.filter(a=>a.unresolved>BANK_RELIEF_EPS209).length,
  outstanding:rows.reduce((n,a)=>n+(a.unresolved||0),0)};
}
function repayRelief209(p,closing=false){
 const b=economy.bank,l=p.loan;
 if(!l||!closing&&(l.start>=day||l.ledger209?.last?.day>=day))return false;
 // The ordinary arrears service never touches deposits. True death/estate close
 // retains the existing ordering: settle valid debt using the deceased's own
 // redeemable balance, then pass only the remainder to their heirs.
 if(closing&&(p.alive!==false||!Number.isInteger(p.deathDay)||p.deathDay>day||p.estateSettled141))return false;
 if(!Number.isFinite(l.left)||l.left<0||!closing&&(!Number.isFinite(l.start)||!Number.isFinite(l.due)||l.due<=l.start))return false;
 const a=bankReliefBill209(p,l,true),history=bankReliefRow209(p);
 const prior=a.last,known=a.origin!=null;const beforePrincipal=known?a.before+a.principal:null;
 const dueAll=closing||day>=l.due;
 // Loan payments reduce what is due, not just the balance. Prior short payments are never charged twice.
 const scheduled=known?(dueAll?a.origin:Math.min(a.origin,Math.max(0,day-l.start)*l.instalment)):null;
 const duePrincipal=dueAll?l.left:known?Math.min(l.left,Math.max(0,scheduled-beforePrincipal)):0;
 const interestLeft=Number.isFinite(l.arrears)?Math.max(0,l.arrears):0,rate=Number.isFinite(l.rate)?Math.max(0,l.rate):0;
 const fee=interestLeft+(closing?0:l.left*rate);
 // Unknown legacy terms remain visible; do not invent missed payments before verified maturity.
 const verifiable=known||dueAll;
 const ownEstateBefore=closing?finance(p).deposit||0:0;
 if(closing&&duePrincipal+fee>p.money)liquidity(p,duePrincipal+fee);
 const estatePaidFromOwnDeposit=closing?Math.max(0,ownEstateBefore-(finance(p).deposit||0)):0;
 const protectedWallet=closing?Math.max(0,p.money):Math.max(0,discretionaryCash148(p));
 const payable=verifiable?Math.min(protectedWallet,duePrincipal+fee):0;
 const paid=moveCash(p,b,payable),i=Math.min(fee,paid),pr=Math.min(l.left,Math.max(0,paid-i));
 const remainingDue=Math.max(0,duePrincipal-pr);
 l.left=Math.max(0,l.left-pr);l.arrears=Math.max(0,fee-i);
 a.principal+=pr;a.interest+=i;history.actualPrincipal+=pr;history.actualInterest+=i;
 b.fees+=i;b.paid+=pr;
 if(paid>BANK_RELIEF_EPS209){
  recordCash(p,-paid,'应急口粮还款：本金 '+moneyText(pr)+' / 利息 '+moneyText(i));
  finance(p).interest+=i;
 }
 if(!closing){
  const overdue=verifiable&&(remainingDue>BANK_RELIEF_EPS209||l.arrears>BANK_RELIEF_EPS209);
  a.late=overdue?(prior?.day===day-1?a.late:0)+1:0;l.late=a.late;
  a.nextNotice=overdue?(protectedWallet<=BANK_RELIEF_EPS209?'无可支配现金，保留家庭饭钱与租金':'当日累计应付款仍未结清'):
    !verifiable?'旧档分期不可核实，等原合同到期对账':
    l.due-day>0&&l.due-day<=3?'临近总到期，未提前扣未来本金':null;
 }
 a.last={day,scheduled,duePrincipal,principal:pr,interest:i,remainingDue,unpaidInterest:l.arrears,late:a.late,
  available:protectedWallet,closing,reason:a.nextNotice,...(closing?{ownEstateDeposit:estatePaidFromOwnDeposit}:{})};
 const complete=l.left<BANK_RELIEF_EPS209&&l.arrears<BANK_RELIEF_EPS209;
 if(!complete&&!closing&&a.late<8)return true;
 const loss=complete?0:l.left;
 if(!complete){
  b.loss+=loss;p.blocked=day+35;
  history.unresolved+=loss;history.defaults++;
  businessNews(p.name+' '+(closing?'遗产清算':'连续八个实际还款日欠付')+'，银行核销 '+moneyText(loss)+' 币本金并留应收备忘，不计银行资产');
 }
 history.retained.unshift({id:a.id,kind:complete?'结清':closing?'遗产清算':'逾期核销',closed:day,started:l.start,due:l.due,
  original:a.origin,known:a.verified,priorPrincipal:a.before,realPrincipal:a.principal,realInterest:a.interest,unresolved:loss,
  finalMissDays:a.late,last:a.last});
 if(history.retained.length>12)history.retained.pop();
 delete p.loan;
 return true;
}

function repay(x,closing=false){
 if(!x.sector&&x.loan?.purpose==='应急口粮')return repayRelief209(x,closing);
 const l=x.loan,b=economy.bank;
 if(!l||!closing&&l.start===day)return;
 const firm=!!x.sector;
 if(!closing&&l.contract15&&day<l.due&&economy.industry15?.orders[x.tribe]?.id===l.contract15){
  l.arrears+=l.left*l.rate;return;
 }
 const fee=l.arrears+(closing?0:l.left*l.rate);
 const principal=closing||day>=l.due?l.left:Math.min(l.left,l.instalment*(1+l.late));
 if(!firm)liquidity(x,fee+principal+(closing?0:1));
 const cash=closing?x.money:Math.max(0,x.money-(firm?Math.min(x.wage,x.money*.4):.5));
 const payment=moveCash(x,b,Math.min(cash,fee+principal)),interest=Math.min(fee,payment);
 b.fees+=interest;b.paid+=payment-interest;
 if(firm)x.cost+=interest;
 else if(payment){recordCash(x,-payment,'偿还本息');finance(x).interest+=interest;}
 l.left-=payment-interest;l.arrears=fee-interest;
 l.late=payment+1e-7<fee+principal?l.late+1:0;
 if(l.left<1e-6&&l.arrears<1e-6){delete x.loan;return;}
 if(closing||l.late>=8){
  b.loss+=l.left;b.money=Math.max(0,b.money-l.left);x.blocked=day+35;
  businessNews(`${x.name} ${closing?'清算':'连续逾期'}，银行核销 ${moneyText(l.left)} 币本金`);
  delete x.loan;
 }
}
function beginAccounts(){
 const b=economy.bank;
 b.rate=clamp(.004+b.bias+clamp(economy.inflation,-20,40)*.00016,.001,.015);
 for(const p of people){
  p.energy=clamp(p.energy+civilNightRecovery169(p),0,1);const a=finance(p);if(a.paid>0)a.paidLast=day-1;a.paid=0;a.dividend=0;
  if(p.age<30)continue;
  if(!p.loan&&p.money>16&&hasTech(p,'trade')){
   const n=moveCash(p,b,(p.money-14)*(.3+.5*p.trust));
   a.deposit+=n;recordCash(p,-n,'存入银行');
  }
  if(p.money<5)liquidity(p,8);
 }
 // 利息来自已实现的银行盈余，准备金或净值不足则停付。
 const sheet=bankSheet();
 // 合作银行损失由储户按比例共同承担，先抵扣权益，再重组负债。
 if(sheet.deposits>1&&sheet.equity<-.1*sheet.deposits){
  const cut=Math.min(1,-sheet.equity/sheet.deposits);
  for(const p of people){
   const a=finance(p);
   if(a.deposit>0){a.deposit*=1-cut;memory(p,'银行重组，存款减记 '+(cut*100).toFixed(1)+'%');}
  }
  civilizationEvent('金融',`合作银行资不抵债，储户按比例承担 ${(cut*100).toFixed(1)}% 存款损失`);
 }
 const yieldRate=Math.min(.001,b.rate*.25,Math.max(0,sheet.equity)*.25/Math.max(1,sheet.deposits));
 // 利息是银行现金→储户存款的财富再分配：同步扣减银行现金，堵住凭空造币口；现金不足即停付。
 for(const p of people){const a=finance(p);const interest=Math.min(Math.max(0,b.money),a.deposit*yieldRate);b.money-=interest;a.deposit+=interest;}
 b.yieldRate=yieldRate;
}
function transferEstate(p,heir){
 inherit14(p,heir);
 const a=finance(p),f=business(a.owner);
 if(f){
  const next=heir&&heir.age>=30&&!finance(heir).owner?heir:people.find(q=>q!==p&&q.alive&&q.health>0&&q.age>=30&&q.tribeId===f.tribe&&!finance(q).owner);
  if(next){for(const other of economy.firms)if(other.owner===p.id)other.owner=next.id;if(finance(next).job)employmentEnd25(next,business(next.finance.job),'继承企业');finance(next).owner=f.id;f.owner=next.id;}
  else closeFirm(f,p);
  a.owner=null;
 }
 repay(p,true);
 // 大额遗产课征累进税，归入部落公库，抑制财富代际沉淀、拉大基尼系数。
 const estate=a.deposit;
 if(estate>30&&heir){
  const rate=estate>120?.4:estate>60?.25:.12;
  const tax=Math.min(economy.bank.money,Math.round((estate-30)*rate*100)/100);
  const t=tribes.find(t=>t.id===heir.tribeId);
  if(t&&tax>0){const s=ensureStock(t);a.deposit-=tax;moveCash(economy.bank,s,tax);civilizationEvent('税收',`${p.name} 遗产课税 ${moneyText(tax)} 币，纳入 ${t.name} 公库。`);}
 }
 if(heir)finance(heir).deposit+=a.deposit;
 a.deposit=0;if(a.job)employmentEnd25(p,business(a.job),'离世');
}
function closeFirm(f,owner){
 liquidate12(f);
 if(f.pact&&day<=f.pact.end)closeCollectiveContract(f,'企业清算');
 repay(f,true);
 const receiver=owner?.alive||owner?.deathDay===day&&finance(owner).owner===f.id?owner:people.find(p=>p.alive&&p.tribeId===f.tribe)||people.find(p=>p.alive);
 if(receiver){
  moveCash(f,receiver,f.money);receiver[f.sector]+=f.stock;receiver.wood+=f.inputs;
  if(finance(receiver).owner===f.id)receiver.finance.owner=economy.firms.find(g=>g!==f&&g.owner===receiver.id)?.id??null;
 }
 for(const p of people)if(finance(p).job===f.id)employmentEnd25(p,f,"企业已停业");
 economy.firms=economy.firms.filter(x=>x!==f);
 businessNews(f.name+' 停业清算，剩余资产退回业主');
}
function foundFirm(t,m,sector){
 const minimum=sector==='tools'&&transportIndustryDemand141(t)>0?8:10;
 const owner=m.filter(p=>p.age>=30&&!finance(p).owner&&!p.loan&&p.money+finance(p).deposit>=minimum)
   .sort((a,b)=>(b.money+b.finance.deposit+10*b.ambition)-(a.money+a.finance.deposit+10*a.ambition))[0];
 if(!owner)return;
 const site=venture11(t,m,sector);if(!site||!t.shell12)return;
 const f={id:economy.serial++,owner:owner.id,tribe:t.id,sector,name:t.name.replace(/部落$/,'')+sectors[sector],
  x:site.x,y:site.y,money:0,stock:0,inputs:0,wage:1.35,stale:0,age:0,sales:0,cost:0,output:0,profit:0,shifts:0,dividend:0};
 liquidity(owner,13);if(owner.money<minimum)return;const capital=moveCash(owner,f,Math.min(11,owner.money-4));
 const a=finance(owner);if(a.job)employmentEnd25(owner,business(a.job),'创办企业');a.owner=f.id;
 recordCash(owner,-capital,'投资'+f.name);
 economy.firms.push(f);
 if(unmetInputs182(t,sector))flow11('inputOpenings182',1);
 trace11(t,'开业',owner.name+' 投资 '+capital.toFixed(1)+' 币，取得 '+site.id+' 号场地',f.name+' 开业');
 businessNews(`${owner.name} 出资 ${moneyText(capital)} 币创办${f.name}`);
}
// Nearby cross-border hiring uses existing diplomacy, actual land rights, and ordinary paid shifts.
function crossBorderPermission142(home,host){
 if(home==null||host==null)return false;
 if(home===host)return true;
 const r=relationOf(home,host);
 return allowedTrade14(home,host)&&r.state!=='敌对'&&(r.state==='同盟'||r.score>=60);
}
function crossBorderEmployer142(p,f){
 if(!f||!p?.alive)return false;
 return p.tribeId===f.tribe||crossBorderPermission142(p.tribeId,f.tribe)&&cellTribe(cellAt(f.x,f.y))?.id===f.tribe;
}
function crossBorderRoute142(p,path){
 return !!path?.length&&path.every(k=>{
  const c=cells[k];
  if(!c||c.water)return false;
  const owner=cellTribe(c);
  return !owner||crossBorderPermission142(p.tribeId,owner.id);
 });
}
function crossBorderWalkPath142(p,site){
 const start=tileKey(p.x,p.y),end=tileKey(site.x,site.y),level=tribeOf(p)?.knowledge.some(k=>['craft','machinery','rail'].includes(k))?1:0;
 const path=start===end?[start]:travelPath(start,end,level);
 return path.length<=25&&crossBorderRoute142(p,path)?path:null;
}
function crossBorderWalk142(p,site){
 const path=crossBorderWalkPath142(p,site);
 if(!path||path.length<2)return false;
 const x=p.x,y=p.y,end=path.at(-1),level=tribeOf(p)?.knowledge.some(k=>['craft','machinery','rail'].includes(k))?1:0;
 routeMemory.set(p,{end,level,path,index:0});
 moveToward(p,site.x,site.y,3,'walk');
 return p.x!==x||p.y!==y;
}
function crossBorderPool142(t,f,count){
 if(count<1||!Number.isFinite(f.wage)||f.wage<=0||f.money<f.wage)return [];
 return people.filter(p=>p.alive&&p.age>=30&&p.health>35&&!p.hunger&&p.food>=2&&p.tribeId!==t.id&&
  !p.finance?.owner&&(!p.finance?.job||p.finance.job===f.id)&&(p.finance?.job===f.id||!careerCommitment143(p))&&
  (p.finance?.job===f.id||p.finance?.search>=2)&&!lineageInTransit(p)&&!p.urbanMove&&!campaignAssignment(p)&&
  dist(p,f)<=18&&f.wage>=.65+p.ambition*.25+dist(p,f)*.012&&crossBorderEmployer142(p,f))
  .sort((a,b)=>Number(b.finance?.job===f.id)-Number(a.finance?.job===f.id)||dist(a,f)-dist(b,f)||a.id-b.id)
  .slice(0,12).filter(p=>crossBorderWalkPath142(p,f)).slice(0,count);
}

function companyJobs(f){return people.filter(p=>p.alive&&p.finance?.job===f.id);}
function reviewTrade182(p,f){
 const log=p.trade182;if(!log||log.until!=null)return;
 const t=f&&tribes.find(q=>q.id===f.tribe);
 if(f?.id===log.firm&&day-log.last<=60&&tradeMarkets182(t,f.sector).some(r=>r.use===log.use))return;
 log.until=day;flow11('tradeReturns182',1);
}
function tradeShift182(p,f,output,wage){
 if(!(output>0&&wage>0)||p.finance?.job!==f.id||!commuteOnSite(p,f))return;
 const t=tribes.find(q=>q.id===f.tribe);
 let log=p.trade182;
 if(!log||log.until!=null){
  if(!professionProfile158(p,f).fit)return;
  const markets=tradeMarkets182(t,f.sector);if(!markets.length)return;
  const staff=companyJobs(f);
  const market=markets.filter(r=>!staff.some(q=>q.trade182?.use===r.use&&q.trade182.until==null))
   .sort((a,b)=>Number(b.use===f.lastMarket182?.use)-Number(a.use===f.lastMarket182?.use)||b.dates.length-a.dates.length)[0];
  if(!market)return;
  const track=p.apprentice182;
  if(track?.firm!==f.id||track.use!==market.use||day-track.day>30){
   p.apprentice182={firm:f.id,day,use:market.use};return;
  }
  if(track.day===day)return;
  delete p.apprentice182;
  log=p.trade182={key:f.sector,use:market.use,firm:f.id,since:day,shifts:0,output:0,wages:0};
  civilizationEvent('职业',p.name+' 在'+f.name+'承担新分工，成为'+tradeName182(log)+'。');
 }
 log.last=day;log.shifts++;log.output+=output;log.wages+=wage;
 const history=p.tradeSkills182??=[];
 let skill=history.find(r=>r.key===log.key&&r.use===log.use);
 if(!skill){skill={key:log.key,use:log.use,shifts:0};history.push(skill);}
 skill.shifts++;
 const book=economy.trades182??=[];
 let row=book.find(r=>r.key===log.key&&r.use===log.use);
 if(!row){row={key:log.key,use:log.use,starts:0,shifts:0,output:0,wages:0};book.push(row);}
 if(log.shifts===1)row.starts++;
 row.shifts++;row.output+=output;row.wages+=wage;

}
function employmentRoster25(t,f,adults,rank,affordable){
 const funded=Math.min(f.posts,Math.max(0,affordable));
 const prior=companyJobs(f).sort((a,b)=>(a.finance.contract25?.since??day)-(b.finance.contract25?.since??day)||a.id-b.id);
 const keep=new Set();
 for(const p of prior){
  const a=finance(p),reason=!crossBorderEmployer142(p,f)?'岗位资格失效':lineageInTransit(p)?'家庭迁居':a.owner?'经营岗位冲突':null;
  if(reason){employmentEnd25(p,f,reason);continue;}
  a.contract25??={firm:f.id,since:day};
  if(a.contract25.firm!==f.id)a.contract25={firm:f.id,since:day};
  keep.add(p);
 }
 const shortage=f.staffing25??={lowDays:0,day:-1};
 if(shortage.day!==day){
  shortage.lowDays=funded<keep.size&&day-shortage.day===1?shortage.lowDays+1:funded<keep.size?1:0;
  shortage.day=day;
 }
 if(shortage.lowDays>=5&&funded<keep.size){
  for(const p of [...keep].slice(funded)){keep.delete(p);employmentEnd25(p,f,'连续五日可开岗位不足');}
  shortage.lowDays=0;
 }
 for(const [i,p] of [...keep].entries()){
  const a=finance(p);a.contract25.state=i<funded?'在职':'待岗';
  a.contract25.reason=i<funded?'保留原合同':'企业短期资金或库存不足；未工作不发薪';
 }
 if(keep.size>=funded)return keep;
 const candidates=adults.filter(p=>p.role===['food','wood','tools'].indexOf(f.sector)&&!finance(p).owner&&!p.finance.job&&!careerCommitment143(p)&&!publicDutyOf156(p)&&p.health>25&&
  !campaignAssignment(p)&&!t.outpost?.crew.includes(p.id)&&dist(p,f)<24&&f.wage>=.65+p.ambition*.25+dist(p,f)*.012&&commuteDemandEligible(p,f));
 // Funded expert vacancies can attract a better-fit cross-border candidate without bumping incumbents.
 if(professionEmployer158(t,f)&&!professionIncumbent158(f)&&[...keep].filter(p=>p.tribeId!==t.id).length<2){
  const bestLocal=Math.max(0,...candidates.map(p=>professionProfile158(p,f).score));
  const foreign=crossBorderPool142(t,f,12).filter(p=>!keep.has(p)&&!publicDutyOf156(p)&&professionOffer158(p,f)>0)
   .sort((a,b)=>professionProfile158(b,f).score-professionProfile158(a,f).score||a.id-b.id)
   .find(p=>professionProfile158(p,f).score>=bestLocal+.45);
  if(foreign)keep.add(foreign);
 }
 for(const p of candidates.sort((a,b)=>rank(b)-rank(a)||a.id-b.id).slice(0,Math.max(0,funded-keep.size)))keep.add(p);
 const existingCross=[...keep].filter(p=>p.tribeId!==t.id).length;
 const slots=Math.min(Math.max(0,2-existingCross),Math.max(0,Math.min(funded,affordable)-keep.size));
 for(const p of crossBorderPool142(t,f,slots))keep.add(p);
 return keep;
}
function employmentEnd25(p,f,reason){
 const a=finance(p),firm=f?.id??a.job;a.lastContract25={firm,since:a.contract25?.since??day,ended:day,reason};
 delete a.contract25;a.job=null;reviewTrade182(p,null);delete p.apprentice182;memory(p,'离职 '+(f?.name||('岗位 '+firm))+'：'+reason);
}

function recruit(t,m){
 if(wilderness()&&!t.knowledge.includes('farming')&&!t.knowledge.includes('woodcraft'))return;
 const adults=m.filter(p=>p.age>=30);
 const local=()=>economy.firms.filter(f=>f.tribe===t.id);
 reviewInputs182(t);
 if(adults.length>=3&&(!t.restart||t.restart<=day)){
  const sectors=unmetInputs182(t,'tools')>unmetInputs182(t,'wood')?['food','tools','wood']:['food','wood','tools'];
  for(const k of sectors)if(local().length<adults.length/2)foundFirm(t,m,k);
 }
 assignInputDemand182(t,local());
 for(const f of local()){
  f.age++;f.sales=f.cost=f.output=f.shifts=f.dividend=0;
  const key=f.sector,unit=quote(t,key),unsold=f.stock>Math.max(4,m.length*(key==='food'?1:.4));
  const shortage=adults.filter(p=>!finance(p).job&&!finance(p).owner).length/Math.max(1,adults.length);
  const base=key==='food'?1.95:key==='wood'?1.65:2.05;
  const desired=base*wageFactor16(t,f)*(.55+.45*unit/quote(null,key))*(1.2-.35*shortage)*(unsold?.82:1);
  f.marketWage=Math.round(100*Math.max(t.acts?.wage?2.2:parties[t.budget??1].floor,(.7*(f.marketWage??f.wage)+.3*desired)))/100;
  const contract=f.pact?.start<=day&&day<=f.pact.end;
  f.wage=Math.max(t.evo14?.law==='工资保障'?1.85:0,f.marketWage,contract?f.pact.floor:0);
  const factor14=key==='tools'&&t.knowledge.includes('automation')&&v10PowerForFirm(f)>.5?(t.modern16&&siteActive16(t.modern16,'robot')&&t.modern16.model>=20?.52:.7):1;
  const posts=adults.length?Math.min(50,Math.max(1,Math.round(adults.length*factor14*(key==='food'?.4:.22)))):0;
  if(!unsold&&f.money<posts*f.wage*1.45&&!f.loan&&(f.age===1&&key==='food'||f.salesAvg>1)){
   lend(f,Math.min(15,Math.ceil(posts*f.wage*1.6)),16,'周转');
  }
  f.maintenance=unsold;
  const affordable=Math.floor(f.money/f.wage);
  // 清库和生产都必须先有可支付的班次。
  f.posts=Math.min(f.distress11?Math.max(1,Math.ceil(posts*.6)):posts,unsold?Math.ceil(posts*.36):posts,Math.max(0,affordable));
  // An inquiry warrants at most one extra post, paid out of existing cash.
  // Keep the regular occupation, contract, payroll and travel checks.
  if(f.inputGap182>0&&!unsold&&!f.distress11&&f.posts<50&&affordable>f.posts){
   f.posts++;flow11('inputPostDays182',1);
  }
  const rank=p=> (p.application16?.firm===f.id&&p.application16.until>=day?.7:0)+(p.role===['food','wood','tools'].indexOf(key)?2:0)+Math.min(2,p.skill*.1)+p.energy+ (finance(p).job===f.id?2:0)-dist(p,f)*.09+professionProfile158(p,f).score;
  const oldStaff16=factor14<1?companyJobs(f):[];
  const keep=employmentRoster25(t,f,adults,rank,affordable);
  for(const person of oldStaff16)if(!person.finance.job&&f.posts<oldStaff16.length){
   person.retrain16={since:day,firm:f.id,town:t.id};metric16(t,'displaced');
  }
  for(const p of keep)if(!p.finance.job){
   if(f.inputGap182>0)flow11('inputHires182',1);
   if(p.retrain16&&p.retrain16.firm!==f.id){metric16(t,'reemployed');delete p.retrain16;}
   p.finance.job=f.id;p.finance.contract25={firm:f.id,since:day,state:"在职",reason:"真实有空缺并受聘"};memory(p,'获聘于'+f.name);commuteDemandHired(p,f);
   if(p.tribeId!==t.id)commuteDemandTrace('通勤',p,'取得邻国有薪岗位','本国候选先分配；邻国雇主仍有财政可支付的空缺且陆路开放。未到岗不发薪。',{}, {firm:f.id,from:p.tribeId,to:t.id});
  }
 }
 // Replenish before the shift only for a funded customer shortage. The usual
 // dispatch, in-transit checks, price and receipt rules still apply.
 for(const f of local())if(f.inputGap182>0&&f.sector==='tools'&&f.inputs<2+workshopReserve28(f,t)&&
    !economy.industry15?.timber?.[f.id]&&f.money>=f.wage+2*quote(t,'wood'))v9OrderFactoryWood(f,t);
}
function prepareEconomy(){
 beginAccounts();
 for(const f of [...economy.firms]){
  if(!tribes.some(t=>t.id===f.tribe)||!registry.get(f.owner)?.alive)closeFirm(f,registry.get(f.owner));
 }
 for(const p of people){
  const a=finance(p),f=business(a.job);
  reviewTrade182(p,f);
  if(a.job&&!crossBorderEmployer142(p,f))employmentEnd25(p,f,f?"跨境用工资格已失效":"原企业已不存在");
 }
 commuteDemandReview();
 for(const t of activeTribes())recruit(t,livingMembers(t).filter(p=>!lineageInTransit(p)));
 for(const p of people){
  const a=finance(p);
  if(lineageInTransit(p)){a.search=0;if(a.job)employmentEnd25(p,business(a.job),"家庭迁居");continue;}
  a.search=p.age>=30&&!a.job&&!a.owner&&!tribeOf(p)?.outpost?.crew.includes(p.id)&&!campaignAssignment(p)&&p.health>25&&(p.money+a.deposit<12||p.ambition>.58||p.loan||p.food<3)?a.search+1:0;
  // 有实际购买需求才支取或申请小额贷款。
  if(p.age>=30&&p.food<3&&p.money<quote(tribeOf(p),'food')*2&&!p.loan){
   liquidity(p,6);
   if(p.money<3&&(a.job||a.paidLast>day-7||p.trust>.58)&&a.deposit<1)lend(p,4,18,'应急口粮');
  }
  if(a.job&&p.food<4.1)buyGoods(p,tribeOf(p),'food',3);
  if(p.age>=30&&p.tools===0&&p.money>=11&&p.role<3&&day%6===p.id%6)buyGoods(p,tribeOf(p),'tools',1,p.money-5);
 }
}
function buyGoods(buyer,t,key,count,limit=Infinity){
 if(!buyer.sector)return retailBuy(buyer,t,key,count,limit);
 const sellers=economy.firms.filter(f=>f!==buyer&&f.sector===key&&f.stock>=1&&
  (!t||f.tribe===t.id));
 const price=f=>quote(tribes.find(t=>t.id===f.tribe),key)*(f.tribe===t?.id?1:1.12);
 const f=sellers.sort((a,b)=>price(a)-price(b))[0];if(!f)return false;
 const cost=Math.round(price(f)*100)/100;
 const n=Math.min(count,Math.floor(f.stock),Math.floor(Math.min(limit,buyer.money)/cost));
 if(n<1)return false;
 const paid=moveCash(buyer,f,cost*n);f.sales+=paid;f.stock-=n;trades++;
 buyer.inputs+=n;buyer.cost+=paid;
 return true;
}
// Workplace access is a physical tile/footprint test, not a Euclidean radius.
// In particular the two banks of a river can be two tiles apart without a crossing.
function commuteOnSite(p,f){
 const a=cellAt(p.x,p.y),b=cellAt(f.x,f.y);
 return !!a&&!!b&&!a.water&&!b.water&&(a===b||!!b.building&&a.building===b.building&&buildings.some(x=>x.id===b.building));
}
function commuteState(p,f,status,reason,wage=0){
 p.commute={day,firm:f.id,name:f.name,status,to:[f.x,f.y],reason};
 if(status==='working'&&wage>0)finance(p).lastShift17={day,firm:f.id};
 commuteDemandObserve(p,f,status,wage);
 if(p.tribeId!==f.tribe&&status==='working'&&wage>0){
  const b=economy.crossBorderLabor142??={shifts:0,wages:0};
  b.shifts++;b.wages+=wage;
  if(p.crossBorderWorked142!==f.id){
   p.crossBorderWorked142=f.id;
   commuteDemandTrace('通勤',p,'邻国到岗实际领薪','居民已在真实工地完成班次，薪金由雇主支付，并非移民或津贴。',{wage},{firm:f.id,from:p.tribeId,to:f.tribe});
  }
 }
}
function shiftAvailable17(p,f){
 return !!f&&p.finance?.job===f.id&&p.finance.contract25?.state!=='待岗'&&
  !refusesShift(p,f)&&f.money>=f.wage&&(!Number.isFinite(f.posts)||(f.shifts||0)<f.posts);
}
function shift(p,f){
 if(!crossBorderEmployer142(p,f))return;
 if(!shiftAvailable17(p,f)){
  p.last='本班未开工';commuteState(p,f,'stopped',p.last);return;
 }
 if(!commuteOnSite(p,f)){
  
  const beforeX=p.x,beforeY=p.y,site=cellAt(f.x,f.y);
  if(site&&!site.water){
   if(p.tribeId===f.tribe)commute12(p,f);
   else if(typeof v10TransitEstimate142==='function'&&v10TryCommute(p,f)){
    p.tripChoice12={day,mode:'公交',why:'双方边界允许通勤，真实班次候乘'};
   }else{
    p.tripChoice12={day,mode:'步行',why:'按允许通行的真实路径前往邻国岗位'};
    crossBorderWalk142(p,f);
   }
  }
  if(p.tripChoice12?.mode==='公交'){commuteState(p,f,'waiting',p.last);return;}
  const arrived=commuteOnSite(p,f),moved=p.x!==beforeX||p.y!==beforeY;
  const status=arrived?'arrived':moved?'walking':'blocked';
  p.last=arrived?'抵达 '+f.name+'，本日只通勤，下一班才结算':
   moved?'正在前往 '+f.name+'，尚未到岗':'未能继续前往 '+f.name+'，本日没有结算';
  commuteState(p,f,status,p.last);
  return;
 }
 p.scene={kind:f.sector,site:[f.x,f.y]};
 if(f.maintenance){
  const t=tribes.find(t=>t.id===f.tribe);if(!t){commuteState(p,f,'stopped','所属聚落不存在');return;}
// A local handoff is valid only at the public receiving site, or within the same real building.
  const fromCell=cellAt(f.x,f.y),toCell=cellAt(t.x,t.y);
  const pickup=!!fromCell&&!!toCell&&!fromCell.water&&!toCell.water&&(fromCell===toCell||!!fromCell.building&&fromCell.building===toCell.building);
  const n=Math.min(f.stock,2);
  if(!(n>0)||f.money<f.wage){p.last=f.name+' 缺库存或工资，清库存班未开工';commuteState(p,f,'stopped',p.last);return;}
  const dispatched=f.sector!=='tools'&&!pickup&&firmDelivery(f,t,n);
  const routeUnavailable=f.sector!=='tools'&&!pickup&&!dispatched;
  if(routeUnavailable){
   p.last=f.name+' 到公库无可用货运路径，本班未交货；库存保留在厂';
   f.lastDispatchBlocked=day;
   const waits=(f.dispatchNoRouteDays||[]).filter(d=>day-d<=18);
   if(waits.at(-1)!==day)waits.push(day);
   f.dispatchNoRouteDays=waits;
   commuteState(p,f,'stopped',p.last);
   return;
  }
  f.stock-=n;
  if(dispatched||pickup)delete f.dispatchNoRouteDays;
  if(f.sector==='tools')p.tools+=n;
  else if(pickup){
   ensureStock(t)[f.sector]+=n;
   if(f.sector==='food')fiscalGrain161(t,'企业清库就地移交公库粮',n);
  }
  const wage=moveCash(f,p,f.wage);contractPay(f,wage);f.cost+=wage;f.shifts++;
  const a=finance(p);a.earned+=wage;a.paid+=wage;
  recordCash(p,wage,f.name+' 清库存');
  p.last=`${f.name} · 调拨 ${n.toFixed(1)} 份${goods[f.sector]}至${f.sector==='tools'?'员工':dispatched?'公库（在途）':'公库'}，领薪 ${moneyText(wage)} 币`;
  commuteState(p,f,'working',p.last,wage);return;
 }
 let output=0,woodUsed148=0;
 if(f.sector==='tools'){
  const workshopTown=p.tribeId===f.tribe?tribeOf(p):tribes.find(t=>t.id===f.tribe);
  const keep28=workshopReserve28(f,workshopTown);
  if(f.inputs<2+keep28&&p.wood>=2&&f.money>=f.wage+2){
   const pay=moveCash(f,p,2);p.wood-=2;f.inputs+=2;f.cost+=pay;recordCash(p,pay,'出售木料');
  }
  if(f.inputs<2+keep28){
   if(buildings.some(b=>b.type==='workshop'&&commuteOnSite(f,b)))v9OrderFactoryWood(f,workshopTown);
   else buyGoods(f,workshopTown,'wood',2,f.money-f.wage);
  }
  if(f.inputs>=2+keep28){
   output=workshopTown?.knowledge.includes('automation')&&v10PowerForFirm(f)>.5&&f.inputs>=4+keep28?2:1;
   if(output===1&&workshopTown?.knowledge.includes('steam14')&&f.inputs>=5+keep28&&f.stock<3){
    f.inputs--;woodUsed148++;output=2;movement12('蒸汽动力',f.name,'锅炉','木料',1);
   }
   const woodCost=2*output;
   f.inputs-=woodCost;woodUsed148+=woodCost;movement12('制器',f.name,'工具仓','木料',woodCost);
   if(output===1)output+=industrialEquipment15(f,workshopTown,p);
   output=production16(workshopTown,f,output);
  }
 }else{
  const key=f.sector,rig=f.rig164?.uses>0;
  let remaining=(rig?1.35:1)*harvestCapacity16(p,f)*(key==='food'?4.6*policyEffect(tribeOf(p),'food'):2.1)*(1+Math.min(.35,p.skill*.02));
  for(let r=0;r<=(rig?8:6)&&remaining>0;r++)for(let i=-r;i<=r&&remaining>0;i++)for(let j=-r;j<=r&&remaining>0;j++){
   if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;
   const c=cellAt(f.x+i,f.y+j);if(!c||c.water||c[key]<=0)continue;
   const n=Math.min(remaining,c[key]);c[key]-=n;remaining-=n;output+=n;
  }
 }
 if(!output){p.last=f.name+' 原料不足，改为自行采木';forage(p,'wood');p.last=f.name+' 缺料，'+p.last;commuteState(p,f,'stopped',p.last);return;}
 if(f.sector==='tools'&&output>0){
  const town=tribes.find(t=>t.id===f.tribe);
  recordCivilWorkshopBatch11(town,p,buildingById182(cellAt(f.x,f.y)?.building),output);
 }
 if(f.rig164?.uses>0&&f.sector!=='tools'){f.rig164.uses--;metric16(tribeOf(p),'rigShifts');}
 if(f.inputGap182>0)flow11('inputOutput182'+f.sector,output);
 flow11('firm'+f.sector,output);f.stock+=output;f.output+=output;f.shifts++;life148RecordFirmOutput(f,tribes.find(o=>o.id===f.tribe),output,woodUsed148);
 const baseWage=moveCash(f,p,f.wage),bonus=professionPay158(p,f,baseWage),wage=baseWage+bonus+productivityShare16(p,f,tribeOf(p),baseWage,output);
 contractPay(f,wage);f.cost+=wage;const a=finance(p);a.paid+=wage;a.earned+=wage;practice11(p,f.sector);
 recordCash(p,baseWage,f.name+' 工资');if(bonus)recordCash(p,bonus,f.name+' 专业班薪加成');p.skill+=.04;
 tradeShift182(p,f,output,wage);
 p.last=`${f.name} · ${p.trade182?.until==null&&p.trade182?.firm===f.id?tradeName182(p.trade182)+' · ':''}产出 ${output.toFixed(1)} 份${goods[f.sector]}，领薪 ${moneyText(wage)} 币`;
 commuteState(p,f,'working',p.last,wage);
}
function laborState(p){
 const a=finance(p);
 return p.age<30?'未成年':campaignAssignment(p)?'在役':tribeOf(p)?.outpost?.crew.includes(p.id)?'拓荒队':a.owner?'业主':a.job?(a.contract25?.state==='待岗'?'待岗':'受雇'):p.health<=25?'休养':a.search?'求职':'自营';
}
function interests(p){
 const a=finance(p),f=business(a.job),co=business(a.owner);
 if(p.age<30)return '吃饱并学习生活技能';
 if(p.food<2)return '口粮不足，优先补给';
 if(p.health<45)return '恢复健康，降低受伤风险';
 if(campaignAssignment(p))return '履行征召，守住补给线';
 if(p.loan)return `偿还${p.loan.purpose}欠款 ${moneyText(p.loan.left)} 币`;
 if(co)return co.stock>5?'库存积压，盼扩大销路':'控制成本，维持企业周转';
 if(f)return economy.inflation>4?'物价上涨，争取工资保值':'保住岗位，获得稳定工资';
 if(a.search>=3)return '寻找有薪岗位，靠自营维持生活';
 return p.goal;
}
function support(p){
 if(p.age<30)return null;
 const a=finance(p),co=!!a.owner,work=!!a.job;
 const scores=[
  p.ambition*1.7+(co?2.2:0)+Math.min(1.7,(p.money+a.deposit)/19),
  .7+p.curiosity*1.6+(a.search>=2?1.5:0)+(p.role>=2?.4:0),
  p.kind*1.7+(p.food<3?1.9:Math.min(1.6,(p.hardship||0)*.15))+(work?.85:0)+(p.loan?1:0)+(p.money+a.deposit<6?1:0)+clamp(economy.inflation/20,0,.7)
 ];
 if(a.party!=null)scores[a.party]+=.25;
 if(p.rite14==='求知社')scores[1]+=.25;
 if(p.rite14==='家祠互助')scores[2]+=.2;
 return scores.indexOf(Math.max(...scores));
}
function socialChoice(p,choices){
 scienceChoices(p,choices);renovationChoice(p,choices);submitPublicWork(p,choices);frontierChoice(p,choices);clinicDutyChoice(p,choices);
 const a=finance(p),f=business(a.job);
 if(shiftAvailable17(p,f)&&p.role===['food','wood','tools'].indexOf(f.sector)&&p.energy>.14&&p.health>25&&!campaignAssignment(p)){
  const score=7.3+p.ambition+(p.loan?2.25:0)+(p.money<7?1.5:0)+Math.min(1,f.wage/2)-(p.food<3?5:0)-(p.energy<.32?3:0);
  choices.push({name:'上班',score,reason:`${p.loan?'欠款待还，':p.money<7?'现金偏少，':''}${f.name} 每班支付 ${moneyText(f.wage)} 币`,perform:()=>shift(p,f)});
 }
 const t=tribeOf(p);
 for(const c of choices){
  if(c.name==='休息'&&p.energy<.2&&p.food>=1.6)c.score+=4;
  if(c.name==='觅食'&&p.food>3.5)c.score-=1.5;
  if(c.name==='觅食')c.reason=`余粮 ${p.food.toFixed(1)} 份，本地粮价 ${moneyText(quote(t,'food'))} 币`;
  if(c.name==='休息')c.reason=`体力仅剩 ${Math.round(p.energy*100)}%，需要恢复`;
  if(c.name==='工作'&&a.search)c.reason=`已求职 ${a.search} 天，先靠${occupationName182(p)}技能自给`;
  if(c.name==='研究技术')c.score=Math.min(f?6.7:8,c.score);
  if(c.name==='建设城镇'&&a.party===1)c.score+=.85;
  if(c.name==='施舍'&&a.party===2)c.score+=.6;
  if(c.name==='摆摊'&&a.party===0)c.score+=1.4;
  if(c.name==='工作'&&a.search)c.score+=1.25;
  if(c.name==='议和'&&(p.loan||a.owner||p.scar>.25))c.score+=2;
  if(c.name==='疗养')c.reason=`健康仅 ${Math.round(p.health)}%，优先治疗`;
 }
}
function rememberChoice(p,chosen,choices){
 p.intent=interests(p);
 p.options=[chosen,...choices.filter(c=>c!==chosen&&c.score>0).sort((a,b)=>b.score-a.score).slice(0,2)]
   .map(c=>[c.name,Math.round(c.score*10)/10,c.reason]);
}
function settleSociety(){
 for(const f of [...economy.firms]){
  const t=tribes.find(t=>t.id===f.tribe),owner=registry.get(f.owner);
  if(!t||!owner?.alive){closeFirm(f,owner);continue;}
  if(!buildings.some(b=>b.x===f.x&&b.y===f.y&&b.type===({food:'farm',wood:'wood',tools:'workshop'})[f.sector])){
   trace11(t,'清算',f.name+' 生产场地消失','清算剩余资产');closeFirm(f,owner);continue;
  }
  repay(f);
  f.salesAvg=(f.salesAvg||0)*.78+f.sales*.22;
  f.profit=f.sales-f.cost;t.turnover=(t.turnover||0)+f.sales;
  const staff=companyJobs(f).filter(p=>{
   const shift=p.finance.lastShift17;
   return shift?.firm===f.id&&day-shift.day<7;
  });
  const payroll=Math.max(3,f.wage*Math.max(f.posts||0,companyJobs(f).length)*2);
  if(f.profit>0&&f.money>6){
   const tax=moveCash(f,ensureStock(t),f.profit*[.03,.08,.12][t.budget??1]);
   if(t.report)t.report.corporate+=tax;
   const pool=Math.min(Math.max(0,f.money-payroll),(f.profit-tax)*.55);
   // Share realised returns with staff who actually worked in the last week.
   const labor=staff.length?(t.system==='commune'?.6:.35):0;
   if(labor)for(const p of staff){
    const bonus=moveCash(f,p,pool*labor/staff.length);
    finance(p).paid+=bonus;if(bonus)recordCash(p,bonus,'劳动分红');
   }
   f.dividend=moveCash(f,owner,pool*(1-labor));
   finance(owner).dividend+=f.dividend;if(f.dividend)recordCash(owner,f.dividend,f.name+' 分红');
  }
  const bonusPool=Math.max(0,f.money-Math.max(20,payroll*1.5))*.10;
  if(staff.length&&bonusPool>.01)for(const worker of staff){
   const bonus=moveCash(f,worker,bonusPool/staff.length);
   finance(worker).paid+=bonus;recordCash(worker,bonus,'留任奖');
  }
  f.stale=!f.sales&&!f.shifts?f.stale+1:0;
  if(balance11(f,t)||f.stale>18&&!transport.loads.some(j=>j.factoryFirm===f.id||j.plant12===f.id)){trace11(t,'清算',f.name+' 连续 '+f.crisis11+' 天无力发薪且无销售，停工 '+f.stale+' 天',companyJobs(f).length+' 人离岗，清算存货与债务');closeFirm(f,owner);t.restart=day+6;}
 }
 for(const p of people){
  repay(p);const a=finance(p);
  if(a.job&&(campaignAssignment(p)||!crossBorderEmployer142(p,business(a.job))))employmentEnd25(p,business(a.job),campaignAssignment(p)?'应征入伍':'岗位资格失效');
  a.party=support(p);
  if(p.age>=30){
   const stress=(a.search>5?.025:0)+(p.loan?.late?.025:0)+clamp(economy.inflation/500,0,.06);
   p.mood=clamp(p.mood+(a.paid?.03:0)-stress,0,1);
  }
 }
 const active=activeTribes(),n=totalOf(active,t=>livingMembers(t).length);
 if(n){
  // 固定消费篮子：四份粮、一份木、0.2 件工具，初始基价 9 币。
  const cost=totalOf(active,t=>livingMembers(t).length*(4*quote(t,'food')+quote(t,'wood')+.2*quote(t,'tools')))/n;
  economy.cpi=cost/9*100;
  economy.basket.push(economy.cpi);if(economy.basket.length>31)economy.basket.shift();
  economy.inflation=100*(economy.cpi/economy.basket[0]-1);
 }
 for(const t of activeTribes())utilities(t,livingMembers(t));achievements();const stats=marketStats();
 economy.history.push(stats);if(economy.history.length>90)economy.history.shift();
}
function marketStats(){
 const workers=people.filter(p=>p.finance?.job),paid=people.filter(p=>p.finance?.paid>0),seekers=people.filter(p=>laborState(p)==='求职').length;
 const jobless=100*seekers/Math.max(1,workers.length+seekers);
 const wage=totalOf(paid,p=>p.finance.paid)/Math.max(1,paid.length);
 const book=bankSheet();
 return {day,cpi:economy.cpi,inflation:economy.inflation,employed:workers.length,jobless,seekers,wage,realWage:wage*100/economy.cpi,
 firms:economy.firms.length,loans:book.principal,deposits:book.deposits,defaults:economy.bank.loss};
}


/* Professional competition: qualifications affect hiring, only productive on-site work pays. */
function professionProfile158(p,f){
 const d=educationCredential145(p).level,level=({none:0,primary:1,junior:2,senior:3,college:4})[d]||0;
 const practice=p.practice11||{},by=f?.sector==='tools'?['tools','stone','ore']:f?.sector==='food'?['field','food','care']:f?.sector==='wood'?['wood','tools']:[];
 const experience=Math.max(0,...by.map(k=>practice[k]||0));
 const fit=experience>=5||level>=2&&experience>=2;
 const score=(fit?1:0)+Math.min(3.2,experience*.27)+level*(f?.sector==='tools'?.42:.25);
 return {level,experience,fit,score,label:d};
}
function professionFirmFloor158(f){return Math.max(2,(f.wage||0)*Math.min(3,Math.max(2,f.posts||0)));}
function professionEmployer158(t,f){
 return !!f&&!f.maintenance&&f.posts>0&&['food','wood','tools'].includes(f.sector)&&t?.knowledge.includes('trade')&&
   (f.sector!=='tools'||t.knowledge.includes('craft'))&&Number.isFinite(f.wage)&&f.wage>0&&
   Math.max(f.salesAvg||0,f.sales||0)>=Math.max(1.5,f.wage*1.5);
}
function professionIncumbent158(f){
 const s=f.specialist158,p=s&&registry.get(s.person);
 return p?.alive&&p.finance?.job===f.id&&day-(s.lastPaid??s.since)<=24?p:null;
}
function professionOffer158(p,f,afterBase=false){
 const t=tribes.find(o=>o.id===f.tribe);
 if(!professionEmployer158(t,f))return 0;
 const q=professionProfile158(p,f), held=professionIncumbent158(f);
 if(!q.fit||held&&held!==p)return 0;
 const bonus=Math.round(100*Math.min(.9,.20+q.level*.11+Math.min(.25,q.experience*.025)))/100;
 const floor=professionFirmFloor158(f);
 // Pre-hire a promise needs cash for three premiums; payment checks the actual balance again.
 if(f.money<floor+bonus*(afterBase?1:3)+(afterBase?0:f.wage))return 0;
 return bonus;
}
function professionPay158(p,f,base){
 if(!(base>0)||!p.alive||p.age<30||p.finance?.job!==f.id||p.finance.contract25?.state==='待岗'||
   !commuteOnSite(p,f)||!crossBorderEmployer142(p,f)||p.specialistPaid158===day)return 0;
 const premium=professionOffer158(p,f,true);if(!(premium>0))return 0;
 const paid=moveCash(f,p,premium);if(!(paid>0))return 0;
 const prior=f.specialist158, qualified=professionProfile158(p,f);
 const s=prior?.person===p.id?prior:(f.specialist158={person:p.id,since:day,paid:0,shifts:0});
 s.lastPaid=day;s.paid+=paid;s.shifts++;s.rate=paid;s.level=qualified.label;s.experience=qualified.experience;
 f.professionalPaid158=(f.professionalPaid158||0)+paid;
 p.specialistPaid158=day;
 if(!prior||prior.person!==p.id)worldTrace('就业',{subject:p.name,action:'兑现专业岗位高薪',reason:'企业现金足够、实际到岗产出、相关学历与实绩；现金从企业转给本人',delta:{bonus:paid},links:{town:f.tribe,firm:f.id,person:p.id}});
 return paid;
}
function professionAcademyRank158(p){
 const degree=({none:0,primary:1,junior:2,senior:3,college:4})[educationCredential145(p).level]||0;
 const study=p.practice11?.study||0;
 return degree*.95+Math.min(3,(p.science||0)*.23)+Math.min(2,study*.12)+Number(residentTalent19(p)==='科研')*.6;
}
function professionDesk158(t=null){
 const list=economy.firms.filter(f=>!t||f.tribe===t.id);
 const active=list.filter(f=>professionIncumbent158(f));
 return {posts:active.length,paid:list.reduce((n,f)=>n+(f.professionalPaid158||0),0),
  rows:active.slice(0,15).map(f=>({firm:f.id,name:f.name,person:f.specialist158.person,wage:f.wage,rate:f.specialist158.rate,shifts:f.specialist158.shifts,day:f.specialist158.lastPaid,level:f.specialist158.level,experience:f.specialist158.experience}))};
}
