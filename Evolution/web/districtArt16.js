'use strict';

function plantSprite16(ctx,b){
 const key=b.facility16.key,group=groupOf16[key]||'works',color=campusColors16[group];
 const w=b.w*20,h=b.h*20;
 ctx.save();ctx.translate(b.x*20,b.y*20);
 const box=(x,y,width,height,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,width,height);};
 box(0,0,w,h,'#44545a');box(1,1,w-2,h-2,'#8c9b97');
 box(2,h-6,w-4,5,'#455256');
 for(let i=3;i<w-4;i+=6)box(i,h-4,3,1,'#d8d3aa');
 if(key==='solar'){
  for(let y=3;y<h-9;y+=9)for(let x=3;x<w-9;x+=11){
   box(x,y,10,8,'#ccd8dd');box(x+1,y+1,8,6,'#2d597f');box(x+4,y+1,1,6,'#83abca');
  }
 }else if(['wind','radio','ground','converter'].includes(key)){
  box(w*.5-2,3,4,h-9,'#e8eeec');box(w*.5-5,h-9,10,3,'#415960');
  for(let i=0;i<3;i++)box(w*.5-6,3+i*4,12,1,key==='wind'?'#d6e1de':color);
 }else{
  box(3,5,w-6,h-12,'#243c45');box(2,2,w-6,h-14,color);box(4,4,w-10,h-18,'#58747c');
  if(w>=36){
   for(let x=5;x<w-8;x+=8){
    box(x,6,6,h-23,'#364c5b');box(x,6,5,3,'#afcdd4');box(x,h-13,4,3,'#93c2ca');
   }
   box(w-14,h-14,9,7,'#203846');
  }
  if(['furnace','refinery','chemical','turbine','reactor'].includes(key)){
   for(const x of [8,16]){
    box(x,3,5,16,'#8b5541');box(x,5,5,3,'#e7d7ae');box(x,1,5,3,'#343942');
   }
  }
  if(group==='water'||key==='fuelStop'){
   ctx.fillStyle='#bcdcd3';ctx.beginPath();ctx.arc(w/2,h/2-3,w*.19,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#32858e';ctx.beginPath();ctx.arc(w/2,h/2-3,w*.14,0,Math.PI*2);ctx.fill();
  }
  if(key==='airport'){box(2,6,w-5,9,'#33404b');for(let x=4;x<w-4;x+=7)box(x,10,4,1,'#eeeecc');}
 }
 ctx.restore();
}
function phase16(){
 return running?performance.now()/1000:day;
}
function drawPlantActivity16(ctx){
 const pulse=phase16();
 ctx.save();
 for(const b of districtIndex16().plants){
  const f=b.facility16;
  if(!f||b.x+b.w<camera.x||b.y+b.h<camera.y||b.x>camera.x+W/camera.zoom||b.y>camera.y+H/camera.zoom)continue;
  const s=plantState16(b),k=f.key,w=b.w*20,h=b.h*20;
  const active=s?.uses>0&&(s.last===day||s.lastShift===day||s.until>=day);
  ctx.save();ctx.translate(b.x*20,b.y*20);
  if(f.done<f.need){
   ctx.fillStyle='#25333cdc';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#d6b774';
   for(let x=2;x<w;x+=8)ctx.strokeRect(x,3,5,h-8);
   ctx.fillStyle='#efbc62';ctx.fillRect(1,h-4,(w-2)*f.done/f.need,3);
   ctx.fillRect(2,1,2,h-4);ctx.fillRect(2,1,w*.72,2);
   ctx.fillRect(5+(w-10)*(.4+.3*Math.sin(pulse)),3,1,7);
  }else{
   ctx.fillStyle=!s?.uses?'#ff5943':active?'#92ffbe':'#d9c69b';ctx.fillRect(w-6,3,4,4);
   if(k==='wind'){
    ctx.save();ctx.translate(w/2,4);ctx.rotate(s?.uses?pulse*2:0);
    for(let i=0;i<3;i++){ctx.fillStyle='#f6fbf7';ctx.fillRect(-1,0,2,13);ctx.rotate(Math.PI*2/3);}ctx.restore();
   }
   if(active){
    if(['refinery','furnace','chemical','reactor','turbine'].includes(k)){
     for(let i=0;i<4;i++){
      const u=(pulse*.56+i*.25)%1;
      ctx.fillStyle='rgba(212,219,212,'+(.7-u*.65)+')';
      ctx.beginPath();ctx.arc(10+u*8,-u*19,2+u*4,0,Math.PI*2);ctx.fill();
     }
    }else if(groupOf16[k]==='signal'){
     ctx.strokeStyle='#acfef1';ctx.beginPath();ctx.arc(w/2,3,3+(pulse%1)*11,Math.PI,Math.PI*2);ctx.stroke();
    }else{
     ctx.fillStyle='#ffe19e';
     for(let j=0;j<3;j++)ctx.fillRect(2+(w-7)*((pulse*.55+j/3)%1),h-10,4,3);
    }
   }
  }
  extraSprite16(ctx,b,s,pulse);
  if(camera.zoom>=2||b.id===selectedBuilding){
   ctx.textAlign='center';ctx.font='bold 8px Microsoft YaHei';ctx.fillStyle='#102c36ee';
   const title=buildingTypes[b.type].name;
   const width=ctx.measureText(title).width+6;
   ctx.fillRect((w-width)/2,h,width,11);ctx.fillStyle='#ffe8be';ctx.fillText(title,w/2,h+9);
  }
  ctx.restore();
 }
 for(const o of economy.exports16?.active||[]){
  const pos=shippingPose16(o);if(!pos)continue;
  ctx.save();ctx.translate(pos.x*20+10,pos.y*20+10);ctx.rotate(pos.angle);
  if(o.route16?.key==='airport'){
   ctx.fillStyle='#e9eeef';ctx.fillRect(-10,-2,20,4);ctx.fillRect(-3,-9,4,18);ctx.fillRect(-9,-5,3,10);
  }else{
   ctx.fillStyle='#34464e';ctx.fillRect(-8,-5,16,10);ctx.fillStyle='#e9a95a';ctx.fillRect(-6,-4,9,8);
   ctx.fillStyle='#b2e6ed';ctx.fillRect(4,-4,3,8);
  }
  ctx.restore();
 }
 ctx.restore();
}
function shippingPose16(o){
 if(!o.path?.length)return null;
 const u=o.route16?clamp((day-o.depart-1+movementPhase())/Math.max(1,o.eta-o.depart),0,1)*(o.path.length-1):
  (o.fromLeg15||0)+((o.voyage?.leg||0)-(o.fromLeg15||0))*movementPhase();
 const i=Math.floor(u),a=cells[o.path[i]],b=cells[o.path[i+1]]||a;
 if(!a)return null;
 return {x:a.x+(b.x-a.x)*(u-i),y:a.y+(b.y-a.y)*(u-i),angle:Math.atan2(b.y-a.y,b.x-a.x),lift:o.route16?.key==='airport'?Math.sin(Math.PI*u)*4:0};
}
function plantMesh16(part,b,x,z){
 const f=b.facility16,k=f.key,g=groupOf16[k]||'works',w=b.w,d=b.h;
 const paint=parseInt(campusColors16[g].slice(1),16);
 const box=(dx,y,dz,a,h,c,col,angle=0)=>part('box',x+dx,y,z+dz,a,h,c,col,0,angle);
 box(0,.07,0,w-.04,.14,d-.04,0x87908a);
 box(0,.15,d*.4,w-.05,.03,.15,0x3f5055);
 if(k==='distribution'){
  box(0,.32,0,.72,.32,.54,paint);
  for(const u of [-.22,0,.22]){box(u,.61,0,.07,.28,.07,0x455561);box(u,.77,0,.13,.05,.13,0xd5ebe9);}
  return;
 }
 if(k==='wind'||k==='solar'||k==='radio'||k==='converter')return;
 if(k==='airport'){
  box(0,.17,-.35,w-.12,.03,.64,0x37434a);
  for(let i=-1;i<=1;i+=.4)box(i,.2,-.35,.22,.02,.04,0xfdf5d9);
  box(-.54,.48,.35,1.32,.68,.56,0xdbe5e7);box(.89,.93,.5,.26,1.7,.26,0xdfcdb4);box(.89,1.78,.5,.55,.3,.55,0x508594);return;
 }
 if(k==='ground'){
  part('post',x,.54,z,.22,.94,.22,0x9aadb5);part('post',x,1.12,z,1.42,.19,1.42,0xe7e6df,.6);
  part('post',x,1.42,z+.2,.05,.7,.05,0x455967,.6);return;
 }
 if(k==='reactor'){
  for(const dx of [-.7,.7]){
   for(let i=0;i<7;i++){
    const r=.77+.045*(i-4)**2;
    part('post',x+dx,.28+i*.29,z,r,.32,r,0xc0c9c6);
   }
   part('post',x+dx,2.2,z,.9,.05,.9,0x394854);
  }
  return;
 }
 if(g==='water'||['fuelStop','chemical','refinery'].includes(k)){
  for(const side of [-1,1]){
   const size=w*.4;
   part('post',x+side*w*.225,.63,z,size,.96,size,0xb0c7c8);
   part('post',x+side*w*.225,1.13,z,size,.07,size,paint);
   part('post',x+side*w*.225,1.18,z,size*.74,.04,size*.74,g==='water'?0x4189a4:0x5c6b6e);
  }
  box(0,.62,-d*.32,w*.7,.09,.11,0xe5bb6e);return;
 }
 if(g==='transit'&&k!=='depot'&&k!=='cold'){
  for(const side of [-1,1])box(side*w*.33,.65,0,.11,1,.12,0x6a7981);
  box(0,1.19,0,w*.9,.13,d*.72,paint);
  if(k==='harbor'){box(-.68,1.6,0,.13,2.8,.14,0xe3af55);box(0,2.94,0,1.8,.12,.13,0xe3af55);}
  for(let j=-1;j<=1;j++)box(j*w*.22,.31,0,.24,.32,.55,j===0?0xf4b454:0x35626d);
  return;
 }
 const height=k==='office'?3.35:k==='center'||k==='lab'?1.9:1.1;
 box(0,.15+height/2,-.08,w*.84,height,d*.72,g==='digital'?0xd3e1e3:0xb2aba0);
 box(0,.18+height,-.08,w*.9,.11,d*.79,paint);
 for(let level=.54;level<height+.1;level+=.42){
  for(let i=0;i<w*3;i++)box((i-(w*3-1)*.5)*.25,level,d*.36-.075,.19,.22,.04,0x324f63);
 }
 if(g==='works'||k==='turbine'){
  for(let i=-1;i<=1;i++)box(i*w*.24,height+.28,0,w*.18,.18,d*.5,0x556d78);
  part('post',x-w*.29,1.3,z-.4,.25,2.38,.25,0x935342);
  part('post',x-w*.29,2.27,z-.4,.26,.15,.26,0xf9e4bb);
 }else{
  for(let i=0;i<2;i++)part('post',x+(i-.5)*w*.38,height+.31,z-.1,.35,.16,.35,0x48616e);
 }
}
function activityMesh16(part,b,clock){
 const f=b.facility16,s=plantState16(b);
 const x=b.x+(b.w-1)/2,z=b.y+(b.h-1)/2;
 const key=f.key;
 if(f.done<f.need){
  const y=.25+f.done/f.need;
  for(const d of [-1,1]){
   part('box',x+d*.35*b.w,.74,z,.07,1.45,.07,0xc2aa74);
   part('box',x,y,z+d*.35*b.h,b.w*.8,.1,.06,0xf7bd58);
  }
  part('box',x,1.55,z,b.w*.87,.09,.09,0xeeb347);
  part('box',x+.3*Math.cos(clock),1.25,z,.04,.6,.04,0x643e2b);return;
 }
 if(!s)return;
 extraMesh16(part,b,s,clock);
 const on=s.uses>0&&(s.last===day||s.lastShift===day||s.until>=day);
 const lit=on?0x87ffe1:s.uses?0xe8b648:0xff4834;
 part('box',x,.46,z+b.h*.43,.15,.14,.04,lit,0,0,0,false);
 if(key==='wind'){
  part('post',x,1.47,z,.095,2.8,.095,0xe4edf1);
  for(let i=0;i<3;i++){
   const r=i*2*Math.PI/3+(on?clock*2:0);
   part('box',x-.48*Math.sin(r),2.85+.48*Math.cos(r),z+.11,.092,.98,.058,0xf6f2eb,0,0,r);
  }
 }else if(key==='solar'){
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)part('box',x+i*.87,.36,z+j*.54,.81,.06,.48,on?0x387aca:0x304e6e,.38);
 }else if(key==='radio'||key==='converter'){
  part('post',x,1.44,z,.12,2.85,.12,0xb7b5ad);
  for(let i=0;i<3;i++)part('box',x,2+i*.31,z,.82,.08,.08,0xc0cdd7);
  part('round',x,2.95,z,.14,.14,.14,lit,0,0,0,false);
 }else if(on&&['furnace','turbine','reactor','chemical','refinery'].includes(key)){
  for(let j=0;j<5;j++){
   const u=(clock*.56+j*.2)%1;
   part('round',x-b.w*.29+u*.55,2.48+u*1.25,z-.4,.18+u*.4,.2+u*.34,.18+u*.41,0xbac0bc);
  }
 }else if(on){
  for(let j=0;j<4;j++)part('box',x+(((clock*.44+j*.25)%1)-.5)*b.w*.77,.23,z+b.h*.39,.13,.11,.11,lit);
 }
}
function renderDistrict16(part,focusX,focusZ,distance){
 const clock=phase16();
 for(const b of districtIndex16().plants){
  if(Math.hypot(b.x-focusX,b.y-focusZ)>distance*1.45)continue;
  activityMesh16(part,b,clock);
 }
 for(const o of economy.exports16?.active||[]){
  const p=shippingPose16(o);if(!p)continue;
  const y=p.lift+.28;
  part('box',p.x,y,p.y,.85,.24,.3,0xf5daad,0,-p.angle);
  if(o.route16?.key==='airport')part('box',p.x,y,p.y,.19,.08,1.1,0xe7eef2,0,-p.angle);
  else part('box',p.x,y+.18,p.y,.55,.16,.32,0xd17643,0,-p.angle);
 }
 for(const t of tribes){
  const a=t.modern16;if(!a)continue;
  if(layer16==='satellite')for(const [i,o] of a.orbits.entries()){
   const r=(day+movementPhase()-o.start)*.22+i*1.4;
   const x=t.x+7*Math.cos(r),z=t.y+7*Math.sin(r);
   part('box',x,5,z,.48,.42,.5,0xe6dcbb);
   for(const dir of [-1,1])part('box',x+dir*.63,5,z,.72,.06,.52,0x3b6db7);
  }
  const links=layer16==='net'?[...Object.values(a.network.links),...Object.values(a.network.marine||{})]:
    layer16==='power'&&a.powerRoute?[{path:a.powerRoute,last:day}]:[];
  for(const link of links){
   if(link.last!==day)continue;
   for(let i=0;i<link.path.length;i+=3){
    const c=cells[link.path[(i+Math.floor(clock*4))%link.path.length]];
    if(c)part('round',c.x,.5,c.y,.18,.18,.18,layer16==='net'?0x64ffe0:0xffcc67,0,0,0,false);
   }
  }
 }
}
