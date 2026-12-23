'use strict';
const browserGame=typeof document.createElementNS==='function';
const camera={zoom:1,x:0,y:0,follow:false};
let groundCache=null,terrainKey='',replay=-1,playback=null,drag=null,mapBadges=[];
const atlasNames={valley:'青溪河谷',delta:'三河平原',ridge:'群峰高地',dry:'赤沙荒原'};
const redArmy='#ff896d',blueArmy='#70cffd';
function focusAt(p,zoom){
 if(!p)return;
 if(valley3D?.active){valley3D.focus(p.x,p.y);return;}
 camera.zoom=clamp(zoom,1,4);
 camera.x=clamp(p.x+.5-W/(2*camera.zoom),0,W-W/camera.zoom);
 camera.y=clamp(p.y+.5-H/(2*camera.zoom),0,H-H/camera.zoom);
}
function resetAtlas(){
 cancelRoute();trafficStopFollowing(true);
 stopReplay();pickingSite=null;camera.follow=false;camera.zoom=1;camera.x=camera.y=0;groundCache=null;
}
function zoomMap(n,e){
 const r=$('map').getBoundingClientRect();
 const u=e?(e.clientX-r.left)/r.width:.5,v=e?(e.clientY-r.top)/r.height:.5,z=camera.zoom;
 camera.zoom=clamp(n,1,4);camera.follow=false;
 camera.x=clamp(camera.x+u*W*(1/z-1/camera.zoom),0,W-W/camera.zoom);
 camera.y=clamp(camera.y+v*H*(1/z-1/camera.zoom),0,H-H/camera.zoom);drawMap();
}
function mapPosition(e){
 const r=$('map').getBoundingClientRect();
 return {x:Math.floor(camera.x+(e.clientX-r.left)/r.width*W/camera.zoom),y:Math.floor(camera.y+(e.clientY-r.top)/r.height*H/camera.zoom)};
}
function trackCitizen(id){
 if(showPane('traffic'))goTab('residents');
 trackedTrip=null;
 const p=registry.get(id);if(!p?.alive)return;
 selected=p.id;selectedBuilding=null;if(valley3D?.active){valley3D.track(id);render();return;}camera.follow=true;focusAt(p,Math.max(2,camera.zoom));setLayer('activity');render();
}
function setLayer(layer){
 if(roadDraft&&layer!=='traffic')cancelRoute();
 if(layer!=='traffic')trafficStopFollowing(true);
 if(valley3D?.active&&!['activity','traffic'].includes(layer))valley3D.enable(false);
 if(layer!=='war')stopReplay();if(layer!=='survey')pickingSite=null;
 mapLayer=layer;$('mapLayer').value=layer;
 if(layer==='traffic'&&!showPane('traffic'))goTab('traffic');
 if(showPane('traffic'))renderTransportDesk();
 drawMap();
}
function attachCamera(){
 const el=$('map');
 el.addEventListener('wheel',e=>{e.preventDefault();zoomMap(camera.zoom*(e.deltaY>0?.8:1.25),e);},{passive:false});
 el.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y};el.setPointerCapture(e.pointerId);};
 el.onpointermove=e=>{
  if(!drag||!e.buttons||camera.zoom<=1||buildMode!=='inspect')return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)<4)return;
  drag.moved=true;camera.follow=false;if(trafficUI.follow){trafficStopFollowing();renderTransportDesk();}
  camera.x=clamp(drag.cx-dx*W/el.clientWidth/camera.zoom,0,W-W/camera.zoom);
  camera.y=clamp(drag.cy-dy*H/el.clientHeight/camera.zoom,0,H-H/camera.zoom);drawMap();
 };
 el.addEventListener('click',e=>{
  if(drag?.moved||replay>=0){e.stopImmediatePropagation();return;}
  camera.follow=false;
  if(buildMode!=='inspect')return;
  const pt=mapPosition(e);
  if(roadDraft){e.stopImmediatePropagation();previewRoute(pt.x,pt.y,true);return;}
  if(pickingSite){
   e.stopImmediatePropagation();const result=sendPioneers(tribes.find(t=>t.id===pickingSite),pt.x,pt.y);
   if(result){$('siteNote').textContent=result+' · Esc 取消';return;}
   pickingSite=null;saveWorld(true);render();return;
  }
  if(mapLayer==='traffic'){
   const rect=el.getBoundingClientRect();
   const x=camera.x+(e.clientX-rect.left)*W/rect.width/camera.zoom-.5;
   const y=camera.y+(e.clientY-rect.top)*H/rect.height/camera.zoom-.5;
   let best=.82,found=null;
   for(const job of visualTrips17()){
    if(!trafficVehicleShown(job))continue;
    const count=job.mode==='train'&&job.path.length>=5?3:1;
    for(let i=0;i<count;i++){
     const p=vehiclePose(job,movementPhase(),i);if(p.visible===false)continue;
     const d=Math.hypot(p.x-x,p.y-p.height*.6-y);
     if(d<best){best=d;found=job;}
    }
   }
   if(found){e.stopImmediatePropagation();trafficSelectVehicle(found);return;}
   let marker=null;for(const row of trafficMapEntries()){
    const p=trafficPoint(row);if(!p)continue;const d=Math.hypot(p.x-x,p.y-y);
    if(d<best){marker=row;best=d;}
   }
   if(marker){e.stopImmediatePropagation();trafficSelect(marker.key);return;}
   if(trafficInspectCell(pt.x,pt.y)){e.stopImmediatePropagation();return;}
  }
  const city=activeTribes().find(t=>dist(t,pt)<1.25);
  if(city&&['tribe','activity'].includes(mapLayer)&&!people.some(p=>p.x===pt.x&&p.y===pt.y)){e.stopImmediatePropagation();openDistrict(city.id);return;}
  const label=mapBadges.find(b=>Math.abs(b.x-(pt.x+.5)*20)<b.w/2+6&&Math.abs(b.y-(pt.y+.5)*20)<b.h/2+6);
  if(label){e.stopImmediatePropagation();label.open();}
 },true);
}
function poly2(g,col,...pts){
 g.fillStyle=col;g.beginPath();
 for(let i=0;i<pts.length;i+=2)i?g.lineTo(pts[i],pts[i+1]):g.moveTo(pts[i],pts[i+1]);
 g.closePath();g.fill();
}
function dot(g,x,y,w,h,color){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();
}
function treeArt(g,x,y,z,conifer,autumn){
 g.save();g.translate(x,y);g.scale(z,z);
 dot(g,4,1,12,4,'#182f314d');g.fillStyle='#5b4433';g.fillRect(-2,-10,4,12);
 const shade=conifer?'#21493e':autumn?'#814d27':'#30573b',mid=conifer?'#286351':autumn?'#c27f34':'#548341',sun=conifer?'#599468':autumn?'#f3c05a':'#97b952';
 if(conifer){
  for(let i=0;i<3;i++){
   const r=12-i*2,b=-4-i*8;
   poly2(g,shade,-r,b,0,b-18,r,b,1,b+3);
   poly2(g,mid,-r,b,0,b-18,3,b-4,0,b-5,-2,b+1);
   poly2(g,sun,-r,b,0,b-18,-3,b-7,-7,b-3);
  }
 }else{
  dot(g,0,-12,12,10,shade);dot(g,-3,-16,10,8,mid);dot(g,4,-17,7,6,mid);
  dot(g,-5,-20,6,4,sun);dot(g,1,-21,5,3,sun);dot(g,-9,-15,3,2,sun);
 }
 g.restore();
}
function mountain(g,x,y,z){
 g.save();g.translate(x,y);g.scale(z,z);
 dot(g,5,0,25,6,'#38403a4d');
 poly2(g,'#455451',-25,1,-12,-17,-4,-34,1,-38,11,-18,25,2,12,-1,9,3,-5,0);
 poly2(g,'#879182',-25,1,-4,-34,1,-38,-3,-17,0,-9,-7,-2,-12,-6);
 poly2(g,'#bbc2a6',-19,-7,1,-38,-7,-17,-8,-10,-11,-14);
 poly2(g,'#e6e6ce',-13,-18,1,-38,11,-18,4,-24,2,-20,-1,-26,-5,-19,-6,-22);
 poly2(g,'#677268',2,-17,13,-4,9,-6,7,-4);
 g.restore();
}
function terrainArt(ctx){
 const season=calendarSeason169();
 const quality=$('quality').value||'fine';
 const key=[W,H,season,quality,buildings.length,buildings.at(-1)?.id,drought>0].join();
 if(groundCache&&terrainKey===key){ctx.drawImage(groundCache,0,0,W*20,H*20);return;}
 terrainKey=key;
 groundCache=document.createElement('canvas');groundCache.width=W*20;groundCache.height=H*20;
 const g=groundCache.getContext('2d'),dice=rng((+$('seed').value||24)+87);
 const grass=['#93b365','#88a84e','#bbac5c','#afc3b0'][season];
 const base={plain:drought?'#b3a75a':grass,forest:'#618953',hill:'#86966c',wetland:'#70a47c',mine:'#929470',desert:'#cfb872'};
 // 低分辨率地貌着色后插值，边缘再用草叶、石块和林冠覆盖。
 const raster=document.createElement('canvas');raster.width=W;raster.height=H;
 const r=raster.getContext('2d');
 for(const c of cells){
  r.fillStyle=base[c.terrain];r.fillRect(c.x,c.y,1,1);
  r.fillStyle=dice()>.5?'#3954220a':'#f8eea313';r.fillRect(c.x,c.y,1,1);
 }
 g.drawImage(raster,0,0,W*20,H*20);
 for(const c of cells){
  const x=c.x*20,y=c.y*20;
  if(c.water||c.bridge||c.ford){
   g.fillStyle='#446e60';g.fillRect(x-6,y,32,20);
   g.fillStyle='#a3c796';g.fillRect(x-4,y,28,20);
   g.fillStyle='#4aa3ab';g.fillRect(x-2,y,24,20);g.fillStyle='#337f99';g.fillRect(x+3,y,14,20);
   g.fillStyle='#a6e5d8';g.fillRect(x+dice()*10,y+dice()*18,5+dice()*6,1.6);
   if(c.ford)for(let i=0;i<5;i++)dot(g,x+i*5,y+10+i%2*2,3,2,'#ccc4ac');
   if(!c.bridge)continue;
  }
  if(roads.has(tileKey(c.x,c.y))){
   if(c.bridge){
    g.fillStyle='#654732';g.fillRect(x-6,y,32,20);g.fillStyle='#bd8b56';
    for(let i=-5;i<25;i+=5)g.fillRect(x+i,y+2,4,16);
   }else{
    const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
    for(const [dx,dy] of dirs)if(roads.has(tileKey(c.x+dx,c.y+dy))){
     g.fillStyle='#ceba83';g.fillRect(x+(dx<0?0:dx?10:4),y+(dy<0?0:dy?10:4),dx?10:12,dy?10:12);
    }
    g.fillStyle='#f3d69a';g.fillRect(x+6,y+6,3,2);g.fillRect(x+10,y+11,4,2);
   }
   continue;
  }
  if(quality!=='lite'){
   for(let j=0;j<4;j++){
    const u=x+dice()*20,v=y+dice()*20;
    g.fillStyle=dice()>.5?'#2d50262b':'#fbf4ac55';g.fillRect(u,v,1+dice()*5,1.7);
    if(j===0&&c.terrain==='plain'&&dice()>.62){g.fillStyle='#618739';g.fillRect(u,v-4,1.5,5);g.fillRect(u+3,v-2,1.5,3);g.fillStyle='#f0df8d';g.fillRect(u-1,v-5,3,2);}
   }
  }
 }
 for(const c of cells){
  if(c.building||c.water||roads.has(tileKey(c.x,c.y)))continue;
  const x=c.x*20+6+dice()*10,y=c.y*20+13+dice()*8;
  if(c.terrain==='hill'&&dice()>.6)mountain(g,x,y,.55+dice()*.75);
  else if(c.terrain==='mine'){
   poly2(g,'#565951',x-11,y,x-5,y-11,x+3,y-15,x+12,y-3,x+3,y+1);
   poly2(g,'#9eafaa',x-11,y,x-5,y-11,x+3,y-15,x-1,y-3);
   g.fillStyle='#d8c084';g.fillRect(x+4,y-7,4,3);
  }
  else if(c.terrain==='forest'||c.woodCap>=4||c.terrain==='wetland'&&dice()>.69||c.terrain==='plain'&&dice()>.946){
   treeArt(g,x,y,.65+dice()*.6,dice()>.53,season===2);
   if(quality==='ultra'&&c.terrain==='forest')treeArt(g,x+7,y+6,.7,dice()>.5,season===2);
  }
 }
 ctx.drawImage(groundCache,0,0);
}
function borderArt(ctx){
 if(mapLayer==='terrain')return;
 ctx.save();
 const political=['tribe','war','diplomacy'].includes(mapLayer);
 const by=new Map(tribes.map(t=>[t.id,t.color]));
 // Political views show sovereign color; work, building and household owners still use municipal territory.
 const sovereignty=political&&typeof politicalSovereign25==='function'?new Map(tribes.map(t=>[t.id,politicalSovereign25(t)])):null;
 const owner=i=>sovereignty?.get(territory[i])??territory[i];
 for(const c of cells){
  const i=tileKey(c.x,c.y),color=by.get(owner(i)),x=c.x*20,y=c.y*20;
  if(mapLayer==='survey'&&!c.seen){ctx.fillStyle='#12252eb3';ctx.fillRect(x,y,20.5,20.5);continue;}
  if(!color||c.water)continue;
  if(political){ctx.fillStyle=color+(mapLayer==='war'?'36':'4a');ctx.fillRect(x,y,20,20);}
  if(mapLayer==='survey')continue;
  ctx.fillStyle=color+(political?'ee':'a0');
  const d=political?3:1.7;
  if(c.x&&owner(i-1)!==owner(i))ctx.fillRect(x,y,d,20);
  if(c.x<W-1&&owner(i+1)!==owner(i))ctx.fillRect(x+20-d,y,d,20);
  if(c.y&&owner(i-W)!==owner(i))ctx.fillRect(x,y,20,d);
  if(c.y<H-1&&owner(i+W)!==owner(i))ctx.fillRect(x,y+20-d,20,d);
 }
 ctx.restore();
}
function badge(ctx,x,y,text,tone,open,scale=1){
 const z=scale*clamp(W/96/camera.zoom,.55,2),size=23*z,h=40*z;
 ctx.save();ctx.font='bold '+size+'px Microsoft YaHei';ctx.textBaseline='middle';ctx.textAlign='center';
 const w=ctx.measureText(text).width+36*z;
 x=clamp(x,w/2+3,W*20-w/2-3);y=clamp(y,h/2+5,H*20-h/2-5);
 for(let n=0;n<5&&mapBadges.some(b=>Math.abs(x-b.x)<(w+b.w)*.5+5&&Math.abs(y-b.y)<(h+b.h)*.5+5);n++)y+=h+6;
 if(y>H*20-h/2||mapBadges.some(b=>Math.abs(x-b.x)<(w+b.w)*.5&&Math.abs(y-b.y)<(h+b.h)*.5)){ctx.restore();return;}
 mapBadges.push({x,y,w,h,open});
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,9*z);
 ctx.fillStyle='#112027ec';ctx.shadowBlur=6;ctx.shadowColor='#13271f99';ctx.fill();ctx.shadowBlur=0;
 ctx.lineWidth=2*z;ctx.strokeStyle=tone;ctx.stroke();
 ctx.fillStyle=tone;ctx.fillText(text,x,y+z);
 ctx.restore();
}
function drawCities(ctx){
 if(mapLayer==='terrain'||mapLayer==='war'||mapLayer==='traffic')return;
 const p=registry.get(selected);
 if(p?.alive&&!['survey','economy'].includes(mapLayer)){
  const pos=visualPosition(p);
  const x=pos.x*20+10,y=pos.y*20+10;
  ctx.beginPath();ctx.arc(x,y,18,0,Math.PI*2);ctx.strokeStyle='#ffed97';ctx.lineWidth=3;ctx.stroke();
  badge(ctx,x,y-48,p.name+' · '+p.activity,'#ffe09c',()=>inspectCitizen(p.id));
 }
 if($('nameMode').classList.contains('on')){
  for(const q of [...people].sort((a,b)=>a.food-b.food)){
   if(q===p)continue;
   const pos=visualPosition(q);badge(ctx,pos.x*20+10,pos.y*20-29,q.name+' · '+q.activity,q.food<2?'#ffae92':'#f0f4db',()=>inspectCitizen(q.id),.92);
  }
  return;
 }
 if(mapLayer==='economy'){
  for(const f of economy.firms)badge(ctx,f.x*20,f.y*20-30,f.name+' · '+companyJobs(f).length+'人','#eac584',()=>openFirm(f.id));
  return;
 }
 for(const t of activeTribes()){
  const x=t.x*20+10,y=t.y*20+10;
  if(mapLayer==='survey'&&!cellAt(t.x,t.y)?.seen)continue;
  const text=t.name+'  '+livingMembers(t).length;
  badge(ctx,x,y+(t.y<9?88:-89),text,t.color,()=>openDistrict(t.id),1.08);
 }
}
function workSites(ctx){
 for(const t of activeTribes()){
  if(t.outpost){
   const site=t.outpost;ctx.strokeStyle='#ffdf88';ctx.lineWidth=4;
   ctx.strokeRect(site.x*20,site.y*20,120,60);
   for(const p of pioneerCrew(t)){ctx.setLineDash([8,10]);ctx.beginPath();ctx.moveTo(p.x*20+10,p.y*20+10);ctx.lineTo(site.x*20+60,site.y*20+30);ctx.stroke();ctx.setLineDash([]);}
  }
  const j=t.project;if(!j)continue;
  const x=j.x*20,y=j.y*20,w=buildingTypes[j.type].w*20,h=buildingTypes[j.type].h*20;
  ctx.fillStyle='#735337cb';ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='#ffe6a5';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);
  ctx.fillStyle='#ffcd6d';ctx.fillRect(x,y+h-5,w*Math.min(1,j.done/j.need),5);
  for(let i=5;i<w;i+=14)ctx.fillRect(x+i,y+5,3,h-15);
 }
}
function focusBattle(){
 const c=currentWar();if(!c)return;
 if(valley3D?.active){
  const fr=replayFrame()||c.frames.at(-1);
  const pts=[fr?.target||c.objective,...[...fr?.a||[],...fr?.b||[]].map(([id,x,y])=>({x,y}))];
  const x=totalOf(pts,p=>p.x)/pts.length,z=totalOf(pts,p=>p.y)/pts.length;
  valley3D.focus(x,z,Math.max(9,...pts.map(p=>Math.hypot(p.x-x,p.y-z)*3.3)));
  return;
 }
 const x=(c.rally.x+c.defenseRally.x+c.objective.x)/3,y=(c.rally.y+c.defenseRally.y+c.objective.y)/3;
 const radius=Math.max(...[c.rally,c.defenseRally,c.objective].map(p=>Math.max(Math.abs(x-p.x)/W,Math.abs(y-p.y)/H)));
 focusAt({x,y},Math.min(2.5,.38/(radius+.04)));camera.follow=false;drawMap();
}
function currentWar(){return warCampaigns.find(c=>c.id===focusedCampaign)||[...warCampaigns].reverse().find(c=>c.phase!=='ended')||warCampaigns.at(-1);}
function stopReplay(){replay=-1;clearInterval(playback);playback=null;}
function replayFrame(){return replay>=0?currentWar()?.frames?.[replay]:null;}
function drawWarOverlay(ctx){
 if(mapLayer!=='war')return;
 const c=currentWar();if(!c)return;
 const f=replayFrame()||c.frames?.at(-1);if(!f)return;
 ctx.save();ctx.fillStyle='#0f182c52';ctx.fillRect(0,0,W*20,H*20);
 const target=f.target,tx=target.x*20+10,ty=target.y*20+10;
 const eraA=militaryEra(tribes.find(t=>t.id===c.attacker)),eraB=militaryEra(tribes.find(t=>t.id===c.defender)),warEra=Math.max(eraA,eraB);
 for(const item of c.captures)if(item.day<=f.day){
  const tile=cells[item.key];if(!tile)continue;
  ctx.fillStyle=(item.owner===c.attacker?redArmy:blueArmy)+'bd';ctx.fillRect(tile.x*20,tile.y*20,20,20);
 }
 for(const [units,col,home,label,era] of [[f.a,redArmy,c.rally,'攻',eraA],[f.b,blueArmy,c.defenseRally,'守',eraB]]){
  if(!units.length)continue;
  const x=totalOf(units,u=>u[1])*20/units.length+10,y=totalOf(units,u=>u[2])*20/units.length+10;
  const hx=home.x*20+10,hy=home.y*20+10;
  ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(x,y);ctx.strokeStyle=col;ctx.lineWidth=6;ctx.stroke();
  const [gx,gy]=label==='攻'&&f.phase==='retreating'?[hx,hy]:[tx,ty];
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(gx,gy);ctx.setLineDash([16,12]);ctx.stroke();ctx.setLineDash([]);
  const a=Math.atan2(gy-y,gx-x);
  ctx.save();ctx.translate(gx,gy);ctx.rotate(a);poly2(ctx,col,0,0,-29,-12,-23,0,-29,12);ctx.restore();
  poly2(ctx,col,hx,hy,hx,hy-43,hx+37,hy-34,hx,hy-23);ctx.fillStyle=col;ctx.fillRect(hx-2,hy-43,4,43);
  units.forEach(([id,u,v,health],i)=>{
   const packed=units.filter(q=>q[1]===u&&q[2]===v);
   const slot=packed.findIndex(q=>q[0]===id);
   const ax=u*20+10+(packed.length>1?(slot%3-1)*27:0),ay=v*20+10+(label==='攻'?-1:1)*(16+Math.floor(slot/3)*38);
   soldierArt(ctx,ax,ay,col,health,label==='攻',era);
  });
  badge(ctx,x,y+(label==='攻'?-138:138),label+' · '+units.length+' 人',col,()=>inspectCitizen(units[0][0]));
 }
 for(const [u,v] of f.clashes){
  const x=u*20+10,y=v*20+10;
  if(warEra>=3){ctx.fillStyle='rgba(155,232,255,.4)';ctx.beginPath();ctx.arc(x,y,44,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#eaffff';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,26,0,Math.PI*2);ctx.stroke();dot(ctx,x,y,20,20,'#9be8ff');}
  else if(warEra===2){dot(ctx,x,y,34,34,'#ff9d3a99');ctx.strokeStyle='#ffe066';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,20,0,Math.PI*2);ctx.stroke();}
  else{dot(ctx,x,y,28,28,'#f46d4088');ctx.strokeStyle='#ffeb94';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x-15,y-15);ctx.lineTo(x+15,y+15);ctx.moveTo(x-15,y+15);ctx.lineTo(x+15,y-15);ctx.stroke();}
 }
 ctx.strokeStyle='#ffe6a7';ctx.lineWidth=3;ctx.beginPath();ctx.arc(tx,ty,32,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<4;i++){ctx.save();ctx.translate(tx,ty);ctx.rotate(i*Math.PI/2);ctx.fillStyle='#ffefb1';ctx.fillRect(-2,23,4,22);ctx.restore();}
 badge(ctx,tx+160,ty-5,'目标 '+target.x+' · '+target.y,'#ffe6a7',()=>{focusAt(target,2.3);drawMap();},.9);
 ctx.restore();
}

function settlementArt(g){
 if(mapLayer==='war'||mapLayer==='terrain')return;
 for(const t of activeTribes()){
  const era=tribeEra(t),x=t.x*20+10,y=t.y*20+10;
  if(wilderness()||t.urban>=5)continue;
  if(mapLayer==='survey'&&!cellAt(t.x,t.y)?.seen)continue;
  g.save();g.translate(x,y);g.scale(.83+era*.1,.83+era*.1);
  dot(g,5,12,37,8,'#263a3659');
  const stone=era>=3?'#a1adb1':'#cfa874',slate=era>=2?'#394b65':'#8a4a32';
  const wall=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  for(const dx of (era>=1?[-22,22,0]:[0])){
   const k=dx?0:10;
   wall(dx-13,-9-k,26,21+k,stone);wall(dx+4,-9-k,9,21+k,'#0003');
   poly2(g,slate,dx-18,-8-k,dx,-28-k,dx+18,-8-k);
   poly2(g,era>=2?'#67899b':'#c27449',dx-18,-8-k,dx,-28-k,dx-4,-8-k);
   wall(dx-5,0,10,12,'#50362e');wall(dx-10,-5-k,4,5,'#f6d38a');wall(dx+6,-5-k,4,5,'#f6d38a');
   if(era>=3){wall(dx-14,9,28,5,'#809195');wall(dx-14,12,28,2,'#384755');}
  }
  wall(0,-57,2,22,'#48352c');poly2(g,t.color,2,-57,24,-55,18,-49,24,-42,2,-44);
  g.restore();
 }
}
function soldierArt(g,x,y,color,health,k,era=0){
 g.save();g.translate(x,y);
 dot(g,1,11,14,5,'#07141c88');
 g.fillStyle='#151e27';g.fillRect(-8,-3,16,15);
 g.fillStyle='#e6b693';g.fillRect(-6,-7,12,8);
 g.fillStyle='#455666';g.fillRect(-9,-12,18,7);g.fillRect(-5,-15,10,4);
 g.fillStyle='#bacacf';g.fillRect(-8,-11,14,2);
 g.fillStyle=color;g.fillRect(-2,-16,4,9);
 if(era===0){g.fillStyle='#feefbb';g.fillRect(9,-16,2,26);poly2(g,k?'#edf2fb':'#cad7cb',7,-15,10,-23,13,-15);}
 else if(era===1){g.fillStyle='#5b4632';g.fillRect(2,-20,3,16);g.fillStyle='#2b2f36';g.fillRect(5,-22,14,4);g.fillStyle='#c8b98a';g.fillRect(17,-23,3,6);g.fillStyle='#ffcf5e';g.fillRect(5,-24,2,2);}
 else if(era===2){g.fillStyle='#3d3f42';g.fillRect(2,-20,5,14);g.fillStyle='#565a5e';g.fillRect(7,-22,14,7);g.fillStyle='#ff9d3a';g.fillRect(21,-22,4,7);}
 else{g.fillStyle='#9be8ff';g.beginPath();g.arc(11,-18,5,0,Math.PI*2);g.fill();g.strokeStyle='#c2f3ff';g.lineWidth=1.5;g.beginPath();g.arc(11,-18,8,0,Math.PI*2);g.stroke();g.fillStyle='#eaffff';g.fillRect(9,-22,4,12);}
 poly2(g,'#1a222f',-12,-3,6,-3,6,8,-3,16,-12,8);
 poly2(g,color,-10,-1,4,-1,4,7,-3,13,-10,7);
 g.fillStyle='#fdf1d8';g.fillRect(-4,1,2,8);g.fillRect(-7,4,8,2);
 g.fillStyle='#141e28';g.fillRect(-13,16,26,4);
 g.fillStyle=health<40?'#ff674e':'#96edbb';g.fillRect(-12,17,24*health/100,2);g.restore();
}

function drawRoads(ctx){
 const modern=tribes.some(t=>t.knowledge.includes('machinery'));
 const traffic=mapLayer==='traffic';
 ctx.save();
 ctx.lineCap='round';ctx.lineJoin='round';
 // 一条中心线分层描边，路面从路口一直延伸到下一格中心。
 const asphalt=new Path2D(),tracks=new Path2D(),bridgeLanes=new Path2D();
 for(const key of roads){
  const c=cells[key],x=c.x*20+10,y=c.y*20+10;
  for(const next of streetEdges[key]){
   if(next<key)continue;
   const u=cells[next].x*20+10,v=cells[next].y*20+10;
   asphalt.moveTo(x,y);asphalt.lineTo(u,v);
   if(c.bridge||cells[next].bridge){bridgeLanes.moveTo(x,y);bridgeLanes.lineTo(u,v);}
   if(railways.has(key)&&railways.has(next)){
    tracks.moveTo(x,y);tracks.lineTo(u,v);
   }
  }
 }
 function stroke(path,color,width){
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(path);
 }
 stroke(asphalt,'#77644c',18);
 stroke(asphalt,traffic?'#244c58':modern?'#53606a':'#debe89',15.5);
 ctx.setLineDash([5,6]);
 stroke(asphalt,traffic?'#92ded1':modern?'#fff2bc':'#c39d69',1.55);
 ctx.setLineDash([]);
 if(traffic)stroke(bridgeLanes,'#f6c47e',3.5);
 for(const key of roads){
  const c=cells[key],x=c.x*20,y=c.y*20;
  if(c.bridge){
   for(const off of [0,17]){
    ctx.fillStyle='#69432c';ctx.fillRect(x-3,y+off,26,3);
    ctx.fillStyle='#e5b873';ctx.fillRect(x-3,y+off,26,1);
    ctx.fillStyle='#5e4334';ctx.fillRect(x-3,y+off-1,4,5);ctx.fillRect(x+19,y+off-1,4,5);
   }
  }
  if(junctions.has(key)&&modern){
   ctx.fillStyle='#f8edd1';
   for(const n of streetEdges[key]){
    const dx=cells[n].x-c.x,dy=cells[n].y-c.y;
    for(let j=-4;j<=4;j+=4)ctx.fillRect(x+9+dx*10+dy*j,y+9+dy*10+dx*j,dx?3:1.5,dy?3:1.5);
   }
  }
 }
 ctx.lineCap='butt';ctx.setLineDash([2.7,2.3]);
 stroke(tracks,'#573d30',14);
 ctx.setLineDash([]);
 stroke(tracks,'#303f46',10);
 stroke(tracks,traffic?'#c4a8f0':'#d1d5cd',7.5);
 stroke(tracks,'#465056',4.2);
 ctx.restore();
}
function drawVehicles(ctx){
 const phase=movementPhase();
 for(const job of visualTrips17()){
  if(!trafficVehicleShown(job))continue;
  const train=job.mode==='train';
  for(let wagon=train&&job.path.length>=5?2:0;wagon>=0;wagon--){
   const pos=vehiclePose(job,phase,wagon);if(pos.visible===false)continue;
   const x=pos.x*20+10,y=pos.y*20+10;
   const mode=job.mode;
   if(x<camera.x*20-40||x>(camera.x+W/camera.zoom)*20+40||y<camera.y*20-40||y>(camera.y+H/camera.zoom)*20+120)continue;
   const lift=pos.height*12;
   if(mode==='boat'&&cellAt(pos.x,Math.round(pos.y))?.bridge)continue;
   ctx.save();ctx.translate(x,y);ctx.rotate(pos.angle);
   dot(ctx,0,2,10,5,'#17212767');
   ctx.restore();
   ctx.save();ctx.translate(x,y-lift);ctx.rotate(pos.angle);
   if(job.id===trackedTrip&&!wagon){
    ctx.strokeStyle='#fce882';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();
   }
   const part=(x,y,w,h,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);};
   const cargo={wood:'#ad5f35',metal:'#b9cbd6',food:'#ffd064'}[job.resource]||'#e1b36c';
   if(mode==='air'){
    poly2(ctx,'#f5fafb',19,0,10,-3,3,-3,-7,-18,-11,-18,-6,-3,-14,-2,-18,-8,-20,-8,-19,0,-20,8,-18,8,-14,2,-6,3,-11,18,-7,18,3,3,10,3);
    part(7,-2,4,4,'#2989a6');part(-17,-2,5,4,'#db6644');
   }else if(mode==='boat'){
    poly2(ctx,'#e7faf0ad',-8,0,-23,-7,-15,0,-23,7);
    poly2(ctx,'#624433',-11,-4,6,-5,13,0,6,5,-11,4);
    part(-8,-3,7,6,'#d59041');
    poly2(ctx,'#fff1c9',-1,-8,7,-3,7,4,-1,8);
   }else if(train){
    const engine=wagon===(pos.reverse&&job.path.length>=5?2:0);
    part(-8,-5,16,10,'#213345');part(-7,-4,14,8,engine?'#e85f36':'#72b7ce');
    part(-6,-2,10,4,'#eef3ef');part(4,-4,2,8,'#16374b');
    if(engine)part(7,-2,2,4,'#fff292');
   }else{
    part(-8,-5,12,10,'#613720');part(-7,-4,10,8,cargo);
    part(-4,-4,1,8,'#8c5932');
    for(const s of [-1,1])part(-5,4*s-1,5,2,'#222935');
    if(mode==='truck'){
     part(4,-5,6,10,'#a83c21');part(5,-4,3,8,'#9ce6df');part(9,-3,1,6,'#ffea85');
    }else{
     dot(ctx,7,0,5,3,mode==='porter'?'#385975':'#89482f');
     dot(ctx,mode==='porter'?8:12,0,3,3,mode==='porter'?'#f4d393':'#4d3025');
    }
   }
   ctx.restore();
  }
  if(mapLayer==='traffic'&&!roadDraft&&(!trackedTrip||job.id===trackedTrip)){
   const p=vehiclePose(job,phase);
   const caption=modeNames[job.mode]+(job.resource?' · '+cargoNames[job.resource]:'');
   if(p.visible!==false)badge(ctx,p.x*20+10,p.y*20-13-p.height*12,caption,job.resource?'#ffd271':'#aabcf1',()=>trafficSelectVehicle(job),.75);
  }
 }
}
