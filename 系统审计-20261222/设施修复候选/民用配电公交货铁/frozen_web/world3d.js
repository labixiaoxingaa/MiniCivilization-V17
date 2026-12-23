
function worldLightTarget179(hour,season,speed,manualNight,century,rain){
 const fixed=Number(speed)>=4||century===true;
 return {solar:manualNight?.22:fixed?.84:.34+.60*civilSolar169(hour,season),
  rain:fixed?0:Math.min(.22,Math.max(0,(rain||0)-.5))};
}
function worldLightEase179(state,ms,target){
 const dt=state.time==null?0:Math.max(0,Math.min(75,ms-state.time));
 state.time=ms;
 if(state.solar==null){state.solar=target.solar;state.rain=target.rain;return state;}
 const a=-Math.expm1(-dt/700);
 state.solar+=(target.solar-state.solar)*a;
 state.rain+=(target.rain-state.rain)*a;
 return state;
}

'use strict';
let valley3D=null;
// Temporary cultural event artwork, not a new building or a simulated audience.
let cultureStageCache148=null;
const noCultureStages148=Object.freeze([]);
function cultureBoothTile148(venue,used,reserved){
 const pick=(x,y)=>{
  const c=cellAt(x,y);if(!c||c.water||c.bridge||c.ford||c.building)return null;
  const k=tileKey(x,y);
  if(roads.has(k)||railways.has(k)||reserved.has(k)||used.has(k))return null;
  const h=groundHeight(x,y);return Number.isFinite(h)&&h<=.42?{x,y,h,k}:null;
 };
 // Start on the camera-facing frontage, then search the other real perimeter tiles.
 const w=venue.w,h=venue.h,x=venue.x,y=venue.y;
 const cx=x+(w-1)/2,cy=y+(h-1)/2;
 for(const side of [
  Array.from({length:w},(_,i)=>[x+i,y+h]),
  Array.from({length:h},(_,i)=>[x+w,y+i]),
  Array.from({length:h},(_,i)=>[x-1,y+i]),
  Array.from({length:w},(_,i)=>[x+i,y-1])
 ]){
  side.sort((a,b)=>Math.abs(a[0]-cx)+Math.abs(a[1]-cy)-Math.abs(b[0]-cx)-Math.abs(b[1]-cy));
  for(const [a,b] of side){const tile=pick(a,b);if(tile)return tile;}
 }
 return null;
}
function cultureStageMapRows148(){
 const b=economy?.cultureLife148;if(!b)return noCultureStages148;
 const old=cultureStageCache148,id=buildings.at(-1)?.id;
 if(old&&old.book===b&&old.day===day&&old.event===b.history?.[0]&&old.rev===networkRevision&&old.city===cityRevision&&
    old.count===buildings.length&&old.last===id&&old.w===W&&old.h===H)return old.rows;
 const events=new Map();
 for(const r of b.history||[])if(r.day===day&&r.action==='实际展演与传习'&&r.delta?.attendees>0&&!events.has(r.site)){
  events.set(r.site,{id:r.site,town:r.town,attendees:r.delta.attendees,done:true});
 }
 for(const j of Object.values(b.shows||{})){
  const host=registry.get(j.host);
  if(j.opened<=day&&j.until>=day&&b.works?.[j.work]&&host?.alive&&host.tribeId===j.town&&!events.has(j.site)){
   events.set(j.site,{id:j.site,town:j.town,done:false,show:j});
  }
 }
 const rows=[],used=new Set();
 if(events.size){
  const reserved=new Set();
  const mark=(j,w,h)=>{if(!j||!Number.isInteger(j.x)||!Number.isInteger(j.y))return;
   for(let y=j.y;y<j.y+h;y++)for(let x=j.x;x<j.x+w;x++)if(cellAt(x,y))reserved.add(tileKey(x,y));
  };
  for(const t of tribes){
   const def=buildingTypes[t.project?.type];if(def)mark(t.project,def.w,def.h);
   if(t.outpost)mark(t.outpost,6,3);
  }
  for(const site of buildings){
   const event=events.get(site.id);if(!event||!['market','council','academy'].includes(site.type))continue;
   const c=cellAt(site.x,site.y);
   if(!c||c.water||c.building!==site.id||(!event.done&&cellTribe(c)?.id!==event.town))continue;
   const spot=cultureBoothTile148(site,used,reserved);if(spot)used.add(spot.k);
   const x=spot?.x??(site.x+(site.w-1)/2),y=spot?.y??(site.y+(site.h-1)/2);
   rows.push({...event,site,spot,x,y,anchor:spot?spot.h+1.58:1.8});
  }
 }
 cultureStageCache148={book:b,day,event:b.history?.[0],rev:networkRevision,city:cityRevision,
  count:buildings.length,last:id,w:W,h:H,rows};
 return rows;
}
function cultureStageMapCaption148(row){
 const stage=row.done?'今日已展演 · 实到 '+row.attendees+' 人':row.show?.ready===day?'展演主持已到场':'公益展演筹备';
 return stage+(row.spot?'':' · 使用原场地');
}
function drawCultureStageMap148(ctx){
 const rows=cultureStageMapRows148();if(!rows.length)return;
 const minX=camera.x-1,minY=camera.y-1,maxX=camera.x+W/camera.zoom+1,maxY=camera.y+H/camera.zoom+1;
 ctx.save();
 for(const row of rows){
  const {x,y,spot,done}=row;
  if(x<minX||x>maxX||y<minY||y>maxY)continue;
  const px=x*20+10,py=y*20+9;
  if(spot){
   ctx.fillStyle='#563729';ctx.fillRect(px-8,py-1,16,7);
   ctx.fillStyle=done?'#e09b3c':'#588797';ctx.fillRect(px-8,py-8,16,6);
   ctx.fillStyle='#ffe5ab';for(const i of [-5,0,5])ctx.fillRect(px+i-1,py-7,2,5);
  }
  ctx.fillStyle=done?'#965936':'#2c5865';ctx.fillRect(px-6,py-14,12,11);
  ctx.fillStyle='#fff3c9';ctx.font='8px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('演',px,py-8.5);
 }
 ctx.restore();
}

// Rendering only: a street and railway may share one real corridor in the model.
const trackGauge1425=.155,trackTop1425=.1485,sharedLane1425=.381,sharedWidth1425=.204;
function laneEdge1425(a,b,mode='passenger'){
 const x=cells[a],z=cells[b];
 if(!x||!z||x.water||z.water||!streetEdges[a]?.includes(b))return null;
 const dx=z.x-x.x,dz=z.y-x.y;
 if(Math.abs(dx)+Math.abs(dz)!==1||!roads.has(a)||!roads.has(b))return null;
 const track=railways.has(a)&&railways.has(b);
 if((mode==='rail'&&!track)||!v10Allowed(a,b,mode))return null;
 return {a,b,dx,dz,track,span:!!(x.bridge||z.bridge),level:trafficCapacityRoadLevel(roadWorksKey(a,b))};
}
function laneVisualRoad1425(edge,main){
 const width=edge.track?sharedWidth1425:edge.span?.96:main?(edge.level>=2?.86:.64):.21;
 const center=edge.track?sharedLane1425:main||edge.span?(edge.level>=2?.267:.181):.06;
 return {width,center,scale:edge.track?.25:edge.span?.67:main?(edge.level>=2?.54:.46):.16,
  deck:edge.track||edge.span?.046:.0325};
}
function laneLeg1425(path,step,reverse,mode){
 if(!path?.length||path.length<2)return null;
 const s=clamp(Number.isFinite(step)?step:0,0,path.length-1),index=Math.min(path.length-2,Math.floor(s));
 const a=path[index],b=path[index+1];
 const edge=laneEdge1425(reverse?b:a,reverse?a:b,mode);
 return {edge,s,index,u:s-index};
}
function lanePath1425(job){
 return job.v10Transit?(job.actualPath?.length?job.actualPath:[job.at]):job.path;
}
function vehicleLanePose1425(job,phase,offset=0,main=new Set()){
 const p=vehiclePose(job,phase,offset);
 if(p.visible===false)return p;
 if(job.mode==='boat'||job.mode==='air')return {...p,deck:job.mode==='boat'?-.36:p.height,scale:1};
 const path=lanePath1425(job),train=job.mode==='train'||job.mode==='rail';
 const mode=train?'rail':['bus','coach','car','passenger'].includes(job.mode)?'passenger':'road';
 const leg=laneLeg1425(path,p.step,p.reverse,mode);
 const edge=leg?.edge;
 const shared=e=>e?.track&&(!!laneEdge1425(e.a,e.b)||!!laneEdge1425(e.b,e.a));
 // Invalid or absent edges cannot animate along a nominal itinerary.
 const stopped=()=>cells[job.v10Transit?job.at:path?.[job.voyage?.leg??leg?.index??0]];
 if(train){
  if(edge)return {...p,path,railStep:p.step,railReverse:p.reverse,deck:trackTop1425,scale:1,
    laneText:shared(edge)?'铁路 · 与道路同路廊':'铁路轨道'};
  const hold=stopped(),k=hold?tileKey(hold.x,hold.y):null;
  const neighbors=(streetEdges[k]||[]).filter(n=>laneEdge1425(k,n,'rail')).sort((a,b)=>a-b);
  const toward=neighbors[0],track=k!=null&&toward!=null,deck=track?trackTop1425:.035;
  const stationary=track?[k,toward]:[];
  if(track){
   // Stationary bogies sit on the connected track at their actual stop, not on a fake itinerary.
   const a=cells[toward],opposite=neighbors.find(n=>cells[n].x+a.x===2*hold.x&&cells[n].y+a.y===2*hold.y);
   if(opposite!==undefined&&laneEdge1425(opposite,k,'rail'))stationary.unshift(opposite);
  }
  const direction=track?routePoint(stationary,stationary.length===3?1:0).angle:p.angle;
  return {...p,...(hold?{x:hold.x,y:hold.y}:{}),angle:direction,deck,scale:1,path:stationary,
    railStep:stationary.length===3?1:0,railReverse:false,laneText:track?'铁路 · 在既有轨道停靠':'铁路 · 无可用轨道'};
 }
 if(!edge){
  const hold=stopped();
  return {...p,...(hold?{x:hold.x,y:hold.y}:{}),deck:hold?.bridge?.046:.0325,scale:.46,
    laneText:job.parked28?'道路 · 停靠':'道路 · 未进入可通行车道'};
 }
 const pavement=e=>laneVisualRoad1425(e,main.has(e.a)&&main.has(e.b));
 const profile=pavement(edge);
 let ax=-edge.dz*profile.center,az=edge.dx*profile.center;
 // Blend right-side offsets only to the next legal leg around an actual junction.
 // At the shared track/road transition this is an at-grade entry, not a new link.
 const width=.21,prev=leg.u<width,next=leg.u>1-width;
 if(prev||next){
  const adjacent=leg.index+(prev?-1:1);
  if(adjacent>=0&&adjacent<path.length-1){
   const a=path[adjacent],b=path[adjacent+1];
   const candidate=laneEdge1425(p.reverse?b:a,p.reverse?a:b,mode);
   if(candidate){
    const other=pavement(candidate),mix=.5*(1-(prev?leg.u:1-leg.u)/width);
    ax+=(-candidate.dz*other.center-ax)*mix;az+=(candidate.dx*other.center-az)*mix;
   }
  }
 }
 const a=path[leg.index],b=path[leg.index+1],grade=cells[a]?.flyover14||cells[b]?.flyover14;
 const rise=grade&&Math.abs(a-b)===grade?(cells[a]?.flyover14?1-leg.u:leg.u)*.45:0;
 return {...p,x:p.x+ax,y:p.y+az,deck:profile.deck+rise,scale:profile.scale,
   laneText:shared(edge)?'道路侧车道 · 与铁路同路廊':'道路车道'};
}
function railAxlePose1425(path,step,reverse,offset){
 const leg=laneLeg1425(path,step+(reverse?-offset:offset),reverse,'rail');
 if(!leg?.edge)return null;
 const p=routePoint(path,leg.s),e=leg.edge;
 return {x:p.x,z:p.y,angle:Math.atan2(e.dz,e.dx),deck:trackTop1425};
}

// Layout follows connected simulation edges. An old save's unlabelled ground
// stays a footpath unless a built or actually used public route identifies it.
function roadArtPlan18(){
 const main=new Set(),lit=[];
 const keep=k=>{if(roads.has(k)&&!cells[k]?.water&&(streetEdges[k]?.length||0))main.add(k);};
 const follow=(path)=>{if(!Array.isArray(path))return;for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  if(streetEdges[a]?.includes(b)){keep(a);keep(b);}
 }};
 for(const k of roads)if(cells[k]?.roadFinish18==='street'||cells[k]?.bridge||railways.has(k))keep(k);
 for(const j of [...(transport?.loads||[]).slice(-24),...(transport?.arrivals||[]).slice(0,10)])follow(j.path);
 for(const l of Object.values(economy.transit10?.lines||{}))if(l.active!==false)follow(l.path);
 for(const t of activeTribes().filter(t=>tribeEra(t)>=5).sort((a,b)=>a.id-b.id).slice(0,8)){
  const own=buildings.filter(b=>['market','workshop','academy'].includes(b.type)&&dist(b,t)<=18&&cellTribe(cellAt(b.x,b.y))?.id===t.id);
  for(const b of own.slice(0,4)){const path=streetFreightPlan(b,t)?.path; if(path?.length&&path.length<=35)follow(path);}
 }
 const used=new Set(),powered=new Map();
 for(const k of [...main].sort((a,b)=>a-b)){
  const c=cells[k],links=(streetEdges[k]||[]).filter(n=>main.has(n));
  if(!c||c.bridge||railways.has(k)||links.length!==2||used.has(k))continue;
  const a=cells[links[0]],b=cells[links[1]],dx=b.x-a.x,dz=b.y-a.y;
  if(dx&&dz||Math.abs(dx)+Math.abs(dz)!==2)continue; // keep corners and junctions clear
  const t=cellTribe(c);
  if(!t)continue;
  if(!powered.has(t.id))powered.set(t.id,t.knowledge.includes('power')&&(t.grid?.ratio||0)>.2&&(t.urban||0)>=5);
  if(!powered.get(t.id)||((dx?c.x:c.y)+2*(dx?c.y:c.x))%5!==0)continue;
  lit.push({key:k,x:c.x+(dz?.405:0),z:c.y+(dx?.405:0),dx,dz});
  for(let dy=-4;dy<=4;dy++)for(let ox=-4;ox<=4;ox++){
   const p=cellAt(c.x+ox,c.y+dy);if(p&&(ox*ox+dy*dy<16))used.add(tileKey(p.x,p.y));
  }
 }
 return {main,lit};
}
function launch3D(){
 try{
  if(!window.THREE)throw Error('未加载三维引擎');
  valley3D=createValley(window.THREE);
  $('view3').onclick=()=>{
   const on=!valley3D.active;
   valley3D.enable(on);
   const o=currentWar()?.objective;
   if(on&&showPane('war')&&o)focusBattle();
   render();
  };
  valley3D.enable(true);
 }catch(e){
  console.warn('自动使用二维地图',e);$('view3').textContent='3D 不可用';
  $('view3').disabled=true;$('view3').title='请检查浏览器图形加速和 WebGL 支持';
 }
}
function createValley(T){
 const el=$('scene3'),labels=$('labels3'),wrap=$('mapwrap');
 const renderer=new T.WebGLRenderer({canvas:el,antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.065,900);
 const trafficRouteGroup=new T.Group(),capacityVisual=new T.Group();scene.add(trafficRouteGroup,capacityVisual);let routeVisualKey='',capacityVisualKey='';
 const sun=new T.DirectionalLight(0xffeed1,2.02);
 scene.background=new T.Color(0xc1dfe0);scene.fog=new T.FogExp2(0xc1dfe0,.013);
 const sky=new T.HemisphereLight(0xfffce9,0xc4d0e3,1.79);
 scene.add(sky,sun,sun.target);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:2,far:96});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.016;sun.shadow.bias=-.00013;
 const shapes={box:new T.BoxGeometry(),round:new T.IcosahedronGeometry(.55,0),pine:new T.ConeGeometry(.5,1,8),post:new T.CylinderGeometry(.5,.5,1,10),disc:new T.CylinderGeometry(.5,.5,.01,20)};
 const mat=new T.MeshLambertMaterial(),glow=new T.MeshBasicMaterial();
 // 近景为镜头和选中居民之间的建筑打开观察窗口，避免整栋楼突然消失。
 const cutaway=mat.clone(),viewSize={value:new T.Vector2()},cutDepth={value:0};
 cutaway.onBeforeCompile=shader=>{
  shader.uniforms.viewSize=viewSize;shader.uniforms.cutDepth=cutDepth;
  shader.fragmentShader='uniform vec2 viewSize; uniform float cutDepth;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    vec2 delta = (gl_FragCoord.xy - viewSize * 0.5) / viewSize.y;
    if(1.0/gl_FragCoord.w < cutDepth && dot(delta,delta) < 0.036) discard;
  `);
 };
 const v=new T.Vector3(),pointer=new T.Vector2(),ray=new T.Raycaster(),obj=new T.Object3D(),c3=new T.Color();
 const staticB=new Map(),terrain=new Map(),cultureShelter=new Map(),actors=new Map(),moving=new Map(),siteAt=new Map(),positions=new Map(),hit=[],wheels=[];
 let group,stage=null,active=false,follow=null,hot=null,quality='',frame=0,changed=true,mouse=null,last=0,terrainId,cityId,prevArchive,viewReset=true;
 let focusX,focusZ,distance,yaw,pitch;
 const wood=0x855337,dark=0x473932,slate=0x466079,bronze=0xde9940;
 // Spatial batching changes draw lists only. Exact instance bounds are used by both
 // the camera and the separate shadow pass, so offscreen casters are not hidden.
 const chunkSize=24;
 const chunkIndex=(x,z)=>Math.floor(x/chunkSize)+Math.ceil(W/chunkSize)*Math.floor(z/chunkSize);
 let chunk=0,staticGroup=false;
 function begin(g){group=g;stage=null;chunk=0;staticGroup=g===terrain||g===staticB||g===cultureShelter;for(const b of g.values())b.n=0;}
 function part(type,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,lit=true){
  const k=staticGroup?chunk+':'+type+lit:type+lit;
  let b=group.get(k);
  if(!b||b.n===b.cap){
   const cap=b?b.cap*2:128;
   const m=new T.InstancedMesh(shapes[type],!lit?glow:group===staticB||group===terrain?cutaway:mat,cap);
   m.frustumCulled=staticGroup;m.receiveShadow=lit;m.castShadow=lit&&type!=='disc';
   if(!staticGroup)m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   if(b){
    m.instanceMatrix.array.set(b.m.instanceMatrix.array);
    m.setColorAt(0,c3);m.instanceColor.array.set(b.m.instanceColor.array);
    if(!staticGroup)m.instanceColor.setUsage(T.DynamicDrawUsage);
    scene.remove(b.m);b.m.dispose();
   }
   scene.add(m);b={m,n:b?.n||0,cap};group.set(k,b);
  }
  obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(w,h,d);obj.updateMatrix();
  if(stage)obj.matrix.premultiply(stage);
  b.m.setMatrixAt(b.n,obj.matrix);
  const hadColor=!!b.m.instanceColor;
  b.m.setColorAt(b.n++,c3.set(color));
  if(!staticGroup&&!hadColor)b.m.instanceColor.setUsage(T.DynamicDrawUsage);
 }
 function end(){
  for(const {m,n} of group.values()){
   m.count=n;m.visible=n>0;
   if(staticGroup)m.boundingSphere=null; // only structural edits invalidate exact bounds
   if(n){
    for(const [attribute,width] of [[m.instanceMatrix,16],[m.instanceColor,3]])if(attribute){
     if(!staticGroup&&attribute.addUpdateRange){
      attribute.clearUpdateRanges();attribute.addUpdateRange(0,n*width);
     }
     attribute.needsUpdate=true;
    }
   }
  }
 }
 const block=(...a)=>part('box',...a);
 function tree(x,y,z,k,s){
  const autumn=s===2,winter=s===3;
  const pine=k<.48;
  block(x,y+.44,z,.117,.88,.117,wood);
  if(pine){
   part('pine',x,y+.92,z,.89,1.3,.89,0x25654b);
   part('pine',x,y+1.37,z,.68,1.14,.68,winter?0xf0f4eb:0x43865c);
  }else{
   part('round',x,y+1,z,1.1,1.33,1.07,autumn?0xc25832:winter?0x839b96:0x46864e);
   part('round',x+.12,y+1.35,z,.9,.91,.88,autumn?0xefa143:winter?0xe8efef:k>.73?0x95b84f:0x68aa52);
  }
 }
 const surfaceChunks=[];
 // 模型以局部 +X 为前进方向，车轮转角由沿线路行进的距离决定。
 const vehicleRoot=new T.Object3D(),railAxle=new T.Object3D();
 function vehicleModel(job,phase,carIndex){
  const p=vehicleLanePose1425(job,phase,carIndex,roadArt.main);
  if(p.visible===false)return;
  if(Math.hypot(p.x-focusX,p.y-focusZ)>distance*1.4)return;
  const boat=job.mode==='boat',plane=job.mode==='air',train=job.mode==='train'||job.mode==='rail';
  const cargo={logs12:0x9a5b32,furniture12:0xf4a65d,food:0xf2bd56,wood:0x955b39,metal:0x9caab4}[job.resource]||0xf0c98b;
  if(job.id===trackedTrip&&carIndex===0)part('disc',p.x,p.deck-.015,p.y,1.16,1,1.16,0xffdd66,0,0,0,false);
  vehicleRoot.scale.set(1,1,p.scale);
  vehicleRoot.position.set(p.x,p.deck,p.y);
  vehicleRoot.rotation.set(0,-p.angle,boat?.042*Math.sin(p.step*3):0);
  vehicleRoot.updateMatrix();stage=vehicleRoot.matrix;
  function wheel(x,z,r){
   part('post',x,r,z,r*2,.055,r*2,0x262d33,Math.PI/2);
   const outside=z+Math.sign(z)*.033;
   part('post',x,r,outside,r,.019,r,0xb8ac8e,Math.PI/2);
   block(x,r,outside+Math.sign(z)*.013,r*1.6,.023,.015,0x926436,0,0,-p.step/r);
  }
  if(plane){
   part('post',0,.09,0,.38,2.1,.38,0xd7e5df,0,0,Math.PI/2);
   part('round',1.05,.09,0,.45,.35,.36,0x305472);
   block(0,.1,0,.45,.068,2.95,0xf5f6e3);
   block(-.91,.19,0,.25,.055,1.08,0xcc6241);
   block(-.87,.36,0,.26,.51,.077,0xd34932,0,0,.35);
   for(const side of [-1,1]){
    part('post',.09,.03,.73*side,.2,.63,.2,slate,0,0,Math.PI/2);
    block(.42,.03,.73*side,.027,.65,.053,dark,p.step*310);
    block(0,.11,side*1.43,.47,.071,.142,0xdb6337);
   }
  }else if(boat){
   const reach=[-1,0,1].reduce((d,i)=>{
    const z=Math.round(p.y)+i;
    return cellAt(p.x,z)?.bridge?Math.min(d,Math.abs(p.y-z)):d;
   },2);
   const mast=clamp((reach-.56)/.77,0,1);
   block(0,.037,0,1.15,.122,.44,wood);
   for(const s of [-1,1]){
    block(0,.14,s*.212,1.23,.115,.046,dark);
    block(-.78,.022,s*.27,.47,.02,.052,0xc8f4e9,0,s*.25,0,false);
   }
   block(.14,.18,0,.341,.206,.31,bronze);
   if(mast>0){
    block(-.13,.15+mast*.39,0,.039,.79*mast,.039,wood);
    for(let j=0;j<4;j++)block(-.095+Math.sin(j)*.04,.18+(.18+j*.16)*mast,0,.038,.151*mast,.55-j*.089,j===3?0xc46145:0xffe4ab);
   }
  }else if(train){
   const engine=carIndex===(p.reverse&&job.path.length>=5?2:0);
   block(0,.13,0,.87,.13,.45,dark);
   block(0,.365,0,.823,.383,.458,engine?0xc74426:0x235e73);
   block(0,.527,0,.803,.075,.461,0xf9cc6b);
   block(0,.574,0,.85,.058,.493,0xd8dedc);
   for(const s of [-1,1]){
    for(const i of [-1,0,1])block(i*.245,.39,s*.234,.165,.144,.018,0x9ed7de);

    if(engine){
     block(.417,.41,s*.104,.036,.17,.174,0x304459);
     block(.427,.236,s*.14,.024,.075,.075,0xffdb74,0,0,0,false);
    }
   }
   if(engine){
    block(-.08,.674,0,.039,.213,.033,slate,0,0,.83);
    block(-.16,.752,0,.038,.035,.38,slate);
   }
   for(const i of [-1,1]){
    const axle=railAxlePose1425(p.path,p.railStep,p.railReverse,i*.264);
    if(!axle)continue; // Never place the wheels on an unavailable/off-rail link.
    railAxle.position.set(axle.x,axle.deck,axle.z);railAxle.rotation.set(0,-axle.angle,0);railAxle.updateMatrix();
    stage=railAxle.matrix;
    for(const side of [-1,1])wheel(0,side*trackGauge1425,.087);
   }
   stage=vehicleRoot.matrix;
  }else if(['bus','coach','car'].includes(job.mode)){
   const bus=job.mode!=='car',length=bus?1.12:.68,width=bus?.46:.35,body=job.mode==='coach'?0x986b38:job.mode==='bus'?0x37a79b:0xe2b04e;
   block(0,.17,0,length,.19,width,0x384b4d);block(0,bus?.42:.33,0,length,.40,width,body);
   block(0,bus?.645:.49,0,length+.05,.055,width+.03,0xd6e4de);
   for(const side of [-1,1]){for(const x of bus?[-.36,-.08,.2,.42]:[-.17,.15])block(x,bus?.49:.38,side*width*.51,bus?.205:.175,.14,.02,0x8bd2df);for(const x of [-length*.3,length*.3])wheel(x,side*width*.49,.115);}
   block(length*.52,.43,0,.025,.17,width*.8,0x76bad0);for(const side of [-1,1])block(length*.54,.23,side*width*.34,.025,.05,.07,0xffdb95);
  }else{
   const truck=job.mode==='truck',horse=job.mode==='cart';
   const span=truck?.78:.58;
   block(-.134,.22,0,span,.128,.467,wood);
   for(const s of [-1,1]){
    wheel(-.21,s*.248,truck?.14:.179);
    block(-.14,.36,s*.223,span,.232,.052,0x99572e);
    if(truck)wheel(.352,s*.248,.14);
    else block(.319,.32,s*.172,.671,.047,.041,wood);
   }
   for(const i of [-1,1])for(const j of [-1,1]){
    block(-.136+i*.106,.427,j*.093,.204,.25,.172,cargo);
    block(-.136+i*.106,.551,j*.093,.039,.015,.176,0xffe1a5);
   }
   if(truck){
    block(.393,.397,0,.367,.415,.502,0xb4422d);
    block(.41,.511,0,.32,.175,.52,0x7ec1cd);
    block(.572,.51,0,.028,.173,.417,0x345873);
    for(const s of [-1,1])block(.589,.295,s*.166,.03,.074,.078,0xffed9d,0,0,0,false);
    block(.393,.62,0,.396,.049,.541,0xcd5231);
   }else if(horse){
    const gait=Math.sin(p.step*8);
    part('round',.555,.446,0,.731,.381,.31,0x884b2d);
    block(.78,.603,0,.18,.38,.21,0x794027,0,0,-.34);
    block(.895,.753+.026*gait,0,.312,.195,.18,0x995233,0,0,-.21);
    block(.273,.36,0,.092,.354,.099,dark,0,0,-.37);
    for(const s of [-1,1]){
     block(.81,.889,s*.062,.049,.114,.061,dark);
     for(const n of [-1,1])block(.55+.19*n,.213,.083*s,.074,.385,.073,0x553524,0,0,gait*s*n*.38);
    }
   }else{
    const stride=Math.sin(p.step*8);
    block(.434,.402,0,.23,.347,.315,0x297580,0,0,-.14);
    part('round',.465,.71,0,.275,.32,.277,0xefb483);
    part('post',.457,.836,0,.362,.079,.362,0xe1a757);
    for(const s of [-1,1]){
     block(.37,.177,s*.085,.095,.321,.098,0x334353,0,0,stride*s*.61);
     block(.336,.394,s*.176,.257,.085,.085,0xebb37a,0,0,.7);
    }
   }
  }
  stage=null;
 }
 function launchModel(clock){
  const lift=launchPose();
  if(!lift)return;
  const {x,z,rise,lean,seconds}=lift;
  const h=.52+rise;
  part('post',x,h+1.1,z,.46,2.24,.46,0xe7e9e4,0,0,lean);
  part('pine',x,h+2.51,z,.46,.61,.46,0xd35135);
  for(const side of [-1,1]){
   part('post',x+.27*side,h+.62,z,.2,1.25,.2,0xc8d1d6);
   part('pine',x+.27*side,h+1.34,z,.21,.24,.21,0xbb583c);
  }
  const flame=.72+.24*Math.sin(clock*46);
  part('pine',x,h-flame/2,z,.43,flame,.43,0xff8041,Math.PI,0,0,false);
  part('pine',x,h-flame/3,z,.28,flame*.73,.28,0xffef89,Math.PI,0,0,false);
  for(let i=0;i<16;i++){
   const u=(seconds*1.12+i/16)%1,size=.142+u*.57;
   part('round',x+Math.cos(i*2.4)*u,Math.max(.25,h-.55-u*2),z+Math.sin(i*2.4)*u,size,size*.72,size,i%3?0xe8dccc:0xb1afb0);
  }
 }
 function roadModel(c){
  const key=tileKey(c.x,c.y),links=streetEdges[key]||[];
  const paved=roadArt.main.has(key);
  for(const next of links){
   if(next<key)continue;
   const dx=cells[next].x-c.x,dz=cells[next].y-c.y;
   const x=c.x+dx*.5,z=c.y+dz*.5,track=railways.has(key)&&railways.has(next);
   const main=paved&&roadArt.main.has(next),span=c.bridge||cells[next].bridge;
   if(!track&&!span){
    const w=laneVisualRoad1425({track:false,span:false,level:trafficCapacityRoadLevel(roadWorksKey(key,next))},main).width;
    block(x,.019,z,dx?1.006:w,.027,dx?w:1.006,main?0x53616a:0xa98f62);
    if(main)for(const side of [-1,1])block(x+dz*(w*.5+.007)*side,.027,z+dx*(w*.5+.007)*side,dx?.97:.032,.028,dx?.032:.97,0xb8b5a4);
   }
   if(track){
    // Draw only the actually legal road directions alongside the existing rail.
    for(const side of [-1,1])if(side>0?laneEdge1425(key,next):laneEdge1425(next,key)){
     const rx=x-dz*sharedLane1425*side,rz=z+dx*sharedLane1425*side;
     block(rx,.04,rz,dx?1.006:sharedWidth1425,.012,dx?sharedWidth1425:1.006,0x647078);
     block(rx-dz*.095*side,.048,rz+dx*.095*side,dx?.93:.014,.008,dx?.014:.93,0xe4ddb9);
    }
    for(const offset of [-.375,-.125,.125,.375]){
     block(x+dx*offset,.064,z+dz*offset,dx?.086:.58,.044,dx?.58:.086,0x583f31);
    }
    for(const s of [-1,1]){
     block(x+trackGauge1425*dz*s,.106,z+trackGauge1425*dx*s,dx?1:.052,.072,dx?.052:1,0x525864);
     block(x+trackGauge1425*dz*s,.144,z+trackGauge1425*dx*s,dx?1:.04,.009,dx?.04:1,0xb9c7c8);
    }
   }else if(main&&industrialRoads&&!span){
    block(x,.043,z,dx?.37:.024,.014,dx?.024:.37,0xe8d7a0);
    const level=trafficCapacityRoadLevel(trafficEdgeKey(key,next));
    if(level>=1)for(const side of [-1,1])block(x+dz*.24*side,.06,z+dx*.24*side,dx?.82:.022,.012,dx?.022:.82,level>=2?0x8dd8d0:0xe8e4d3);
    if(level>=3)for(const side of [-1,1])block(x+dz*.38*side,.06,z+dx*.38*side,dx?.82:.018,.012,dx?.018:.82,0xf2ece3);
    const rule=economy.roadNetwork10?.rules?.[roadWorksKey(key,next)];
    if(rule?.oneWay){const forward=rule.oneWay===key+'>'+next?1:-1;block(x+dx*.18*forward,.07,z+dz*.18*forward,dx?.10:.20,.015,dx?.20:.10,0x9dedf2);}
    if(rule?.freightBan)block(x,.08,z,.16,.015,.16,0xd98663);
   }
  }
  if(economy.roadNetwork10?.signals?.[key])for(const side of [-1,1]){
   const sx=c.x+.40*side,sz=c.y+.40;block(sx,.31,sz,.035,.62,.035,0x4d5961);block(sx,.69,sz,.13,.27,.10,0x243841);
   block(sx,.76,sz+.055,.075,.065,.018,0xde6349);block(sx,.63,sz+.055,.075,.065,.018,0x71d5a0);
  }
  if(Object.values(economy.transit10?.lines||{}).some(l=>l.active!==false&&l.stops.includes(key))){
   block(c.x+.41,.25,c.y-.19,.045,.50,.045,0x37636d);block(c.x+.41,.55,c.y-.19,.15,.20,.055,0x78cfb7);
  }
  if(junctions.has(key)&&paved&&industrialRoads&&!railways.has(key)&&!c.bridge){
   for(const next of links.filter(n=>roadArt.main.has(n))){
    const dx=cells[next].x-c.x,dz=cells[next].y-c.y;
    for(const i of [-2,-1,0,1,2])block(c.x+dx*.36+i*.125*dz,.032,c.y+dz*.36+i*.125*dx,dx?.16:.075,.016,dx?.075:.16,0xe9e8d7);
   }
  }
 }
 let industrialRoads=false,roadArt={main:new Set(),lit:[]};

 function terrainLevel(x,z){
  const cell=cellAt(x,z);
  return cell?.water||cell?.bridge ? -.395 : groundHeight(x,z);
 }
 function landscape(){
  const previous=surfaceChunks.splice(0);
  for(const old of previous){scene.remove(old);old.geometry.dispose();}
  if(previous.length)previous[0].material.dispose();
  const tiles=new Map(),s=calendarSeason169();
  let pos,cols;
  const palette={plain:[0xa6c962,0x9ebb5b,0xd1b568,0xc5d5cc][s],hill:0x8daa71,mine:0xaba48f,forest:0x79a456,wetland:0x689e7a,desert:0xe7bc76};
  function vertex(x,y,z){pos.push(x,y,z);cols.push(c3.r,c3.g,c3.b);}
  begin(terrain);
  for(const c of cells){
   const x=c.x,z=c.y,y=groundHeight(x,z),k=Math.abs(Math.sin(x*431+z*711.13)*313.453)%1;
   chunk=chunkIndex(x,z);
   let buf=tiles.get(chunk);if(!buf){buf={pos:[],cols:[]};tiles.set(chunk,buf);}
   ({pos,cols}=buf);
   const key=tileKey(x,z),road=roads.has(key),base=c.water||c.bridge||c.ford?0x36a9b2:road?(roadArt.main.has(key)?0xb3aa93:0xc5b384):c.building?0xc7b883:drought>0?0xc1a960:palette[c.terrain]||palette.plain;
   c3.set(base).multiplyScalar(.9+.14*k);
   const py=c.ford?-.065:terrainLevel(x,z);
   const a=x-.5,b=x+.5,l=z-.5,r=z+.5;
   vertex(a,py,l);vertex(a,py,r);vertex(b,py,r);vertex(a,py,l);vertex(b,py,r);vertex(b,py,l);
   c3.multiplyScalar(.72);
   for(const [i,j,u,w,dx,dz] of [[a,l,a,r,-1,0],[b,r,b,l,1,0],[a,r,b,r,0,1],[b,l,a,l,0,-1]]){
    const ny=cellAt(x+dx,z+dz)?terrainLevel(x+dx,z+dz):-.78;
    if(ny>=py)continue;
    vertex(i,py,j);vertex(i,ny,j);vertex(u,ny,w);vertex(i,py,j);vertex(u,ny,w);vertex(u,py,w);
   }
   if(c.bridge){
    for(let j=-2;j<=2;j++)block(x+j*.2,0,z,.19,.092,.99,0xa96e40);
    for(const d of [-1,1]){
     block(x,.31,z+d*.47,1,.069,.069,wood);
     for(const i of [-.45,.45])block(x+i,-.05,z+d*.47,.09,.78,.09,dark);
    }
   }
   if(road)roadModel(c);
   if(road&&!streetEdges[key]?.length&&!c.bridge&&!railways.has(key)){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     if((x+z+i+j)%3)continue;
     block(x+i*.31,.007,z+j*.31,.226+k*.05,.014,.16,k<.63?0xcba978:0xe8c893,0,(k-.5)*.33);
    }
   }
   if(c.ford){
    for(let i=-2;i<=2;i++)part('round',x+.19*i,.029,z+.09*Math.cos(i*2),.32,.18,.31,0x959184);
   }
   if(c.building||c.water||c.ford||road)continue;
   const verge=connections[tileKey(x,z)].some(i=>roads.has(i));
   if(verge){
    for(const side of [-1,1]){
     if(c.terrain==='mine'||c.terrain==='hill')part('round',x+.21*side,y+.041,z,.34,.26,.34,0x93897c);
     else if(k<.48)part('pine',x+.19*side,y+.094,z,.13,.207,.13,0x68995e);
    }
   }else if(c.wood>2.2&&k>.29||c.terrain!=='desert'&&c.terrain!=='mine'&&k>.924)tree(x,y,z,k,s);
   else if(c.terrain==='wetland'&&k<.32){
    for(let i=-2;i<=2;i++){
     const h=.21+(i+2)*.063;
     block(x+i*.072,y+h/2,z+.08*Math.sin(i*4),.035,h,.035,0x708e39,0,0,-i*.07);
     if(i%2)block(x+i*.09,y+h,z,.058,.13,.05,0xa97131);
    }
   }
   else if(c.terrain==='mine'||c.terrain==='hill'&&k<.32){
    part('round',x,y+.18,z,.9,.54+k*.54,.87,k>.57?0x8c8174:0x938d85);
    part('round',x+.24,y+.09,z+.31,.48,.37,.43,0xbbb09a);
   }else if(k<.19&&quality!=='lite'){
    for(let i=-1;i<2;i++)part('pine',x+i*.08,y+.09,z+i*.05,.07,.19+i*.04,.08,k<.07?0xffe195:0x78a149,0,0,-i*.34);
   }
  }
  const groundMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const {pos,cols} of tiles.values()){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
   const surface=new T.Mesh(g,groundMaterial);surface.receiveShadow=true;scene.add(surface);surfaceChunks.push(surface);
  }
  end();
 }
 const fires=[],cranes=[],smokestacks=[];
 let landmark=null;
 function campShelter(b,x,z,age){
  const thatch=b.id%2?0xd6a553:0xc4984d;
  part('disc',x,.017,z,2.04,1,2.04,0xb69b62);
  if(!age&&b.shelter==='cave'){
   // 组合岩块围出洞口，内壁后缩，入口留出火塘。
   part('round',x,1.01,z-.39,2.17,2.18,1.36,0x6c6962);
   part('round',x,.61,z+.09,1.58,1.74,1.04,0x302c2a);
   for(const side of [-1,1]){
    part('round',x+side*.77,.68,z+.23,.88,1.7,1.64,side<0?0x867f74:0x797369,.12,side*.24,-side*.27);
    part('round',x+side*.83,.27,z+.79,.72,.69,.58,0xaba18d);
    part('round',x+side*.58,1.29,z+.14,1.23,1.04,1.53,0x9b988b,0,.24,side*.21);
   }
   part('round',x,1.66,z+.04,2.01,.81,1.75,0xb0a28d);
   for(let j=-2;j<=2;j++)part('round',x+j*.31,1.81-.069*j*j,z-.23,.76,.38,.93,0x798348);
   for(let i=0;i<4;i++)block(x-.73+i*.13,.078,z+1.04,.14,.11,.43,wood,0,.3);
  }else if(age===0){
   for(const d of [-1,1]){
    block(x+d*.36,.578,z,.081,1.42,1.31,thatch,0,0,d*.57);
    for(let i=-3;i<=3;i++){
     block(x+d*.392,.59,z+i*.193,.064,1.46,.148,i%2?0x9a733d:0xb68848,0,0,d*.57);
    }
    for(const k of [-1,1])block(x+d*.341,.64,z+.71*k,.074,1.72,.07,wood,0,0,d*.57);
   }
   block(x,1.16,z,.101,.1,1.76,dark);
   block(x,.067,z+.18,.85,.1,1.16,0x796140);
  }else{
   part('post',x,.43,z,1.49,.84,1.49,0xcb985e);
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    block(x+.73*Math.sin(a),.47,z+.73*Math.cos(a),.06,.91,.06,wood);
   }
   for(let i=0;i<3;i++)part('pine',x,1.15+i*.15,z,2.18-i*.36,.89-i*.134,2.18-i*.36,i===1?0xb18039:thatch);
   for(let i=0;i<14;i++){
    const a=2*Math.PI*i/14;
    block(x+1.01*Math.sin(a),.735,z+1.01*Math.cos(a),.21,.119,.09,0xa87637,0,a);
   }
   block(x,.356,z+.751,.433,.716,.068,dark);
   for(const d of [-1,1])block(x+d*.242,.386,z+.817,.074,.77,.08,wood);
   block(x,.77,z+.841,.64,.066,.096,wood);
   part('post',x,1.52,z,.127,.57,.127,wood);
  }
  if(b.shelter==='cave'||b.id%3===0){
   const q=z+.95;
   for(let i=0;i<8;i++)part('round',x+Math.cos(i*.785)*.24,.082,q+.24*Math.sin(i*.785),.159,.125,.169,slate);
   for(const a of [-.8,.8])block(x,.093,q,.5,.099,.095,dark,0,a);
   fires.push([x,q]);
  }
 }
 function urbanTower(b,x,z,age){
  if(b===landmark){
   // 滨江综合塔。下部保留住户和商铺，上层是观景层与通信天线。
   const light=nightView?0xff68a6:0xb04264;
   block(x,.18,z,1.92,.36,1.91,0x647a87);
   for(let n=0;n<5;n++){
    block(x,.614+n*.527,z,1.61,.496,1.59,0x345369);
    block(x,.634+n*.527,z,1.63,.294,1.613,nightView?0xffd289:0x8dc8d8,0,0,0,!nightView);
   }
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3,u=Math.sin(a),v=Math.cos(a);
    part('post',x+.45*u,6.52,z+.45*v,.163,8.05,.163,0xc9d5db);
    part('post',x+.794*u,1.83,z+.794*v,.204,3.5,.204,0xb3bad1,-v*.161,0,u*.161);
   }
   for(const [height,width] of [[3.51,2.09],[9.74,1.66],[11.69,.84]]){
    part('round',x,height,z,width,width*.85,width,light,0,0,0,!nightView);
    for(const sign of [-1,1])part('post',x,height+sign*width*.14,z,width*.95,.089,width*.95,0xe7e3d8);
    part('post',x,height,z,width*1.064,.183,width*1.064,nightView?0x7bfcfc:0x283952,0,0,0,!nightView);
   }
   for(let i=0;i<4;i++)part('post',x,5.1+i*.86,z,1.13,.098,1.13,0x9cdbfa,0,0,0,!nightView);
   part('post',x,11.45,z,.262,3.4,.262,0xbed4db);
   part('pine',x,13.71,z,.2,1.39,.2,0xba4763);
   part('round',x,14.42,z,.133,.143,.133,0xff6154,0,0,0,false);
   return;
  }
  const office=b.type!=='house',w=b.w-.32,d=b.h-.39;
  const seed=(b.id*37+b.y*17+b.x*13)%13;
  const tall=age>=7;
  const floors=tall?7+seed%8+(office?3:0):4+seed%4;
  const glass=[0x347593,0x38677d,0x28516c,0x3b8585,0x506784][seed%5];
  const edges=[0xbdd5cf,0xe6e0cb,0x91acbc,0xd6c4a1][seed%4];
  const light=nightView?0xffcc76:0x9ae6e0;
  const accent=[0xffc35c,0x54dccc,0xfa8661,0x71caff][seed%4];
  const base=1.01,step=tall?.65:.72;
  block(x,.05,z,b.w-.012,.1,b.h-.012,0x8f9894);
  block(x,.56,z,w,1,d,0x243c4d);
  for(const s of [-1,1]){
   block(x+s*w*.33,.49,z+d*.503,w*.235,.54,.053,light,0,0,0,!nightView);
   block(x+s*w*.157,.51,z+d*.531,.061,.89,.084,edges);
  }
  block(x,.5,z+d*.5,.39,.79,.061,0x528394);
  block(x,.932,z+d*.525,w+.12,.137,.23,accent,0,0,0,false);
  let width=w,depth=d;
  const height=base+floors*step;
  for(let k=0;k<floors;k++){
   if(tall&&(k===3||k===floors-3)){width*=.86;depth*=.88;}
   const y=base+(k+.5)*step;
   block(x,y,z,width,step,depth,glass);
   block(x,y+step*.461,z,width+.062,.067,depth+.062,k===2&&tall?accent:edges);
   for(const s of [-1,1]){
    const lit=nightView&&(k+seed+s)%3!==0;
    const pane=lit?(k%2?0xffd796:0xffefbe):nightView?0x26455b:k%2?0x689bb1:0x86b3bc;
    block(x,y,z+s*depth*.504,width*.868,.325,.02,pane,0,0,0,!lit);
    block(x+s*width*.504,y,z,.021,.325,depth*.864,pane,0,0,0,!lit);
    if(!office&&k%3===1)block(x,y-.202,z+s*depth*.54,width*.97,.06,.182,0xd1d2be);
   }
  }
  if(tall&&seed%3===0){
   for(const s of [-1,1]){
    block(x+s*w*.48,1.96,z+d*.51,.07,1.88,.052,accent,0,0,0,false);
    block(x+s*width*.45,(height+base)/2,z+depth*.517,.042,height-base,.044,accent,0,0,0,!nightView);
   }
  }
  for(const u of [-1,1])for(const v of [-1,1]){
   block(x+u*width*.24,(height+base)/2,z+v*depth*.515,.046,height-base,.058,edges);
   block(x+v*width*.516,(height+base)/2,z+u*depth*.25,.058,height-base,.046,edges);
  }
  block(x,height+.06,z,width+.102,.12,depth+.1,0x5a727e);
  block(x,height+.23,z,width*.65,.33,depth*.54,0x899aa1);
  if(tall&&seed%2){
   block(x,height+.566,z,width*.43,.46,depth*.37,glass);
   block(x,height+.83,z,width*.47,.08,depth*.41,accent,0,0,0,false);
   part('post',x,height+1.34,z,.061,1.04,.061,slate);
   part('round',x,height+1.9,z,.116,.12,.116,0xff4845,0,0,0,false);
  }else for(const s of [-1,1])block(x+width*.24*s,height+.43,z+.1,width*.39,.06,.58,0x25416a,.32);
 }
 function arcade(b,x,z){
  const h=1.94+(b.id%2)*.62,w=b.w-.29,d=b.h-.36;
  block(x,h/2,z,w,h,d,0xe4c498);
  for(const side of [-1,1]){
   block(x+side*w*.47,h/2,z,.105,h,.935*d,0xa1593e);
   for(let floor=0;floor<2;floor++){
    const y=.52+floor*.89;
    block(x+side*w*.275,y,z+d*.505,.41,.484,.074,0x3d5462);
    block(x+side*w*.275,y,z+d*.535,.035,.49,.031,dark);
    block(x+side*w*.275,y,z+d*.546,.403,.038,.03,dark);
   }
   block(x,h+.22,z+side*d*.26,w+.22,.154,d*.69,0x944834,side*.47);
  }
  block(x,h+.46,z,w+.28,.109,.141,dark);
  block(x,.42,z+.51*d,.35,.83,.08,dark);
  for(let i=-3;i<=3;i++)block(x+i*w/7,.891,z+.56*d,w/7,.106,.375,i%2?0xffecbd:b.id%2?0x307469:0xbf5534,.29);
  for(let i=-1;i<=1;i++)block(x+i*w*.44,.465,z+.64*d,.057,.93,.07,wood);
  block(x+w*.305,h+.38,z-.158,.217,.94,.23,0x83573e);
 }


 function cities(){
  begin(staticB);wheels.length=fires.length=cranes.length=smokestacks.length=0;siteAt.clear();
  landmark=buildings.find(b=>b.landmark);
  for(const b of buildings){
   siteAt.set(b.id,b);
   if(b.facility16){
    chunk=chunkIndex(b.x,b.y);
    if(b.facility16.open!=null)plantMesh16(part,b,b.x+(b.w-1)/2,b.y+(b.h-1)/2);
    else part('box',b.x+(b.w-1)/2,.08,b.y+(b.h-1)/2,b.w-.05,.16,b.h-.05,0x917b65);
    continue;
   }
   const {type,w,h}=b,x=b.x+(w-1)/2,z=b.y+(h-1)/2;chunk=chunkIndex(x,z);
   const t=cellTribe(cellAt(b.x,b.y)),era=cityStage(b),modern=era>=5,power=v10BuildingPower(b,t);
   if(b.works){
    const rise=.74+era*.44;
    if(b.works.to>=5){
     const high=b.works.to===7?8.4:b.works.to===6?5:3.9;
     const shaft=x-.87;
     cranes.push({x:shaft,y:high,z:z+.79,j:b.works});
     for(const s of [-1,1])block(shaft+s*.096,high/2,z+.79,.055,high,.064,0xe59b2a);
     for(let i=0;i<high;i+=.31)block(shaft,i,z+.79,.041,.39,.04,0xedb633,0,0,i%.62<.31?.55:-.55);
    }
    for(const side of [-1,1]){
     block(x+side*w*.446,rise/2,z+h*.46,.058,rise,.058,wood);
     block(x,rise*(side<0?.38:.91),z+h*.46,w,.065,.13,0xd49542);
    }
   }
   if(type==='house'&&era<2){campShelter(b,x,z,era);continue;}
   if((type==='house'||type==='market'||type==='council'||type==='clinic')&&era>=6){urbanTower(b,x,z,era);continue;}
   if((type==='house'||type==='market')&&era===4){arcade(b,x,z);continue;}
   const color=t?.color||0x318e85;
   if(type==='well'){
    block(x,.08,z,w-.1,.16,h-.1,0xc4d0c6);part('post',x,.48,z,.95,.78,.95,0x477c89);part('post',x,.89,z,.78,.06,.78,0x7cc6dc);
    for(const s of [-1,1])block(x+s*.57,.36,z,.13,.56,1.42,0x729eaa);block(x,.16,z+.62,.74,.31,.42,0x457d8b);continue;
   }
   if(type==='waste'){
    block(x,.07,z,w-.12,.14,h-.12,0xadb79e);for(const s of [-1,1]){block(x+s*.48,.42,z,.74,.68,1.2,0x669b76);block(x+s*.48,.78,z,.8,.055,1.25,0x324f45);}
    block(x,.31,z+.67,.52,.38,.20,0x99b9aa);continue;
   }
   if(type==='sewage'){
    block(x,.06,z,w-.12,.12,h-.1,0x9da9a6);for(const side of [-1,1]){part('post',x+side*.70,.38,z,.9,.62,.9,0x5e7b75);part('post',x+side*.70,.71,z,.76,.045,.76,0x708f81);}
    block(x,.20,z+.62,1.25,.30,.37,0x8b9f96);continue;
   }
   if(type==='substation'){
    block(x,.08,z,w-.1,.16,h-.12,0xc6c5a2);block(x,.46,z,.95,.74,.82,0xa5aeb0);for(const side of [-1,1]){block(x+side*.47,.97,z,.045,.53,.045,0x485b68);part('post',x+side*.47,1.13,z,.18,.18,.18,0xdcc775);}block(x,1.15,z,1.02,.035,.035,0x424f55);continue;
   }
   if(type==='firehouse'){
    block(x,.71,z,w-.15,1.42,h-.15,0xebd6b4);block(x,1.44,z,w+.07,.12,h+.07,0xa94d3f);for(const s of [-1,1])block(x+s*.7,.49,z+h*.46,.75,.92,.06,0xc85846);
    block(x,1.78,z,.08,.6,.08,0x556069);part('round',x,2.11,z,.15,.15,.15,0xf8a64a);continue;
   }
   if(b.farmMall){
    const height=2.4+.42*(b.id%3);
    block(x,height*.5,z,w-.24,height,h-.22,0x28526a);
    for(let k=0;k<3;k++){
     block(x,.32+k*.76,z,w-.172,.39,h-.161,nightView?0xffd18a:0x83bcca,0,0,0,!nightView);
     block(x,.075+k*.76,z,w-.082,.099,h-.089,0xb1b8ac);
    }
    for(let k=-3;k<=3;k++){
     block(x+k*.53,height/2,z+h*.475,.074,height,.079,0x42616c);
     block(x+k*.532,.89,z+h*.485,.5,.22,.16,[0xffad3b,0x49e0c6,0xed6676][(k+3)%3],0,0,0,false);
    }
    block(x,height,z,w-.02,.124,h-.02,0x909c89);
    for(let k=-2;k<=2;k++){
     block(x,height+.16,z+.463*k,w-.4,.24,.375,k%2?0x84bd45:0x4f9547);
     for(let j=-3;j<=3;j++)part('round',x+j*.46,height+.32,z+k*.463,.248,.199,.216,j%2?0xc6d854:0x709c2d);
    }
    for(const s of [-1,1])for(const t of [-1,1])block(x+s*.94,height+.412,z+t*.63,1.72,.061,.61,0x7dc0cc,t*.46);
    continue;
   }
   if(type==='farm'||type==='wood'){
    block(x,.032,z,w-.12,.064,h-.12,type==='farm'?0x936335:0x688542);
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
     const u=b.x+i,q=b.y+j;
     if(type==='wood')tree(u,.05,q,(i+j)/5,Math.floor(day/30)%4);
     else{
      const crop=.09+.29*cellAt(u,q).food/18;
      for(const k of [-.25,.25]){
       block(u+k,.058+crop/2,q,.318,crop,.96,0x78913d);
       block(u+k,.084+crop,q,.28,.075,.95,crop>.24?0xf2bb48:0xb2ce58);
      }
     }
    }
    for(const j of [-1,1])for(let i=0;i<w;i++){
     block(b.x+i,.19,z+j*(h*.5-.07),1,.05,.06,wood);
     block(b.x+i+.41,.15,z+j*(h*.5-.07),.075,.39,.08,wood);
    }
    continue;
   }
   if(type==='market'){
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
     const u=x+.73*(2*i-1),q=z+.66*(2*j-1);
     block(u,.24,q,1.24,.45,.66,wood);
     for(const d of [-1,1])block(u+.54*d,.62,q-.25,.075,1.24,.07,dark);
     for(let k=-2;k<=2;k++){
      const tint=k%2?0xffebcc:[0xc95339,0x167771,0xd48433,0x406581][i+2*j];
      block(u+.26*k,1.17,q,.26,.07,1.06,tint,.18);
      block(u+.26*k,1.02,q+.51,.26,.16,.067,tint);
      part('round',u+.21*k,.527,q,.23,.225,.24,k%2?0xfda544:0x9dca51);
     }
    }
    continue;
   }
   if(['mine','quarry'].includes(type)){
    for(let i=0;i<7;i++)part('round',x+Math.sin(i)*.85,.15,z+Math.cos(i)*.52,.89,.98,.75,0x75797a);
    block(x,.4,z,1.2,.8,.65,dark);block(x,1,z,1.5,.25,.71,wood);continue;
   }
   if(type==='waterwheel')wheels.push([x+1.05,z]);
   if(type==='spaceport'){
    block(x,.18,z,3.1,.2,2.2,0x8a8f8c);
    block(x,.42,z,2.1,.14,1.35,0xc4c8c3);
    for(let j=0;j<5;j++){
     block(x-1,.42+.61*j,z,.107,.66,.118,slate);
     block(x-.743,.645+.61*j,z,.648,.075,.155,0xc65b38);
    }
    if(rocketLaunch?.base===b.id)continue;
    block(x,1.55,z,.46,2.4,.46,0xe8e8e8);
    part('pine',x,2.95,z,.34,.5,.34,0xd9534f);
    block(x-.6,1.25,z,.24,1,.24,0x5a87c9);
    block(x+.6,1.25,z,.24,1,.24,0x5a87c9);
    continue;
   }
   const tower=type==='watchtower',wall=type==='wall',civic=type==='council'||type==='academy'||type==='school';
   const roof=modern?slate:era>2?0x516574:civic?0x267778:era>=2?[0xaa4734,0xbc5338,0xde8247,0xa95732][b.id%4]:[0xc9a552,0xd8b45a,0xbf9448,0xc9a552][b.id%4];
   const factory=['workshop','arsenal','foundry'].includes(type);
   const levels=wall?1:tower?3:type==='waterwheel'?1:factory?modern?2:1:modern?civic?3:2+b.id%4:civic||era>=3?2:1;
   const top=levels*.89+.14,f=w*(tower?.57:.79),d=h*(tower?.56:.72);
   block(x,.08,z,f+.22,.16,d+.2,0x867a6d);
   const facade=civic?0xd8ccac:factory?0x9d6649:[0xabbac1,0xbfcac5,0xe5cfae,0xdfb598][b.id%4];
   block(x,top/2,z,f,top,d,wall?0x969997:modern?facade:era>=2?0xe0c59e:0xf4d6a4);
   const beam=modern?slate:wood;
   if(!tower&&!wall&&!modern){
    for(const s of [-1,1]){
     block(x+s*f*.32,.359,z+d*.51,.37,.055,.12,wood);
     block(x+s*f*.32,.537,z+d*.51,.026,.33,.05,bronze);
     block(x+s*f*.32,.528,z+d*.509,.28,.029,.052,bronze);
    }
    if(type==='house'){
     for(const i of [-1,0,1])part('round',x+f*.3+i*.116,.425,z+d*.53,.14,.126,.134,i?0x93b53e:0xf37946);
     part('post',x-f*.54,.19,z+d*.58,.31,.38,.31,wood);
     for(const q of [.091,.28])part('post',x-f*.54,q,z+d*.58,.323,.039,.323,dark);
    }
    if(civic){
     for(const j of [-1,1])block(x+j*.41,.57,z+d*.64,.08,1.1,.08,dark);
     block(x,1.1,z+d*.62,1.08,.11,.49,roof,.18);
    }
   }
   if(modern&&factory){
    for(const j of [-1,1]){
     const u=x+j*f*.29;
     smokestacks.push([u,top+2,z-.32]);
     part('post',u,top+1,z-.32,.26,1.97,.26,0xa7523b);
     part('post',u,top+1.59,z-.32,.267,.29,.267,0xece2c7);
     part('post',u,top+1.98,z-.32,.302,.11,.302,dark);
    }
    for(let j=-2;j<=2;j++)block(x+.39*j,.59,z+d*.5+.071,.342,.74,.08,0x50606b);
   }else if(modern&&type==='academy'){
    part('post',x,top+.4,z,1.292,.48,1.292,slate);
    part('round',x,top+.63,z,1.32,1.18,1.32,0xd3e0e5);
    part('post',x,top+1,z+.47,.24,.89,.24,dark,1.06);
   }else if(modern&&type==='house'){
    for(let i=1;i<levels;i++)for(const j of [-1,1]){
     const u=x+j*f*.29;
     block(u,.17+i*.89,z+d*.54,.54,.084,.32,0x758692);
     block(u,.354+i*.89,z+d*.632,.54,.091,.044,slate);
     for(const k of [-1,1])block(u+k*.235,.25+i*.89,z+d*.632,.048,.21,.04,slate);
     if((b.id+i+j)%3===0)part('round',u,.35+i*.89,z+d*.596,.24,.24,.18,0x5d9647);
    }
   }
   if(modern&&era===6&&!factory&&!civic){
    block(x,top+.88,z,.043,1.66,.043,slate);
    part('round',x,top+1.71,z,.091,.091,.091,0xff7458,0,0,0,false);
    for(let i=-1;i<2;i++)block(x+i*.24,top+.5,z+.35,.213,.04,.55,0x264861,.42);
   }
   if(!wall){
    for(let i=0;i<levels;i++){
     block(x,.14+i*.89,z,f+.105,.094,d+.09,beam);
     for(const dir of [-1,1]){
      for(const j of [-1,1]){
       block(x+j*f*.32,.55+i*.89,z+dir*d*.5,.29,.34,.04,power?0xffce6c:modern?0x42768c:0x374a4d,0,0,0,!power);
       block(x+j*f*.5,.55+i*.89,z+dir*d*.29,.044,.32,.26,power?0xffda87:0x3d585b,0,0,0,!power);
       block(x+j*f*.49,.49+i*.89,z+dir*d*.49,.1,.9,.1,beam);
      }
     }
    }
    block(x,.44,z+d*.5,.39,.69,.09,dark);
    block(x,.14,z+d*.5+.12,.66,.18,.29,0xa2937c);
   }
   block(x,top,z,f+.27,.14,d+.27,wall?0x767f86:dark);
   if(wall||tower){
    for(const i of [-1,1])for(const j of [-1,1])block(x+i*f*.47,top+.158,z+j*d*.47,.24,.28,.23,0xafad9f);
   }else if(modern){
    block(x,top+.129,z,f+.15,.22,d+.15,0x7e979b);
    block(x,top+.34,z,.58,.32,.67,slate);
   }else{
    for(const s of [-1,1]){
     block(x,top+.266,z+s*d*.29,f+.36,.136,d*.71,roof,s*.52);
     for(let i=0;i<=6;i++)block(x+(i-3)*(f+.31)/6,top+.329,z+s*d*.29,.046,.038,d*.72,roof,s*.52);
    }
    block(x,top+.54,z,f+.45,.116,.139,dark);
    block(x,top+.125,z,f-.06,.323,d*.55,beam);
   }
   if(type==='clinic'){block(x,top+.27,z+d*.6,.57,.165,.1,0xc43e2f);block(x,top+.27,z+d*.6,.165,.57,.1,0xc43e2f);}
   if(civic||tower){
    block(x,top+.71,z,.051,1.42,.05,wood);
    block(x+.32,top+1.18,z,.612,.355,.055,color);
    block(x+.32,top+1.18,z,.128,.124,.061,0xffdc87,0,0,.76);
   }else if(!wall&&!modern)block(x+w*.26,top+.48,b.y+.18,.219,.96,.24,0x7d5948);
   if(power){
    block(x-f*.53,.68,z+d*.66,.06,1.36,.06,slate);
    part('round',x-f*.53,1.4,z+d*.66,.25,.32,.25,0xffee97,0,0,0,false);
   }
  }
  for(const {key,x,z,dx,dz} of roadArt.lit){
   const c=cells[key];chunk=chunkIndex(c.x,c.y);
   block(x,.69,z,.043,1.38,.043,slate);
   block(x-(dz?.115:0),1.38,z-(dx?.115:0),dz?.27:.052,.046,dx?.27:.052,slate);
   block(x-(dz?.23:0),1.34,z-(dx?.23:0),.16,.055,.12,nightView?0xffeab0:0xe6dfc8,0,0,0,!nightView);
   if(nightView)part('disc',c.x,.034,c.y,.63,1,.57,0x786b46,0,0,0,false);
  }
  for(const t of activeTribes()){
   const j=t.project;if(!j)continue;
   const {w,h}=buildingTypes[j.type],x=j.x+(w-1)/2,z=j.y+(h-1)/2,y=.18+j.done/j.need;chunk=chunkIndex(x,z);
   block(x,y/2,z,w-.2,y,h-.2,0xc29765);
   for(const d of [-1,1])for(const f of [-1,1]){
    block(x+d*w*.46,.84,z+f*h*.46,.095,1.68,.095,wood);
    block(x,f===1?1.51:.73,z+d*h*.46,w,.087,.09,wood);
   }
  }
  end();
 }

 const root=new T.Object3D(),arm=new T.Object3D(),pose=new T.Matrix4();
 function inside(x,z){
  const c=cellAt(Math.round(x),Math.round(z)),b=siteAt.get(c?.building);
  if(!b||['wood','farm'].includes(b.type))return [x,z];
  const edge=b.y+b.h-.54;
  return [x,edge<H-1?edge:b.y-.55];
 }
 function resident(p,clock,override){
  if(!override&&p.transit10&&economy.transit10?.lines[p.transit10.line]&&economy.transit10.lines[p.transit10.line].active!==false)return;
  const isTracked=selected===p.id;
  const scene=override?{}:p.scene||{},a=p.activity;
  const declared=activityVisual[a]?.kind;
  const actual=residentActivityText26(p);
  let kind=scene.kind==='attack'?(actual==='交战'?'attack':'idle'):(scene.kind||(declared==='attack'?'idle':declared)||'idle');
  const route=p.turnRoute||[],phase=movementPhase();
  const walking=!override&&route.length>1&&phase<1;
  let x=p.x,z=p.y,angle=(p.id*31%19-9)*.12;
  if(walking){
   const d=phase*(route.length-1),k=Math.floor(d),u=d-k,r=route[k],s=route[k+1];
   x=r[0]+(s[0]-r[0])*u;z=r[1]+(s[1]-r[1])*u;
   angle=Math.atan2(s[0]-r[0],s[1]-r[1]);
  }
  if(scene.with&&!walking){
   const other=registry.get(scene.with);if(other)angle=Math.atan2(other.x-x,other.y-z);
  }else if(scene.site&&!walking)angle=Math.atan2(scene.site[0]-x,scene.site[1]-z);
  if(override){x=override[1];z=override[2];kind='army';}
  if(!walking)[x,z]=inside(x,z);
  const k=grouped.get(tileKey(Math.round(x),Math.round(z)))||0;
  grouped.set(tileKey(Math.round(x),Math.round(z)),k+1);
  const offset=Math.min(walking||cellAt(Math.round(x),Math.round(z))?.bridge?.16:1.13,.46*Math.sqrt(k));
  const dx=Math.cos(2.4*k)*offset,dz=Math.sin(2.4*k)*offset;
  const tryOffset=(ox,oz)=>{const a=cellAt(Math.round(x),Math.round(z)),b=cellAt(Math.round(x+ox),Math.round(z+oz));if(!a||!b||b.water)return;if(!override){const ak=tileKey(a.x,a.y),bk=tileKey(b.x,b.y);if(groundHeight(b.x,b.y)>.45||(ak!==bk&&!walkingEdges[ak]?.some(e=>e.key===bk)))return;}x+=ox;z+=oz;};
  tryOffset(dx,dz);

  // 人行空间留在道路两侧，避免人物站在列车中心线上。
  const roadKey=tileKey(Math.round(x),Math.round(z));
  if(!override&&roads.has(roadKey)){
   const alongX=streetEdges[roadKey].some(next=>Math.abs(next-roadKey)===1);
   const side=p.id%2?-.33:.33;
   if(alongX)tryOffset(0,side);else tryOffset(side,0);
  }
  const y=groundHeight(x,z)+(railways.has(tileKey(Math.round(x),Math.round(z)))?.155:.07);
  const h=(p.age<30?.69:1)*.78;
  const military=override||campaignAssignment(p);
  const uniform=military?(military.attacker===p.tribeId?redArmy:blueArmy):null;
  const primitive=wilderness()&&(tribeOf(p)?.urban||0)<2;
  const cloth=override?.[5]||uniform||(primitive?[0xac7848,0xc49665,0x81563b,0xb98b4c][p.id%4]:colors[p.role])||0x73bab0;
  const hair=p.age>280?0xc9bda2:[0x482b20,0x826048,0x303137,0x8c4523][p.id%4];
  const skin=[0xf5bc87,0xe9a871,0xc98150,0xffcf9c][p.id%4];
  const labor=['build','wood','tools','food','science','teach','guard'].includes(kind),rest=kind==='rest'&&!walking;
  const time=clock*(walking?9:labor?4:2.8)+p.id,sw=Math.sin(time),swing=(sw+1)*.5;
  const lift=walking?.04*Math.abs(sw):labor?.036*sw:.01*sw;
  const pos={x,z,y:y+h*.94,p,kind,tone:cloth};positions.set(p.id,pos);
  if(!isTracked&&Math.hypot(x-focusX,z-focusZ)>distance*1.15)return;
  part('disc',x,y-.013,z,.55*h,1,.38*h,0x4c593b);
  if(military&&showPane('war')){
   const hp=clamp((override?.[3]??p.health)/100,0,1);
   block(x,y+1.34,z,.6,.105,.044,0x1a2931,0,yaw,0,false);
   block(x+Math.cos(yaw)*.28*(hp-1),y+1.34,z-Math.sin(yaw)*.28*(hp-1),.56*hp,.066,.063,cloth,0,yaw,0,false);
   part('disc',x,y-.006,z,.66,1,.66,cloth,0,0,0,false);
  }
  if(isTracked&&!override)part('disc',x,y-.002,z,.78,1,.78,0xfddb68,0,0,0,false);
  root.position.set(x,y+lift+(rest?-.18:0),z);root.rotation.set(0,angle,0);root.scale.setScalar(h);root.updateMatrix();stage=root.matrix;
  const simple=!isTracked&&(distance>38||distance>23&&people.length>330&&kind!=='build');
  if(simple){
   block(0,.43,0,.32,.68,.26,cloth);
   part('round',0,.85,0,.35,.38,.35,hair);
   stage=null;return;
  }
  const bend=walking?.08:labor?.12+swing*.35:rest?-.28:.01;
  for(const side of [-1,1]){
   const stride=walking?sw*side*.58:rest?-1.1:0;
   const u=side*.083,z0=-Math.sin(stride)*.15;
   block(u,.22,z0,.124,.33,.139,primitive?0x614432:0x344559,stride);
   block(u,.064+Math.abs(z0)*.48,z0*2+.024,.135,.105,.192,dark,stride*.35);
  }
  block(0,.5,bend*.126,.32,.37,.215,cloth,bend);
  block(0,.387,.006,.333,.067,.227,wood);
  block(0,.39,.129,.073,.057,.028,bronze);
  const headZ=.014+bend*.36,headY=.82-bend*.11;
  part('round',0,headY,headZ,.35,.37,.328,skin,0,angle*.05);
  part('round',0,headY+.084,headZ-.034,.377,.274,.355,hair);
  for(const dir of [-1,1]){
   block(.065*dir,headY,headZ+.151,.031,.042,.024,0x30211c);
   block(.14*dir,headY+.03,headZ,.055,.123,.13,hair);
  }
  if(p.rebuild&&walking){
   for(let i=0;i<3;i++)block(0,.45+i*.083,-.177,.548,.079,.105,i%2?wood:0xc18e4c);
  }
  if(military){
   block(-.287,.512,.165,.103,.414,.339,cloth,0,-.22,.1);
   block(-.342,.512,.165,.03,.306,.078,bronze);
   part('post',0,headY+.123,headZ,.39,.131,.39,slate);
   part('pine',0,headY+.25,headZ,.33,.16,.33,bronze);
  }else if(kind==='build'&&!primitive){
   part('post',0,headY+.142,0,.42,.073,.42,0xf8b832);
   part('round',0,headY+.19,0,.355,.18,.364,0xfccd49);
  }else if(primitive){
   block(0,.553,.107,.082,.391,.043,0x614129,0,0,.62);
   part('round',.071,.581,.129,.066,.068,.06,0xefe2c4);
  }else if(p.role===0||kind==='food'){
   part('post',0,headY+.154,headZ,.55,.042,.55,0xe2b354);
   part('pine',0,headY+.247,headZ,.36,.17,.36,0xf5cf76);
  }else if(p.id%3===0)part('round',0,headY+.18,headZ-.13,.19,.21,.19,hair);
  block(0,.652,bend*.22,.33,.054,.243,p.id%2?0xefdfb5:0x99492c,bend);
  for(const side of [-1,1]){
   let alpha=walking?side*sw*.69:-.08;
   if(!walking){
    if(labor)alpha=-.85-swing*1.36+(side<0?.43:0);
    if(kind==='trade'||kind==='chat'||kind==='science')alpha=-1.15+sw*.34;
    if(kind==='attack'||kind==='army')alpha=-1.45+sw*.54;
    if(rest)alpha=-.63;
   }
   arm.position.set(side*.191,.611,bend*.17);arm.rotation.set(alpha,0,side*.12);arm.updateMatrix();
   stage=pose.multiplyMatrices(root.matrix,arm.matrix);
   block(0,-.106,0,.108,.228,.136,cloth);
   block(0,-.259,.025,.1,.127,.109,skin,-.19);
   if(side===1&&!walking){
    if(labor||military){
     const pole=military?.9:.55;
     block(0,-.292,.11,.039,.04,pole,wood);
     if(military){const mt=tribes.find(t=>t.id===p.tribeId);const me=mt?militaryEra(mt):0;const wc=me>=3?0x9be8ff:me>=2?0xff9d3a:me>=1?0x6fa0d8:0xcfdae0;part('pine',0,-.292,.62,.105,.22,.115,wc,Math.PI/2);}
     else block(0,-.286,.35,.105,kind==='food'?.20:.176,.083,kind==='wood'?0xc3c8bd:0x465561);
    }
    if(kind==='trade')block(-.11,-.35,0,.33,.28,.3,0xd9973f);
    if(kind==='science')block(-.14,-.38,0,.4,.31,.045,0xffedc0);
   }
  }
  stage=null;
  if(!walking&&kind==='science'&&scene.law){
   const u=x+.49*Math.cos(angle),q=z-.49*Math.sin(angle);
   if(scene.law==='fall'){
    const t=(clock%1.5)*.53;
    block(u,y+.58,q,.056,1.16,.056,wood);
    part('round',u+.12,y+Math.max(.067,1-gravity*t*t/(2*metres)),q,.131,.131,.131,bronze);
   }else if(scene.law==='orbital'){
    block(u,y+.34,q,.045,.68,.045,wood);
    part('round',u,y+.74,q,.225,.225,.225,0xffb339,0,0,0,false);
    for(let i=1;i<=2;i++){
     const radius=.215*i,theta=clock*2.8/i**1.5;
     const dx=radius*Math.cos(theta),dz=radius*Math.sin(theta);
     block(u+dx/2,y+.72,q+dz/2,radius,.018,.019,bronze,0,-theta);
     part('round',u+dx,y+.74,q+dz,.095,.095,.095,i===1?0x47a6bf:0xd25437);
    }
   }else if(scene.law==='elastic'||scene.law==='harmonic'){
    const h=.41+.16*Math.cos(clock*Math.sqrt(20));
    block(u-.25,y+.52,q,.061,1.04,.061,slate);
    block(u-.086,y+1,q,.408,.06,.065,wood);
    for(let i=0;i<8;i++)block(u,y+1-h*(i+.5)/8,q,.139,.022,.022,bronze,0,0,(i%2?1:-1)*Math.atan(h/.94));
    block(u,y+.918-h,q,.17,.17,.17,slate);
   }else if(scene.law==='momentum'||scene.law==='action'){
    const r=(clock%2)/2;
    block(u,y+.21,q,.91,.064,.21,wood);
    for(const n of [-1,1]){
     const dx=scene.law==='action'?n*(.073+.28*r):n<0?-.09-.31*Math.max(0,1-2*r):.09+.31*Math.max(0,2*r-1);
     part('round',u+dx,y+.33,q,.17,.17,.17,n===1?bronze:slate);
    }
   }else if(scene.law==='balance'||scene.law==='mass'){
    const lean=Math.sin(clock*3)*.17;
    part('pine',u,y+.23,q,.3,.46,.3,slate);
    block(u,y+.45,q,.73,.043,.079,wood,0,0,lean);
    for(const n of [-1,1])part('post',u+.28*n,y+.53+Math.sin(lean)*n*.28,q,.13,.13,.13,bronze);
   }else{
    block(u,y+.2,q,.34,.4,.34,wood);
    part('post',u,y+.53,q,.29,.25,.29,scene.law==='heat'?0xe45e30:0x4aabb9);
   }
  }
  if(!walking&&kind==='trade'){
   part('post',x+.18,y+.91+swing*.22,z,.12,.04,.12,0xffc044,Math.PI/2,time,0,false);
  }
  if(!walking&&kind==='attack'&&scene.time){
   const u=(clock*.86+p.id*.73)%1,sec=scene.time*u;
   const high=(scene.vy*sec-gravity*sec*sec/2)/metres;
   part('round',x+(scene.to[0]-x)*u,y+.55+high,z+(scene.to[1]-z)*u,.17,.17,.17,0xffae48,0,0,0,false);
  }
 }
 let stageRowsDrawn=null;
 function updateCultureShelters148(){
  const rows=replayFrame()||rocketLaunch?.replaying?noCultureStages148:cultureStageMapRows148();
  if(stageRowsDrawn===rows)return;
  stageRowsDrawn=rows;begin(cultureShelter);
  for(const row of rows){
   if(!row.spot)continue;
   const {x,y:z,h}=row.spot;chunk=chunkIndex(x,z);
   const canopy=row.done?0xc86742:0x287584;
   block(x,h+.115,z,.83,.17,.69,0x8e5433);
   block(x,h+.053,z+.367,.59,.08,.19,0xc58c56);
   for(const a of [-1,1])for(const b of [-1,1])block(x+a*.338,h+.59,z+b*.278,.055,.98,.055,0x63422e);
   for(const i of [-2,-1,0,1,2])block(x+i*.148,h+1.09,z,.151,.067,.69,i%2?0xf4d892:canopy,.115);
   block(x,h+.995,z+.326,.75,.13,.057,canopy);
  }
  end();
 }
 let grouped=new Map();
 function modernModels16(){
  renderDistrict16(part,focusX,focusZ,distance);drawGridModels16(part);
 }
 function industryModels15(phase){
  modernModels16(phase);
  const book=economy.industry15;
  if(!book)return;
  for(const o of Object.values(book.orders)){
   const cargo=o.cargo;
   if(cargo){
    const point=cargoPosition15(cargo,phase);
    if(!point)continue;
    const {x,y:z}=point;
    part('round',x,.21,z,.47,.28,.36,0xa56029);
    for(const dx of [-.14,.14])part('round',x+dx,.22,z,.045,.31,.38,0xffd890);
    part('round',x,.38,z,.32,.08,.23,0xabc6d0);
    continue;
   }
   const yard=cells[o.yard];
   if(!yard)continue;
   const {x,y:z}=yard;
   part('round',x,.19,z,.88,.12,.48,0x394951);
   for(const dx of [-.29,.29])for(const dz of [-.23,.23])part('round',x+dx,.13,z+dz,.24,.24,.11,0x21292e);
   if(o.shifts)part('round',x+.27,.38,z,.3,.33,.46,0xedac50);
   if(o.last===day)for(let i=0;i<5;i++){
    const u=(phase+i*.19)%1;
    part('round',x+.18*Math.sin(i*8)*u,.29+u*.38,z+u*.21,.045,.045,.045,0xffce72);
   }
  }
  for(const id of book.activeFarms||[]){
   const site=buildings.find(b=>b.id===id);
   if(!site)continue;
   const x=site.x-.4+phase*site.w,z=site.y+site.h-.28;
   part('round',x,.23,z,.65,.21,.35,0x388569);
   part('round',x-.12,.43,z,.26,.24,.32,0xf0bf50);
   for(const dx of [-.22,.22])for(const dz of [-.18,.18])part('round',x+dx,.14,z+dz,.26,.26,.12,0x273233);
  }
 }
 function animate(clock){
  begin(moving);
  if(!replayFrame())drawFarmEnclosures3D170(part,groundHeight,clock*1000,(x,z)=>Math.hypot(x-focusX,z-focusZ)<=distance*1.4);
  if(!replayFrame())industryModels15(movementPhase());
  if(!replayFrame()){
   const phase=movementPhase();
   for(const t of tribes)for(const h of t.evo14?.hubs||[]){
    const c=cells[h.at];if(!c||!roads.has(h.at)||Math.hypot(c.x-focusX,c.y-focusZ)>distance*1.4)continue;
    const x=c.x+.38,z=c.y-.38,paint=({'铁路站场':0xf4b74c,'转运仓':0xdd7854,'河港':0x459fc7,'航空站':0xe6eeee,'换乘站':0x58c693})[h.kind];
    if(c.flyover14){
     const east=c.flyover14===1;
     part('round',c.x,.39,c.y,east?1.8:.62,.13,east?.62:1.8,0x56646a);
     for(const sign of [-1,1])part('post',c.x+(east?.54*sign:0),.19,c.y+(east?0:.54*sign),.14,.38,.14,0x9ba3a0);
    }
    part('post',x,.42,z,.05,.84,.05,0x3f5260);
    part('round',x,.90,z,.29,.29,.29,paint);
   }
   for(const job of visualTrips17()){
    if(!trafficVehicleShown(job))continue;
    const count=job.mode==='train'&&job.path.length>=5?3:1;
    for(let i=0;i<count;i++)vehicleModel(job,phase,i);
   }
   for(const f of Object.values(economy.utilities10?.fires||{})){const b=buildings.find(b=>b.id===f.site);if(!b)continue;
    const x=b.x+b.w*.4,z=b.y+b.h*.4;for(let i=0;i<5;i++){const u=(phase+i*.23)%1;part('round',x+.18*Math.sin(i+phase*6),.9+i*.34,z+.18*Math.cos(i),.36+u*.4,.38+u*.4,.34+u*.4,i<2?0xf29a43:0x545457,0,0,0,false);}
   }
   const work=worksFront();
   if(work){
    const {c,trail,rail,phase}=work;
    const h=rail?.19:.08;
    for(const i of trail)block(cells[i].x,h,cells[i].y,.64,.036,.64,rail?0xffbc44:0x60edd5,0,0,0,false);
    block(c.x,h+.16,c.y,.62,.22,.49,0xe89b2c);
    block(c.x,h+.36,c.y,.38,.25,.35,slate);
    block(c.x,h+.5,c.y,.47,.06,.41,0xffc34d);
    for(const s of [-1,1])part('post',c.x+.27*s,h+.145,c.y,.26,.56,.26,dark,Math.PI/2);
    for(let i=0;i<6;i++){
     const t=(i/6+phase*8)%1;
     part('round',c.x+Math.sin(i)*t*.51,h+.1+t*.68,c.y+Math.cos(i)*t*.51,.17,.11,.17,c.bridge?0xade5e8:0xf3dda8);
    }
   }
   launchModel(clock);
  }
  for(const {x,y,z,j} of cranes){
   const active=j.shifts?.at(-1)?.day===day;
   const a=active?.52*Math.sin(clock*.43+x):.28;
   const c=Math.cos(a),s=Math.sin(a);
   block(x+.42*c,y,z-.42*s,2.49,.14,.18,0xfbaa24,0,a);
   block(x-.53*c,y-.126,z+.53*s,.45,.297,.259,slate,0,a);
   const h=.35+(active?.55+.51*Math.cos(clock*1.57+x):.7);
   block(x+1.32*c,y-h/2,z-1.32*s,.024,h,.024,slate);
   block(x+1.32*c,y-h,z-1.32*s,.47,.16,.25,0xe8c27d,0,a);
  }
  for(const [x,z] of fires){
   const h=.29+.079*Math.sin(clock*13+x);
   part('pine',x,.14+h*.45,z,.39,h*1.64,.36,0xf56526,0,0,.13*Math.sin(clock*9),false);
   part('pine',x,.165+h*.34,z+.085,.29,h,.25,0xffda46,0,0,0,false);
   for(let i=0;i<5;i++){
    const k=(clock*.91+i*.2)%1;
    part('round',x+.087*Math.sin(clock*4+i),.32+k*.6,z,.033,.061,.037,0xffb33e,0,0,0,false);
   }
  }
  for(const [x,y,z] of smokestacks)for(let i=0;i<4;i++){
   const k=(clock*.36+i*.25)%1,d=.115+.31*k;
   part('round',x+.68*k*k,y+.11+k*1.32,z,d,d,d,0x9b9c9c);
  }
  for(const [x,z] of wheels)for(let i=0;i<10;i++){
   const a=clock*(drought>0?.21:.83)+i*Math.PI/5;
   block(x,.73,z,.137,.042,1.43,wood,a);
   block(x,.73-Math.sin(a)*.71,z+Math.cos(a)*.71,.41,.206,.084,wood,a);
  }
  for(const r of waterways())for(let i=0;i<H;i+=2){
   const x=r+Math.sin(i*23)*.32,z=(i+clock*.52)%H;
   block(x,-.357,z,.024,.012,.24+Math.cos(i)*.18,0xa2e0dc,0,.02,0,false);
  }
  for(const b of buildings){
   if(!['workshop','foundry','house','arsenal'].includes(b.type)||b.id%3||Math.hypot(b.x-focusX,b.y-focusZ)>distance)continue;
   const era=cityStage(b);
   if(era<2||era>=5||era===4&&b.type==='house')continue;
   for(let j=0;j<3;j++){
    const k=(clock*.35+j/3+b.id*.37)%1,r=.12+.22*k;
    part('round',b.x+(b.w-1)/2+b.w*.26+k*.43,(era>=5?4:era>=3&&b.type==='house'?2.87:2.01)+k*.95,b.y+.18,r,r*.78,r,0xd6dacd);
   }
  }
  end();begin(actors);positions.clear();grouped.clear();
  const f=replayFrame();
  warVisualActors169(part,groundHeight,clock,focusX,focusZ,distance);
  if(f){
   for(const [roster,tone] of [[f.a,redArmy],[f.b,blueArmy]])for(const row of roster){
    const p=registry.get(row[0]);if(p)resident(p,clock,[...row,tone]);
   }
  }else for(const p of people)resident(p,clock,null);
  end();
 }
 const project=(x,y,z)=>{
  v.set(x,y,z).project(cam);
  return v.z<1&&v.z>0&&Math.abs(v.x)<1&&Math.abs(v.y)<1?[(v.x+1)*el.clientWidth/2,(1-v.y)*el.clientHeight/2]:null;
 };
 let lastLabels='';
 const gestures={food:'采粮',wood:'采木',build:'施工',chat:'交谈',trade:'交易',attack:'交战',science:'实验',teach:'授课',guard:'守卫',rest:'休养'};
 function annotations(){
  hit.length=0;
  const used=[],pieces=[];
  function label(key,x,y,z,str,tone,order){
   const point=project(x,y,z);if(!point)return;
   let [u,s]=point;
   const w=18+str.length*12;
   if(s<69||s>el.clientHeight-16||u<12||u>el.clientWidth-12)return;
   if(!order&&used.some(a=>Math.abs(a[0]-u)<(a[2]+w)/2&&Math.abs(a[1]-s)<32))return;
   used.push([u,s,w]);
   pieces.push(`<button data-anchor="${key}" style="left:${u.toFixed()}px;top:${s.toFixed()}px;--ink:${tone}">${escapeHTML(str)}</button>`);
  }
  const f=replayFrame(),names=$('nameMode').classList.contains('on');
  if(!f&&rocketLaunch?.replaying){
   const pt=launchPose();
   if(pt)label('liftoff',pt.x,pt.rise+3.8,pt.z,'发射回放 · '+Math.round(pt.rise*metres)+' m','#ffda89',true);
  }
  if(!f&&showPane('traffic')){
   for(const a of deliveryEffects())label('unload',a.x,.94+a.u*.82,a.y,a.text,'#a5ffbf');
   for(const job of visualTrips17()){
    if(!trafficVehicleShown(job)||(trafficUI.follow&&trafficUI.key!=='v:'+job.id))continue;
    const pt=vehicleLanePose1425(job,movementPhase(),0,roadArt.main);if(pt.visible===false)continue;
    const text=modeNames[job.mode]+(pt.laneText?' · '+pt.laneText:'')+(job.resource?' · '+cargoNames[job.resource]:'');
    label('v'+job.id,pt.x,pt.deck+1.07,pt.y,text,job.resource?'#ffd271':'#aabcf1',trafficUI.key==='v:'+job.id);
   }
   for(const row of trafficMapEntries()){
    if(trafficUI.follow&&trafficUI.key!==row.key)continue;
    const pt=trafficPoint(row);if(!pt)continue;
    label('q'+encodeURIComponent(row.key),pt.x,groundHeight(pt.x,pt.y)+.88,pt.y,trafficLabel(row),trafficInk[row.kind],trafficUI.key===row.key);
   }
  }
  if(!f&&!rocketLaunch?.replaying&&!showPane('traffic'))for(const row of stageRowsDrawn||[]){
   label('b'+row.site.id,row.x,row.anchor,row.y,cultureStageMapCaption148(row),row.done?'#ffce82':'#bcebdd',true);
  }
  const points=[...positions.values()].sort((a,b)=>Number(b.p.id===selected)-Number(a.p.id===selected));
  for(const {x,y,z,p,tone} of points){
   const pt=project(x,y-.35,z);if(!pt)continue;hit.push([...pt,p]);
   if(!rocketLaunch?.replaying&&!showPane('traffic')&&(p.id===selected||p.id===hot||names||!f&&distance<22&&used.length<3&&p.scene?.kind&&['science','trade','build','food','wood','attack','teach','guard'].includes(p.scene.kind)))
    label('p'+p.id,x,y+.32,z,p.name+' · '+warVisualResident169(p,(f?'出现在历史队伍中':p.scene?.kind&&p.scene.kind!=='attack'&&gestures[p.scene.kind]||residentActivityText26(p))),f?tone:p.id===selected?'#ffda89':p.food<2?'#ff9a7a':'#d0ffec',p.id===selected);
  }
  warVisualLabels169(label,groundHeight);
  if(!f&&!names&&!trackedTrip&&!rocketLaunch?.replaying&&distance>10)for(const t of activeTribes()){
   label('t'+t.id,t.x,2.55,t.y,survivingCaption24(t)+' · '+livingMembers(t).length,t.color);
  }
  if(!names&&!f&&!trackedTrip&&!rocketLaunch?.replaying&&distance<26&&distance>8){
   for(const b of buildings)if(['academy','council','market'].includes(b.type)||b.facility16&&layer16!=='industry'&&selectedBuilding===b.id)label('b'+b.id,b.x+b.w*.5,2.58,b.y+.5,buildingTypes[b.type].name,'#fbf0d1');
   for(const t of activeTribes())if(t.project)label('t'+t.id,t.project.x,1.8,t.project.y,'施工 · '+buildingTypes[t.project.type].name,'#ffcd72');
  }
  modernLabels16(label);
  const html=pieces.join('');
  if(lastLabels!==html&&!labels.matches(':active')){labels.innerHTML=html;lastLabels=html;}
 }
 function panPoint(e){
  const r=el.getBoundingClientRect();
  pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
  ray.setFromCamera(pointer,cam);
  const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  return p;
 }
 function nearest(e){
  const r=el.getBoundingClientRect();
  let best=clamp(380/distance,12,39),q=null;
  for(const [x,y,p] of hit){const d=Math.hypot(x-e.clientX+r.left,y-e.clientY+r.top);if(d<best){best=d;q=p;}}
  return q;
 }
 function selectStructure(b){if(!b)return;selectedBuilding=b.id;selected=null;follow=null;showArchive();render();}
 labels.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.00135),panPoint(e));};
 labels.onclick=e=>{
  const id=e.target.dataset.anchor;if(!id)return;
  if(id==='front'){const o=replayFrame()?.target;if(o)valley3D.focus(o.x,o.y,9);return;}
  if(id[0]==='v')trafficSelect('v:'+id.slice(1));
  if(id[0]==='q')trafficSelect(decodeURIComponent(id.slice(1)));
  if(id[0]==='p')inspectCitizen(+id.slice(1),true);
  if(id[0]==='b')selectStructure(siteAt.get(+id.slice(1)));
  if(id[0]==='t')openDistrict(+id.slice(1));
 };
 function home(clearTrack=true){
  if(rocketLaunch)rocketLaunch.replaying=false;
  if(clearTrack&&trafficUI.follow){trafficStopFollowing();renderTransportDesk();}
  focusX=wilderness()?W/2-6:W/2-2.8;focusZ=wilderness()?H/2:H/2+1.5;distance=wilderness()?(citySummary()>=5?32:17):18;pitch=.7;yaw=.37;follow=null;changed=true;
 }
 function zoom(factor,at){
  const next=clamp(distance*factor,2.7,Math.max(W,H)*1.55);
  if(at&&!follow){
   focusX=clamp(focusX+(at.x-focusX)*(1-next/distance),0,W-1);
   focusZ=clamp(focusZ+(at.z-focusZ)*(1-next/distance),0,H-1);
  }
  distance=next;changed=true;
 }
 el.oncontextmenu=e=>e.preventDefault();
 el.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.00135),panPoint(e));};
 el.onpointerdown=e=>{
  mouse={a:e.clientX,b:e.clientY,rot:e.button===2||e.shiftKey};el.setPointerCapture(e.pointerId);
 };
 el.onpointermove=e=>{
  if(mouse&&e.buttons){
   const dx=e.clientX-mouse.a,dy=e.clientY-mouse.b;
   if(!mouse.moved&&Math.abs(dx)+Math.abs(dy)<3)return;
   mouse.a=e.clientX;mouse.b=e.clientY;mouse.moved=true;
   if(mouse.rot){yaw-=dx*.007;pitch=clamp(pitch+dy*.005,.22,1.52);}
   else{
    if(rocketLaunch)rocketLaunch.replaying=false;
    follow=null;if(trafficUI.follow){trafficStopFollowing();renderTransportDesk();}const k=distance*.8/el.clientHeight;
    focusX=clamp(focusX-k*(dx*Math.cos(yaw)+dy*Math.sin(yaw)/Math.sin(pitch)),0,W-1);
    focusZ=clamp(focusZ-k*(-dx*Math.sin(yaw)+dy*Math.cos(yaw)/Math.sin(pitch)),0,H-1);
   }
   changed=true;return;
  }
  const who=nearest(e),at=panPoint(e),c=at&&cellAt(Math.round(at.x),Math.round(at.z));
  hot=who?.id;el.style.cursor=who?'pointer':'grab';
  $('mapReadout').textContent=who?who.name+' · '+who.last:c?`${c.x}, ${c.y} · ${c.bridge?'桥梁':c.water?'河流':terrainNames[c.terrain]}`:'世界边缘';
 };
 el.onpointerup=e=>{
  const tapped=mouse&&!mouse.moved&&!mouse.rot;mouse=null;
  if(!tapped)return;
  if(!replayFrame()&&showPane('traffic')){
   const r=el.getBoundingClientRect();
   let best=clamp(r.height*.48/distance,12,42),found=null;
   for(const job of visualTrips17()){
    if(!trafficVehicleShown(job))continue;
    const count=job.mode==='train'&&job.path.length>=5?3:1;
    for(let i=0;i<count;i++){
     const p=vehicleLanePose1425(job,movementPhase(),i,roadArt.main);if(p.visible===false)continue;
     const pt=project(p.x,p.deck+(job.mode==='boat'?.36:.35),p.y);
     if(!pt)continue;
     const d=Math.hypot(pt[0]+r.left-e.clientX,pt[1]+r.top-e.clientY);
     if(d<best){best=d;found=job;}
    }
   }
   if(found){trafficSelectVehicle(found);return;}
   const at=panPoint(e);if(at&&trafficInspectCell(Math.round(at.x),Math.round(at.z)))return;
  }
  const person=nearest(e);if(person){inspectCitizen(person.id,true);return;}
  const at=panPoint(e),id=at&&cellAt(Math.round(at.x),Math.round(at.z))?.building;
  if(id)selectStructure(siteAt.get(id));
 };
 el.onpointercancel=()=>mouse=null;
 el.onpointerleave=()=>{hot=null;$('mapReadout').textContent='左拖平移 · 右拖旋转 · 滚轮缩放';};
 let structuralFrame=null;
 const worldLight179={time:null,solar:null,rain:null};
 function tick(ms){
  if(!active)return;
  frame=requestAnimationFrame(tick);
  if(document.hidden||(!changed&&ms-last<(quality==='lite'?45:30)))return;
  last=ms;
  if(!el.clientWidth||!el.clientHeight)return;
  const q=$('quality').value;
  if(q!==quality||renderer.domElement.width!==Math.floor(el.clientWidth*renderer.getPixelRatio())||Math.abs(cam.aspect-el.clientWidth/el.clientHeight)>.001){
   if(q!==quality)terrainId=null; // resize changes projection, not vertex geometry
   quality=q;renderer.setPixelRatio(q==='ultra'?1.65:q==='lite'?.75:1.15);
   renderer.setSize(el.clientWidth,el.clientHeight,false);
   cam.aspect=el.clientWidth/el.clientHeight;cam.updateProjectionMatrix();
  }
  if(viewReset||prevArchive!==archiveId){home(false);prevArchive=archiveId;viewReset=false;}
  wrap.classList.toggle('warMode',mapLayer==='war');wrap.classList.toggle('replaying',replay>=0);
  const light179=worldLightEase179(worldLight179,ms,worldLightTarget179(civilTimeVisual169(),calendarSeason169(day+1),$('speed').value,nightView,hybridTargetDay!==null,roots11().rain));
  const solar=light179.solar,weatherRain=light179.rain;
  sky.intensity=.69+1.1*solar;sky.color.setRGB(.57+.43*solar,.72+.265*solar,.97-.055*solar);
  sun.intensity=.74+solar*(1.28-weatherRain);sun.color.setRGB(.68+.32*solar,.81+.12*solar,1-.185*solar);
  scene.background.setRGB(.082+.67*solar,.153+.71*solar,.251+.62*solar);scene.fog.color.copy(scene.background);
  const structure=[archiveId,day,networkRevision,cityRevision,nightView,drought>0,quality,rocketLaunch?.base,buildings.length,buildings.at(-1)?.id,tribes.length];
  if(changed||!structuralFrame||structure.some((x,i)=>x!==structuralFrame[i])){
   structuralFrame=structure;
   industrialRoads=citySummary()>=5||tribes.some(t=>tribeEra(t)>=5);
  const roadPower=tribes.map(t=>`${t.id}:${tribeEra(t)>=5}:${t.knowledge.includes('power')&&(t.grid?.ratio||0)>.2&&(t.urban||0)>=5}`).join(',');
  // Freight evidence is sampled on structural/seasonal rebuilds; a moving order cannot
  // cause an expensive whole-map mesh rebuild every time it starts or arrives.
  const id=[archiveId,networkRevision,industrialRoads,roadPower,Object.keys(economy.transit10?.lines||{}).length,buildings.length,buildings.at(-1)?.id,((civilYear169()-1)*4+calendarSeason169()),drought>0].join();
  if(terrainId!==id){roadArt=roadArtPlan18();landscape();terrainId=id;cityId='';}
  const districtKey=[id,nightView,cityRevision,buildings.filter(b=>b.facility16?.open!=null).length,rocketLaunch?.base,tribes.map(t=>Math.round((t.grid?.deliveryRatio||0)*10)).join(','),tribes.map(t=>[t.id,tribeEra(t),t.grid?.ratio>.2,t.project?.x,t.project?.y,t.project?.done]).join('|'),
   buildings.filter(b=>b.type==='farm').map(b=>Math.floor(cellAt(b.x,b.y).food/3))].join('/');
   if(cityId!==districtKey){cities();cityId=districtKey;}
  }
  updateCultureShelters148();animate(ms*.001);
  const capacity=trafficCapacityOverlay();
  const capKey=capacity.length?[archiveId,networkRevision,capacity.map(r=>[r.key,r.color,r.selected]).join(';')].join('|'):'';
  if(capKey!==capacityVisualKey){
   for(const mesh of [...capacityVisual.children]){capacityVisual.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}
   const colors=new Map();
   for(const row of capacity){
    const [a,b]=trafficOverlayPoints(row),dx=b.x-a.x,dz=b.y-a.y,wide=row.selected?.095:.059;
    const len=Math.hypot(dx,dz)||1,ox=-dz/len*wide,oz=dx/len*wide;
    const h=x=>Math.max(.13,groundHeight(x.x,x.y)+.145);
    const ap=[a.x+ox,h(a),a.y+oz],am=[a.x-ox,h(a),a.y-oz],bp=[b.x+ox,h(b),b.y+oz],bm=[b.x-ox,h(b),b.y-oz];
    if(!colors.has(row.color))colors.set(row.color,[]);
    colors.get(row.color).push(...ap,...am,...bp,...bp,...am,...bm);
   }
   for(const [color,pts] of colors){
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    const material=new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,side:T.DoubleSide,transparent:true,opacity:.88});
    const mesh=new T.Mesh(geometry,material);mesh.renderOrder=39;capacityVisual.add(mesh);
   }
   capacityVisualKey=capKey;
  }
  const route=trafficSelectionEdges();
  const routeKey=route?[route.key,route.blocked,route.done.length,route.whole.join(','),networkRevision].join('|'):'';
  if(routeKey!==routeVisualKey){
   for(const line of [...trafficRouteGroup.children]){trafficRouteGroup.remove(line);line.geometry.dispose();line.material.dispose();}
   if(route){
    const line=(keys,color,broken=false)=>{
     if(keys.length<2)return;
     const points=keys.map(k=>{const c=cells[k];return new T.Vector3(c.x,Math.max(.12,groundHeight(c.x,c.y)+.12),c.y);});
     const mat=broken?new T.LineDashedMaterial({color,dashSize:.22,gapSize:.15,depthTest:false,transparent:true,opacity:.82}):
      new T.LineBasicMaterial({color,depthTest:false,transparent:true,opacity:.85});
     const rail=new T.Line(new T.BufferGeometry().setFromPoints(points),mat);
     if(broken)rail.computeLineDistances();rail.renderOrder=40;trafficRouteGroup.add(rail);
    };
    line(route.done,0x97d7bc);
    line(route.rest,route.blocked?0xf28d8d:trafficInk[route.kind]||'#ffd271',route.blocked);
   }
   routeVisualKey=routeKey;
  }
  const lock=trafficFollowPoint()||(!showPane('traffic')?trackedVehicle():null)||positions.get(follow);
  if(lock){focusX=lock.x;focusZ=lock.z??lock.y;}
  else if(follow)follow=null;
  const launch=rocketLaunch?.replaying&&!lock?launchPose():null;
  const lift=launch?Math.min(launch.rise+1.6,(6-launch.seconds)*11):0;
  const skyline=distance>18&&!lock&&landmark?Math.min(3.1,(distance-18)*.23):0;
  const r=distance*Math.cos(pitch),dy=distance*Math.sin(pitch),elev=lift||skyline||(lock?.z!=null?lock.y*.55:lock?.height)||(distance<9?groundHeight(focusX,focusZ)+.47:0);
  cam.position.set(focusX+Math.sin(yaw)*r,dy+elev,focusZ+Math.cos(yaw)*r);
  viewSize.value.set(el.width,el.height);
  cutDepth.value=trackedTrip?distance-.7:distance<9?distance-1.05:0;
  cam.lookAt(focusX,elev,focusZ);cam.updateMatrixWorld();
  sun.position.set(focusX-24,40,focusZ+18);sun.target.position.set(focusX,0,focusZ);
  sun.castShadow=distance<43&&q!=='lite';
  scene.fog.density=Math.min(.017,.38/distance);
  renderer.render(scene,cam);annotations();
  const zoomText=Math.round(1800/distance)+'%',zoomRead=$('zoomRead');
  if(zoomRead.textContent!==zoomText)zoomRead.textContent=zoomText;
  $('follow').classList.toggle('on',!!follow);
  changed=false;
 }
 function enable(on){
  active=on;changed=true;wrap.classList.toggle('three',on);
  $('view3').textContent=on?'切到 2D':'进入 3D';
  $('view3').classList.toggle('on',on);
  cancelAnimationFrame(frame);motions.clear();
  if(on){
   cancelRoute();
   document.querySelector('.buildbar').classList.remove('open');
   buildMode='inspect';camera.follow=false;pickingSite=null;$('siteNote').hidden=true;
   mapLayer=showPane('war')?'war':showPane('traffic')?'traffic':'activity';$('mapLayer').value=mapLayer;
   $('mapReadout').textContent='左拖平移 · 右拖旋转 · 滚轮缩放';
   const edge=showPane('traffic')&&trafficEdgePoint();if(edge){focusX=edge.x;focusZ=edge.y;distance=9;follow=null;}
   wrap.classList.toggle('warMode',mapLayer==='war');wrap.classList.toggle('replaying',replay>=0);
   frame=requestAnimationFrame(tick);
  }
  else{follow=null;if(showPane('traffic')){mapLayer='traffic';$('mapLayer').value='traffic';const tracked=trafficFollowPoint()||trafficEdgePoint();if(tracked)focusAt(tracked,Math.max(2.4,camera.zoom));}$('mapReadout').textContent='滚轮缩放 · 拖动地图';drawMap();}
 }
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();enable(false);$('mapReadout').textContent='图形设备中断，已切换到 2D';});
 return {enable,get active(){return active;},home,zoom,mark:()=>{changed=true;},
  orbit:n=>{yaw+=n;changed=true;},
  track:id=>{if(follow===id){follow=null;return;}follow=id;distance=5.6;pitch=.53;changed=true;
   const p=registry.get(id);if(p){focusX=p.x;focusZ=p.y;}},
  focus:(x,z,d=13)=>{focusX=x;focusZ=z;distance=d;follow=null;
   if(d<9)pitch=trackedTrip?.72:.63;changed=true;}};
}
