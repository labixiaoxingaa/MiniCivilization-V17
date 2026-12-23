'use strict';

// Contract records live with the plot. The only physical rent transfer remains farmSettlement.
function tenancyLedger(){return economy.tenure??={next:0,opened:0,declined:0,expired:0,amended:0,defaulted:0,rent:0,shortfall:0};}
function tenancyYear(){return civilYear169();}
function tenancyState(h){return h.tenancy??={active:null,last:null,history:[],commercialSeasons:{},nextTalk:0};}
function tenancyDetails(h){
 const s=h?.tenancy;
 return s?{current:s.active,last:s.last,history:s.history.slice(0,6)}:null;
}
function tenancyParty(p){
 return p?.lineageFamily!=null?'家户-'+p.lineageFamily:p?'居民-'+p.id:null;
}
function tenancyContractMatches(c,m){
 return !!c&&m.some(p=>p.alive&&(p.id===c.tenant||tenancyParty(p)===c.party));
}
function tenancyEvent(h,s,action,reason,delta={},contract=s?.active){
 const entry={day,year:tenancyYear(),action,reason,delta,contract:contract?.id??null};
 s.history.unshift(entry);
 if(s.history.length>24)s.history.length=24;
 s.last=entry;
 const links={house:h.id};
 if(contract?.id!=null)links.lease=contract.id;
 if(contract?.tenant!=null)links.person=contract.tenant;
 if(typeof worldTrace==='function')worldTrace('租约',{subject:h.id+' 号田',action,reason,delta,links});
 else if(typeof lifeEvent==='function')lifeEvent('租约',h.id+' 号田 · '+action+'：'+reason,h.id,contract?.tenant??null);
}
function tenancyEnd(h,s,action,reason){
 const c=s.active;
 if(!c)return;
 c.closedDay=day;c.status=action;
 const unpaid=c.unpaid||0;
 if(action==='届满')tenancyLedger().expired++;
 if(action==='歉收解约')tenancyLedger().defaulted++;
 tenancyEvent(h,s,action,reason,{unpaidNotCarried:unpaid},c);
 s.previous={id:c.id,termStart:c.from,termEnd:c.until,form:c.form,status:action,owner:c.owner,party:c.party,
  lastHarvest:c.lastHarvest??null,unpaidReleased:unpaid};
 s.active=null;
}
function tenancyMarketFacts(h,m,t,owner){
 const capacity=cropCapacity28(h,m),leader=farmLeader(m),s=tenancyState(h);
 const observed=(h.land?.accounts||[]).slice(0,3).map(row=>row.gross).filter(n=>Number.isFinite(n)&&n>=0);
 const estimate=observed.length
  ?Math.floor((observed[0]*2+observed.reduce((a,n)=>a+n,0))/(observed.length+2))
  :Math.max(0,capacity*5-Math.floor(Math.max(0,h.stress||0)*.3));
 const variance=observed.length>=2?(Math.max(...observed)-Math.min(...observed))/Math.max(1,estimate):.36;
 const reserve=(Math.max(0,h.store||0)+totalOf(m,p=>Math.max(0,p.food||0)))/Math.max(.1,totalOf(m,foodNeed));
 const ownerNeed=Math.max(0,Math.min(1,(9-(owner?.food??0))/9));
 const trust=leader?Math.max(0,Math.min(1,leader.relations?.[owner?.id]??leader.trust??.5)):.5;
 const ownerFloor=Math.max(1,Math.round(estimate*(.045+.057*ownerNeed+.026*(owner?.ambition??0)-.022*trust)));
 const expectedSeed=Math.min(capacity,Math.floor(estimate*.25));
 const policy=t?.commons?.policy||'mutual',levyRate=t?(policy==='mutual'?.2:policy==='reserve'?.3:.05):0;
 const surplus=Math.max(0,estimate-expectedSeed-Math.floor(estimate*levyRate)-Math.ceil(m.length*3.2));
 const tenantLimit=Math.floor(surplus*Math.min(.85,Math.max(.28,.58+.025*Math.min(8,reserve)-.24*Math.min(1.5,variance))));
 return {capacity,leader,estimate,variance,reserve,ownerFloor,tenantLimit,trust,prior:s.previous||null};
}
function tenancyNegotiate(h,m,t,owner){
 const f=tenancyMarketFacts(h,m,t,owner),reviewing=!!h.tenancy?.active?.review;
 if(reviewing)f.tenantLimit=Math.floor(f.tenantLimit*.85);
 if(!f.leader)return {facts:f,reason:'没有成年住户可以签约'};
 if(!owner?.alive||owner.age<30)return {facts:f,reason:'没有能签约的在世成年田主'};
 if(typeof lineageInTransit==='function'&&lineageInTransit(owner))return {facts:f,reason:'田主正在迁徙，议租延后'};
 if(t&&owner.tribeId&&relationOf(t.id,owner.tribeId).state==='战争')return {facts:f,reason:'田主与耕户所在聚落交战，双方未议成'};
 if(f.estimate<Math.max(4,m.length*2))return {facts:f,reason:'按近期田况估计生产可能不及基本留种和口粮'};
 const maxLegal=t?.rentLaw==='ceiling'?Math.floor(f.estimate*.12):f.estimate;
 const cap=n=>Math.max(0,Math.min(n,maxLegal));
 // A stable high-reserve household can bid a fixed quantity; harvest sharing splits weather risk.
 const bids=[.08,.12,.16,.20,.24].map(rate=>({form:'share',rate,predicted:cap(Math.floor(f.estimate*rate)),risk:0}));
 if(!reviewing&&f.estimate>=16&&f.reserve>=4&&f.variance<.34){
  for(const rate of [.10,.14,.18]){
   const fixed=Math.max(1,Math.floor(f.estimate*rate)),predicted=cap(fixed);
   bids.push({form:'fixed',fixed,predicted,risk:Math.max(1,Math.ceil(predicted*.13))});
  }
 }
 const deals=bids.filter(x=>x.predicted>=f.ownerFloor&&x.predicted+x.risk<=f.tenantLimit);
 // Select the smallest mutually viable rent plus a modest landlord premium after bargaining;
 // their feasible set and retained expected crop are logged, not faked as a negotiated payment.
 const target=f.ownerFloor+Math.ceil((f.tenantLimit-f.ownerFloor)*(.25+.25*(owner.ambition||0)));
 const best=deals.sort((a,b)=>Math.abs(a.predicted-target)-Math.abs(b.predicted-target)||
  (f.variance<.16?(b.form==='fixed')-(a.form==='fixed'):(a.risk-b.risk))||a.predicted-b.predicted)[0];
 return best?{facts:f,bid:best}:{facts:f,reason:'田主至少要 '+f.ownerFloor+' 份，家户最多愿担 '+f.tenantLimit+' 份；没有双方都接受的报价'};
}
function tenancyCanSow(h,m,t){
 if(!h||!m?.length||!farmTenant(h,m)){
  if(h?.tenancy?.active)tenancyEnd(h,h.tenancy,'结束','产权人已自耕或原始田主不在；不再按旧租约收费');
  return !!m?.length;
 }
 // Explicit legal purchase contracts are handled by the pre-existing redemption rules.
 if(h.land?.form==='redeem')return true;
 const year=tenancyYear(),s=tenancyState(h),c=s.active;
 if(c&&c.until>year&&tenancyContractMatches(c,m)&&c.owner===h.owner&&!c.review){
  c.cropYear=year;s.commercialSeasons[year]=c.id;
  return true;
 }
 if(c&&h.crop>0&&c.cropYear===year&&tenancyContractMatches(c,m))return true;
 if(day<s.nextTalk)return false;
 const owner=registry.get(h.owner),neg=tenancyNegotiate(h,m,t,owner),f=neg.facts;
 s.nextTalk=day+7;
 if(!neg.bid){
  if(c){
   if(c.until<=year)tenancyEnd(h,s,'届满','租期已到且未续约，未付额不会滚入下一年');
   else if(c.review)tenancyEnd(h,s,'歉收解约','上一季已确认收成缺口，双方本季未能协商；保留居住权，不追扣口粮');
   else if(!tenancyContractMatches(c,m)||c.owner!==h.owner)tenancyEnd(h,s,'结束','当事人已变更，不能对新住户追收原合约');
  }
  tenancyLedger().declined++;
  tenancyEvent(h,s,'未议成',neg.reason,{ownerMinimum:f.ownerFloor,tenantMaximum:f.tenantLimit,forecast:f.estimate});
  return false;
 }
 let amended=false;
 if(c){
  amended=c.review&&c.until>year&&tenancyContractMatches(c,m)&&c.owner===h.owner;
  if(amended){tenancyEnd(h,s,'改约','歉收后双方换约；旧欠额停止，不自动补扣');tenancyLedger().amended++;}
  else if(c.until<=year)tenancyEnd(h,s,'届满','租期届满；新合约独立，不累加旧欠额');
  else tenancyEnd(h,s,'结束','产权或实际耕户变化，重新确认双方');
 }
 const b=tenancyLedger(),bid=neg.bid;
 const issued=s.active={id:++b.next,owner:h.owner,tenant:f.leader.id,party:tenancyParty(f.leader),from:year,until:year+2,
  signedDay:day,form:bid.form,rate:bid.rate??null,fixed:bid.fixed??null,forecast:f.estimate,yearly:{},cropYear:year,unpaid:0,review:false};
 s.commercialSeasons[year]=issued.id;
 // The status used for simulation is separate from sandbox commands, including redeem.
 const oldYears=Object.keys(s.commercialSeasons).map(Number).sort((a,b)=>b-a);
 for(const k of oldYears.slice(4))delete s.commercialSeasons[k];
 b.opened++;
 const line=bid.form==='fixed'?'定额 '+bid.fixed+' 份/季':'收成分租 '+Math.round(bid.rate*100)+'%';
 tenancyEvent(h,s,amended?'歉收后改签':'双方成约',owner.name+' 与 '+f.leader.name+' 接受 '+line+'；居住权、产权不变',
  {termSeasons:2,forecast:f.estimate,expectedRent:bid.predicted,ownerMinimum:f.ownerFloor,tenantMaximum:f.tenantLimit},issued);
 return true;
}
function tenancyFieldSplit(h,m,t,gross,legacy){
 const s=h.tenancy,year=tenancyYear(),crop=Number.isFinite(gross)?Math.max(0,Math.floor(gross)):0;
 // A pre-v4 mid-season crop is not retroactively charged under a newly manufactured contract.
 // Explicit redeem contracts retain their old accounting and title conveyance.
 if(!s||h.land?.form==='redeem')return legacy;
 if(s.settledYear===year)return {...legacy,duplicate:true};
 const contract=s.active,valid=contract&&contract.from<=year&&year<contract.until&&contract.cropYear===year&&contract.owner===h.owner&&tenancyContractMatches(contract,m)&&farmTenant(h,m);
 const seed=Math.min(crop,Math.max(0,Number.isFinite(legacy.seed)?legacy.seed:0)),levy=Math.min(crop-seed,Math.max(0,Number.isFinite(legacy.levy)?legacy.levy:0));
 const available=Math.max(0,crop-seed-levy);
 const protective=Math.min(available,Math.ceil(m.length*3.2));
 const legal=t?.rentLaw==='ceiling'?Math.floor(crop*.12):Number.MAX_SAFE_INTEGER;
 const nominal=valid?Math.max(0,contract.form==='fixed'?contract.fixed:Math.floor(crop*contract.rate)):0;
 const assessed=Math.min(nominal,legal);
 const rent=Math.max(0,Math.min(assessed,available-protective));
 return {gross:crop,seed,levy,rent,purchase:0,keep:available-rent,contractForm:valid?contract.form:'own',
  leaseId:valid?contract.id:null,nominal,assessed,unpaid:assessed-rent,protected:protective};
}
function tenancyRecordHarvest(h,m,t,r){
 const s=h.tenancy,year=tenancyYear();
 if(!s||r.duplicate||h.land?.form==='redeem'||s.settledYear===year||!('leaseId' in r))return false;
 s.settledYear=year;
 const c=s.active;
 if(!c||c.id!==r.leaseId){
  if(c)tenancyEvent(h,s,'本季不扣旧租','登记田主或实际耕户已经变化，旧合约不能凭空转给新当事人',{gross:r.gross,rent:0},c);
  return true;
 }
 // Record unpaid quantity supported by actual harvest. It is never compounded or sent to the cash bank.
 c.yearly[year]={day,gross:r.gross,rent:r.rent,unpaid:r.unpaid,assessed:r.assessed,retained:r.keep};
 c.unpaid=r.unpaid;c.lastHarvest=r.gross;
 c.review=(r.unpaid>0)||(c.form==='fixed'&&r.gross<Math.max(4,c.forecast*.55));
 const b=tenancyLedger();b.rent+=r.rent;b.shortfall+=r.unpaid;
 tenancyEvent(h,s,c.review?'歉收，待协商':'按收成结清',
  c.review?'先保障留种和基本口粮；欠额只用于下一次议租，不从旧库存或下一季加扣':'按本季实收、法定上限与合同结算；没有额外扣款',
  {gross:r.gross,nominal:r.nominal,assessed:r.assessed,rent:r.rent,unpaid:r.unpaid,householdKeeps:r.keep,protected:r.protected},c);
 return true;
}

function tenancyCalendarDay(){
 if(calendarDay()!==1)return;
 const year=tenancyYear();
 for(const h of Object.values(lifeBook().houses)){
  const s=h.tenancy,c=s?.active;
  if(c&&c.until<=year){
   tenancyEnd(h,s,'届满','期限已到，无论是否播种或是否尚有住户；未付额未滚入下一季');
   s.nextTalk=Math.min(s.nextTalk,day);
  }
 }
}
function tenancyFieldLabel(h,m){
 if(!farmTenant(h,m))return '自耕';
 if(h.land?.form==='redeem')return '以租购田';
 const c=h.tenancy?.active;
 if(!c||c.until<=tenancyYear())return '尚无当期租约';
 return c.form==='fixed'?'定额 '+c.fixed+' 份':'分成 '+Math.round(c.rate*100)+'%';
}
function tenancyPanel(h){
 const s=h.tenancy,c=s?.active;
 if(!s)return '';
 const headline=c?tenancyFieldLabel(h,householdGroups().get(h.id)||[])+' · 第 '+c.from+' 年起，第 '+c.until+' 年春播前届满':'暂无当期合约';
 const unpaid=c?.unpaid>0?' · 本季记有未付 '+c.unpaid+' 份，仅供重新议租，不会自动补扣':'';
 return '<section><h4>有限期耕作契约</h4><p>'+escapeHTML(headline+unpaid)+'</p>'+
  (s.last?'<p>'+escapeHTML('第 '+s.last.day+' 天 · '+s.last.action+'：'+s.last.reason)+'</p>':'')+'</section>';
}
function tenancySummary(){
 const b=tenancyLedger(),year=tenancyYear(),states=Object.values(lifeBook().houses).map(h=>h.tenancy).filter(Boolean);
 return {leases:states.filter(s=>s.active&&s.active.until>year).length,leaseDeals:b.opened,leaseDeclines:b.declined,leaseAmendments:b.amended,
  leaseExpired:b.expired,leaseDefaults:b.defaulted,leaseRent:b.rent,leaseShortfall:b.shortfall};
}
