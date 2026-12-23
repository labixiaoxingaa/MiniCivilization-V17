'use strict';
// Simulated local wired network; never connects to the Internet outside the game.
const INTERNET_CORES148=['workshop','market','school','academy'];
const INTERNET_LIMIT148=6;
function internetBook148(){return economy.internet148??={towns:{},nodes:0,connections:0,usage:{},money:0,wages:0,wood:0,metal:0,recent:[]};}
function internetTown148(t){return internetBook148().towns[t.id]??={site:null,node:null,ports:{}};}
function internetGate148(t){return !!t&&['power','logic14','network14'].every(k=>t.knowledge.includes(k));}
function internetOwn148(t,b){return !!b&&cellTribe(cellAt(b.x,b.y))?.id===t.id;}
function internetSitePower148(t,b){
 if(!internetOwn148(t,b))return false;
 if(b.type==='house'){
  const row=economy.utilities10?.houses?.[b.id];
  return !!(row?.powerNeed&&row.power>=row.powerNeed*.5||b.internetPowerStamp148>=day-1);
 }
 return v10BuildingPower(b,t);
}
function internetGraph148(a,b,max=18){
 if(!a||!b||a.id===b.id||dist(a,b)>max)return [];
 const start=tileKey(a.x,a.y),end=tileKey(b.x,b.y),path=travelPath(start,end,1);
 return path.length>=2&&path.length-1<=max&&path[0]===start&&path.at(-1)===end&&
    path.slice(1).every((k,i)=>shipCanStep(path[i],k,'walk',start,end))?path:[];
}
function internetCableValid148(a,b,path){
 if(!a||!b||!path?.length||path[0]!==tileKey(a.x,a.y)||path.at(-1)!==tileKey(b.x,b.y))return false;
 return path.slice(1).every((k,i)=>shipCanStep(path[i],k,'walk',path[0],path.at(-1)));
}
function internetRecord148(t,action,delta={},link={}){
 const b=internetBook148(),e={day,town:t.id,action,delta,link};
 b.recent.unshift(e);b.recent.length=Math.min(50,b.recent.length);
 worldTrace('网络',{subject:t.name,action,reason:'本地实体场地、实际材料与现金凭证，未连接外部网络。',delta,links:{town:t.id,...link}});
}
function internetFit148(p,t){
 return !!(p?.alive&&p.tribeId===t?.id&&p.age>=30&&p.health>=50&&!p.hunger&&p.food>=2.5&&p.energy>=.25&&
  !p.transit10&&!p.urbanMove&&!lineageInTransit(p)&&!campaignAssignment(p)&&!(p.strikeUntil>=day));
}
function internetTech148(p,t){return internetFit148(p,t)&&educationOf(p)>=1.5&&!p.finance?.paid&&p.internetWork148!==day&&!careerCommitment143(p);}
function internetPart148(t,k){
 const b=buildings.find(b=>b.id===k);
 return internetSitePower148(t,b)?b:null;
}
function internetWired148(t,node){
 if(!internetGate148(t)||!node)return false;
 const a=internetPart148(t,node.core),b=internetPart148(t,node.site);
 return !!(a&&b&&internetCableValid148(a,b,node.path));
}
function internetOnline148(t,node){return node?.coveredUntil>=day&&internetWired148(t,node);}
function internetOperator148(p,t,q){
 const j=q.node,site=j&&internetPart148(t,j.site),s=ensureStock(t);
 if(!j||!site||!internetTech148(p,t)||!internetWired148(t,j)||j.coveredUntil>day+3||s.money<3.8)return false;
 if(!commuteOnSite(p,site)){if(transportLocalReachable(p,site,12))moveToward(p,site.x,site.y,3,'walk');return false;}
 const wage=moveCash(s,p,.8);recordCash(p,wage,'本地网运营班薪');fiscalNote161(t,'网络运营',-wage);
 const a=finance(p);a.paid+=wage;a.earned+=wage;
 internetBook148().wages+=wage;p.internetWork148=day;j.lastDuty=day;j.coveredUntil=day+10;j.operator=p.id;
 internetRecord148(t,'网络值班并检查线路',{wage},{site:j.site,person:p.id});return true;
}
function internetPayer148(t,b,m){
 if(b.type==='house')return m.filter(p=>p.home===b.id&&discretionaryCash148(p)>=.6)
    .sort((a,c)=>c.money-a.money||a.id-c.id)[0]||null;
 if(b.type==='school'||b.type==='academy')return m.some(p=>p.age<30&&p.home&&dist(p,b)<=8)?ensureStock(t):null;
 return economy.firms.find(f=>f.tribe===t.id&&f.money>=1.6&&cellAt(f.x,f.y)?.building===b.id&&(f.salesAvg>0||f.posts>0))||null;
}
function internetCandidates148(t,site,m,held={}){
 return buildings.filter(b=>b.id!==site.id&&['house','school','academy','workshop','market'].includes(b.type)&&!held[b.id]&&
  dist(site,b)<=9&&internetSitePower148(t,b)).map(b=>({b,payer:internetPayer148(t,b,m),path:internetGraph148(site,b,10)}))
  .filter(r=>r.payer&&r.path.length).sort((a,b)=>a.path.length-b.path.length||a.b.id-b.b.id);
}
function internetPrepare148(t,m){
 const q=internetTown148(t),stock=ensureStock(t);
 if(q.site&&day-q.site.since>20){internetRecord148(t,'未完网络工程停止，已消耗工料保留在历史');q.site=null;}
 if(q.portWork&&day-q.portWork.since>10)q.portWork=null;
 if(q.node){
  if(q.portWork||Object.keys(q.ports).length>=INTERNET_LIMIT148+(siteActive16(state16(t),'radio')?18:0)||!internetOnline148(t,q.node))return;
  const site=internetPart148(t,q.node.site),lead=internetCandidates148(t,site,m,q.ports)[0];
  if(lead&&stock.wood>=1&&stock.money>=3.8)q.portWork={site:lead.b.id,path:lead.path,since:day};
  return;
 }
 if(q.site||stock.wood<3||stock.metal<1||stock.money<5)return;
 const right=buildings.filter(b=>INTERNET_CORES148.includes(b.type)&&internetSitePower148(t,b)).sort((a,b)=>a.id-b.id);
 for(const site of right){
  if(!internetCandidates148(t,site,m).length)continue;
  for(const core of right){
   const path=internetGraph148(core,site,18);if(!path.length)continue;
   q.site={core:core.id,site:site.id,path,stage:0,since:day};return;
  }
 }
}
function internetClose148(){
 for(const b of buildings){
  const p=economy.utilities10?.houses?.[b.id];
  if(b.type==='house'&&p?.powerNeed&&p.power>=p.powerNeed*.5)b.internetPowerStamp148=day;
  else if(b.type==='house')delete b.internetPowerStamp148;
 }
 for(const t of activeTribes())if(internetGate148(t))internetPrepare148(t,livingMembers(t));
}
function internetInstall148(p,t,q,j){
 if(q.site!==j||!internetTech148(p,t)||j.last===day)return false;
 const a=internetPart148(t,j.core),b=internetPart148(t,j.site),s=ensureStock(t);
 if(!internetCableValid148(a,b,j.path)||s.money<3.8)return false;
 const end=j.stage===0?a:b;
 if(!commuteOnSite(p,end)){
  if(transportLocalReachable(p,end,14))moveToward(p,end.x,end.y,3,'walk');return false;
 }
 const wood=j.stage===0?2:1,metal=j.stage===0?.5:.5;
 if(s.wood<wood||s.metal<metal)return false;
 s.wood-=wood;s.metal-=metal;
 const wage=moveCash(s,p,.8);recordCash(p,wage,'本地网布线工钱');fiscalNote161(t,'网络布线',-wage);
 const acc=finance(p);acc.paid+=wage;acc.earned+=wage;
 const book=internetBook148();book.wages+=wage;book.wood+=wood;book.metal+=metal;
 p.internetWork148=j.last=day;p.energy=Math.max(0,p.energy-.12);
 internetRecord148(t,j.stage?'服务柜台已接入':'主交换端已装设',{wage,wood,metal},{site:end.id,person:p.id});
 if(++j.stage===2){q.node={core:j.core,site:j.site,path:j.path,built:day,operator:p.id,lastDuty:day,coveredUntil:day+10};q.site=null;book.nodes++;}
 return true;
}
function internetPort148(p,t,q,j){
 if(q.portWork!==j||!internetOnline148(t,q.node)||!internetTech148(p,t)||q.ports[j.site]||Object.keys(q.ports).length>=INTERNET_LIMIT148+(siteActive16(state16(t),'radio')?18:0))return false;
 const site=internetPart148(t,j.site),node=internetPart148(t,q.node.site),s=ensureStock(t);
 if(!internetCableValid148(node,site,j.path)||s.wood<1||s.money<3.8)return false;
 const payer=internetPayer148(t,site,livingMembers(t));if(!payer||payer.money<.6)return false;
 if(!commuteOnSite(p,site)){if(transportLocalReachable(p,site,14))moveToward(p,site.x,site.y,3,'walk');return false;}
 const fee=payer===s?0:moveCash(payer,s,.6),wage=moveCash(s,p,.8);
 if(payer.id!=null&&registry.get(payer.id)===payer)recordCash(payer,-fee,'家庭本地网接入');
 recordCash(p,wage,'本地网支线施工');
 const acct=finance(p);acct.paid+=wage;acct.earned+=wage;
 const book=internetBook148();book.wages+=wage;book.wood++;book.money+=fee;book.connections++;
 s.wood--;p.internetWork148=day;
 const kind=site.type==='house'?'home':['school','academy'].includes(site.type)?'school':'firm';
 q.ports[j.site]={site:j.site,kind,path:j.path,built:day};q.portWork=null;
 internetRecord148(t,'支线实体接入',{fee,wage,wood:1},{site:j.site,person:p.id,kind});
 return true;
}
function internetAccess148(p,t,q){
 if(!internetFit148(p,t)||!internetOnline148(t,q.node)||p.internetUsed148>=day-6||discretionaryCash148(p)<.4)return null;
 const hub=internetPart148(t,q.node.site);
 const spots=Object.values(q.ports).map(c=>({c,site:internetPart148(t,c.site)}))
  .filter(({c,site})=>site&&internetCableValid148(hub,site,c.path)&&
    (c.kind==='home'?p.home===site.id:c.kind==='school'?p.goal==='精进手艺'&&dist(p,site)<=5:
      cellAt(business(p.finance?.job)?.x,business(p.finance?.job)?.y)?.building===site.id));
 const closest=spots.sort((a,b)=>Number(commuteOnSite(p,b.site))-Number(commuteOnSite(p,a.site))||dist(p,a.site)-dist(p,b.site))[0];
 return closest?{site:closest.site,mode:closest.c.kind}:
  hub&&dist(p,hub)<=6?{site:hub,mode:'kiosk'}:null;
}
function internetUse148(p,t,q){
 const access=internetAccess148(p,t,q);if(!access)return false;
 const {site,mode}=access;if(!commuteOnSite(p,site)){
  if(transportLocalReachable(p,site,12))moveToward(p,site.x,site.y,3,'walk');return false;
 }
 const local16=state16(t);
 if(local16.network.online&&!transfer16(t,local16,1))return false;
 metric16(t,'queries');
 const fee=moveCash(p,ensureStock(t),.4);recordCash(p,-fee,'本地网资料使用');
 const book=internetBook148();book.money+=fee;book.usage[mode]=(book.usage[mode]||0)+1;
 p.internetUsed148=day;p.skill=(p.skill||0)+.04;p.last='本地网查询已完成';
 internetRecord148(t,'实际查询完成',{fee,skill:.04},{site:site.id,person:p.id,kind:mode});return true;
}
function internetChoices148(p,choices){
 const t=tribeOf(p);if(!internetGate148(t))return;
 const q=economy.internet148?.towns?.[t.id];if(!q)return;
 if((q.site||q.portWork)&&internetTech148(p,t)){
  const j=q.site||q.portWork,at=buildings.find(b=>b.id===(j.stage===0?j.core:j.site));
  if(at&&dist(p,at)<=10)choices.push({name:'架设本地网络',score:10.6-dist(p,at)*.17,
    reason:'实际供电、实地接线、已存材料与现场工钱',perform:()=>q.site===j?internetInstall148(p,t,q,j):internetPort148(p,t,q,j)});
 }
 if(q.node?.coveredUntil<=day+3&&internetTech148(p,t)&&internetWired148(t,q.node)){
  const building=buildings.find(b=>b.id===q.node.site);
  if(building&&dist(p,building)<=10&&ensureStock(t).money>=3.8)choices.push({name:'本地网络值班',score:10.4-dist(p,building)*.17,
    reason:'同一设施实地检查，由有余额的公库按班支付',perform:()=>internetOperator148(p,t,q)});
 }
 if(!(p.finance?.search>=3||p.goal==='精进手艺'||p.curiosity>=.64))return;
 const a=internetAccess148(p,t,q);
 if(a)choices.push({name:'查询本地数字资料',score:7.6+Number(commuteOnSite(p,a.site)),reason:'仅在实际接通场所扣除余钱并获得资料',perform:()=>internetUse148(p,t,q)});
}
function internetSummary148(t=null){
 const b=economy.internet148,rows=t?[t]:activeTribes(),q=rows.map(t=>({t,q:b?.towns?.[t.id]})).filter(x=>x.q);
 const counts={kiosk:0,home:0,school:0,firm:0};
 for(const r of b?.recent||[])if(r.action==='实际查询完成'&&(!t||r.town===t.id))counts[r.link.kind]++;
 return {nodes:q.filter(({q})=>q.node).length,online:q.filter(({t,q})=>internetOnline148(t,q.node)).length,
  planned:q.filter(({q})=>q.site||q.portWork).length,ports:q.flatMap(({q})=>Object.values(q.ports)).reduce((m,c)=>(m[c.kind]=(m[c.kind]||0)+1,m),{}),
  uses:t?counts:{...b?.usage},recent:(b?.recent||[]).filter(r=>!t||r.town===t.id).slice(0,6)};
}
function internetPanel148(t){
 const s=internetSummary148(t),v=s.uses||{},p=s.ports||{};
 return '<h3>本地互联网 · 线路和实际查询</h3><p>在线 '+s.online+'/'+s.nodes+' · 待接线 '+s.planned+' · 家庭接入 '+(p.home||0)+
  ' · 学校接入 '+(p.school||0)+' · 企业接入 '+(p.firm||0)+'</p><p>'+(t?'留存账册查询：':'全境累计查询：')+
  '公共柜台 '+(v.kiosk||0)+' · 家庭 '+(v.home||0)+' · 学校 '+(v.school||0)+' · 企业 '+(v.firm||0)+'</p>'+
  (s.recent.map(r=>'<p>第 '+r.day+' 天 · '+escapeHTML(r.action)+(r.link.site?' · 场地 #'+r.link.site:'')+'</p>').join('')||'<p>尚无实际接入；需要网络科技、输电、可达路径与足额经费。</p>');
}

