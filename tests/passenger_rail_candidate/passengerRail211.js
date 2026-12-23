'use strict';
// Passenger rail has its own demand evidence, registered platforms and public project.
// A freight yard, an arbitrary road tile or a map decoration is never a passenger station.
const PAX211={kind:'passengerStop211',mode:'platformWork211',wood:4,money:4,labor:3};
function passengerStationRef211(t,k){
 if(!railRoad210(t,k,true)||cells[k]?.bridge)return null;
 const rec=t.passengerStations211?.[k],b=rec&&buildingById182(rec.site);
 if(!b||b.type!==PAX211.kind||b.passengerPlatform211?.project!==rec.project||b.passengerPlatform211?.stop!==k||
    rec.town!==t.id||rec.stop!==k||!Number.isInteger(rec.completed)||rec.labor!==PAX211.labor||rec.wood!==PAX211.wood||
    !streetEntrances(b).includes(k)||!railFootprint210(t,b))return null;
 return 'passenger:'+b.id;
}
function passengerSurveyPath211(t,a,b){
 if(a===b||!railRoad210(t,a,true)||!railRoad210(t,b,true)||cells[a].bridge||cells[b].bridge)return [];
 const q=[[a,0]],via=new Map([[a,null]]);
 for(let i=0;i<q.length&&i<3000;i++){const [k,d]=q[i];if(d>=31)continue;
  for(const n of streetEdges[k]||[]){
   if(via.has(n)||!streetEdges[n]?.includes(k)||!railRoad210(t,n))continue;
   via.set(n,k);if(n===b){const out=[b];for(let at=k;at!=null;at=via.get(at))out.push(at);
    out.reverse();return railPath210(t,out)&&out.filter(x=>!railways.has(x)).length<=RAIL_SCOPE210.maxGap?out:[];}
   q.push([n,d+1]);
  }
 }return [];
}
function passengerPlotAllowed211(t,k,plot,except=null){
 const c=cells[k],g=plot&&cellAt(plot.x,plot.y),key=g&&tileKey(g.x,g.y);
 if(!g||plot.type!==PAX211.kind||!railRoad210(t,k,true)||c.bridge||Math.abs(c.x-g.x)+Math.abs(c.y-g.y)!==1||
    g.water||g.building||roads.has(key)||railways.has(key)||waterways().includes(g.x)||!urbanSiteLegal(t,plot,except)||
    (claims[key]!=null&&claims[key]!==t.id))return false;
 return !Object.values(economy.civicProjects?.open||{}).some(j=>j.id!==except&&j.line?.mode===PAX211.mode&&j.line.builds?.some(p=>p.x===plot.x&&p.y===plot.y));
}
function passengerPlot211(t,k,avoid){
 const c=cells[k];for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
  const p={stop:k,type:PAX211.kind,x:c.x+dx,y:c.y+dy};
  if((!avoid||p.x!==avoid.x||p.y!==avoid.y)&&passengerPlotAllowed211(t,k,p))return p;
 }return null;
}
function passengerSurvey211(t,row){
 if(!t?.knowledge.includes('rail')||!row||row.people<2||row.days<2)return null;
 const path=passengerSurveyPath211(t,row.a,row.b);if(path.length<5)return null;
 const fit=v10TransitWant143(t,{stops:[row.a,row.b],mode:'train',rate:transitRate17('train')},row.records,{forward:path,back:path.slice().reverse()});
 if(fit.willing<2)return null;
 const records=row.records.filter(r=>day-r.day<21&&r.day<=day&&registry.get(r.person)?.alive);
 if(new Set(records.map(r=>r.person)).size<2||new Set(records.map(r=>r.day)).size<2)return null;
 return {path,fit,asOf:Math.max(...records.map(r=>r.day)),demand:[...new Set(records.map(r=>'commute:'+r.person+':'+r.day))]};
}
function passengerPlatformOffer211(t,rows){
 if(!t.knowledge.includes('rail'))return null;
 for(const row of rows.slice(0,6)){
  const missing=[row.a,row.b].filter(k=>!railStation210(t,k,true));if(!missing.length)continue;
  const survey=passengerSurvey211(t,row);if(!survey)continue;
  const builds=[];for(const k of missing){const plot=passengerPlot211(t,k,builds[0]);if(!plot)break;builds.push(plot);}
  if(builds.length!==missing.length)continue;
  const n=builds.length;if(ensureStock(t).wood<n*PAX211.wood||cashFree15(t)<n*PAX211.money)continue;
  return {kind:'transit10',wood:n*PAX211.wood,money:n*PAX211.money,labor:n*PAX211.labor,line:{a:row.a,b:row.b,mode:PAX211.mode,builds,people:survey.fit.willing,asOf:survey.asOf,journeys:survey.demand},
    why:'近21日多日实名通勤；有 '+survey.fit.willing+' 名在职乘客按预计票价与步行接驳可节时。申请公建 '+n+' 座客站；未铺轨、未开行。'};
 }return null;
}
function passengerPlatformValid211(t,j){
 const l=j.line,p=l?.builds;if(!t.knowledge.includes('rail')||!Array.isArray(p)||p.length<1||p.length>2||!Number.isInteger(l.asOf)||l.asOf>day||day-l.asOf>120||
   !Array.isArray(l.journeys)||l.journeys.length<2||new Set(p.map(x=>x.stop)).size!==p.length||new Set(p.map(x=>x.x+','+x.y)).size!==p.length||
   j.money!==p.length*PAX211.money||j.wood!==p.length*PAX211.wood||j.labor!==p.length*PAX211.labor||!passengerSurveyPath211(t,l.a,l.b).length)return false;
 if(!p.every(w=>[l.a,l.b].includes(w.stop)))return false;
 if(j.phase!=='work'&&!commuters28(t).some(r=>r.a===l.a&&r.b===l.b&&passengerSurvey211(t,r)))return false;
 return [l.a,l.b].every(k=>{const w=p.find(x=>x.stop===k);return w?!railStation210(t,k,true)&&passengerPlotAllowed211(t,k,w,j.id):!!railStation210(t,k,true);});
}
function passengerPlatformFinish211(t,j){
 const l=j.line,missing=l.builds;
 // All validated, separate 1x1 plots also pass makeBuilding's stricter waterway constraint.
 for(const p of missing){const b=makeBuilding(PAX211.kind,p.x,p.y,false);if(!b)throw Error('Passenger station plot changed during close');
  b.passengerPlatform211={project:j.id,stop:p.stop};
  (t.passengerStations211??={})[p.stop]={site:b.id,stop:p.stop,town:t.id,project:j.id,completed:day,wood:PAX211.wood,labor:PAX211.labor};
 }
 cityRevision++;routesDirty=true;networkChanged();
 worldTrace('交通',{subject:t.name,action:'实名客运站台验收',reason:'有用地、实料、在场工日；仅建站，不产生轨道、客流或收入。',delta:{stations:missing.length,wood:j.wood,labor:j.used},links:{town:t.id,proposal:j.id}});return true;
}
function passengerRailOffers211(t){
 if(!t?.knowledge.includes('rail')||!t.passengerStations211||Object.keys(t.passengerStations211).length<2)return [];
 const out=[];for(const r of commuters28(t).slice(0,6)){
  const terminals=[railStation210(t,r.a,true),railStation210(t,r.b,true)];
  if(!terminals[0]||!terminals[1]||terminals[0]===terminals[1])continue;
  const s=passengerSurvey211(t,r);if(!s)continue;const tiles=s.path.filter(k=>!railways.has(k));if(!tiles.length)continue;
  out.push({passenger211:true,path:s.path,tiles,from:r.a,to:r.b,terminals,asOf:s.asOf,receipts:s.demand,volume:s.fit.willing});
 }return out;
}
function passengerRailEnds211(t,o,opening){
 const a=o.path[0],b=o.path.at(-1),ends=[railStation210(t,a,true),railStation210(t,b,true)];
 if(!ends[0]||!ends[1]||ends[0]===ends[1]||o.from!==a||o.to!==b)return null;
 if(opening&&!passengerRailOffers211(t).some(r=>r.path.join(',')===o.path.join(',')&&r.receipts.join('|')===o.receipts.join('|')))return null;
 return ends;
}
