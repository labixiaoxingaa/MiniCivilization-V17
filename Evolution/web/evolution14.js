'use strict';
// World-owned records are plain data for worldSnapshot. Spatial buckets are
// turn-local and never retain people across restores.
let spatial14=null;
function bucket14(x,y){return (x>>3)+':'+(y>>3);}
function spatialStart14(){
 spatial14=people.length>250?{world:economy,grid:new Map()}:null;
 if(spatial14)for(const p of people)spatialMove14(p,-100,-100);
}
function spatialMove14(p,x,y){
 if(spatial14?.world!==economy)return;
 const old=bucket14(x,y),key=bucket14(p.x,p.y),grid=spatial14.grid;
 if(old===key)return;
 grid.get(old)?.delete(p);
 if(!grid.has(key))grid.set(key,new Set());
 grid.get(key).add(p);
}
function spatialStop14(){spatial14=null;}
function neighbors14(p,r){
 if(spatial14?.world!==economy)return people;
 const out=[];
 for(let i=(p.x-r)>>3;i<=((p.x+r)>>3);i++)for(let j=(p.y-r)>>3;j<=((p.y+r)>>3);j++){
  const bin=spatial14.grid.get(i+':'+j);if(bin)out.push(...bin);
 }
 return out;
}
function world14(){return economy.evo14??={events:[],series:[],maps:[],firms:{},used:[],serial:0,flows:{},routes:{},lost:0};}
function state14(t){return t.evo14??={blocs:{},districts:[],debt:[],stress:0,law:'均衡',arrears:0,defaulted:0,interest:0,orders:0,crime:0,solved:0,cases:[],pensions:0,aid:0,trust:.5,demands:{}};}
function note14(t,type,reason,result,links={},major=false){
 const w=world14(),row={day,id:++w.serial,town:t?.id,name:t?.name||'全境',type,reason,result,links};
 w.events.unshift(row);if(w.events.length>600)w.events.length=600;
 worldTrace(type,{subject:row.name,action:result,reason,links:{town:t?.id,...links}});
 if(major)civilizationEvent(type,row.name+' · '+result+'（'+reason+'）');
}
const causes14={
 '雇工':['工资保障',2],'失业者':['生计保障',2],'农户':['农田水利',1],'田主':['财产保护',0],
 '工商业主':['减税通商',0],'佃户':['限制地租',2],'军人':['边防补给',1],'公职人员':['廉政监察',1],
 '学者':['教育研究',1],'商贩':['减税通商',0],'工匠':['交通建设',1],'长者':['养老互助',2]
};
function group14(p,t,land,officials){
 if(campaignAssignment(p))return '军人';
 if(officials.has(p.id))return '公职人员';
 if(p.finance?.owner)return '工商业主';
 if(land.has(p.id))return '田主';
 if(p.finance?.job)return '雇工';
 const h=economy.valley?.houses?.[p.home];
 if(h?.owner&&registry.get(h.owner)?.alive&&registry.get(h.owner).home!==p.home)return '佃户';
 if(p.age>=120)return '长者';
 if(p.finance?.search>4)return '失业者';
 if(p.role===5||p.science>8)return '学者';
 if(p.role===8)return '商贩';
 return p.role===0||h?.crop?'农户':'工匠';
}
function lobby14(p,seat){
 const t=tribeOf(p),g=t?.evo14?.blocs?.[p.group14];
 if(!g?.formed||p.age<30)return 0;
 return seat.platform===g.platform?Math.min(.46,g.power/Math.max(3,g.size)*.16)*(1-p.trust*.4):0;
}
function coalition14(t,m,a,land){
 const s=state14(t),adults=m.filter(p=>p.age>=30),off=new Set((t.officers||[]).filter(o=>o.funded).map(o=>o.id));
 if(!adults.length)return;
 const groups=new Map(),partiesHere=(economy.associations?.groups||[]).filter(g=>g.town===t.id);
 const organized=new Set(partiesHere.flatMap(g=>societyMembers(g).map(p=>p.id)));
 for(const p of adults){
  const k=group14(p,t,land,off);
  if(p.group14&&p.group14!==k){p.mobility14=(p.mobility14||0)+1;memory(p,'生计变化 · '+p.group14+' → '+k);}
  p.group14=k;
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(p);
 }
 const next={},motions={};
 for(const [k,list] of groups){
  const [cause,platform]=causes14[k],last=s.blocs[k],size=list.length;
  const dissent=totalOf(list,p=>p.grievance11||0)/size;
  const ties=totalOf(list,p=>+organized.has(p.id)),cash=totalOf(list,netAssets);
  const cohesion=clamp((last?.cohesion||0)*.83+.17*(.18+ties/size+dissent+totalOf(list,p=>p.outgoing)/size*.36),0,1);
  const formed=size>=2&&cohesion>.28;
  const chair=list.reduce((x,y)=>leadership(x)+Number(organized.has(x.id))>=leadership(y)+Number(organized.has(y.id))?x:y);
  const power=formed?(size+Math.sqrt(cash)*.35+ties)*cohesion*(1+dissent):0;
  next[k]={size,chair:chair.id,formed,cohesion,power,platform,cause,dissent,cash};
  if(formed&&!last?.formed)note14(t,'组织',size+' 名'+k+'形成共同诉求，已有社团成员 '+ties+' 人',chair.name+' 牵头主张'+cause,{person:chair.id});
  if(formed)motions[cause]=(motions[cause]||0)+power;
 }
 s.blocs=next;s.trust=totalOf(adults,p=>p.trust)/adults.length;
 const winner=Object.keys(motions).sort((x,y)=>motions[y]-motions[x])[0];
 s.stress=clamp(s.stress*.85+(a.discontent||0)*.16+(a.hungry||0)*.08+s.arrears*.015,0,1);
 if(!polityCanGovern24(t,m))return;
 if(winner&&winner!==s.law&&(!s.ballot||day-s.ballot.day>=24)){
  let yes=0,all=0;
  for(const p of adults){
   const g=next[p.group14],w=voteWeight(t,p);
   all+=w;
   if(g.cause===winner||g.platform===Object.values(next).find(z=>z.cause===winner).platform||
    (['生计保障','养老互助','工资保障'].includes(winner)&&p.food<3)||
    (['交通建设','教育研究','农田水利'].includes(winner)&&p.trust>.52&&p.food>3))yes+=w;
  }
  const passed=yes>all/2;s.ballot={day,winner,yes,all,passed};
  if(passed)s.law=winner;
  note14(t,'议会',winner+' 获得 '+yes+'/'+all+' 票权',passed?'预算重点改为'+winner:'维持'+s.law);
 }
 const soldiers=groups.get('军人')||[];
 if(s.stress>.55&&t.stability<38&&day-(s.upheaval||-100)>90){
  const coup=soldiers.length>=adults.length*.24&&next['军人']?.dissent>.35;
  const bloc=coup?next['军人']:Object.values(next).filter(g=>g.formed&&g.dissent>.45).sort((x,y)=>y.power-x.power)[0];
  if(bloc&&bloc.chair!==t.leader&&(coup||a.discontent>.58)){
   const leader=registry.get(bloc.chair);
   t.leader=leader.id;t.lastElection=day;t.leaderSkill=clamp(leadership(leader)/5,.2,1);delete t.election;
   t.budget=bloc.platform;s.upheaval=day;s.law=bloc.cause;s.emergency=coup?'cabinet':'commune';t.review=day-20;
   note14(t,coup?'政变':'革命','长期不满 '+Math.round(s.stress*100)+'%，稳定度 '+Math.round(t.stability),leader.name+' 接管政权，施行'+s.law,{person:leader.id},true);
  }
 }
}
function successor14(t,adults){
 const old=registry.get(t.leader);
 if(!old||old.alive||t.system!=='clan'||!adults.length)return null;
 const kin=adults.filter(p=>old.children.includes(p.id)).sort((a,b)=>leadership(b)-leadership(a))[0];
 if(!kin)return null;
 const backers=adults.filter(p=>isFamily(p,kin)||(p.relations[kin.id]??0)>.56||p.trust>.62&&kin.trust>.5);
 if(backers.length*2<=adults.length)return null;
 note14(t,'继承',old.name+' 离世，'+backers.length+'/'+adults.length+' 名成年人支持家族继任',kin.name+' 继任首领',{person:kin.id},true);
 state14(t).dynasty=kin.id;delete t.election;return kin;
}


// Bonds are claims on a particular treasury. No interest is credited in cash
// until a payment clears. An estate can transfer the claim but not duplicate it.
function inherit14(p,heir){
 for(const home of buildings)if(home.deed14?.owner===p.id)home.deed14.owner=heir?.id??null;
 for(const t of tribes)for(const b of t.evo14?.debt||[])if(b.holder===p.id)b.holder=heir?.id??null;
}
function fiscal14(t,m){
 const s=state14(t),stock=ensureStock(t),adults=m.filter(p=>p.age>=30);
 const reserve=2+Math.min(18,totalOf(m,p=>Math.max(0,foodNeed(p)-p.food))*quote(t,'food'));
 for(const b of s.debt){
  const holder=registry.get(b.holder);
  if(!holder?.alive){b.left=0;continue;}
  if(day<b.due)continue;
  const paid=moveCash(stock,holder,Math.min(b.left,Math.max(0,stock.money-reserve)));
  if(paid){fiscalNote161(t,'偿还公债',-paid);recordCash(holder,paid,'公债本息');b.left-=paid;s.interest+=Math.min(paid,b.fee);b.fee=Math.max(0,b.fee-paid);}
  if(b.left>.001&&day-b.due>=60){
   s.defaulted+=b.left;holder.trust=clamp(holder.trust-.18,0,1);memory(holder,'公债违约，损失 '+moneyText(b.left)+' 币');
   note14(t,'违约','到期后连续六十日未能偿清','债权人承担 '+moneyText(b.left)+' 币损失',{person:holder.id},true);
   b.left=0;s.lastDefault=day;
  }
 }
 s.debt=s.debt.filter(b=>b.left>.001);s.arrears=totalOf(s.debt.filter(b=>b.due<=day),b=>b.left);
 if(!polityCanGovern24(t,m))return;
 const project=economy.civicProjects?.open?.[t.id];
 const need=reserve+(project?.phase==='funding'?project.money:0)+(tribeAtWar(t)?4:0)-stock.money;
 if(t.knowledge.includes('accounting')&&need>1&&!s.arrears&&day-(s.lastDefault??-200)>120&&
   day-(s.issued??-20)>=10&&totalOf(s.debt,b=>b.left)<Math.min(m.length*1.5,(t.pressure11?.revenue||0)*3)){
  const lender=adults.filter(p=>p.money>10&&p.food>4&&p.trust>.48&&!p.loan).sort((a,b)=>b.money-a.money)[0];
  if(lender){
   const n=moveCash(lender,stock,Math.min(need,8,lender.money-8)),fee=n*clamp(.025+(1-s.trust)*.09+economy.bank.rate*3,.02,.18);
   fiscalNote161(t,'认购地方公债',n);recordCash(lender,-n,'认购地方公债');s.issued=day;
   s.debt.push({holder:lender.id,principal:n,left:n+fee,fee,due:day+40});
   note14(t,'公债','救济与在建项目资金缺口 '+moneyText(need),lender.name+' 认购 '+moneyText(n)+' 币，四十日后应偿 '+moneyText(n+fee),{person:lender.id});
  }
 }
 if(day%5===t.id%5&&stock.money>reserve){
  const due=adults.filter(p=>p.age>=120&&!p.finance?.job&&netAssets(p)<5||s.law==='生计保障'&&p.finance?.search>=5&&p.money<3).sort((a,b)=>a.food-b.food);
  for(const p of due){
   const amount=moveCash(stock,p,Math.min(Math.max(0,stock.money-reserve),s.law==='养老互助'?.8:.35));
   if(!amount)break;fiscalNote161(t,'养老与失业津贴',-amount);recordCash(p,amount,p.age>=120?'养老津贴':'失业救助');s.pensions+=amount;
  }
 }
 // Officials can divert a small existing fee only when oversight is weak.
 const official=(t.officers||[]).filter(o=>o.funded).map(o=>registry.get(o.id)).find(p=>p?.alive&&p.ambition>.74&&p.trust<.38);
 if(official&&stock.money>reserve+2&&random()<.035*(1-s.trust)){
  const amount=moveCash(stock,official,.5);recordCash(official,amount,'挪用公款');
  s.cases.push({day,who:official.id,amount});s.crime++;
 }
 for(const c of s.cases){
  if(c.closed)continue;
  const p=registry.get(c.who);
  if(!p?.alive||day-c.day>60){c.closed=day;continue;}
  if(!t.knowledge.includes('law')||random()>(s.law==='廉政监察'?.21:.025)+communitySafety(t)*.05)continue;
  const amount=moveCash(p,stock,c.amount*1.5);fiscalNote161(t,'追缴及罚款',amount);recordCash(p,-amount,'追缴及罚款');c.closed=day;s.solved++;
  p.disqualified14=day+60;p.trust=clamp(p.trust+.05,0,1);
  note14(t,'审计',p.name+' 挪用 '+moneyText(c.amount)+' 币','追回 '+moneyText(amount)+' 币，停职六十日',{person:p.id});
 }
 s.cases=s.cases.filter(c=>!c.closed);
}
function regional14(t,m,homes){
 const s=state14(t),areas=new Map(),firms=economy.firms.filter(f=>f.tribe===t.id);
 function district(point){
  const key=(point.x>>4)+','+(point.y>>4);
  if(!areas.has(key))areas.set(key,{key,n:0,work:0,shops:0,food:0,craft:0,beds:0,commute:0,workers:0,land:1});
  return areas.get(key);
 }
 for(const b of homes.values())if(cellTribe(cellAt(b.x,b.y))?.id===t.id)district(b).beds+=homeSize(b);
 for(const p of m){
  const home=homes.get(p.home)||p,d=district(home),f=business(p.finance?.job);
  d.n++;
  if(f){d.commute+=dist(home,f);d.workers++;district(f).work++;}
 }
 for(const f of firms){const d=district(f);d.shops++;if(f.sector==='food')d.food++;else d.craft++;}
 for(const d of areas.values()){
  d.type=d.key===bucketRegion14(t)&&t.nation?'首府':d.food>d.craft?'农业区':d.craft&&d.work>d.n*.25?'工业区':d.shops>1?'商贸区':d.workers&&d.commute/d.workers>7?'通勤郊区':'聚居区';
  const old=s.districts.find(x=>x.key===d.key);
  d.land=clamp((old?.land||1)*.8+.2*(.45+d.n/Math.max(1,d.beds)+d.work*.035),.4,4);
 }
 s.districts=[...areas.values()];
 for(const b of homes.values())if(b.urban?.town===t.id){
  const d=areas.get(bucketRegion14(b));if(d)b.urban.fee=+clamp(d.land*.55,.3,2).toFixed(2);
 }
 const candidates=m.filter(p=>p.age>=30&&p.home&&!p.urbanMove&&!p.transit10&&!lineageInTransit(p)&&p.finance?.job&&
  !campaignAssignment(p)&&day-(p.move14??-100)>90&&dist(homes.get(p.home)||p,business(p.finance.job)||p)>8);
 for(const p of candidates.slice(0,8)){
  const origin=homes.get(p.home),f=business(p.finance.job);if(!origin||!f||lifeBook().houses[p.home]?.crop)continue;
  const family=m.filter(q=>q.home===p.home);
  if(family.some(q=>q.urbanMove||lineageInTransit(q)||campaignAssignment(q)||q.transit10||q.age>=30&&q!==p&&!isFamily(p,q))||
   people.some(q=>q.home===p.home&&q.tribeId!==t.id))continue;
  const cost=b=>totalOf(family,q=>{const j=business(q.finance?.job);return j?dist(b,j):0;})+3*(b.urban?.fee||0);
  const dest=urbanHousingStock(t,family).filter(b=>b.urban&&b.id!==p.home&&cost(b)+4<cost(origin)).sort((x,y)=>cost(x)-cost(y))[0];
  if(dest&&urbanApplyHousing(t,family,dest,p.home)){
   family.forEach(q=>q.move14=day);
   note14(t,'迁居','家庭通勤与租金成本预计降低 '+(cost(origin)-cost(dest)).toFixed(1),'申请搬至 '+dest.id+' 号院，等待实际到场',{person:p.id,house:dest.id});break;
  }
 }
}
function bucketRegion14(x){return (x.x>>4)+','+(x.y>>4);}
function enterprise14(t,m){
 const s=state14(t),w=world14(),firms=economy.firms.filter(f=>f.tribe===t.id);
 for(const f of firms){
  const x=w.firms[f.id]??={town:t.id,name:f.name,opened:day-(f.age||0),owner:f.owner,sales:0,profit:0,output:0};
  x.sales+=f.sales;x.profit+=f.profit;x.output+=f.output;x.last=day;x.cash=f.money;x.owner=f.owner;
  const peers=firms.filter(g=>g.sector===f.sector);
  const share=(f.salesAvg||0)/Math.max(1,totalOf(peers,g=>g.salesAvg||0));
  f.share14=share;
  if(f.distress11&&!f.loan&&f.money<f.wage*2&&x.sales>0&&f.salesAvg>f.wage*.6)lend(f,Math.max(2,f.wage*3),24,'企业周转');
  if(f.distress11&&f.crisis11>=4&&!f.loan&&!f.pact&&day-(f.takeover14??-90)>60){
   const buyer=peers.filter(g=>g!==f&&g.money>16&&g.cashTrend11>0&&g.owner!==f.owner).sort((a,b)=>b.money-a.money)[0];
   const owner=registry.get(f.owner),newOwner=registry.get(buyer?.owner);
   if(!buyer||!owner?.alive||!newOwner?.alive||s.law==='工资保障'&&buyer.share14>.65)continue;
   const price=Math.max(2,Math.min(10,f.stock*quote(t,f.sector)*.6+f.inputs+f.money));
   if(buyer.money<price+6)continue;
   moveCash(buyer,owner,price);recordCash(owner,price,'转让企业股权');moveCash(buyer,f,4);
   if(finance(owner).owner===f.id)finance(owner).owner=economy.firms.find(g=>g!==f&&g.owner===owner.id)?.id??null;
   f.owner=buyer.owner;f.takeover14=day;f.parent14=buyer.id;
   note14(t,'并购',f.name+' 持续缺乏周转金',newOwner.name+' 支付 '+moneyText(price)+' 币收购并注资四币',{firm:f.id,person:newOwner.id},true);
  }
 }
 const idle=m.filter(p=>p.age>=30&&p.finance?.search>4).length;
 s.demands={farming:m.filter(p=>p.food<2).length,medicine:(t.careDemand182?.days||0)/7,
  machinery:firms.filter(f=>f.stock<2).length*3,rail:corridors28(t).length*4,
  education:idle,power:firms.length*2,automation:firms.filter(f=>f.money>f.wage*4&&f.stock<3).length*4};
}


function siteCost14(site,t,m,sector){
 const d=t.evo14?.districts.find(x=>x.key===bucketRegion14(site));
 const peopleCost=totalOf(m,p=>dist(p,site))/Math.max(1,m.length);
 const input=sector==='tools'?Math.min(18,...economy.firms.filter(f=>f.sector==='wood').map(f=>dist(site,f))):0;
 return peopleCost*.5+input*.4+(d?.land||1)*2+(streetStop(site)==null?5:0);
}
function researchFactor14(t,k){
 const s=t.evo14;
 return (1+(s?.law==='教育研究'?.18:0)+(t.knowledge.includes('logic14')?.12:0)+
  (s?.exchange?.[k.id]>=day?t.knowledge.includes('network14')?.42:.16:0));
}
function allowedTrade14(a,b){
 if(a==null||b==null||a===b)return true;
 const r=relationOf(a,b);
 return r.state!=='战争'&&!r.embargo14;
}
function diplomacy14(active){
 for(let i=0;i<active.length;i++)for(const b of active.slice(i+1)){
  const a=active[i],r=relationOf(a.id,b.id);
  const days=(economy.stateGov23?.sales?.[pairKey(a.id,b.id)]||[]).filter(n=>day-n<45).length;
  const ban=r.state==='战争'||r.state==='敌对'&&r.score<24&&((r.dispute||0)>2||r.tension>50);
  if(ban!==!!r.embargo14){
   r.embargo14=ban;note14(a,'外交',b.name+' · '+r.state+'，关系 '+Math.round(r.score),ban?'暂停双边商业采购':'恢复双边商业采购',{other:b.id});
  }
  if(ban||days<2||r.score<45)continue;
  for(const [source,dest] of [[a,b],[b,a]]){
   const s=state14(dest);s.exchange??={};
   for(const id of source.knowledge)if(!dest.knowledge.includes(id))s.exchange[id]=day+15;
  }
  r.score=Math.min(95,r.score+.18);
 }
}
function evacuate14(t,m,active){
 if(!tribeAtWar(t)||!(t.warFatigue>1||t.stability<48))return;
 const candidates=active.filter(b=>b!==t&&!tribeAtWar(b)&&allowedTrade14(t.id,b.id)&&relationOf(t.id,b.id).score>=40)
  .sort((a,b)=>dist(t,a)-dist(t,b));
 const seen=new Set();
 for(const p of m){
  if(!p.home||seen.has(p.home)||p.age<30||!(p.health<70||p.grievance11>.28||p.scar>.3))continue;
  seen.add(p.home);
  const family=people.filter(q=>q.home===p.home);
  if(family.some(q=>q.tribeId!==t.id||q.transit10||q.urbanMove||campaignAssignment(q)||lineageInTransit(q)))continue;
  for(const b of candidates){
   const home=lineageSettleTargets(family,b).find(h=>!h.urban&&!registry.get(lifeBook().houses[h.id]?.owner)?.alive);
   if(home&&lineageStartJourney(family,t,b,home,'战乱与伤病促使家庭携带自有口粮避难')){
    note14(t,'避难',p.name+' 所在家庭受战争影响',family.length+' 人启程前往 '+b.name,{person:p.id,other:b.id});return;
   }
  }
 }
}
function usedOffer14(p,t,f){
 if(!t?.knowledge.includes('machinery')||!canBudgetCar148(p,t,3)||!carNeed148(p,t,f))return null;
 const dest=streetStop(f);
 if(dest==null)return null;
 return economy.evo14?.used.find(c=>c.town===t.id&&c.seller!==p.id&&roads.has(c.at)&&dist(cells[c.at],p)<=10&&
  transportLocalReachable(p,cells[c.at],12)&&v10MotorPath(c.at,dest,'passenger').length>=4);
}
function choices14(p,choices){
 if(p.age<30||p.hunger||p.transit10||lineageInTransit(p)||p.urbanMove||campaignAssignment(p)||p.energy<.22)return;
 const t=tribeOf(p);if(!t)return;
 const car=p.car28,f=business(p.finance?.job),s=state14(t);
 const old=usedOffer14(p,t,f);
 if(old)choices.push({name:'购入二手车',score:9,reason:'有可达的旧车和工作路线',perform:()=>{
  const c=cells[old.at];if(tileKey(p.x,p.y)!==old.at){moveToward(p,c.x,c.y,3,'walk');p.last='步行去二手车位';return;}
  const list=world14().used,i=list.indexOf(old);
  if(i<0||usedOffer14(p,t,business(p.finance?.job))!==old||!canBudgetCar148(p,t,3))return;
  liquidity(p,3);if(p.money<3)return;
  const seller=registry.get(old.seller),receiver=seller?.alive?seller:ensureStock(t);
  moveCash(p,receiver,3);recordCash(p,-3,'购置二手车');if(seller?.alive)recordCash(seller,3,'出售二手车');
  p.car28=list.splice(i,1)[0];delete p.car28.seller;recordPrivateCarPurchase148(p,'used',3);park12(p,old.at);p.last='付清车款，原地接车';
 }});
 if(car&&car.wear>=120&&cells[car.at]&&p.tools>=1){
  choices.push({name:'检修车辆',score:car.wear>=180?11:7,reason:'车辆累计行驶 '+car.wear+' 格，消耗一件工具',perform:()=>{
   const c=cells[car.at];if(dist(p,c)>1){moveToward(p,c.x,c.y,3,'walk');p.last='前往检修车辆';return;}
   p.tools--;car.wear=0;car.repairs=(car.repairs||0)+1;p.last='修复车辆，消耗一件工具';
  }});
 }
 if(car&&!p.carPlan&&p.carTripDay!==day&&p.money<2&&p.finance?.search>8&&(car.wear||0)<180&&roads.has(car.at)&&curb12(car.at)>0){
  choices.push({name:'挂牌售车',score:8,reason:'长期待业，出售闲置车辆',perform:()=>{
   world14().used.push({...car,seller:p.id,town:t.id});delete p.car28;delete p.park12;p.last='挂牌出售，成交后收款';
  }});
 }
 if(car&&(car.repairs||0)>=4&&car.wear>=175&&cells[car.at]&&dist(p,cells[car.at])<=1){
  choices.push({name:'拆解旧车',score:12,reason:'多次大修，回收残材',perform:()=>{
   p.wood+=.5;delete p.car28;delete p.carPlan;delete p.park12;trafficReleaseResident(p);p.last='回收半份木料';world14().lost++;
  }});
 }
 if(!s.hubWork||p.food<3||p.strikeUntil>=day)return;
 const j=s.hubWork,c=cells[j.at];if(!hubSiteValid142(t,j)||dist(p,c)>12||j.last===day)return;
 choices.push({name:'建设运输枢纽',score:9.5-dist(p,c)*.12,reason:j.kind+' · 实际客货需求',perform:()=>{
  if(dist(p,c)>.1){moveToward(p,c.x,c.y,3,'walk');p.last='前往运输工地';return;}
  const stock=ensureStock(t);if(s.hubWork!==j||!hubSiteValid142(t,j)||j.last===day||stock.money<1||stock.wood<1||j.metal>stock.metal)return;
  stock.wood--;stock.metal-=j.metal;moveCash(stock,p,1);recordCash(p,1,'枢纽工钱');
  j.last=day;j.used++;p.last=j.kind+'施工 '+j.used+'/'+j.need;
  if(j.used===j.need){
   if(j.kind==='跨线桥')c.flyover14=[1,W].find(d=>[j.at-d,j.at+d].every(x=>streetEdges[j.at]?.includes(x)&&trafficCapacityRoadLevel(roadWorksKey(j.at,x))>=3))||0;
   s.hubs.push({...j,built:day,handled:0});delete s.hubWork;
   note14(t,'交通',j.need+' 个现场工日，耗木 '+j.need+'、金属 '+moneyText(j.need*j.metal),j.kind+' 投入使用',{tile:j.at});}
 }});
}
// Qualify infrastructure from the real graph and existing civilian demand.
// Route civilian cargo only through adjacent, currently navigable water.
// A bridge preserves the already modelled under-span channel; dry land never counts.
function navigableWater142(k){
 const c=cells[k];return !!(c&&!c.building&&(c.water||c.bridge));
}
function waterNeighbours142(k){
 const c=cells[k];if(!c)return [];
 return [[-1,0],[1,0],[0,-1],[0,1]].map(([dx,dy])=>cellAt(c.x+dx,c.y+dy))
  .filter(Boolean).map(q=>tileKey(q.x,q.y)).filter(navigableWater142);
}
function waterFreightPath142(a,b){
 const left=waterNeighbours142(a),right=new Set(waterNeighbours142(b));
 if(a===b||!left.length||!right.size)return [];
 const prev=new Map(left.map(k=>[k,null])),open=[...left];
 for(let i=0;i<open.length;i++){
  const k=open[i];
  if(right.has(k)){
   const path=[];for(let at=k;at!=null;at=prev.get(at))path.push(at);
   // Short crossings remain ordinary local logistics rather than long-distance cargo lines.
   return path.length>=4?path.reverse():[];
  }
  for(const n of waterNeighbours142(k))if(!prev.has(n)){prev.set(n,k);open.push(n);}
 }
 return [];
}
function runway142(t,k){
 const origin=cells[k];if(!origin||!roads.has(k))return null;
 for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const path=[];
  for(let i=0;i<5;i++){
   const c=cellAt(origin.x+dx*i,origin.y+dy*i);
   if(!c||c.water||c.bridge||c.building||cellTribe(c)?.id!==t.id||groundHeight(c.x,c.y)>.3||Math.abs(groundHeight(c.x,c.y)-groundHeight(origin.x,origin.y))>.12)break;
   const q=tileKey(c.x,c.y);
   if(!roads.has(q)||(i&&(!streetEdges[path.at(-1)]?.includes(q)||!streetEdges[q]?.includes(path.at(-1))))||railways.has(q))break;
   path.push(q);
  }
  if(path.length===5)return path;
 }
 return null;
}
function shortRailAccess142(k){
 return [...(streetEdges[k]||[])].some(n=>railways.has(n)&&v10Allowed(k,n,'rail'));
}
function hubSiteValid142(t,j){
 if(j?.kind==='河港'&&!waterNeighbours142(j.at).length)return false;
 const c=cells[j.at];if(!c||c.water||c.bridge||!roads.has(j.at)||cellTribe(c)?.id!==t.id||!transportLocalReachable(t,c,18))return false;
 if(j.kind==='铁路站场')return railways.has(j.at)&&shortRailAccess142(j.at);
 if(j.kind==='航空站')return !!runway142(t,j.at);
 return true;
}
function hubPlan14(t,m){
 const s=state14(t);s.hubs??=[];
 if(s.hubWork&&(!hubSiteValid142(t,s.hubWork)||day-s.hubWork.last>50))delete s.hubWork;
 if(s.hubWork||!t.knowledge.includes('craft')||!polityCanGovern24(t,m))return;
 const stock=ensureStock(t),routes=corridors28(t);
 const requests=routes.flatMap(r=>[r.path[0],r.path.at(-1)]);
 const lines=Object.values(economy.transit10?.lines||{}).filter(l=>l.active!==false&&l.town===t.id&&l.boarded>1);
 const sites=[...roads].filter(k=>cells[k]&&!cells[k].water&&!cells[k].bridge&&cellTribe(cells[k])?.id===t.id&&dist(cells[k],t)<=14&&transportLocalReachable(t,cells[k],18));
 sites.sort((a,b)=>dist(cells[a],t)-dist(cells[b],t)||a-b);
 const railTraffic=new Set();
 for(const r of routes){
  if(r.days.length<2||!(r.path?.length>1))continue;
  for(const k of [r.path[0],r.path.at(-1)])if(railways.has(k)&&shortRailAccess142(k))railTraffic.add(k);
 }
 for(const l of lines.filter(l=>l.mode==='train'))for(const k of l.stops)if(railways.has(k)&&shortRailAccess142(k))railTraffic.add(k);
 for(const l of transport.loads.filter(l=>l.mode==='train'&&(l.tribe===t.id||l.tradePeer23===t.id)))for(const k of [l.path?.[0],l.path?.at(-1)])if(railways.has(k)&&shortRailAccess142(k))railTraffic.add(k);
 const routeDemand=m.length>=25&&activeTribes().some(q=>{
  if(q===t||!q.knowledge.includes('engine14')||!q.knowledge.includes('power')||!allowedTrade14(t.id,q.id)||dist(t,q)<12)return false;
  const peer=livingMembers(q),other=q.stock?.food||0;
  return stock.food>=m.length*2&&other<peer.length*.8||other>=peer.length*2&&stock.food<m.length*.8;
 });
 const plans=[
  ['跨线桥',8,.5,interchange14(s,sites)],
  ['铁路站场',5,.25,sites.find(k=>railTraffic.has(k))],
  ['转运仓',4,0,sites.find(k=>requests.includes(k))],
  ['河港',5,.1,t.knowledge.includes('sailing')&&m.length>=10&&activeTribes().some(q=>q!==t&&q.knowledge.includes('sailing')&&allowedTrade14(t.id,q.id))?sites.find(k=>waterNeighbours142(k).length):null],
  ['航空站',9,.5,t.knowledge.includes('engine14')&&t.knowledge.includes('power')&&routeDemand?sites.find(k=>runway142(t,k)):null],
  ['换乘站',3,0,sites.find(k=>lines.filter(l=>l.stops.includes(k)).length>=2)]
 ];
 for(const [kind,need,metal,at] of plans){
  if(at==null||s.hubs.some(h=>h.kind===kind&&hubSiteValid142(t,h))||stock.money<need+3||stock.wood<need||stock.metal<metal*need)continue;
  s.hubWork={kind,need,metal,at,used:0,last:day-1,...kind==='航空站'?{runway:runway142(t,at)}:{}};
  break;
 }
}
function hub14(t,kind){return t?.evo14?.hubs?.find(h=>h.kind===kind&&hubSiteValid142(t,h));}
function transfer14(lines,p,dest){
 for(const second of lines.filter(l=>l.stops.includes(dest))){
  const hub=second.stops.find(k=>k!==dest);
  const first=lines.find(l=>l!==second&&l.stops.includes(hub)&&l.stops.some(k=>k!==hub&&dist(cells[k],p)<=4&&transportLocalReachable(p,cells[k],5)));
  if(first&&hub14(tribeOf(p),'换乘站')?.at===hub)return {l:first,stop:first.stops.find(k=>k!==hub),hub};
 }
 return null;
}


function remoteSupply14(buyer,towns){
 const stock=ensureStock(buyer),m=livingMembers(buyer);
 if(stock.food>=m.length*.8||stock.money<5||transport.loads.some(j=>j.tribe===buyer.id&&j.resource==='food'))return;
 const offers=[];
 for(const src of towns){
  if(src===buyer||!allowedTrade14(src.id,buyer.id))continue;
  const supply=ensureStock(src),surplus=supply.food-2*totalOf(livingMembers(src),foodNeed);
  if(surplus<2)continue;
  for(const kind of ['河港','航空站']){
   const a=hub14(src,kind),b=hub14(buyer,kind);if(!a||!b)continue;
   if(!transportLocalReachable(src,cells[a.at],18)||!transportLocalReachable(buyer,cells[b.at],18))continue;
   const air=kind==='航空站';
   let path=[a.at,b.at];
   if(air&&dist(cells[a.at],cells[b.at])<12)continue;
   if(!air){
    path=waterFreightPath142(a.at,b.at);
    if(!path.length)continue;
   }
   const price=quote(src,'food')+(air?.65:.12);
   const n=Math.floor(Math.min(air?5:12,surplus,m.length-stock.food,(stock.money-2)/price));
   if(n>=1&&supply.wood>=1)offers.push({a,b,src,supply,kind,price,n,path,air});
  }
 }
 const best=offers.sort((x,y)=>x.price-y.price)[0];if(!best)return;
 const {a,b,src,supply,kind,price,n,path,air}=best;
 supply.wood--;supply.food-=n;moveCash(stock,supply,price*n);
 transport.loads.push({id:'l'+(++transport.serial),tribe:buyer.id,tradePeer23:src.id,resource:'food',mode:air?'air':'boat',amount:n,from:src.name+kind,to:buyer.name+kind,
  depart:day,rate:air?12:4,path,remote14:{a:a.at,b:b.at,kind},voyage:{leg:0,tick:day}});
 fiscalGrain161(src,'枢纽跨城粮食实物发运',-n);
 a.handled+=n;note14(buyer,'跨城物流','公仓低于本地人口的八成，已支付 '+moneyText(price*n)+' 币',src.name+' 经'+kind+'发出 '+n+' 份粮，在途未入库',{other:src.id});
}
function remoteProgress14(j){
 const route=j.remote14,v=j.voyage,air=j.mode==='air',end=j.path.length-1;
 if(v.tick>=day)return false;
 v.tick=day;
 const town=tribes.find(t=>t.id===j.tribe),hub=hub14(town,route.kind);
 if(hub?.at!==route.b||!transportLocalReachable(town,cells[route.b],18)){
  j.blocked=true;j.blockReason='到达枢纽与公仓断联，待恢复';return false;
 }
 const length=air?dist(cells[j.path[0]],cells[j.path[1]]):1;
 const target=Math.min(end,v.leg+j.rate/length);
 if(!air){
  const traversed=j.path.slice(v.leg,Math.floor(target)+1);
  if(!traversed.every((k,i)=>navigableWater142(k)&&(!i||waterNeighbours142(traversed[i-1]).includes(k)))||
   target>=end&&!waterNeighbours142(route.b).includes(j.path[end])){
   j.blocked=true;j.blockReason='水路不通，停在已抵达航段';return false;
  }
 }
 j.blocked=false;delete j.blockReason;v.leg=target;
 if(v.leg<end)return false;
 hub.handled+=j.amount;return true;
}
function archive14(type,message){
 const w=world14();w.events.unshift({day,id:++w.serial,type,name:'全境',reason:'世界纪事',result:message,links:{}});
 if(w.events.length>600)w.events.pop();
}
function census14(active){
 const w=world14(),n=people.length;
 const row={day,n,births,deaths,food:totalOf(people,p=>p.food),hungry:people.filter(p=>p.hunger).length,
  jobs:people.filter(p=>p.finance?.job).length,price:economy.cpi,credit:bankSheet().principal,road:roads.size,track:railways.size,
  polities:active.map(t=>({id:t.id,name:t.name,n:livingMembers(t).length,stability:t.stability,system:t.system,leader:t.leader,stock:t.stock?.money||0}))};
 w.series.push(row);if(w.series.length>480)w.series.shift();
 if(!w.maps.length||day-w.maps.at(-1).day>=60){
  const data=[],step=Math.max(1,Math.ceil(W/110));
  for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step){
   const c=cellAt(x,y),key=tileKey(x,y);
   data.push(c.water?-1:territory[key]||0);
  }
  w.maps.push({day,data,w:Math.ceil(W/step),h:Math.ceil(H/step),towns:active.map(t=>({name:t.name,id:t.id,color:t.color,n:livingMembers(t).length,x:t.x/step,y:t.y/step}))});
  if(w.maps.length>60)w.maps.shift();
 }
}
function evolve14(){
 const w=world14();if(w.last===day)return;w.last=day;
 const active=activeTribes(),homes=new Map(buildings.filter(b=>b.type==='house').map(b=>[b.id,b]));
 const land=new Set(Object.values(economy.valley?.houses||{}).filter(h=>h.owner&&registry.get(h.owner)?.home!==h.id&&h.land).map(h=>h.owner));
 for(const h of homes.values())if(h.deed14?.owner)land.add(h.deed14.owner);
 for(const t of active){
  const m=livingMembers(t),s=state14(t);
  if(s.review==null||day-s.review>=5){
   s.review=day;coalition14(t,m,t.pressure11||{},land);regional14(t,m,homes);evacuate14(t,m,active);
   hubPlan14(t,m);remoteSupply14(t,active);traditions14(t,m);
   if(s.localReview==null||day-s.localReview>=20){
    s.localReview=day;tenancy14(t,m,homes);administrative14(t,m);
    if(['限制地租','财产保护'].includes(s.law)&&(s.law==='限制地租')!==(t.rentLaw==='ceiling'))fieldLaw(t,householdGroups());
   }
  }
  fiscal14(t,m);enterprise14(t,m);
 }
 if(day%5===0)diplomacy14(active);
 if(!w.series.length||day-w.series.at(-1).day>=10)census14(active);
}


function tenancy14(t,m,homes){
 if(!t.knowledge.includes('accounting')||!t.knowledge.includes('trade'))return;
 const s=state14(t),stock=ensureStock(t);
 const investors=m.filter(p=>p.age>=30&&p.food>=4&&!p.loan&&p.ambition>.55&&netAssets(p)>16).sort((a,b)=>netAssets(b)-netAssets(a));
 for(const b of homes.values()){
  if(b.urban?.town!==t.id)continue;
  const deed=b.deed14??={rent:0,last:-999,owner:null,price:0};
  const owner=registry.get(deed.owner);
  if(!owner?.alive)deed.owner=null;
  if(day-deed.last<120||!investors.length||!m.some(p=>p.home===b.id))continue;
  const leases=Object.values(economy.urbanLand?.leases||{}).filter(j=>j.house===b.id);
  if(!leases.length)continue;
  const ask=Math.ceil(6+leases.length*b.urban.fee*10+homeSize(b)*.28);
  if(owner?.alive&&owner.money>4&&ask<deed.price*1.18)continue;
  if(!owner?.alive&&(stock.money>6||s.law==='生计保障'))continue;
  const buyer=investors.find(p=>p!==owner&&p.money+finance(p).deposit>=ask+6&&p.home!==b.id);
  if(!buyer)continue;
  liquidity(buyer,ask+4);if(buyer.money<ask+4)continue;
  const payment=moveCash(buyer,owner?.alive?owner:stock,ask);recordCash(buyer,-payment,'购入住宅收益权');
  if(owner?.alive)recordCash(owner,payment,'出售住宅收益权');
  Object.assign(deed,{last:day,owner:buyer.id,price:payment,rent:0});
  note14(t,'房产',leases.length+' 户在租，估价 '+ask+' 币',buyer.name+' 购得 '+b.id+' 号院收益权，原租约继续有效',{person:buyer.id,house:b.id});
  break;
 }
}
function rent14(t,home,payer,fee){
 const owner=home.urban?registry.get(home.deed14?.owner):homeRoomOwner26(home);
 if(!owner?.alive||owner===payer)return moveCash(payer,ensureStock(t),fee);
 const net=moveCash(payer,owner,fee*.8);recordCash(owner,net,'住宅租金');if(home.deed14)home.deed14.rent+=net;
 else home.hostRent17=(home.hostRent17||0)+net;
 return net+moveCash(payer,ensureStock(t),fee-net);
}
function traditions14(t,m){
 const s=state14(t),groups={};
 for(const p of m){
  const parents=(p.parents||[]).map(id=>registry.get(id)).filter(Boolean);
  const peers=Object.keys(p.relations||{}).filter(id=>p.relations[id]>.72).map(id=>registry.get(+id)).filter(q=>q?.alive&&q.rite14);
  const practice=parents.find(q=>q.rite14)?.rite14||peers[0]?.rite14;
  if(!p.rite14){
   p.rite14=practice||(p.kind>.66?'家祠互助':p.curiosity>.65?'求知社':p.role===0?'土地祭':'邻里公约');
  }else if(peers.length>=2&&p.trust<.45){
   const r=peers[0].rite14;
   if(peers.filter(q=>q.rite14===r).length>peers.length*.6&&p.rite14!==r){
    p.rite14=r;memory(p,'受长期往来的邻居影响，转而遵循'+r);
   }
  }
  groups[p.rite14]=(groups[p.rite14]||0)+1;
  if(p.age<30&&parents.some(q=>q.alive&&q.home===p.home&&q.skill>p.skill&&dist(q,p)<=2))p.skill+=.012;
  if(p.rite14==='家祠互助'&&p.food>=6&&p.age>=30){
   const elder=parents.find(q=>q.alive&&q.age>=120&&q.food<2&&dist(p,q)<=2&&transportLocalReachable(p,q,3));
   if(elder){p.food--;elder.food++;help12(p,elder,1);familyAids++;}
  }
 }
 s.rites=groups;
}
function periphery14(t){
 if(!t.knowledge.includes('masonry')||!t.evo14)return null;
 const nodes=new Set();
 for(const r of corridors28(t))for(const k of [r.path[0],r.path.at(-1)])if(dist(t,cells[k])>=4)nodes.add(k);
 const list=[...nodes].sort((a,b)=>Math.atan2(cells[a].y-t.y,cells[a].x-t.x)-Math.atan2(cells[b].y-t.y,cells[b].x-t.x));
 if(list.length<3)return null;
 for(let i=0;i<list.length;i++){
  const a=list[i],b=list[(i+1)%list.length],old=v10MotorPath(a,b,'road');
  if(old.length<9||!old.some(k=>dist(cells[k],t)<4)||dist(cells[a],cells[b])>13)continue;
  const path=streetSearch([a],k=>k===b,k=>dist(cells[k],t)>=3&&(roads.has(k)||v10CorridorBuildable(t,k)),connections);
  const tiles=path.filter(k=>!roads.has(k));
  if(!tiles.length||tiles.length>12||path.length>=old.length)continue;
  const bridges=tiles.filter(k=>cells[k].water).length;
  return {kind:'corridor10',path,tiles,wood:tiles.length+bridges*3,money:tiles.length*1.5+bridges*3,labor:tiles.length+bridges*2,why:'外围货站绕行城区，沿城市外缘分段修建环路'};
 }
 return null;
}
function administrative14(t,m){
 const s=state14(t),regions=tribes.filter(q=>q!==t&&(typeof charterBase212==="function"?charterBase212(q):politicalSovereign25(q))===t.id&&livingMembers(q).length);
 const old=s.form;
 s.form=regions.length>=2&&t.nation?'复合帝国':t.nation&&t.system==='clan'&&s.dynasty?'王国':t.nation&&t.knowledge.includes('law')&&t.knowledge.includes('power')?'现代国家':t.nation?'城邦国家':polityStatus24(t,m).label;
 if(old&&old!==s.form)note14(t,'国家演变',old+' · '+regions.length+' 个附属地区，'+m.length+' 位居民','现为'+s.form,{},true);
 if(!regions.length||!t.nation)return;
 const stock=ensureStock(t);
 for(const q of regions){
  const local=ensureStock(q),poor=livingMembers(q).filter(p=>p.hunger).length;
  if((poor>0||local.money<2)&&stock.money>8){
   const payment=moveCash(stock,local,Math.min(3,stock.money-8));
   s.aid+=payment;note14(t,'地区财政',q.name+' 财力不足或出现缺餐','拨付 '+moneyText(payment)+' 币转移支付',{other:q.id});
  }else if(local.money>12&&!poor&&(typeof charterBase212==="function"?charterBase212(q):politicalSovereign25(q))!==q.id){
   const levy=moveCash(local,stock,(local.money-12)*.07);
   state14(q).remitted=(state14(q).remitted||0)+levy;
   q.stability=clamp(q.stability-Math.min(.2,levy*.04),0,100);
  }
 }
}


// Large settlements stagger expensive replanning for undisturbed routines.
// Every person still consumes provisions, ages and performs a real action.
function routine14(p,plan,settle=true){
 if(people.length<900||plan||p.id===selected||p.age<30||p.hunger||p.energy<.35||p.food<4||
  p.transit10||p.carPlan||p.urbanMove||p.strikeUntil>=day||p.ill11||p.health<75||p.rethink||
  p.carry12||p.walkout?.end>=day||campaignAssignment(p)||p.children.some(id=>{const q=registry.get(id);return q?.alive&&q.age<30&&q.food<2;}))return false;
 const stride=people.length>4000?4:2;
 if((day+p.id)%stride===0||day-(p.full14??-100)>=stride)return false;
 const f=business(p.finance?.job);
 if(p.activity==='上班'&&f&&f.tribe===p.tribeId&&p.role===['food','wood','tools'].indexOf(f.sector)&&shiftAvailable17(p,f)&&commuteOnSite(p,f)){
  shift(p,f);p.energy=clamp(p.energy-.1,0,1);p.reason='沿用当前在岗班次';
 }else if(p.activity==='觅食'&&p.food<7&&cellAt(p.x,p.y).food>=1){
  forage(p,'food',true);p.energy=clamp(p.energy-.045,0,1);p.reason='原采集点仍有实物可采';
 }else return false;
 p.aiSource='持续行动';
 experience12(p,p.activity);
 if(settle){p.social=clamp(p.social-.035,0,1);finishNeeds14(p,foodNeed(p));}
 return true;
}
function arterial14(t){
 if(!t.knowledge.includes('machinery'))return null;
 const demand=corridors28(t).filter(r=>r.days.length>=5&&r.path.length>=7);
 for(const target of [2,3])for(const r of demand){
  if(target===3&&(!t.knowledge.includes('engine14')||r.days.length<9))continue;
  for(let i=1;i<r.path.length;i++){
   const key=roadWorksKey(r.path[i-1],r.path[i]),edge=roadWorksEdge(key);
   if(!edge||roadWorksTown(edge)?.id!==t.id||trafficCapacityRoadLevel(key)!==target-1)continue;
   return {...ROAD_WORKS,edge:key,level:target,why:r.days.length+' 个实际运输日，申请'+(target===2?'分离客货车道':'建设快速路超车带')};
  }
 }
 return null;
}
function bridgeAxis14(a,b,prev){
 if(prev==null||!cells[a]?.flyover14||!streetEdges[a]?.includes(prev)||!streetEdges[a].includes(b))return false;
 return prev+b===2*a&&Math.abs(a-b)===cells[a].flyover14;
}
function interchange14(s,sites){
 if(s.hubs.some(h=>h.kind==='跨线桥'))return null;
 return sites.find(k=>streetEdges[k]?.length>=4&&[1,W].some(d=>[k-d,k+d].every(x=>streetEdges[k].includes(x)&&trafficCapacityRoadLevel(roadWorksKey(k,x))>=3)));
}
function drawHubs14(){
 // UI summary only. Public and retail manifests remain the cargo authority.
 return activeTribes().map(t=>({town:t.id,sites:t.evo14?.hubs?.length||0,vehicles:people.filter(p=>p.tribeId===t.id&&p.car28).length}));
}

