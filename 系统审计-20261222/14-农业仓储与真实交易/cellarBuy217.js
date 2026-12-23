'use strict';
/* Optional family cellar: unmarketed private timber stays under title and moves only with its owner.
   A construction action does not feed anyone; the original ten-day spoilage rule remains unchanged. */
(()=>{
 const book=()=>economy.cellarWorks217??={deposited:0,withdrawn:0,consumed:0,work:0,walks:0,built:0,rows:[]};
 const sum=x=>x.reduce((a,v)=>a+v,0),line=(p,h,k,n)=>{const b=book();b.rows.push({day,person:p.id,home:h.id,kind:k,n});if(b.rows.length>90)b.rows.shift();};
 const live=p=>p?.alive&&p.age>=30&&p.energy>=.42&&!p.hunger&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p)&&!(p.strikeUntil>=day);
 const siteFor=h=>buildings.find(b=>b.id===h?.id);
 function inspect(p,h){
  if(!live(p)||!h)return null;
  const site=siteFor(h),o=registry.get(h.owner);if(!site)return null;const x=h.cellarWorks217,ownLot=x?.lots?.[p.id]||0;
  if(ownLot>0&&(h.cellar||!o?.alive||o.home!==h.id||x.owner!==o.id||p.home!==h.id||day-(x.last??day)>18)){if(!commuteOnSite(p,site)&&!transportLocalReachable(p,site,9))return null;return {site,x,kind:'reclaim',score:7.8};}
  if(p.home!==h.id||p.lastCellarWalk217===day)return null;
  if(h.cellar||!o?.alive||o.home!==h.id||h.tenancy?.active||!hasTech(p,'silos')||(p!==o&&!isFamily(p,o))||x&&x.owner!==o.id||x?.days?.[p.id]===day)return null;
  const m=residentsAtHome182(h.id);if(!m.includes(o)||!m.includes(p)||p.food<2*foodNeed(p)||m.some(q=>q.hunger>0))return null;
  const need=totalOf(m,baselineFoodNeed),stock=h.store||0;if(stock<Math.max(12,6*need))return null;
  if((calendarDay()<=calendarEnd169(60))&&h.crop>0&&farmVacancy(h)>0)return null;
  if(!commuteOnSite(p,site)&&!transportLocalReachable(p,site,9))return null;
  const material=x?sum(Object.values(x.lots)):0,threshold=4-material;
  // Do not open jobs whose complete physical kit cannot be supplied by willing, reachable family members.
  // Only the nearest viable transporter goes at a time. Nobody else is assigned or relieved of a funded duty.
  let group=m.filter(q=>live(q)&&(q===o||isFamily(o,q))&&q.food>=2*foodNeed(q)&&!publicDutyOf156(q)&&(!q.finance?.job||!shiftAvailable17(q,business(q.finance.job)))&&q.lastCellarWalk217!==day&&x?.days?.[q.id]!==day&&(commuteOnSite(q,site)||transportLocalReachable(q,site,9)));
  if(!group.includes(p))return null;
  
  if(material<4-1e-8){
   const carried=sum(group.map(q=>Math.max(0,q.wood))),deficit=Math.max(0,Math.ceil(4-material-carried-1e-8));
   if(deficit){
    // The house may order only for an at-home owner, and only in whole units the buyer can already afford.
    if(p!==o||!commuteOnSite(p,site)||!group.includes(p)||lifeBook().orders.some(k=>k.key==='wood'&&(k.home===h.id||k.who===p.id))||p.cellarOrderDay217===day)return null;
    const t=tribeOf(p),offer=t&&retailQuote(p,t,'wood'),budget=discretionaryCash148(p);
    const alt=2*(stock*(.055-.008))*quote(t,'food');
    if(!offer||!(offer.cost>0)||offer.days>3||offer.f.stock<deficit||budget<offer.cost*deficit||alt<4*offer.cost+2||!offer.path.slice(1).every((k,i)=>shipCanStep(offer.path[i],k,'walk',offer.path[0],offer.path.at(-1))))return null;
    return {kind:'buy',site,x,offer,deficit,budget,score:Math.min(9.5,6.5+(alt-4*offer.cost-2)/3)};
   }
   group=group.filter(q=>q.wood>1e-8);
  }
  if(material>=4-1e-8&&x?.shifts.at(-1)?.day===day)return null;
  group.sort((a,b)=>Number(commuteOnSite(b,site))-Number(commuteOnSite(a,site))||dist(a,site)-dist(b,site)||b.wood-a.wood||a.id-b.id);
  if(group[0]!==p)return null;
  // Ten-day measurable avoidable loss. Small stocks never commission work.
  const t=tribeOf(p),value=stock*(.055-.008)*quote(t,'food'),timber=quote(t,'wood')*4;
  if(!x&&(!(value>0)||value*2<timber+2))return null;
  const kind=material>=4-1e-8?'build':p.wood>1e-8?'deposit':'';return kind?{site,x,kind,n:Math.min(p.wood,Math.max(0,threshold),2),score:Math.min(9.9,6.8+Math.max(0,value*2-timber)/3)}:null;
 }
 function act(p,h){
  const r=inspect(p,h);if(!r)return false;const b=book();
  if(!commuteOnSite(p,r.site)){
   if(!transportLocalReachable(p,r.site,9))return false;const k=tileKey(p.x,p.y);moveToward(p,r.site.x,r.site.y,2,'walk');
   p.lastCellarWalk217=day;if(k!==tileKey(p.x,p.y))b.walks++;p.last='前往自家庭院办理地窖工程';return k!==tileKey(p.x,p.y);
  }
  if(r.kind==='buy'){
   const before=p.money,f=r.offer.f,store=f.stock;
   if(!retailBuy(p,tribeOf(p),'wood',r.deficit,Math.min(r.budget,discretionaryCash148(p)),r.offer,'家庭地窖已核对的木料缺口'))return false;
   const actual=store-f.stock,cash=before-p.money;if(!(actual>0&&cash>0))throw Error('unpaid or nonexistent timber');const order=lifeBook().orders.find(z=>z.who===p.id&&!z.rescue&&z.key==='wood'&&z.depart===day),site=siteFor(h);const rec={day,who:p.id,house:h.id,firm:f.id,origin:tileKey(f.x,f.y),address:tileKey(site.x,site.y),paid:cash,n:actual,receiptDay:order?null:day,order:order?.id??null,kind:order?'在途':'同址即收'};(b.timberTickets??=[]).push(rec);if(b.timberTickets.length>60)b.timberTickets.shift();
   p.cellarOrderDay217=day;b.prepaid=(b.prepaid||0)+cash;b.purchased=(b.purchased||0)+actual;b.orders=(b.orders||0)+1;line(p,h,'本人为真实木场实物订单预付',actual);return true;
  }
  if(r.kind==='reclaim'){const n=r.x.lots[p.id];delete r.x.lots[p.id];p.wood+=n;delete p.cellarClaim217;b.withdrawn+=n;line(p,h,'本人领回未用私木',n);if(!Object.keys(r.x.lots).length)delete h.cellarWorks217;return true;}
  const x=h.cellarWorks217??={owner:h.owner,lots:{},days:{},shifts:[]};if(x.days[p.id]===day)return false;
  if(r.kind==='deposit'){
   const n=Math.min(r.n,p.wood);if(!(n>0))return false;p.wood-=n;x.last=day;p.cellarClaim217=h.id;x.lots[p.id]=(x.lots[p.id]||0)+n;x.days[p.id]=day;b.deposited+=n;line(p,h,'本人当场存入私木',n);p.last='把自有木料运进院落，尚未建成地窖';return true;
  }
  if(r.kind==='build'&&sum(Object.values(x.lots))>=4-1e-8&&x.shifts.at(-1)?.day!==day){
   x.days[p.id]=day;x.last=day;x.shifts.push({day,worker:p.id});b.work++;line(p,h,'不领公薪的家庭施工日',1);p.last='现场开挖自家地窖';
   if(x.shifts.length>=2){const stored={wood:sum(Object.values(x.lots))};if(!buildCellar182(h,[stored]))throw Error('physical cellar kit unavailable');
    b.consumed+=4;b.built++;h.cellarBuild217={owner:x.owner,contributors:{...x.lots},shifts:x.shifts.slice(),day};for(const id of Object.keys(x.lots)){const contributor=registry.get(+id);if(contributor?.cellarClaim217===h.id)delete contributor.cellarClaim217;}delete h.cellarWorks217;line(p,h,'地窖完成，四木已耗',4);}
   return true;
  }return false;
 }
 const recv=receiveRetail;receiveRetail=function(){const res=recv.apply(this,arguments);const b=economy.cellarWorks217;if(!b?.timberTickets)return res;const a=lifeBook().trafficReceipts||[];
  for(const k of b.timberTickets){if(k.receiptDay!=null||k.order==null)continue;const r=a.find(z=>z.id===k.order&&z.key==='wood'&&z.amount===k.n&&z.from===business(k.firm)?.name);if(r){k.receiptDay=r.day;k.terminal=r.terminal;k.edges=Math.max(0,(r.path?.length||1)-1);k.kind='原生货运单签收';}}
  return res;};
 const prev=fieldChoice;fieldChoice=function(p,c){const res=prev.apply(this,arguments);if(!p?.home&&!p?.cellarClaim217)return res;const h=lifeBook().houses[p.cellarClaim217||p.home];if(!h)return res;const q=inspect(p,h);if(q)c.push({name:'自家储粮地窖·'+q.kind,score:q.score,reason:'用自己的材料和班次减少暴露余粮的实物损失',perform:()=>act(p,h)});return res;};
 window.cellarWorks217={inspect,act,book};
})();