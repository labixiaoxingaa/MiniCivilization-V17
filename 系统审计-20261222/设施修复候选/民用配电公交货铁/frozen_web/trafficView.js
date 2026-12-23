'use strict';

// Read-only transport projection. UI filters never edit the graph, orders, or daily simulation.
const trafficUI={filter:'all',key:null,follow:false,paths:true,point:null,capacity:false,edge:null};
let trafficTopologyCache=null,trafficLastMarkup='';
const trafficKinds={public:'公库货运',parcel:'居民运单',people:'通勤与迁徙',service:'往返班次',arrival:'到达记录'};
const trafficInk={public:'#ffd271',parcel:'#82e4fa',people:'#f2aee3',service:'#aabcf1',arrival:'#b7f1b8'};
const trafficStates={
 walking:'步行前往',blocked:'受阻待通',arrived:'已抵达',working:'到岗做工',serving:'医馆值班',treated:'完成诊治',denied:'医馆不可用',stopped:'该班未开始',waiting:'原地等候',
 parked28:'停放',moving:'在途',capacityWait:'排队等通行位',scheduled:'定期往返',delivered:'已入账',pickup:'原投递点待取'
};
function trafficLength(path){return Math.max(0,(path?.length||0)-1);}
function trafficTile(i){return Number.isInteger(i)&&i>=0&&i<cells.length?cells[i]:null;}
function trafficSafePath(path){return Array.isArray(path)&&path.length&&path.every(i=>!!trafficTile(i))?path:[];}
function trafficMode(j){return modeNames[j?.mode]||'运输';}
function trafficLabel(r){
 if(r.kind==='public')return trafficMode(r.raw)+' · '+r.load;
 if(r.kind==='parcel')return '居民运单 · '+r.load;
 if(r.kind==='arrival')return '已入账 · '+r.load;
 if(r.kind==='service')return trafficMode(r.raw)+' · 班次';
 return r.who?.name||'居民';
}
function trafficParcelId(o){return 'h:'+String(o.id??[o.who,o.key,o.depart].join(':'));}
function trafficPublicRow(j){
 const path=trafficSafePath(j.path),steps=trafficLength(path);
 const pos=clamp(j.voyage?.leg||0,0,steps),left=Math.max(0,steps-pos),state=j.blocked?'blocked':j.congested?'capacityWait':'moving';
 return {key:'v:'+j.id,kind:'public',title:j.from+' → '+j.to,from:j.from,to:j.to,load:(cargoNames[j.resource]||j.resource)+' '+moneyText(j.amount)+' 份',
  path,leg:pos,status:state,raw:j,eta:!j.blocked&&!j.congested&&j.rate>0?day+Math.max(1,Math.ceil(left*(j.remote14&&j.mode==='air'?dist(cells[path[0]],cells[path[1]]):1)/j.rate)):null,
  reason: j.blocked ? (j.blockReason||'下一路段不可通行，未入库。') : j.congested?'道路仍连通，当前方向的通行位要轮候；货未入库。':'货物仍在途，得到实际收货才计入公库。'};
}
function trafficParcelRow(o){
 const journey=retailParcelJourney(o),path=trafficSafePath(journey.path),steps=trafficLength(path),pos=clamp(journey.leg,0,steps);
 const p=registry.get(o.who),to=o.home?o.home+' 号院':p?.name||'收件人';
 return {key:trafficParcelId(o),kind:'parcel',title:o.from+' → '+to,from:o.from,to,load:(goods[o.key]||o.key)+' '+moneyText(o.n)+' 份',
  path,leg:pos,parcelMode:journey.mode,status:o.custodyWaiting?'pickup':o.blocked?'blocked':o.congested?'capacityWait':'moving',raw:o,eta:!o.blocked&&!o.congested&&Number.isFinite(o.eta)?o.eta:null,
  reason:o.blocked?(o.blockReason||'可走路径中断；按实际重新到达时间交割。'):o.congested?'道路仍连通，合单马车等候该方向通行位；尚未入库存。':journey.reason};
}
function trafficServiceRow(j){
 if(j.parked28)return {key:'v:'+j.id,kind:'service',title:j.from+' · '+j.to,from:j.from,to:j.to,load:trafficMode(j),path:[j.at],leg:0,status:'parked28',raw:j,eta:null,reason:'实体车辆停靠中，未计为出行。'};
 if(j.v10Transit)return {key:'v:'+j.id,kind:'service',title:j.from+' → '+j.to,from:j.from,to:j.to,load:trafficMode(j)+' · '+j.passengers.length+'/'+j.capacity+' 人',path:trafficSafePath(j.path),leg:j.index||0,status:j.congested?'capacityWait':j.active===false?'blocked':'moving',raw:j,eta:null,reason:j.private?'实际车辆通勤经过的道路。':j.status+'，仅按真实到站和乘客座位记录。'};
 return {key:'v:'+j.id,kind:'service',title:j.from+' → '+j.to,from:j.from,to:j.to,load:trafficMode(j),
  path:trafficSafePath(j.path),leg:0,status:'scheduled',raw:j,eta:null,
  reason:'这是地图中的定期往返班次，不代表实物订单、到货或者居民已乘车。'};
}
function trafficPersonRow(p){
 if(!p?.alive)return null;
 const j=lineageInTransit(p)?economy.lineage?.trips?.[p.lineageTrip]:null;
 const c=p.commute?.day===day?p.commute:null;
 if(j){
  const leg=j.legs?.[p.id],path=trafficSafePath(leg?.path);
  return {key:'p:'+p.id,kind:'people',title:p.name+' · 迁徙',load:'携粮步行',path,leg:leg?.at||0,who:p,
   status:j.blockedSince!=null?'blocked':'walking',eta:null,
   reason:j.blockedSince!=null?'迁徙家庭尚未找到可达替代路线。':'按实际脚程前进，抵达才转入新居户籍。'};
 }
 const travel=p.trafficJourney?.day===day?p.trafficJourney:null;
 if(!c&&travel){
  const pth=trafficSafePath((p.turnRoute||[]).map(x=>Array.isArray(x)&&cellAt(x[0],x[1])?tileKey(x[0],x[1]):null));
  return {key:'p:'+p.id,kind:'people',title:p.name+' · 迁徙',load:'携粮步行',path:pth,leg:Math.max(0,pth.length-1),who:p,
   status:travel.status,eta:null,reason:travel.reason||(travel.status==='arrived'?'已实际抵达，今日登记录入新居。':'查看今日实际位置及迁徙走过的路段。')};
 }
 const visit=p.clinicJourney?.day===day?p.clinicJourney:null;
 if(visit){
  const path=trafficSafePath((p.turnRoute||[]).map(x=>Array.isArray(x)&&cellAt(x[0],x[1])?tileKey(x[0],x[1]):null));
  return {key:'p:'+p.id,kind:'people',title:p.name+' → '+(visit.role==='staff'?'出诊值班':'到医馆'),load:visit.role==='staff'?'医馆服务':'步行就医',path,leg:trafficLength(path),who:p,
   status:visit.status,eta:null,reason:visit.status==='blocked'?'没有抵达可用医馆的路线。':visit.status==='treated'?'实际到场且分到当日值班诊位。':visit.status==='serving'?'实际到达、当地公库支付值班工资。':'患者或医生须实际到场，路线显示已经走过的步程。'};
 }
 if(!c&&!p.transit10)return null;
 if(p.transit10){const line=v10RiderLine(p);if(line)return {key:'p:'+p.id,kind:'people',title:p.name+' · 乘坐 '+line.id+' 线',load:'实际在车乘客',path:trafficSafePath(line.path),leg:line.index,status:'moving',who:p,reason:line.status};}
 const pth=p.turnRoute||[];
 const path=trafficSafePath(pth.map(x=>Array.isArray(x)&&cellAt(x[0],x[1])?tileKey(x[0],x[1]):null));
 return {key:'p:'+p.id,kind:'people',title:p.name+' → '+(c.name||'工作地点'),load:'通勤',path,leg:Math.max(0,path.length-1),who:p,
  status:c.status,eta:null,
  reason:c.status==='blocked'?(c.reason||'无法走到合法工作地点，未计到岗。'):c.status==='working'?'已在工作地点；工资看实际班薪。':
    c.status==='arrived'?'已到工作地点。':'居民和货物是分开的，通勤显示当日实际步行记录。'};
}
function trafficArrivalRow(j,parcel=false){
 const match=parcel?(j.orderKey||j.id||''):(j.id||'');
 const originalKey=parcel?(j.orderKey||'h:'+String(match)):'v:'+String(match);
 const name=parcel?(goods[j.key]||j.key):(cargoNames[j.resource]||j.resource);
 const path=trafficSafePath(j.path);
 return {key: match?originalKey:'arrival:'+j.day+':'+j.from+':'+j.to,kind:'arrival',title:j.from+' → '+j.to,load:name+' '+moneyText(j.amount??j.n)+' 份',
  path,leg:trafficLength(path),deliveredAt:j.day,location:Number.isInteger(j.terminal)?j.terminal:path.at(-1),raw:j,status:'delivered',
  parcelMode:parcel?(j.cartUsed?'马车合单后步行投递':'步行投递'):null,
  reason:'按实际签收日入账；到货列表不再计入在途。'};
}
function trafficRows(){
 const o=lifeBook(), publicRows=(transport?.loads||[]).map(trafficPublicRow), parcel=(o.orders||[]).map(trafficParcelRow),
  residents=people.map(trafficPersonRow).filter(Boolean), service=trips().filter(x=>!x.resource).map(trafficServiceRow);
 const arrivals=(transport?.arrivals||[]).map(x=>trafficArrivalRow(x)).concat((o.trafficReceipts||[]).map(x=>trafficArrivalRow(x,true))).sort((a,b)=>b.deliveredAt-a.deliveredAt);
 return {all:[...publicRows,...parcel,...residents,...service],public:publicRows,parcel,people:residents,service,arrival:arrivals};
}
function trafficSelection(){
 const key=trafficUI.key;if(!key)return null;
 if(key.startsWith('v:')){
  const raw=trips().find(x=>'v:'+x.id===key);
  if(raw)return raw.resource?trafficPublicRow(raw):trafficServiceRow(raw);
  const receipt=transport?.arrivals?.find(x=>'v:'+x.id===key);
  return receipt?trafficArrivalRow(receipt):null;
 }
 if(key.startsWith('h:')){
  const o=lifeBook(),raw=o.orders.find(x=>trafficParcelId(x)===key);
  if(raw)return trafficParcelRow(raw);
  const receipt=o.trafficReceipts?.find(x=>x.orderKey===key);
  return receipt?trafficArrivalRow(receipt,true):null;
 }
 if(key.startsWith('p:')){
  const p=registry.get(+key.slice(2));return trafficPersonRow(p);
 }
 return trafficRows().arrival.find(x=>x.key===key)||null;
}
function trafficPoint(r,phase=browserGame?movementPhase():1){
 if(!r)return null;
 if(r.who)return visualPosition(r.who);
 if(r.kind==='public'||r.kind==='service'){
  if(!r.path.length)return null;
  return vehiclePose(r.raw,phase);
 }
 const c=trafficTile(r.location??r.path[Math.min(r.leg||0,r.path.length-1)]);return c?{x:c.x,y:c.y,height:0}:null;
}
function trafficMapShows(kind){
 return (trafficUI.filter==='all'||trafficUI.filter===kind||
  (trafficUI.follow&&trafficSelection()?.kind===kind))&&trafficUI.filter!=='arrival';
}
function trafficFollowPoint(){
 if(!trafficUI.follow||!showPane('traffic'))return null;
 const t=trafficSelection();return t?trafficPoint(t):null;
}
function trafficStopFollowing(clear=false){
 trafficUI.follow=false;trackedTrip=null;
 if(clear){trafficUI.key=null;trafficUI.point=null;trafficUI.edge=null;}
}
function trafficSelect(key,follow=true){
 const old=trafficUI.key===key&&trafficUI.follow;
 trafficUI.key=String(key);trafficUI.follow=!!follow&&!old;trafficUI.point=null;trafficUI.edge=null;
 if(!showPane('traffic'))goTab('traffic');
 const r=trafficSelection();
 if(!r){trafficStopFollowing(true);renderTransportDesk();return;}
 if(r.kind==='public'||r.kind==='service')trackedTrip=trafficUI.follow?r.raw.id:null;else trackedTrip=null;
 camera.follow=false;
 const x=trafficPoint(r);
 if(x&&trafficUI.follow){if(valley3D?.active)valley3D.focus(x.x,x.y,r.raw?.mode==='air'?18:9);else focusAt(x,3);}
 renderTransportDesk();drawMap();
}
function trafficSelectVehicle(job){if(job)trafficSelect('v:'+job.id);}
function trafficVehicleShown(j){
 if(!showPane('traffic'))return true;
 const f=trafficUI.filter,kind=j.resource?'public':'service';
 return f==='all'||f===kind||(trafficUI.key==='v:'+j.id&&trafficUI.follow);
}
function trafficChangeFilter(key){
 if(!['all','public','parcel','people','service','arrival'].includes(key))return;
 trafficUI.filter=key;
 renderTransportDesk();drawMap();
}
function trafficTogglePaths(){
 trafficUI.paths=!trafficUI.paths;renderTransportDesk();drawMap();
}
function trafficOverview(){
 trafficStopFollowing(true);camera.follow=false;
 if(valley3D?.active)valley3D.home();else{camera.x=camera.y=0;zoomMap(1);}
 renderTransportDesk();drawMap();
}
function trafficInspectCell(x,y){
 const c=cellAt(x,y);if(!c)return false;
 trafficStopFollowing(true);
 const k=tileKey(c.x,c.y);
 if(trafficUI.capacity){
  const row=trafficCapacityRows(trafficCapacityStatus()).find(q=>q.a===k||q.b===k);
  if(row){trafficSelectEdge(row.key);return true;}
 }
 const kind=c.bridge?'桥面':railways.has(k)?'铁路轨道':roads.has(k)?'普通道路':c.ford?'浅滩步道':c.water?'河面':null;
 if(!kind)return false;
 trafficUI.point={k,x:c.x,y:c.y,kind};
 renderTransportDesk();drawMap();return true;
}
function trafficNetworkInfo(){
 if(trafficTopologyCache?.revision===networkRevision&&trafficTopologyCache?.archive===archiveId)return trafficTopologyCache;
 let street=0,rail=0,islands=0,bridges=0,detached=0;
 const seen=new Set();
 for(const k of roads){
  if(trafficTile(k)?.bridge)bridges++;
  const adj=streetEdges[k]||[];
  street+=adj.length;rail+=railways.has(k)?adj.filter(x=>railways.has(x)).length:0;
  if(!adj.length)detached++;
  if(seen.has(k))continue;
  islands++;const q=[k];seen.add(k);
  for(let n=0;n<q.length;n++)for(const x of streetEdges[q[n]]||[])if(!seen.has(x)){seen.add(x);q.push(x);}
 }
 return trafficTopologyCache={revision:networkRevision,archive:archiveId,street:street/2,rail:rail/2,islands,bridges,detached};
}
function trafficRowHtml(r){
 const steps=trafficLength(r.path),pct=steps?Math.floor(100*(r.leg??0)/steps):0;
 const eta=r.status==='pickup'?'实际货物仍保管':['blocked','capacityWait'].includes(r.status)?'暂无到达时间':r.eta!=null?'预计第 '+r.eta+' 天':r.deliveredAt!=null?'第 '+r.deliveredAt+' 天':'';
 const active=trafficUI.key===r.key,label=trafficStates[r.status]||r.status;
 return '<button class="v5trip '+(active?'active':'')+'" data-traffic-key="'+escapeHTML(r.key)+'" aria-pressed="'+active+'" onclick="trafficSelect(this.dataset.trafficKey)" style="--v5tone:'+trafficInk[r.kind]+'">'+
  '<span class="v5tag">'+(trafficKinds[r.kind]||'运输')+'</span><b>'+escapeHTML(r.title)+'</b><span class="v5status'+(r.status==='blocked'?' blocked':'')+'">'+escapeHTML(label)+'</span>'+
  '<small>'+escapeHTML(r.load+(r.parcelMode?' · '+r.parcelMode:'')+(eta?' · '+eta:''))+'</small>'+
  (r.kind==='public'||r.kind==='parcel'?'<progress max="100" value="'+pct+'" aria-label="已行路段比例"></progress>':'')+'</button>';
}
function trafficDetails(r){
 if(r){
  const road=r.raw?.blockedRoad,damage=road&&economy.roadNetwork10?.obstructions?.[road];
  const repair=damage&&Object.values(economy.civicProjects?.open||{}).find(j=>j.kind==='repair10'&&j.clearance===damage.since&&roadWorksKey(j.a,j.b)===road);
  const work=repair?({debate:'待表决',funding:repair.waited?'预算不足，尚未开工':'已表决通过，待拨款',work:'现场清障 '+repair.used+'/'+repair.labor+' 班'})[repair.phase]:damage?'尚未批准工程':null;
  const steps=trafficLength(r.path),c=trafficTile(r.location??r.path[Math.min(r.leg||0,r.path.length-1)]);
  return '<section class="v5inspect"><strong>'+escapeHTML(r.title)+'</strong><small>'+escapeHTML(trafficStates[r.status]||r.status)+'</small><p>'+escapeHTML(r.reason||'')+'</p>'+
   '<dl><dt>类型</dt><dd>'+escapeHTML(trafficKinds[r.kind])+'</dd><dt>内容</dt><dd>'+escapeHTML(r.load)+'</dd>'+
   (c?'<dt>已达位置</dt><dd>'+c.x+', '+c.y+'</dd>':'')+(steps?'<dt>已行 / 全程</dt><dd>'+Math.min(r.leg||0,steps)+' / '+steps+' 段</dd>':'')+
   (r.deliveredAt!=null?'<dt>实际签收</dt><dd>第 '+r.deliveredAt+' 天</dd>':'')+
   (r.parcelMode?'<dt>运输方式</dt><dd>'+escapeHTML(r.parcelMode)+'</dd>':'')+
   (damage?'<dt>道路清障</dt><dd>第 '+damage.since+' 天淤堵 · '+escapeHTML(work)+'</dd>':'')+
   (r.raw?.trafficWaitDays>0?'<dt>曾排队</dt><dd>'+r.raw.trafficWaitDays+' 天</dd>':'')+
   (r.raw?.trafficDetours>0?'<dt>避开容量排队</dt><dd>'+r.raw.trafficDetours+' 次改道</dd>':'')+
   '</dl><button onclick="trafficStopFollowing();renderTransportDesk();drawMap()">'+(trafficUI.follow?'停止跟随（保留详情）':'保留详情')+'</button></section>';
 }
 if(!trafficUI.point)return '';
 const q=trafficUI.point,c=trafficTile(q.k);if(!c)return '';
 const street=(streetEdges[q.k]||[]).length,walk=(walkingEdges[q.k]||[]).length;
 return '<section class="v5inspect"><strong>'+escapeHTML(q.kind)+' · '+q.x+', '+q.y+'</strong><p>'+
  (street?'连接 '+street+' 段道路。':'没有连通道路。')+' 可步行连接 '+walk+' 条。铁路要连续铺轨方能通车。</p><button onclick="trafficOverview()">回到全路网</button></section>';
}
function trafficLegend(){
 return '<div class="v5legend" aria-label="交通图例"><span class="road">道路</span><span class="bridge">桥面</span><span class="rail">连续铁路</span>'+
  '<span class="people">步行 / 迁徙</span><span class="public">公库货运</span><span class="parcel">居民运单</span><span class="blocked">受阻</span></div>';
}
function trafficCapacityOn(){return trafficUI.capacity&&showPane('traffic')&&mapLayer==='traffic'&&!replayFrame();}
function trafficCapacityRows(summary){
 return (summary.hottest||[]).filter(x=>trafficTile(x.a)&&trafficTile(x.b)&&Number.isFinite(x.capacity));
}
function trafficCapacityEdge(selection,rows){
 if(!selection)return null;
 const d=trafficParseKey(selection);
 if(!d||!trafficTile(d.a)||!trafficTile(d.b))return null;
 const open=shipCanStep(d.a,d.b,'street',d.a,d.b,d.layer==='rail');
 const basis=rows.find(row=>row.key===selection);
 return open?{...trafficProfile(d.a,d.b,d.layer),used:0,queued:0,oldestWait:0,...basis,open}:
  {...trafficProfile(d.a,d.b,d.layer),used:0,capacity:0,queued:0,oldestWait:0,open};
}
function trafficEdgePoint(){
 const row=trafficUI.capacity?trafficCapacityEdge(trafficUI.edge,[]):null;
 if(!row)return null;
 const a=trafficTile(row.a),b=trafficTile(row.b);
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};
}
function trafficCapacityName(r){
 const a=trafficTile(r.a),b=trafficTile(r.b),bridge=a?.bridge||b?.bridge;
 return (r.key.startsWith('rail:')?'铁路':r.key.startsWith('passenger:')?'客运专用道':bridge?'道路桥段':'道路')+' · '+a.x+','+a.y+' → '+b.x+','+b.y;
}
function trafficCapacityColor(r){
 return r.queued>0?'#ff7566':r.used>=r.capacity?'#ffc36b':'#71e7bd';
}
function trafficToggleCapacity(){
 trafficUI.capacity=!trafficUI.capacity;
 if(!trafficUI.capacity)trafficUI.edge=null;
 renderTransportDesk();drawMap();
}
function trafficSelectEdge(key){
 const row=trafficCapacityRows(trafficCapacityStatus()).find(q=>q.key===key);
 if(!row)return;
 trafficStopFollowing(true);trafficUI.capacity=true;trafficUI.edge=key;camera.follow=false;
 const a=trafficTile(row.a),b=trafficTile(row.b),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 if(valley3D?.active)valley3D.focus(mid.x,mid.y,9);else focusAt(mid,Math.max(2.6,camera.zoom));
 renderTransportDesk();drawMap();
}
function trafficCapacityMarkup(summary){
 const rows=trafficCapacityRows(summary),hot=rows.slice(0,6);
 const selected=trafficCapacityEdge(trafficUI.edge,rows);
 const top=hot.map(r=>'<button data-traffic-edge="'+escapeHTML(r.key)+'" aria-pressed="'+(trafficUI.edge===r.key)+'" style="--tone:'+trafficCapacityColor(r)+'" onclick="trafficSelectEdge(this.dataset.trafficEdge)"><b>'+trafficCapacityName(r)+'</b><small>'+r.used+'/'+r.capacity+' 通行 · '+r.queued+' 排队</small></button>').join('');
 let details='';
 if(selected){
  const row=selected,work=!row.key.startsWith('rail:')?roadWorksStatus(roadWorksKey(row.a,row.b)):null;
  const state=work?.issue?({debate:'议事中',funding:work.issue.waited?'预算不足，尚未开工':'通过，待筹资',work:'正在施工 '+work.issue.used+'/'+work.issue.labor+' 班'})[work.issue.phase]||'待处理':work?.built?'第 '+work.built.day+' 天验收，已经生效':work?.days?'近 18 天有 '+work.days+' 天曾形成队列':'暂无持续排队证据';
  details='<article class="v6edgeDetail" data-edge-detail="'+escapeHTML(row.key)+'"><strong>'+trafficCapacityName(row)+'</strong>'+
   '<dl><dt>今日已用 / 上限</dt><dd>'+(row.open?row.used+' / '+row.capacity+' 通行位':'路段中断')+'</dd><dt>现在排队</dt><dd>'+row.queued+' · 最久 '+(row.oldestWait||0)+' 天</dd>'+
   '<dt>原因</dt><dd>'+(!row.open?'原路段当前不连通，与容量排队不是一回事。':row.queued?'仍连通，本方向今日可用通行位分配完或前序车辆未过。':'没有待过车辆。容量用满不等于断路。')+'</dd>'+
   (work?'<dt>道路工程</dt><dd>'+state+'</dd>':'<dt>设施</dt><dd>列车配额独立，拓宽道路不会增加铁路通行位。</dd>')+
   '</dl><button type="button" onclick="trafficUI.edge=null;renderTransportDesk();drawMap()">关闭路段详情</button></article>';
 }
 const work=roadWorksSummary();
 return '<section class="v6capacity"><header><div><small>第 '+summary.day+' 天 · 实际通行槽</small><h3>路网拥堵</h3></div><button data-traffic-overlay="capacity" aria-pressed="'+trafficUI.capacity+'" onclick="trafficToggleCapacity()">'+(trafficUI.capacity?'隐藏通行热图':'显示通行热图')+'</button></header>'+
  '<div class="v6metrics"><span>过段 <b>'+summary.traversals+' 次</b></span><span>排队 <b data-v6-queued>'+summary.queued+'</b></span><span>等待最久 <b>'+summary.oldestWait+' 天</b></span></div>'+
  '<p>按行驶方向计通行位。铁路独立；二级扩容路段设独立客运车道，普通道路客货按方向共享。三级道路扩容提高专用车道容量；城市路口另计转向配额。步行使用人行路径。</p>'+
  (trafficUI.capacity?'<div class="v6legend" aria-label="拥堵图例"><span style="--tone:#71e7bd">有余量</span><span style="--tone:#ffc36b">已用满</span><span style="--tone:#ff7566">仍有队列</span></div>'+
   (hot.length?'<div class="v6edges" aria-label="最繁忙路段">'+top+'</div>':'<p>今天暂无已观测到的车道通行或排队。</p>')+details:'')+
  '<small>已验收扩容 '+work.built+' 段 · 在议或施工 '+work.open+' 件</small></section>';
}
function trafficCapacityOverlay(){
 if(!trafficCapacityOn())return [];
 const rows=trafficCapacityRows(trafficCapacityStatus());
 const selected=trafficCapacityEdge(trafficUI.edge,rows);
 if(selected?.open&&!rows.some(r=>r.key===selected.key))rows.push(selected);
 return rows.map(r=>({a:r.a,b:r.b,key:r.key,color:trafficCapacityColor(r),selected:trafficUI.edge===r.key}));
}
function trafficOverlayPoints(row){
 const a=trafficTile(row.a),b=trafficTile(row.b),dx=b.x-a.x,dy=b.y-a.y;
 const offset=row.key.startsWith('rail:')?.19:.09,ox=-dy*offset,oy=dx*offset;
 return [{x:a.x+ox+dx*.12,y:a.y+oy+dy*.12},{x:b.x+ox-dx*.12,y:b.y+oy-dy*.12}];
}


function trafficAccessMarkup(q){
 return '<details class="v6access" data-access-metrics><summary>通勤与医馆 · 今日实际服务</summary>'+
  '<div class="v6metrics"><span>实际赴工 <b>'+q.walkAttempts+'</b></span><span>受阻 <b>'+q.walkBlocked+'</b></span><span>领工资 <b>'+q.paidShifts+'</b></span><span>受阻家户 <b>'+q.exposedHouseholds+'</b></span>'+
  '<span>就医抵达 <b>'+q.clinicArrivals+'</b></span><span>在馆等候 <b>'+q.clinicWaiting+'</b></span><span>完成诊治 <b>'+q.clinicTreated+'</b></span><span>实际值班 <b>'+q.clinicStaffed+'</b></span></div>'+
  '<small>只统计实际尝试的行程。这里的步行与车辆配额分开记账；到馆不代表已分到诊位。</small></details>';
}
function trafficPanelMarkup(){
 const rows=trafficRows(),stats=trafficNetworkInfo(),r=trafficSelection(),capacity=trafficCapacityStatus();
 const filters={all:'全部',public:'公库货运',parcel:'居民运单',people:'居民出行',service:'定期班次',arrival:'已到达'};
 const content=rows[trafficUI.filter]||rows.all;
 const sorted=[...content].sort((a,b)=>Number(b.key===trafficUI.key)-Number(a.key===trafficUI.key)||
   Number(['blocked','capacityWait'].includes(b.status))-Number(['blocked','capacityWait'].includes(a.status))||(b.deliveredAt||0)-(a.deliveredAt||0)||a.title.localeCompare(b.title,'zh'));
 return '<div class="v5traffic"><header><div><small>实时运行记录</small><h2>交通与运单</h2></div><button onclick="trafficOverview()">全路网</button></header>'+
  trafficLegend()+trafficCapacityMarkup(capacity)+'<div class="v5traffic-stats"><div><small>连通道路</small><b>'+Math.round(stats.street*metres)+' m</b></div>'+
  '<div><small>铺轨路段</small><b>'+Math.round(stats.rail*metres)+' m</b></div><div><small>桥面格</small><b>'+stats.bridges+'</b></div>'+
  '<div title="道路网中互相可达的独立区域"><small>连通区</small><b>'+stats.islands+'</b></div></div>'+
  '<p class="v5traffic-hint">'+(stats.street?'地图上可点道路或桥面。追踪订单时只强调这一条线路。':'这个世界暂未形成连通道路；步行不等于有车辆道路。')+'</p>'+
  '<nav class="v5filters" aria-label="交通类型">'+Object.entries(filters).map(([key,label])=>'<button data-v5-filter="'+key+'" aria-pressed="'+(trafficUI.filter===key)+
   '" onclick="trafficChangeFilter(this.dataset.v5Filter)">'+label+' <span>'+rows[key].length+'</span></button>').join('')+'</nav>'+
  trafficAccessMarkup(commuteDemandSummary())+'<div><button onclick="trafficTogglePaths()" aria-pressed="'+trafficUI.paths+'">'+(trafficUI.paths?'隐藏追踪线路':'显示追踪线路')+'</button></div>'+
  trafficDetails(r)+'<div class="v5trips">'+(sorted.length?sorted.slice(0,72).map(trafficRowHtml).join(''):'<p class="v5empty">'+
   (trafficUI.filter==='arrival'?'没有已签收记录。':'目前没有这一类交通。推进时间，或切换类别。')+'</p>')+
  (sorted.length>72?'<p>显示前 72 条；可按类别缩小范围。</p>':'')+'</div></div>';
}
function renderTransportDesk(){
 if(!browserGame||!showPane('traffic'))return;
 const panel=$('trafficPanel'),html=trafficPanelMarkup();
 // Do not destroy focused/pressed controls during automated running.
 if(trafficLastMarkup!==html&&!panel.matches(':active')){
  const focus=document.activeElement,identified=panel.contains(focus)?focus.dataset?.trafficKey||focus.dataset?.v5Filter||focus.dataset?.trafficEdge||focus.dataset?.trafficOverlay:null;
  const scroll=panel.querySelector('.v5trips')?.scrollTop||0,accessOpen=!!panel.querySelector('[data-access-metrics]')?.open;
  panel.innerHTML=html;trafficLastMarkup=html;
  const list=panel.querySelector('.v5trips');if(list)list.scrollTop=scroll;
  const access=panel.querySelector('[data-access-metrics]');if(access)access.open=accessOpen;
  if(identified){for(const b of panel.querySelectorAll('button'))if([b.dataset.trafficKey,b.dataset.v5Filter,b.dataset.trafficEdge,b.dataset.trafficOverlay].includes(identified)){b.focus({preventScroll:true});break;}}
 }
 const r=trafficSelection(),hud=$('routeNow');hud.hidden=!r;
 const key=r?.key||'', status=r?trafficStates[r.status]||r.status:'';
 const next=r?'<div><small>'+escapeHTML(trafficKinds[r.kind])+'</small><b>'+escapeHTML(r.title)+'</b><small>'+escapeHTML(status+(r.deliveredAt!=null?' · 第 '+r.deliveredAt+' 天':''))+'</small></div>'+
  '<button onclick="trafficStopFollowing(true);renderTransportDesk();drawMap()">关闭追踪</button>':'';
 if(hud.dataset.v5key!==key||hud.dataset.v5status!==status){hud.dataset.v5key=key;hud.dataset.v5status=status;hud.innerHTML=next;}
}
function trafficMapEntries(){
 if(!showPane('traffic'))return [];
 const f=trafficUI.filter;
 const rows=(f==='all'||f==='parcel')?lifeBook().orders.slice(0,90).map(trafficParcelRow):[];
 if(f==='people')for(const p of people.slice(0,400)){const r=trafficPersonRow(p);if(r)rows.push(r);}
 const tracked=trafficSelection();
 if(tracked&&['people','parcel','arrival'].includes(tracked.kind)&&!rows.some(r=>r.key===tracked.key))rows.push(tracked);
 return rows;
}
function trafficSelectionEdges(visible=showPane('traffic')){
 if(!trafficUI.paths||!visible)return null;
 const r=trafficSelection();
 if(!r?.path?.length||r.kind==='arrival')return null;
 const until=clamp(r.leg||0,0,r.path.length-1);
 return {key:r.key,kind:r.kind,whole:r.path,done:r.path.slice(0,until+1),rest:r.path.slice(until),blocked:r.status==='blocked'};
}
function trafficDrawDeskMap(ctx){
 if(!showPane('traffic')||mapLayer!=='traffic')return;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 const q=trafficSelectionEdges(),point=trafficUI.point;
 function path(seq,color,width,dash=[]){
  if(seq.length<2)return;
  ctx.setLineDash(dash);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();
  seq.forEach((i,n)=>{const c=trafficTile(i);if(n)ctx.lineTo(c.x*20+10,c.y*20+10);else ctx.moveTo(c.x*20+10,c.y*20+10);});
  ctx.stroke();
 }
 for(const row of trafficCapacityOverlay()){
  const [a,b]=trafficOverlayPoints(row);
  ctx.lineWidth=row.selected?6.8:4.6;ctx.strokeStyle=row.color;ctx.beginPath();
  ctx.moveTo(a.x*20+10,a.y*20+10);ctx.lineTo(b.x*20+10,b.y*20+10);ctx.stroke();
 }
 if(q){
  const color=trafficInk[q.kind]||'#ffdd88';
  path(q.whole,'#1d2030',7);path(q.done,color+'aa',3.5);
  path(q.rest,q.blocked?'#f28d8d':color,3.5,q.blocked?[4,6]:[]);
  if(q.blocked&&q.rest.length>1){
   const a=trafficTile(q.rest[0]),b=trafficTile(q.rest[1]),x=(a.x+b.x)*10+10,y=(a.y+b.y)*10+10;
   ctx.setLineDash([]);ctx.lineWidth=3;ctx.strokeStyle='#ffb9ae';ctx.beginPath();
   ctx.moveTo(x-6,y-6);ctx.lineTo(x+6,y+6);ctx.moveTo(x-6,y+6);ctx.lineTo(x+6,y-6);ctx.stroke();
  }
 }
 if(point){ctx.strokeStyle='#fff2bf';ctx.lineWidth=2;ctx.strokeRect(point.x*20+1,point.y*20+1,18,18);}
 ctx.setLineDash([]);
 for(const r of trafficMapEntries()){
  const a=trafficPoint(r);if(!a||a.x<camera.x-1||a.y<camera.y-1||a.x>camera.x+W/camera.zoom+1||a.y>camera.y+H/camera.zoom+1)continue;
  const x=a.x*20+10,y=a.y*20+10;
  ctx.lineWidth=1.3;ctx.strokeStyle='#13212d';ctx.fillStyle=r.status==='blocked'?'#f28d8d':trafficInk[r.kind];
  ctx.beginPath();if(r.kind==='people')ctx.arc(x,y,3.4,0,Math.PI*2);else ctx.rect(x-4,y-4,8,8);ctx.fill();ctx.stroke();
  if(r.key===trafficUI.key)badge(ctx,x,y-10,trafficLabel(r),trafficInk[r.kind],()=>trafficSelect(r.key),.80);
 }
 ctx.restore();
}
