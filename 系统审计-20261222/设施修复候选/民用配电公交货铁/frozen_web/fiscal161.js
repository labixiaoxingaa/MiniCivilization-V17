'use strict';
// Treasury money is not duplicated into reserves. The floor is a spending rule only.
function fiscalCushion161(t,m){
 const emergency=2+Math.min(3,m.length*.025);
 const earmarked=publicCashReserve141(t,m)+researchPayrollReserve146(t);
 return Math.max(emergency,earmarked);
}
function cashNeedsAid161(p,t){
 const need=foodNeed(p),price=quote(t,'food');
 const urgent=p.hunger>=2&&p.food<need&&p.money<price;
 const strained=p.food<need*1.35&&p.money<price&&
  (p.hunger>0||(p.hardship||0)>=2||p.age<30||p.health<55);
 return {urgent,strained};
}
// Effective policy computed once per jurisdiction/day before any residents are assessed.
// In-kind stocks and treasury cash are separate accounts; deposits are excluded.
function fiscalTaxPolicy166(t,m,s,rate){
 const foodNeed=totalOf(m,p=>Math.max(0,baselineFoodNeed(p)||0));
 const grainDays=s.food/Math.max(1,foodNeed);
 const cashTarget=4+Math.min(12,m.length*.05);
 return {cash:Math.max(0,Math.min(.05,Number(rate)||0))*(s.money<cashTarget?1.15:s.money<cashTarget*3?1:.75),
  grain:grainDays<3?1.15:grainDays<6?1:.60};
}
// 普通居民随身口粮通常只有两三天，粮税免征线按实际日需的 2.5 天设置，
// 只对超出部分征粮，避免门槛高于日常持有量导致公仓永远收不到粮。
function fiscalTaxGrainFloor166(p){
 return Math.max(2.2,Math.max(0,baselineFoodNeed(p)||0)*2.5)+(p.age>=65||p.health<60?.4:0);
}
// 现金税免征线同样锚定两天口粮折算价，使有少量余钱的居民也进入累进税基。
function fiscalTaxCashFloor166(p,t){
 const staple=Number(quote(t,'food'));
 return Math.max(2.5,Math.max(0,baselineFoodNeed(p)||0)*2*(Number.isFinite(staple)?Math.max(.25,staple):1.5))+(p.age>=65||p.health<60?1:0);
}
function fiscalTaxResident166(p){
 return !!p?.alive&&p.age>=30&&(p.hunger||0)===0&&!(p.hardship>=2)&&!lineageInTransit(p)&&!p.transit10;
}
function fiscalTaxBand166(n,span1,span2,a,b,c){
 return Math.min(n,span1)*a+Math.min(Math.max(0,n-span1),span2)*b+Math.max(0,n-span1-span2)*c;
}
function taxableCash161(p,rate,t=null){
 if(!fiscalTaxResident166(p)||!Number.isFinite(p.money)||p.food<fiscalTaxGrainFloor166(p))return 0;
 const surplus=Math.max(0,p.money-fiscalTaxCashFloor166(p,t));
 return Math.min(surplus,p.money*.03,2,fiscalTaxBand166(surplus,10,20,.25,.68,1.22)*rate);
}
function collectCashTax166(t,p,s,rate){
 if(p.cashTaxDay166===day)return 0;
 const due=taxableCash161(p,rate,t);
 if(due<=0)return 0;
 p.cashTaxDay166=day;
 const paid=moveCash(p,s,due);
 if(paid)recordCash(p,-paid,'累进个人现金税');
 return paid;
}
// 家庭仓是粮食的主要存放处（采集与农场结余都进户仓）。只对每户保留三天口粮后的余粮
// 按累进率征粮，税粮进入公库；户仓降到保留线以下自动停征，不动用居民口粮与种粮。
function householdGrainKeep166(g){
 return totalOf(g,p=>Math.max(0,baselineFoodNeed(p)||0))*3+g.length*.5;
}
function collectibleHouseholdGrainTax166(h,g,factor){
 const store=Math.max(0,h?.store||0);
 if(!g.length||!Number.isFinite(store))return 0;
 const keep=householdGrainKeep166(g),surplus=Math.max(0,store-keep);
 if(surplus<=1e-8)return 0;
 return Math.min(surplus,store*.012,fiscalTaxBand166(surplus,20,40,.004,.008,.014)*(Number(factor)||1));
}

function collectibleGrainTax166(p,factor){
 if(!fiscalTaxResident166(p)||!Number.isFinite(p.food))return 0;
 const surplus=Math.max(0,p.food-fiscalTaxGrainFloor166(p));
 return Math.min(surplus,.42,p.food*.035,fiscalTaxBand166(surplus,4,8,.018,.034,.06)*factor);
}
function collectGrainTax166(t,p,s,factor){
 if(p.grainTaxDay166===day)return 0;
 const due=collectibleGrainTax166(p,factor);
 if(due<=0)return 0;
 p.grainTaxDay166=day;
 p.food-=due;s.food+=due;
 const a=t.fiscal161?.open;
 if(a?.day===day)a.grainTax=(a.grainTax||0)+due;
 return due;
}

function fiscalOpen161(){
 for(const t of tribes){
  const a=t.fiscal161??={rows:[]};
  const stock=ensureStock(t);a.open={day,money:stock.money,grain:stock.food,grainTax:0,flows:{},grainFlows:{},reliefReceipts:[]};
 }
}
function fiscalNote161(t,kind,amount){
 const a=t?.fiscal161?.open;if(a?.day!==day||!Number.isFinite(amount)||!amount)return;
 a.flows[kind]=(a.flows[kind]||0)+amount;
}
function fiscalGrain161(t,channel,n){
 const a=t?.fiscal161?.open;
 if(a?.day!==day||!Number.isFinite(n)||!n)return;
 const f=a.grainFlows??={};
 f[channel]=(f[channel]||0)+n;
}
function fiscalRelief161(t,p,channel,cash,grain,grainAlreadyBooked=false){
 const a=t?.fiscal161?.open;
 if(a?.day!==day||!p||!(cash>0||grain>0))return;
 if(grain>0&&!grainAlreadyBooked)fiscalGrain161(t,channel,-grain);
 const totals=a.reliefTotals??={count:0,cash:0,grain:0};
 totals.count++;totals.cash+=cash||0;totals.grain+=grain||0;
 const rows=a.reliefReceipts??=[];
 rows.push({person:p.id,channel,cash:cash||0,grain:grain||0});
 if(rows.length>20)rows.shift();
}
function fiscalGrainSummary168(t){
 const a=fiscalBrief161(t);
 const money=n=>Number(n||0).toFixed(2),esc=escapeHTML;
 const flows=Object.entries(a.grainFlows).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]));
 const ts=t?[t]:activeTribes(),log=ts.flatMap(o=>(o.fiscal161?.rows||[]).slice(-6).flatMap(r=>(r.reliefReceipts||[]).map(x=>({town:o.name,day:r.day,...x})))).sort((x,y)=>y.day-x.day).slice(0,12);
 const daily=ts.flatMap(o=>(o.fiscal161?.rows||[]).slice(-6).filter(r=>Object.hasOwn(r,'grainUnclassified')).map(r=>{
  const moves=Object.values(r.grainFlows||{});
  return [r.day,o.name,money(r.grainOpening),money(r.grainTax+totalOf(moves,n=>Math.max(0,n))),
   money(r.schoolGrain+totalOf(moves,n=>Math.max(0,-n))),money(r.grainUnclassified),money(r.grainClosing)];
 })).sort((x,y)=>y[0]-x[0]).slice(0,16);
 return '<h3>公仓粮食流量 · 实际入库和出库</h3>'+
  '<p>本期已登记变动：粮税 +'+money(a.grainTax)+' 份 · 到校助学口粮 -'+money(a.schoolGrain)+' 份'+
   (flows.length?' · '+flows.map(([k,n])=>esc(k)+' '+(n>=0?'+':'')+money(n)).join(' · '):'')+'</p>'+
  '<p>未明确归类净变动：'+money(a.grainUnclassified)+' 份。它是期末减期初再扣除已登记净流量；不能直接归为救济或损耗。</p>'+
  (daily.length?table15(['日期','聚落','期初粮','查明收入','查明支出','未分类净变动','期末粮'],daily):'')+
 '<p>可核对实际救济 '+a.reliefCount+' 笔 · '+money(a.reliefCash)+' 币 / '+money(a.reliefGrain)+' 份；收款或领粮人见近日报单。</p>'+
  (log.length?table15(['日期','聚落','收领居民','渠道','币','粮'],log.map(x=>[x.day,x.town,registry.get(x.person)?.name||('#'+x.person),x.channel,money(x.cash),money(x.grain)])):'');
}
function fiscalClose161(){
 for(const t of tribes){
  const a=t.fiscal161,after=t.stock?.money||0,opened=a?.open;
  if(opened?.day!==day||(a.rows.at(-1)?.day??-1)>=day)continue;
  const r=t.report?.day===day?t.report:{};
  const row={day,opening:opened.money,closing:after,
   personal:r.tax||0,corporate:r.corporate||0,aid:r.aid||0,grainTax:opened.grainTax||0,grainSent:r.grain||0,schoolGrain:opened.schoolGrain166||0,grainOpening:opened.grain??0,grainClosing:t.stock?.food||0,grainFlows:{...opened.grainFlows},reliefReceipts:(opened.reliefReceipts||[]).slice(),reliefTotals:{...opened.reliefTotals},
   material:r.procurement||0,wages:r.wages||0,flows:{...opened.flows},meteredWater210:{...opened.meteredWater210}};
  const reported=row.personal+row.corporate-row.aid-row.material-row.wages+
   totalOf(Object.values(row.flows),n=>n);
  row.other=after-row.opening-reported;
  const net=row.grainTax-row.schoolGrain+totalOf(Object.values(row.grainFlows),n=>n);
  row.grainUnclassified=row.grainClosing-row.grainOpening-net;
  a.rows.push(row);a.rows=a.rows.filter(x=>day-x.day<30);delete a.open;
 }
}
function fiscalBrief161(t=null){
 const ts=t?[t]:activeTribes(), rows=ts.flatMap(x=>x.fiscal161?.rows||[]).filter(r=>day-r.day<30);
 const result={days:new Set(rows.map(r=>r.day)).size,closing:totalOf(ts,x=>x.stock?.money||0),
  opening:totalOf(ts,x=>(x.fiscal161?.rows||[]).find(r=>day-r.day<30)?.opening??x.stock?.money??0),
  personal:0,corporate:0,aid:0,material:0,wages:0,other:0,grainTax:0,grainSent:0,schoolGrain:0,grainUnclassified:0,grainFlows:{},meteredWater210:{homes:0,nominal:0,paid:0},reliefCount:0,reliefCash:0,reliefGrain:0,grainStock:totalOf(ts,x=>x.stock?.food||0),flows:{},
  floor:t?fiscalCushion161(t,livingMembers(t)):0};
 for(const r of rows){
  for(const k of ['personal','corporate','aid','material','wages','other','grainTax','grainSent','schoolGrain','grainUnclassified'])result[k]+=r[k]||0;
  for(const k of ['homes','nominal','paid'])result.meteredWater210[k]+=r.meteredWater210?.[k]||0;
  for(const [k,n] of Object.entries(r.flows||{}))result.flows[k]=(result.flows[k]||0)+n;
  for(const [k,n] of Object.entries(r.grainFlows||{}))result.grainFlows[k]=(result.grainFlows[k]||0)+n;
  result.reliefCount+=r.reliefTotals?.count||0;result.reliefCash+=r.reliefTotals?.cash||0;result.reliefGrain+=r.reliefTotals?.grain||0;
 }
 return result;
}
function fiscalPanel161(t){
 const a=fiscalBrief161(t),money=moneyText;
 const members=t?livingMembers(t):people,firms=t?economy.firms.filter(f=>f.tribe===t.id):economy.firms;
 const cash=table15(['居民现金','企业现金','公库现金','居民存款债权','军饷欠款'],[[
  totalOf(members,p=>p.money),totalOf(firms,f=>f.money),a.closing,totalOf(members,p=>p.finance?.deposit||0),totalOf(members,p=>p.unpaid12||0)]]);
 const extra=Object.entries(a.flows).map(([k,v])=>escapeHTML(k)+' '+money(v)).join(' · ');
 return cash+'<h3>国库收支 · 最近 '+a.days+' 个记账日</h3>'+
 '<p>当前现金 '+money(a.closing)+(t?' · 常规支出保留 '+money(a.floor):'')+'</p>'+
 '<p>个人现金税 '+money(a.personal)+' · 企业利润税 '+money(a.corporate)+'</p>'+
 '<p>公仓粮 '+a.grainStock.toFixed(2)+' 份 · 粮税入仓 '+a.grainTax.toFixed(2)+' 份 · 常规及应急口粮发放 '+a.grainSent.toFixed(2)+' 份 · 到校助学口粮 '+a.schoolGrain.toFixed(2)+' 份（不计入现金）</p>'+
 '<p>现金救济 '+money(a.aid)+' · 应急购粮 '+money(a.material)+' · 普通劳务补贴 '+money(a.wages)+'</p>'+
 (extra?'<p>另有逐笔入账：'+extra+'</p>':'')+
 (a.meteredWater210.homes?'<p>按表供水 '+a.meteredWater210.homes+' 户次 · 按原价 '+money(a.meteredWater210.nominal)+' 币，实缴 '+money(a.meteredWater210.paid)+' 币，依原有缴费条件未收 '+money(a.meteredWater210.nominal-a.meteredWater210.paid)+' 币。实缴已计入「居民供水实收」，不重复加总；未收款不形成欠款。</p>':'')+
 fiscalGrainSummary168(t)+
 '<p>其他变动净额 '+money(a.other)+'</p><small>净额包含未单列的工程、科研、贸易和拨款等。保留额是常规支出规则，不是第二个账户；市政到岗班薪和紧急购粮可能动用此余额。供水收入不含财政补助。旧存档从更新后开始记账。</small>';
}
