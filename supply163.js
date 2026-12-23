
// One local purchasing office per polity. The public operator settles directly
// against the treasury, so it never duplicates cash in the company ledger.
function supplyOffice163(t,a,s){
 if(day<(a.nextPlan||0))return;
 a.nextPlan=day+6;
 const m=livingMembers(t);
 if(m.length<5){a.study=null;return;}
 const floor=Math.max(academyReserve28(t,m),totalOf(m,p=>foodNeed(p))*3);
 const shortage=s.food<floor/3?'food':s.wood<3?'wood':null;
 a.floor=floor;
 if(shortage&&shortage===a.shortage&&day>=(a.nextFirm||0)&&t.shell12&&
    !economy.firms.some(f=>f.tribe===t.id&&f.sector===shortage)){
  a.nextFirm=day+60;
  foundFirm(t,m,shortage);
 }
 a.shortage=shortage;
 const need=t.knowledge.includes('metal')&&s.metal<metalTarget164(t);
 a.demand=need?(a.demand||0)+6:0;
 if(!need&&!a.order)a.status='';
 if(need&&!a.order)a.status='寻找承包商和矿源';
 if(!a.labs&&m.length>=9){
  const k=unlockedCandidates(t).filter(k=>!k.minAcademy).sort((x,y)=>
    (x.cost-(t.research[x.id]||0))-(y.cost-(t.research[y.id]||0)))[0];
  a.study=k?.id;
 }else a.study=null;
}
function localExchange163(p,t,a,s,choices){
 if(a.study&&a.studyDay!==day&&p.food>=4&&p.energy>.45&&p.curiosity>.45&&!careerCommitment143(p)){
  const k=technology.find(k=>k.id===a.study);
  if(k&&!t.knowledge.includes(k.id))choices.push({name:'乡学研习',score:7,reason:'本地尚无研究院，在住所整理技术或实地验证',perform:()=>{
   a.studyDay=day;
   const law=missingLaw(t,k);
   if(law)conduct(p,t,law);else researchAction(p,{research:k.id});
   return true;
  }});
 }
 if(a.exchangeDay===day||dist(p,t)>3||!transportLocalReachable(p,t,4))return;
 const sale=s.money<5&&s.food>a.floor+2&&p.food<5&&p.money>2+quote(t,'food');
 const key=sale?'food':a.shortage;
 if(!key)return;
 const price=quote(t,key)*(sale?1:.85);
 if(!sale&&(s.money<price+2||p[key]<(key==='food'?6:2)||s[key]>=(key==='food'?a.floor/3:3)))return;
 choices.push({name:sale?'公仓购粮':'供应公仓',score:8,reason:'本地供销社现货交割',perform:()=>{
  const from=sale?s:p,to=sale?p:s;
  if(from[key]<1||to.money<price+2||a.exchangeDay===day)return false;
  from[key]--;to[key]++;if(key==='food')fiscalGrain161(t,sale?'供销社公粮销售':'供销社收购居民粮',sale?-1:1);moveCash(to,from,price);
  recordCash(p,sale?-price:price,'公仓交易');fiscalNote161(t,sale?'余粮销售':'供销采购',sale?price:-price);
  a.exchangeDay=day;a.exchanges=(a.exchanges||0)+1;p.last=sale?'向公仓购粮':'向公仓交货';return true;
 }});
}

function marketDuty163(p,gross){
 if(p.tribeId!=null||p.money<=8||!(gross>0))return;
 const host=cellTribe(cellAt(p.x,p.y));
 if(!host?.knowledge.includes('trade')||!livingMembers(host).length)return;
 const due=Math.min(p.money-8,gross*(host.policy==='light_tax'?.025:.05));
 const paid=moveCash(p,ensureStock(host),due);
 fiscalNote161(host,'属地交易税',paid);recordCash(p,-paid,'属地交易税');
}

function metalTarget164(t){
 return internetGate148(t)&&!economy.internet148?.towns?.[t.id]?.node?1:.5;
}
