'use strict';

function sitePulse16(t,key,event,vehicle){
 const s=t.modern16?.sites[key];
 if(!s)return;
 s.last=day;s.action16={day,event,vehicle};
 metric16(t,'visits_'+key);
}
function plantLoad16(t,key){
 const s=t.modern16?.sites[key];
 if(!s)return '';
 const station=t.modern16.feeders?.find(x=>x.key===key);
 const info=station?'配电站 #'+station.from+' · '+(station.live?'已供电':'等待余电'):'无可达配电站';
 const task=s.action16?.event||s.activity;
 return '<p>'+info+'　·　累计作业 '+fmt15(s.shifts||0)+' 班</p>'+
  '<p>最近记录　'+escapeHTML(task||'暂无')+'　'+escapeHTML(s.action16?.vehicle||'')+'</p>';
}
function extraSprite16(ctx,b,s,clock){
 if(!s)return;
 const f=b.facility16,k=f.key,w=b.w*20,h=b.h*20;
 const offline=s.powerDay!=null&&s.powerDay<day-1&&
  ['center','office','computer','wafer','robot','electronics','control','cells','charge'].includes(k);
 if(offline){
  ctx.fillStyle='#14202ca8';ctx.fillRect(1,1,w-2,h-2);
  ctx.strokeStyle='#f4b450';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(w*.5+2,4);ctx.lineTo(w*.5-3,10);ctx.lineTo(w*.5+3,10);ctx.lineTo(w*.5-2,16);ctx.stroke();
 }
 if(s.action16?.day===day){
  const x=w*.5,y=h-7;
  ctx.fillStyle='#182b32';ctx.fillRect(x-7,y-4,15,8);
  ctx.fillStyle=k==='charge'?'#56e6c7':'#e9a34f';ctx.fillRect(x-6,y-3,9,6);
  ctx.fillStyle='#acd8e6';ctx.fillRect(x+4,y-3,3,6);
  ctx.fillStyle='#f6efbd';ctx.fillRect(x-7,y-7,14*(clock%1),2);
 }
 if(s.repaired16===day||s.uses===0){
  ctx.save();ctx.translate(w*.5,h*.5);ctx.rotate(s.uses?Math.sin(clock*7)*.58:.5);
  ctx.fillStyle='#efae40';ctx.fillRect(-1,-6,2,13);ctx.fillRect(-5,-7,10,4);ctx.restore();
 }
}
function extraMesh16(part,b,s,clock){
 if(!s)return;
 const x=b.x+(b.w-1)*.5,z=b.y+(b.h-1)*.5,k=b.facility16.key;
 if(s.action16?.day===day){
  const y=.38;
  part('box',x,y,z+.3,.7,.3,.32,0xd28642);
  part('box',x+.22,y+.12,z+.3,.22,.26,.32,0x75b0ce);
  for(const dx of [-.21,.21])for(const dz of [-.16,.16])part('post',x+dx,.23,z+.3+dz,.18,.06,.18,0x242d30,Math.PI/2);
  part('box',x,.86,z+.3,.7*(clock%1),.05,.08,k==='charge'?0x6bffcd:0xffb345,0,0,0,false);
 }
 if(s.repaired16===day){
  for(let j=0;j<4;j++){
   const u=(j*.25+clock*2)%1;
   part('round',x+.35*Math.sin(j*4)*u,1.25+.55*u,z+.45,.055,.055,.055,0xffdc87,0,0,0,false);
  }
 }
 if(k==='office'||k==='center'||k==='lab'){
  const top=k==='office'?3.35:1.9;
  const lit=s.powerDay>=day-1&&s.uses>0;
  for(let i=0;i<4;i++)for(let y=.54;y<top;y+=.42){
   part('box',x+(i-1.5)*.25,y,z+b.h*.36-.045,.16,.17,.03,lit?0xffdb96:0x1f3445,0,0,0,!lit);
  }
 }
}
function siteInputs16(t,key){
 const rows=recipes16.filter(r=>r[0]===key).map(([,input,out,kwh,water])=>{
  const missing=Object.entries(input).filter(([k,n])=>amount16(t,k)<n)
   .map(([k,n])=>goods16[k]+' '+fmt15(n-amount16(t,k)));
  if(kwh>0&&!plantPowered16(t.modern16,key))missing.push('配电');
  else if(kwh>t.modern16.power)missing.push('余电 '+fmt15(kwh-t.modern16.power));
  if(water>t.modern16.water)missing.push('冷却水 '+fmt15(water-t.modern16.water));
  return [lotLabel16(out),missing.join('、')||'已备齐'];
 });
 return rows.length?table15(['计划批次','尚需投入'],rows):'';
}
function serviceMap16(){
 const a=provinceAdministrationTown25(desk15.town)?.modern16;
 if(!a)return '';
 return '<h3>设备服务与运营</h3>'+table15(['服务','累计作业','最近日期','对象'],
  Object.entries(a.sites).filter(([,s])=>s.action16).map(([k,s])=>[lines16[k][0],a.totals['visits_'+k]||0,s.action16.day,s.action16.vehicle]));
}
