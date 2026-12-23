'use strict';
// Bus/coach routes are physical vehicles. A line cannot leave its occupied
// road tile until a living driver arrives and receives its actual duty wage.
function v10TransitBook(){
 return economy.transit10??={lines:{},demand:{},next:0,boarded:0,completed:0,failed:0,wages:0,fares:0,duties:0,wood:0};
}
function v10TransitPath(a,b,mode){return v10MotorPath(a,b,mode==='train'?'rail':'passenger');}
function v10TransitMode(t){return t.knowledge.includes('machinery')?'bus':t.knowledge.includes('craft')?'coach':null;}
function v10TransitEndpoint(p,f){
 const h=buildings.find(b=>b.id===p.home)||p;
 const a=streetStop(h),b=streetStop(f);
 if(a==null||b==null||a===b||dist(cells[a],cells[b])<4||dist(cells[a],cells[b])>26)return null;
 return {a,b,home:h.id||null};
}
function v10TransitObserve(){
 const book=v10TransitBook();
 for(const [key,entry] of Object.entries(book.demand)){
  entry.records=entry.records.filter(r=>day-r.day<21);
  if(!entry.records.length)delete book.demand[key];
 }
 for(const p of people){
  const c=p.commute,f=business(p.finance?.job),t=tribeOf(p);
  if(!c||c.day!==day||!f||!t||!v10TransitMode(t)||(!['walking','blocked','arrived','working'].includes(c.status)))continue;
  const pair=v10TransitEndpoint(p,f);if(!pair)continue;
  const key=t.id+':'+Math.min(pair.a,pair.b)+'~'+Math.max(pair.a,pair.b);
  const entry=book.demand[key]??={town:t.id,a:pair.a,b:pair.b,records:[]};
  entry.records.push({day,person:p.id,status:c.status});
 }
}
// A feasible commuter is a living worker with a current destination, walkable
// stops, cash for this actual fare and a faster connection than the walking graph.
function v10TransitWant143(t,l,records,survey211=null){
 if(!Array.isArray(l.stops)||l.stops.length!==2||!Number.isFinite(l.rate)||l.rate<=0)return {covered:0,willing:0};
 const [u,v]=l.stops, a=cells[u], b=cells[v];
 if(!a||!b)return {covered:0,willing:0};
 const fwd=survey211?.forward||v10TransitPath(u,v,l.mode),back=survey211?.back||v10TransitPath(v,u,l.mode);
 if(fwd.length<2||back.length<2)return {covered:0,willing:0};
 const ids=[...new Set(records.filter(r=>day-r.day<21).map(r=>r.person))].slice(0,48);
 let covered=0,willing=0,unaffordable=0,notFaster=0,needsFood=0;
 for(const id of ids){
  const p=registry.get(id), f=business(p?.finance?.job),home=lineageDwelling(p?.home);
  if(!p?.alive||!f||!home||p.tribeId!==t.id||f.tribe!==t.id||
     !cells[transportTile(home)]||!cells[transportTile(f)])continue;
  const hs=transportTile(home),fs=transportTile(f);
  const from=transportLocalWalk(hs,6,false),to=transportLocalWalk(fs,6,false);
  const directions=[[u,v,fwd],[v,u,back]].filter(([i,j])=>from.has(i)&&to.has(j));
  if(!directions.length)continue;
  covered++;
  if(p.hunger||p.food<2){needsFood++;continue;}
  if(p.money+1e-8<v10Fare142(l)){unaffordable++;continue;}
  const walk=travelPath(hs,fs,0),walkDays=hs===fs?0:walk.length?(walk.length-1)/3:Infinity;
  const fare=v10Fare142(l)/Math.max(1,f.wage||1);
  if(directions.some(([i,j,path])=>(from.get(i).depth+to.get(j).depth)/3+(path.length-1)/l.rate+.5+fare<walkDays))willing++;
  else notFaster++;
 }
 return {covered,willing,unaffordable,notFaster,needsFood};
}
function v10TransitLineReview143(l,t,book){
 const s=ensureStock(t),previous=l.review143;
 const due=!previous||day-previous.day>=6;
 if(due){
  const records=Object.values(book.demand||{}).filter(r=>r.town===t.id).flatMap(r=>r.records||[]);
  const fit=v10TransitWant143(t,l,records);
  const point=cells[l.at],budget=s.money>=v10Wage142(l)&&(l.maintenance<5||s.wood>=1);
  const drivers=point&&people.filter(p=>v10DriverFit142(p,t)&&!v10OtherDriverLine143(p,l)&&dist(p,point)<=8&&transportLocalReachable(p,point,9)).length||0;
  l.review143={day,...fit,drivers,budget};
 }
 const r=l.review143,onboard=l.passengers.length;
 const waiting=Object.keys(l.waiting142||{}).length;
 const lastMove=l.lastMove143??l.lastDuty141??l.depart??day;
 const lastBoard=l.lastBoard143??l.depart??day;
 if(!l.dormant143&&!onboard&&!waiting&&day-lastMove>=30&&(!r.willing||!r.drivers||!r.budget)){
  l.dormant143=true;trafficReleaseTrip(l);
 }else if(!l.dormant143&&!onboard&&!waiting&&!r.willing&&day-lastBoard>=45){
  l.dormant143=true;trafficReleaseTrip(l);
 }else if(l.dormant143&&r.willing>0&&r.drivers>0&&r.budget&&l.path.length>=2){
  delete l.dormant143;
 }
 // Preserve last successful duty for history; a dormant line releases the active assignment.
 if(l.dormant143&&l.primary143){
  l.priorPrimary143={...l.primary143};delete l.primary143;
 }
 return r;
}

// Vehicle movement budget in road tiles, shared by survey, planning and dispatch.
function transitRate17(mode){return mode==='train'?16:mode==='bus'?12:8;}
function v10TransitOffer(t){
 const mode=v10TransitMode(t),book=economy.transit10;
 if(!mode||day<16||!book)return null;
 const lines=Object.values(book.lines).filter(l=>l.town===t.id&&l.active!==false);
 const inService=lines.filter(l=>!l.dormant143);
 const rows=commuters28(t);
 const platforms=passengerPlatformOffer211(t,rows);if(platforms)return platforms;
 const limit=Math.max(1,Math.ceil(livingMembers(t).length/20));
 for(const row of rows.slice(0,8)){
  const rail=t.knowledge.includes('rail')&&railStation210(t,row.a,true)&&railStation210(t,row.b,true)&&v10TransitPath(row.a,row.b,'train').length>=5&&v10TransitPath(row.b,row.a,'train').length>=5;
  const selectedMode=rail?'train':mode;
  const same=lines.filter(l=>l.stops.includes(row.a)&&l.stops.includes(row.b));
  if(same.some(l=>l.mode===selectedMode||l.mode==='train')||(!rail&&same.some(l=>l.mode!=='coach'))||inService.length>=limit&&!same.length)continue;
  const forward=v10TransitPath(row.a,row.b,selectedMode),back=v10TransitPath(row.b,row.a,selectedMode);
  if(forward.length<5||back.length<5||forward.length>32||back.length>32)continue;
  const qualified=v10TransitWant143(t,{stops:[row.a,row.b],mode:selectedMode,rate:transitRate17(selectedMode)},row.records||[]);
  if(qualified.willing<2)continue;
  const wood=rail?12:mode==='bus'?8:5,money=rail?20:mode==='bus'?14:8,labor=rail?8:mode==='bus'?6:4;
  return {kind:'transit10',wood,money,labor,line:{a:row.a,b:row.b,mode:selectedMode,people:row.people},why:'近期真实通勤记录中 '+qualified.willing+' 人能从这条线路节省时间并负担票价；拟开办往返客运（不是已登车人数）'};
 }
 return null;
}
function v10TransitProjectValid(t,j){
 if(j.line?.mode===PAX211.mode)return passengerPlatformValid211(t,j);
 const l=j.line;if(!l||!v10TransitMode(t)||!roads.has(l.a)||!roads.has(l.b)||l.a===l.b)return false;
 if(!['bus','coach','train'].includes(l.mode)||l.mode==='bus'&&!t.knowledge.includes('machinery')||l.mode==='train'&&(!t.knowledge.includes('rail')||!railStation210(t,l.a,true)||!railStation210(t,l.b,true)))return false;
 const forward=v10TransitPath(l.a,l.b,l.mode),back=v10TransitPath(l.b,l.a,l.mode);
 if(forward.length<5||back.length<5||forward.length>32||back.length>32)return false;
 const bus=l.mode==='bus',rail=l.mode==='train';
 if(j.wood!==(rail?12:bus?8:5)||j.money!==(rail?20:bus?14:8)||j.labor!==(rail?8:bus?6:4))return false;
 return !Object.values(v10TransitBook().lines).some(x=>x.active!==false&&x.town===t.id&&(x.mode===l.mode||x.mode==='train')&&x.stops.includes(l.a)&&x.stops.includes(l.b));
}
function v10TransitProjectWork(p,t,j){
 if(!v10TransitProjectValid(t,j))return false;
 const isPlatform=j.line.mode===PAX211.mode;
 if(isPlatform&&(!p.alive||p.tribeId!==t.id||p.age<30||p.health<44||p.hunger||p.transit10||lineageInTransit(p)))return false;
 const key=tileKey(p.x,p.y),stop=isPlatform?j.line.builds[Math.floor(j.used/PAX211.labor)]?.stop:j.used<Math.ceil(j.labor/2)?j.line.a:j.line.b;
 if(key===stop)return true;
 const options=[stop].map(k=>({k,path:travelPath(key,k,0)})).filter(o=>o.path.length).sort((a,b)=>a.path.length-b.path.length);
 if(options.length){const c=cells[options[0].k];moveToward(p,c.x,c.y,3,'walk');p.last='前往候车站和车辆工地';}
 return false;
}
function v10TransitProjectFinish(t,j){
 if(!v10TransitProjectValid(t,j)||j.used!==j.labor||j.escrow.wood<j.wood||Math.abs(j.escrow.money)>1e-7||totalOf(Object.values(j.workers),n=>n)!==j.labor)return false;
 if(j.line?.mode===PAX211.mode)return passengerPlatformFinish211(t,j);
 const book=v10TransitBook(),l=j.line,id='pt'+(++book.next),path=v10TransitPath(l.a,l.b,l.mode);
 book.lines[id]={id,town:t.id,stops:[l.a,l.b],mode:l.mode,rate:transitRate17(l.mode),capacity:l.mode==='train'?16:l.mode==='bus'?8:4,
  v10Transit:true,active:true,path,index:0,at:l.a,target:l.b,from:t.name+' '+id+'线',to:'东西往返',passengers:[],driver:null,
  dutyDay:-1,depart:day,status:'候车',trips:0,boarded:0,completed:0,wages:0,fares:0,wood:0,maintenance:0};
 for(const old of Object.values(book.lines))if(old.id!==id&&old.active!==false&&old.town===t.id&&old.mode==='coach'&&l.mode==='bus'&&old.stops.includes(l.a)&&old.stops.includes(l.b)&&!old.passengers.length){old.active=false;old.status='新公交投运，旧车退役';trafficReleaseTrip(old);}
 worldTrace('交通',{subject:t.name,action:'客运线路验收',reason:'站点可达、材料消耗与工日已完成；需要真实驾驶员才能运行',delta:{wood:j.wood,money:j.money},links:{town:t.id,line:id,proposal:j.id}});
 return true;
}
function v10RiderLine(p){return p.transit10?.line&&economy.transit10?.lines[p.transit10.line]||null;}
function v10DropPassenger(line,p,complete){
 line.passengers=line.passengers.filter(id=>id!==p.id);
 const c=cells[line.at];if(c){p.x=c.x;p.y=c.y;}
 const trip=p.transit10;delete p.transit10;
 p.lastTransit10={day,line:line.id,outcome:complete?'抵达车站':'中途下车'};
 if(complete){metric16(tribes.find(t=>t.id===line.town),'rides17');line.completed++;v10TransitBook().completed++;}
 else{v10TransitBook().failed++;p.transitRetry=day+5;}
}
function v10TransitBegin(){
 const book=economy.transit10;if(!book)return;
 for(const p of people)if(p.transit10&&(!book.lines[p.transit10.line]||book.lines[p.transit10.line].active===false)){delete p.transit10;}
 for(const line of Object.values(book.lines)){if(line.active===false)continue;
  line.passengers=line.passengers.filter(id=>registry.get(id)?.alive&&registry.get(id)?.transit10?.line===line.id);
  const t=tribes.find(t=>t.id===line.town);
  if(!t||!livingMembers(t).length||!cells[line.at]||!roads.has(line.at)){
   for(const p of line.passengers.map(id=>registry.get(id)).filter(Boolean)){
    if(cells[line.at]&&!cells[line.at].water)v10DropPassenger(line,p,false);
    else{delete p.transit10;placeOnLand(p);}
   }
   line.passengers=[];line.active=false;line.status='线路停运';trafficReleaseTrip(line);continue;
  }
  if(line.mode==='train'&&(!railStation210(t,line.stops[0],true)||!railStation210(t,line.stops[1],true))){
   for(const rider of line.passengers.map(id=>registry.get(id)).filter(Boolean))v10DropPassenger(line,rider,false);
   line.dormant143=true;line.driver=null;line.dutyDay=-1;line.crew17=null;line.standby17=null;line.call17=false;line.waiting142={};
   line.status='实名客站失效，暂停列车并等待修复';trafficReleaseTrip(line);continue;
  }
  if(!line.dormant143&&v10Primary143(line)&&line.review143?.willing&&line.review143.budget&&line.review143.drivers){
   const a=line.primary143;
   if(a.check!==day){a.missed=a.lastDuty===day-1?0:Math.min(3,(a.missed||0)+1);a.check=day;}
  }
  line.requests17=Object.values(line.waiting142||{}).filter(q=>q.day===day-1);
  line.call17=line.approach17>=day-2||line.requests17.length>0;
  line.rate=transitRate17(line.mode);line.driver=null;line.dutyDay=-1;line.waiting142={};
  for(const p of line.passengers.map(id=>registry.get(id))){
   if(p.food<1.5||p.hunger||lineageInTransit(p)||p.urbanMove||day-(p.transit10.lastMoved||p.transit10.boardDay)>3||campaignAssignment(p))v10DropPassenger(line,p,false);
  }
  if(line.at===line.target){
   for(const p of line.passengers.map(id=>registry.get(id)))v10DropPassenger(line,p,true);
   line.target=line.stops.find(k=>k!==line.at);
   line.path=v10TransitPath(line.at,line.target,line.mode);line.index=0;
  }
  if(line.path[line.index]!==line.at||line.path.at(-1)!==line.target||line.path.slice(line.index).some((k,i,a)=>i&&(!streetEdges[a[i-1]]?.includes(k)||!v10Allowed(a[i-1],k,line.mode==='train'?'rail':'passenger')||line.mode==='train'&&(!railways.has(k)||!railways.has(a[i-1]))))){
   line.path=v10TransitPath(line.at,line.target,line.mode);line.index=0;trafficReleaseTrip(line);
  }
  line.prevAt=line.at;line.actualPath=[line.at];
  const plan=v10TransitLineReview143(line,t,book);
  delete line.crew17;
  if(!line.dormant143&&line.path.length>=2&&(line.passengers.length||line.call17||plan.willing&&plan.budget&&day%3===0)){
   const site=cells[line.at];
   const eligible=livingMembers(t).filter(p=>dist(p,site)<=10&&v10CanCrew143(p,line,t)&&
    !Object.values(book.lines).some(o=>o.crew17?.day===day&&o.crew17.id===p.id)&&transportLocalReachable(p,site,12));
   const crew=eligible.sort((a,b)=>dist(a,site)-dist(b,site)||a.id-b.id)[0];
   if(crew)line.crew17={id:crew.id,day};
  }
  line.status=line.path.length<2?'线路不通':line.dormant143?'低需求停班，等待复核':
   !plan.budget?'预算或维修木料不足':!plan.drivers?'无可到岗驾驶员':'待真实候车需求与值班驾驶员';
 }
}
// A roster appoints an existing resident only after a funded on-site duty.
// A driver may use other activities on days the assigned service does not run,
// but cannot be booked to two lines or work two vehicle duties on one day.
function v10Primary143(l){
 const p=registry.get(l.primary143?.person);
 return p?.alive&&p.tribeId===l.town&&day<=l.primary143.until?p:null;
}
function v10OtherDriverLine143(p,l){
 return Object.values(economy.transit10?.lines||{}).some(other=>other!==l&&other.active!==false&&
  !other.dormant143&&v10Primary143(other)===p);
}
function v10CanCrew143(p,l,t){
 const job=typeof careerCommitment143==='function'?careerCommitment143(p):null;
 const employer=job==='firm'&&business(p.finance.job);
 // A worker may choose a paid relief shift instead of a firm shift, never both.
 const relief=employer&&(l.call17||l.passengers.length||Object.keys(l.waiting142||{}).length)&&
  (l.passengers.length||!commuteOnSite(p,employer)||!shiftAvailable17(p,employer)||employer.wage<=v10Wage142(l));
 if(job&&job!=='transit'&&!relief)return false;
 if(l.requests17?.some(q=>q.id===p.id)||l.waiting142?.[p.id])return false;
 if(!v10DriverFit142(p,t)||p.transitDutyDay143===day||v10OtherDriverLine143(p,l))return false;
 const primary=v10Primary143(l);
 if(!primary||primary===p||tileKey(p.x,p.y)===l.at&&
    (l.passengers.length||tileKey(primary.x,primary.y)!==l.at))return true;
 const site=cells[l.at];
 if((l.primary143.missed||0)>=2||!v10DriverFit142(primary,t)||primary.transitDutyDay143===day||
    v10OtherDriverLine143(primary,l)||!site||dist(primary,site)>8||!transportLocalReachable(primary,site,9))return true;
 return false;
}
function v10TransitDuty(p,line,t){
 const c=cells[line.at];if(!c||line.active===false||line.dormant143||line.driver!=null||line.standby17?.day===day&&line.standby17.id!==p.id||!v10CanCrew143(p,line,t))return;
 if(tileKey(p.x,p.y)!==line.at){moveToward(p,c.x,c.y,3,'walk');p.last='前往客运车辆接班';if(tileKey(p.x,p.y)!==line.at)return;}
 if(line.stops.includes(line.at)&&!line.passengers.length&&!Object.keys(line.waiting142||{}).length){
  // The driver is on site, but payment and vehicle wear await a real dispatch request.
  line.standby17={id:p.id,day};p.last='客运站待命';return;
 }
 const s=ensureStock(t),wage=v10Wage142(line);
 const materials=line.maintenance>=5;
 if(line.path.length<2||s.money<wage||materials&&s.wood<1){line.status='预算或材料不足';return;}
 // Pay only the physically present driver, exactly once per operating day.
 const pay=moveCash(s,p,wage);recordCash(p,pay,'客运值班');fiscalNote161(t,'客运班薪',-pay);finance(p).paid+=pay;finance(p).earned+=pay;
 line.wages+=pay;v10TransitBook().wages+=pay;
 if(materials){s.wood--;line.wood++;v10TransitBook().wood++;line.maintenance=0;}
 line.maintenance++;line.driver=p.id;line.assignedDriver141=p.id;line.lastDuty141=day;line.dutyDay=day;
 p.transitDutyDay143=day;
 const primary=v10Primary143(line);
 if(!primary&&!p.finance?.job)line.primary143={person:p.id,since:day,until:day+59,missed:0,lastDuty:day};
 else if(primary===p){line.primary143.missed=0;line.primary143.lastDuty=day;}
 else line.relief143={person:p.id,day,for:primary?.id??null};
 line.status='驾驶员已签到，等候发车';p.last=(primary&&primary!==p?'真实替班 · ':'客运签到 · ')+line.id;
}
function v10TransitChoices(p,choices){
 civilFreightChoices(p,choices);personalVehicleChoices28(p,choices);
 const book=economy.transit10;if(!book)return;
 const on=v10RiderLine(p);
 if(on){
  choices.push({name:'乘坐公共交通',score:120,reason:'已经乘车，身体位于同一真实车辆，等待抵达',perform:()=>{p.last='乘坐 '+on.id+' 线';}});
  return;
 }
 const old=book.lines[p.transitWait142?.line],q=old?.requests17?.find(r=>r.id===p.id);
 if(q&&old.active!==false&&!old.dormant143&&tileKey(p.x,p.y)===q.stop&&p.transitRetry!==day&&
    !p.hunger&&p.food>=2&&p.money>=v10Fare142(old)&&!p.urbanMove&&!lineageInTransit(p)&&!campaignAssignment(p)){
  const f=business(q.firm);
  if(f&&p.finance?.job===q.firm&&(q.home17!=null?p.home===q.home17:shiftAvailable17(p,f))&&
     p.transitWait<Math.min(7,Math.ceil(old.path.length/old.rate)+2)){
   choices.push({name:'续候客运',score:32,reason:'昨天已到站，等待预约班次',perform:()=>{
    p.transitWait++;p.transitWait142.day=day;
    old.waiting142[p.id]={...q,day};p.last='继续候车 · '+old.id;
   }});
   return;
  }
 }
 const t=tribeOf(p);if(!t||!v10DriverFit142(p,t))return;
 const line=Object.values(book.lines).filter(l=>{
  const waiting=Object.keys(l.waiting142||{}).length;
  if(l.town!==t.id||l.active===false||l.dormant143||l.path.length<2||l.driver!=null||l.standby17?.day===day||
    l.stops.includes(l.at)&&!l.passengers.length&&!waiting&&!l.call17&&l.approach17!==day&&l.crew17?.id!==p.id||ensureStock(t).money<v10Wage142(l)||
    l.maintenance>=5&&ensureStock(t).wood<1||dist(p,cells[l.at])>10)return false;
  if(!v10CanCrew143(p,l,t))return false;
  return tileKey(p.x,p.y)===l.at||transportLocalReachable(p,cells[l.at],12);
 }).sort((a,b)=>Number(b.passengers.length>0)-Number(a.passengers.length>0)||
  Number(b.crew17?.id===p.id)-Number(a.crew17?.id===p.id)||dist(p,cells[a.at])-dist(p,cells[b.at])||
  Object.keys(b.waiting142||{}).length-Object.keys(a.waiting142||{}).length||a.id.localeCompare(b.id))[0];
 if(line)choices.push({name:'客运驾驶',score:(line.passengers.length&&tileKey(p.x,p.y)===line.at?90:line.crew17?.id===p.id?(line.passengers.length||line.call17?42:22):10.4)+(v10Primary143(line)===p?3:p.v10Driver===line.id?.65:0)+Math.min(2,(line.passengers?.length||0)*.5)-Math.min(2,dist(p,cells[line.at])*.15),
  reason:'提供有工资、有车辆、有实际路线的客运班次',perform:()=>{v10TransitDuty(p,line,t);if(line.driver===p.id)p.v10Driver=line.id;}});
}
function v10Fare142(l){return l.mode==='train'?.45:l.mode==='bus'?.35:.2;}
function v10Wage142(l){return l.mode==='train'?1.8:l.mode==='bus'?1.25:1;}
function v10DriverFit142(p,t){
 return !!(p?.alive&&p.tribeId===t.id&&p.age>=30&&p.health>=50&&p.energy>=.3&&p.food>=2.5&&!p.hunger&&
  !p.transit10&&!p.urbanMove&&!lineageInTransit(p)&&!campaignAssignment(p)&&!(p.strikeUntil>=day)&&
  !p.finance?.owner&&(!p.finance?.job||p.role===1||p.role===0||p.energy>=.55));
}
function v10PhysicalDriver142(l){
 const d=registry.get(l.driver);
 return l.dutyDay===day&&d?.alive&&tileKey(d.x,d.y)===l.at;
}
function v10TransitEstimate142(p,f){
 if(!p.alive||p.hunger||p.food<2||p.transitRetry>=day||p.lastTransit10?.day===day||dist(p,f)<=4)return null;
 const t=tribeOf(p);if(!t)return null;
 const foreign=f.tribe!=null&&f.tribe!==t.id;
 if(foreign&&!crossBorderEmployer142(p,f))return null;
 const lines=Object.values(economy.transit10?.lines||{}).filter(l=>(l.town===t.id||foreign&&l.town===f.tribe)&&l.active!==false&&l.path.length>=2&&
   !l.dormant143&&l.stops.length===2&&Number.isFinite(l.rate)&&l.rate>0&&p.money+1e-8>=v10Fare142(l));
 if(!lines.length)return null;
 const start=transportTile(p),end=transportTile(f);
 if(start==null||end==null)return null;
 const candidates=[];
 function consider(l,stop,target,final=target,transfer=false){
  if(!cells[stop]||!cells[target]||!cells[final]||dist(p,cells[stop])>6||dist(f,cells[final])>6)return;
  const a=transportLocalWalk(start,7,false,cells[stop].building).get(stop);
  const b=transportLocalWalk(end,7,false,cells[final].building).get(final);
  if(!a||!b||a.depth+b.depth>9)return;
  if(foreign&&(!crossBorderWalkPath142(p,cells[stop])||
     !crossBorderWalkPath142({...p,x:cells[final].x,y:cells[final].y},f)))return;
  const recent=day-(l.lastDuty141??l.depart??-100)<=7;
  // An idle, stale line may be tried at its actual stop; don't send workers on a pointless detour.
  if(!recent&&!l.review143?.willing&&!(l.at===stop&&l.target===target&&start===stop))return;
  const here=l.at===stop&&l.target===target;
  const ready=v10PhysicalDriver142(l);
  if(here&&l.passengers.length>=l.capacity)return;
  const path=v10TransitPath(stop,target,l.mode);
  if(path.length<2||foreign&&!crossBorderRoute142(p,path))return;
  const remaining=Math.max(0,l.path.length-1-(l.index||0));
  const wait=here?(ready?0:.3):Math.max(.5,remaining/l.rate+(l.target===stop?0:path.length/l.rate));
  const held=p.transitWait142?.line===l.id&&p.transitWait142.stop===stop?p.transitWait||0:0;
  const cost=a.depth/3+(path.length-1)/l.rate+b.depth/3+wait+Math.min(2,held*.35)+(transfer?1:0)+v10Fare142(l)/Math.max(1,f.wage||1);
  candidates.push({l,stop,target,final,cost,transfer});
 }
 for(const l of lines){
  consider(l,l.stops[0],l.stops[1]);
  consider(l,l.stops[1],l.stops[0]);
 }
 const stop=streetStop(f),transfer=foreign||stop==null?null:transfer14(lines,p,stop);
 if(transfer)consider(transfer.l,transfer.stop,transfer.hub,stop,true);
 if(!candidates.length)return null;
 const walk=foreign?crossBorderWalkPath142(p,f):travelPath(start,end,0),walkCost=start===end?0:walk?.length?(walk.length-1)/3:Infinity;
 return {...candidates.sort((a,b)=>a.cost-b.cost||a.l.id.localeCompare(b.l.id)||a.stop-b.stop)[0],walkCost};
}
function v10TryCommute(p,f,route=null){
 const r=route||v10TransitEstimate142(p,f);
 if(!r||r.l.dormant143||r.cost>=r.walkCost)return false;
 const {l,stop,target,final}=r,at=tileKey(p.x,p.y);
 if(at!==stop){
  const x=p.x,y=p.y;
  if(f.tribe!=null&&f.tribe!==p.tribeId)crossBorderWalk142(p,cells[stop]);
  else moveToward(p,cells[stop].x,cells[stop].y,3,'walk');
  if(p.x===x&&p.y===y)return false;
  if(tileKey(p.x,p.y)!==stop){l.approach17=day;p.last='步行至 '+l.id+' 候车站';return true;}
 }
 const old=p.transitWait142;
 if(old?.line!==l.id||old.stop!==stop||old.target!==target||day-old.day>1)p.transitWait=0;
 if(old?.day!==day)p.transitWait=(p.transitWait||0)+1;
 const first=day-p.transitWait+1;
 if(p.transitWait>Math.min(7,Math.ceil(l.path.length/l.rate)+2)){
  p.transitRetry=day+3;p.transitWait=0;delete p.transitWait142;return false;
 }
 p.transitWait142={line:l.id,stop,target,day};
 const wait=l.waiting142??={};wait[p.id]={id:p.id,stop,target,final,firm:f.id,home17:f.home17,day,first};
 p.last='车站候车 · '+l.id+' 线，开动后才扣票款';return true;
}
function v10Board142(l,depart,driver){
 const t=tribes.find(t=>t.id===l.town);if(!t||!l.stops.includes(depart))return;
 const fare=v10Fare142(l);
 const waiting=Object.values(l.waiting142||{}).filter(q=>q.day===day&&q.stop===depart&&q.target===l.target)
  .sort((a,b)=>a.first-b.first||a.id-b.id);
 for(const q of waiting){
  if(l.passengers.length>=l.capacity)break;
  const p=registry.get(q.id),f=business(q.firm);
  if(!p?.alive||p===driver||!f||p.finance?.job!==q.firm||(q.home17!=null?p.home!==q.home17||!lineageDwelling(p.home):!shiftAvailable17(p,f))||
    p.tribeId!==t.id&&f.tribe!==t.id||p.hunger||p.food<2||
    p.money+1e-8<fare||p.transit10||p.urbanMove||lineageInTransit(p)||campaignAssignment(p)||tileKey(p.x,p.y)!==depart)continue;
  if(f.tribe!=null&&f.tribe!==p.tribeId&&(!crossBorderEmployer142(p,f)||!crossBorderRoute142(p,l.path)))continue;
  moveCash(p,ensureStock(t),fare);recordCash(p,-fare,'公共客运票价');fiscalNote161(t,'公共客运票款',fare);l.fares+=fare;v10TransitBook().fares+=fare;
  p.transit10={line:l.id,boardDay:day,lastMoved:day,destination:l.target,final14:q.final,foreignFirm142:f.tribe!=null&&f.tribe!==p.tribeId?f.id:null};
  l.passengers.push(p.id);l.boarded++;l.lastBoard143=day;v10TransitBook().boarded++;p.transitWait=0;delete p.transitWait142;
  p.last='实际发车登乘 · '+l.id+' 线';
 }
}
function v10TransitClose(){
 const book=economy.transit10;if(!book)return;
 for(const l of Object.values(book.lines)){
  if(l.active===false||l.dormant143||l.lastMove143===day)continue;
  if(l.dutyDay!==day&&l.standby17?.day===day&&Object.keys(l.waiting142||{}).length){
   const p=registry.get(l.standby17.id),t=tribes.find(x=>x.id===l.town);
   if(t&&p?.alive&&tileKey(p.x,p.y)===l.at)v10TransitDuty(p,l,t);
  }
  if(l.dutyDay!==day)continue;
  const driver=registry.get(l.driver);if(!driver?.alive||tileKey(driver.x,driver.y)!==l.at)continue;
  for(const p of l.passengers.map(id=>registry.get(id))){
   const contract=p?.transit10?.foreignFirm142;if(!contract)continue;
   if(p.finance?.job!==contract||!crossBorderEmployer142(p,business(contract))||!crossBorderRoute142(p,l.path.slice(l.index)))v10DropPassenger(l,p,false);
  }
  if(!l.passengers.length&&l.stops.includes(l.at)&&!Object.keys(l.waiting142||{}).length){
   l.status='站内待客';continue;
  }
  const route=[l.at];let count=0,budget=trainBudget16(l);
  while(budget>0&&l.index<l.path.length-1){
   const a=l.path[l.index],b=l.path[l.index+1];
   if(!streetEdges[a]?.includes(b)||!v10Allowed(a,b,l.mode==='train'?'rail':'passenger')||l.mode==='train'&&(!railways.has(a)||!railways.has(b))){
    const alternate=v10TransitPath(l.at,l.target,l.mode);trafficReleaseTrip(l);
    if(alternate.length<2){l.status='道路中断';break;}
    l.path=alternate;l.index=0;continue;
   }
   const cost=v10TravelCost(a,b,l.mode==='train'?'rail':'passenger');if(cost>budget+1e-8)break;
   if(!trafficTryEdge(l,a,b,'street','freight')){l.status=l.v10WaitReason||'车道排队';break;}
   l.index++;l.at=b;route.push(b);count++;budget-=cost;
  }
  if(count)v10Board142(l,route[0],driver);
  l.actualPath=route;
  const riders=l.passengers.map(id=>registry.get(id)).filter(p=>p?.alive&&p.transit10?.line===l.id);
  for(const p of [driver,...riders]){
   const c=cells[l.at];p.x=c.x;p.y=c.y;
   p.turnRoute??=[];for(const k of route.slice(1))p.turnRoute.push([cells[k].x,cells[k].y]);
   if(p.transit10&&count)p.transit10.lastMoved=day;
   if(count)queueMotion(p,route[0]%W,Math.floor(route[0]/W));
  }
  if(count){l.trips++;l.lastMove143=day;book.duties++;if(l.at===l.target)l.status='到达终点';else if(!l.congested)l.status='行驶中';}
  if(l.at===l.target){for(const p of riders)v10DropPassenger(l,p,true);trafficReleaseTrip(l);}
 }
}
function v10TransitPose(job,phase,offset=0){
 const path=job.actualPath?.length?job.actualPath:[job.at];
 let step=Math.max(0,path.length-1)*Math.max(0,Math.min(1,phase));
 if(job.mode==='train'&&offset>0){step-=offset*.7;if(step<0)return {visible:false};}
 const c=cells[job.at];if(path.length<2)return {x:c?.x||0,y:c?.y||0,angle:0,height:0,step:0,reverse:false,visible:!!c};
 return {...routePoint(path,step),height:0,step,reverse:false,visible:true};
}
function v10TransitSummary(t=null){
 const book=economy.transit10,lines=Object.values(book?.lines||{}).filter(l=>l.active!==false&&(!t||l.town===t.id));
 const running=lines.filter(l=>!l.dormant143);
 return {lines:lines.length,serving:running.length,suspended:lines.length-running.length,seats:totalOf(running,l=>l.capacity),aboard:totalOf(lines,l=>l.passengers.length),
  operatingLegs:totalOf(lines,l=>l.trips||0),lastOperated:Math.max(0,...lines.map(l=>l.lastMove143||0)),lastDriverDuty:Math.max(0,...lines.map(l=>l.lastDuty141||0)),
  coveredCandidates:totalOf(lines,l=>l.review143?.covered||0),feasibleCandidates:totalOf(lines,l=>l.review143?.willing||0),
  unaffordableCandidates:totalOf(lines,l=>l.review143?.unaffordable||0),slowerThanWalking:totalOf(lines,l=>l.review143?.notFaster||0),
  appointedDrivers:lines.filter(l=>v10Primary143(l)).length,actualReliefs:lines.filter(l=>l.relief143?.day===day).length,
  driverBlocked:lines.filter(l=>l.review143&&!l.review143.drivers).length,budgetBlocked:lines.filter(l=>l.review143&&!l.review143.budget).length,
  completed:totalOf(lines,l=>l.completed),boarded:totalOf(lines,l=>l.boarded),wages:totalOf(lines,l=>l.wages),fares:totalOf(lines,l=>l.fares)};
}
function v10TryCarCommute(p,f,parkingSpot=null,home28=false){
 const t=tribeOf(p);
 if(!t?.knowledge.includes('machinery')||!p.car28||(p.car28.wear||0)>=180||p.money<.18||p.carTripDay===day||!roads.size||(!home28&&p.finance?.job!==f.id))return false;
 const at=tileKey(p.x,p.y),end=parkingSpot??streetStop(f);
 if(end==null||!transportLocalReachable(f,cells[end],6))return false;
 if(at===end){delete p.carPlan;trafficReleaseResident(p);return false;}
 let plan=p.carPlan;
 if(!plan||!!plan.home28!==home28||plan.firm!==f.id||plan.end!==end||plan.path[plan.index]!==at){
  const start=p.car28.at;
  if(!roads.has(start)||!transportLocalReachable(p,cells[start],18))return false;
  const path=v10MotorPath(start,end,'passenger');
  if(path.length<2)return false;
  if(at!==start){moveToward(p,cells[start].x,cells[start].y,3,'walk');p.last='步行至停车点';return true;}
  plan=p.carPlan={home28,firm:f.id,end,path,index:0};
 }
 if(plan.path.slice(plan.index).some((k,i,a)=>i&&(!streetEdges[a[i-1]]?.includes(k)||!v10Allowed(a[i-1],k,'passenger')))){
  trafficReleaseResident(p);plan.path=v10MotorPath(at,end,'passenger');plan.index=0;if(plan.path.length<2){delete p.carPlan;return false;}
 }
 const actual=[at];let steps=0,budget=t.knowledge.includes('engine14')?9:7;
 while(plan.index<plan.path.length-1&&budget>0){
  const a=plan.path[plan.index],b=plan.path[plan.index+1];
  const cost=v10TravelCost(a,b,'passenger');if(cost>budget+1e-8)break;
  if(!trafficTryResidentEdge(p,a,b,'passenger'))break;
  if(!steps){moveCash(p,ensureStock(t),.18);recordCash(p,-.18,'车辆通勤费用');p.lastFareDay=day;}
  plan.index++;p.x=cells[b].x;p.y=cells[b].y;actual.push(b);p.turnRoute?.push([p.x,p.y]);steps++;budget-=cost;
 }
 if(!steps)return true; // Waiting consumes no fare, mileage or trip receipt.
 const done=p.x===cells[end].x&&p.y===cells[end].y;
 p.car28.wear=(p.car28.wear||0)+steps;p.car28.lane=p.clock12?.n||0;p.car28.at=actual.at(-1);p.carTripDay=day;p.carPath=actual;
 recordPrivateCarMotion148(plan,steps,.18,done);
 if(done){delete p.carPlan;trafficReleaseResident(p);}
 return true;
}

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

