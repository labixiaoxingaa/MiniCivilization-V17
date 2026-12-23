
'use strict';

// Read-only visual vocabulary for the fictional world. Only recorded encounters
// get a flash; a campaign phase or an old resident label does not establish one.
const warVisualStyle169=Object.freeze({
 rally:{name:'集结',hint:'等待集合',ink:'#84ebdb',color:0x84ebdb},
 travel:{name:'行进',hint:'未记录当日交锋',ink:'#a8c5ff',color:0xa8c5ff},
 waiting:{name:'前线待命',hint:'未记录当日交锋',ink:'#aed0f8',color:0xaed0f8},
 contact:{name:'已记录交锋',hint:'地图标记取自当日战役记录',ink:'#ffd57f',color:0xffd57f},
 retreat:{name:'撤回整补',hint:'不代表正在交锋',ink:'#d8b7ff',color:0xd8b7ff},
 archived:{name:'战役回放',hint:'历史记录，非当前交锋',ink:'#c3d0dc',color:0xc3d0dc}
});
function warVisualPoint169(x,y,w,h){return Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<w&&y<h;}
function warVisualData169(c,frame,stamp,history=false,W0=Infinity,H0=Infinity){
 if(!c||!Number.isInteger(stamp)||!history&&c.phase==='ended'||history&&!frame)return null;
 const phase=history?frame.phase:c.phase, frameDay=history?frame.day:stamp;
 if(!Number.isInteger(frameDay))return null;
 const point=(x,y)=>warVisualPoint169(x,y,W0,H0);
 const raw=history?(frame.clashes||[]).map(x=>({x:x?.[0],y:x?.[1],actor:x?.[2],opponent:x?.[3],side:frame.a?.some(u=>u[0]===x?.[2])?'attacker':frame.b?.some(u=>u[0]===x?.[2])?'defender':null})):
  (c.engagements||[]).filter(e=>e?.day===frameDay);
 const map=new Map(),actors=new Set();
 for(const e of raw){
  if(!point(e.x,e.y)||!Number.isInteger(e.actor)||!Number.isInteger(e.opponent)||e.actor===e.opponent)continue;
  const key=e.x+':'+e.y;
  const hit=map.get(key)||{x:e.x,y:e.y,n:0,pair:null};hit.n++;
  if(!hit.pair)hit.pair=e.side==='defender'?[e.opponent,e.actor]:[e.actor,e.opponent];
  map.set(key,hit);
  actors.add(e.actor);actors.add(e.opponent);
 }
 const contacts=[...map.values()].sort((a,b)=>b.n-a.n||a.y-b.y||a.x-b.x).slice(0,8);
 const link=(p)=>p&&point(p.x,p.y)?{x:p.x,y:p.y}:null;
 const rows=frame&&(history||frame.day===stamp)?frame:null;
 const center=(units)=>{
  const valid=(units||[]).filter(u=>u&&point(u[1],u[2]));
  if(!valid.length)return null;
  return {x:valid.reduce((x,r)=>x+r[1],0)/valid.length,y:valid.reduce((x,r)=>x+r[2],0)/valid.length};
 };
 const mode=phase==='ended'?'archived':phase==='retreating'?'retreat':phase==='mobilizing'?'rally':
  phase==='marching'?'travel':'waiting';
 const posts=[link(c.rally),link(c.defenseRally)].filter(Boolean);
 const columns=[center(rows?.a),center(rows?.b)].filter(Boolean);
 const status=contacts.length?'contact':mode;
 return {campaign:c.id,phase,day:frameDay,history,mode,status,contacts,actors,posts,columns,count:[...map.values()].reduce((n,x)=>n+x.n,0),
  center:contacts[0]||columns[0]||posts[0]||null};
}
function warVisualState169(){
 if(mapLayer!=='war'&&!showPane('war'))return null;
 const campaign=currentWar();
 if(!campaign)return null;
 const frame=replayFrame();
 return warVisualData169(campaign,frame||campaign.frames?.at(-1),day,!!frame,W,H);
}
function warVisualResident169(p,fallback){
 // This is a display-only correction: stale animation/state is never itself
 // accepted as evidence that another person is present.
 if(!p||p.scene?.kind!=='attack'&&!/交战|交锋|袭击/.test(String(fallback||'')))return fallback;
 const matching=warCampaigns.some(c=>c.phase!=='ended'&&(c.engagements||[]).some(e=>
  e?.day===day&&warVisualPoint169(e.x,e.y,W,H)&&Number.isInteger(e.actor)&&Number.isInteger(e.opponent)&&e.actor!==e.opponent&&(e.actor===p.id||e.opponent===p.id)));
 return matching?'本日有交锋记录':'未记录本日交锋';
}
function warVisualRing169(ctx,x,y,r,color,width,dash=[]){
 ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
}
function warVisualChip169(ctx,x,y,text,color){
 ctx.save();ctx.font='600 15px system-ui, sans-serif';ctx.textBaseline='middle';const w=ctx.measureText(text).width+22;
 ctx.fillStyle='#111d34ee';ctx.fillRect(x-w/2,y-13,w,26);ctx.fillStyle=color;ctx.fillRect(x-w/2,y-13,3,26);
 ctx.fillStyle='#eff7ff';ctx.textAlign='center';ctx.fillText(text,x+1,y);ctx.restore();
}
// The miniature enactment depicts the two recorded participants, not new agents.
// Their illustration is centered on the recorded encounter; it does not claim
// sub-tile positions or transfer control to the rendering code.
const warVisualPairInk169=Object.freeze([0xf0a982,0x91cafa]);
const warVisualPairPaint169=Object.freeze(['#f0a982','#91cafa']);
const warVisualPulseMemory169={key:'',start:0};
function warVisualPulse169(v,ms){
 if(!v?.contacts.length)return 1;
 const key=[v.campaign,v.day,Number(v.history)].join(':');
 if(warVisualPulseMemory169.key!==key||ms<warVisualPulseMemory169.start){
  warVisualPulseMemory169.key=key;warVisualPulseMemory169.start=ms;
 }
 return Math.max(0,Math.min(1,(ms-warVisualPulseMemory169.start)/2800));
}
function warVisualAnimating169(){
 const v=warVisualState169();
 return !!v?.contacts.length&&warVisualPulse169(v,performance.now())<1;
}
function warVisualPose169(hit,phase){
 if(!Array.isArray(hit?.pair)||hit.pair.length!==2||hit.pair[0]===hit.pair[1])return [];
 const t=Math.max(0,Math.min(1,Number(phase)||0));
 const reach=Math.sin(Math.PI*t)**2,meet=t>.39&&t<.68?Math.sin((t-.39)/.29*Math.PI):0;
 const jitter=t>.34&&t<.75?Math.sin(t*52)*.05*meet:0;
 return hit.pair.map((id,i)=>{
  const side=i===0?-1:1, gap=.79-.41*reach;
  return {id,side,x:hit.x+side*gap,y:hit.y+side*jitter,lean:-side*(.13+.33*reach),reach,flash:meet,walking:t<1&&t>.03,color:warVisualPairInk169[i],paint:warVisualPairPaint169[i]};
 });
}
function warVisualFigure2D169(ctx,row,t){
 const side=row.side, swing=row.walking?Math.sin(t*26)*3*(.65+.35*row.reach):0;
 ctx.save();ctx.translate(row.x*20+10,row.y*20+10);ctx.rotate(row.lean);
 ctx.lineCap='round';ctx.lineWidth=3;ctx.strokeStyle='#23314b';
 ctx.beginPath();ctx.moveTo(-2,-2);ctx.lineTo(-4+swing,7);ctx.moveTo(2,-2);ctx.lineTo(5-swing,7);ctx.stroke();
 ctx.fillStyle=row.paint;ctx.fillRect(-4.5,-16,9,15);
 ctx.strokeStyle=row.paint;ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(-side*3,-12);ctx.lineTo(-side*(7+4*row.reach),-9+side*swing*.2);
 ctx.moveTo(side*3,-12);ctx.lineTo(side*6,-6);ctx.stroke();
 ctx.fillStyle='#fcdfcc';ctx.beginPath();ctx.arc(-side*1.2,-19.4,4.6,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#20304c';ctx.fillRect(-side*3-1,-20.5,2,1.8);
 ctx.restore();
}
function warVisualFigure3D169(part,row,ground,t){
 if(!Number.isFinite(ground))return;
 const z=row.y,side=row.side, y=ground;
 const step=row.walking?Math.sin(t*29)*.13:0;
 part('box',row.x-.08,y+.23,z+step,.11,.44,.12,0x263854,0,0,.08,false);
 part('box',row.x+.08,y+.23,z-step,.11,.44,.12,0x263854,0,0,-.08,false);
 part('box',row.x-side*.025,y+.52,z,.30,.41,.23,row.color,0,0,row.lean,false);
 part('round',row.x-side*.08,y+.84,z,.24,.24,.24,0xf8d9c5,0,0,0,false);
 part('box',row.x-side*(.19+row.reach*.065),y+.57,z-.10,.30,.085,.10,row.color,0,0,side*(.56-.42*row.reach),false);
 part('box',row.x+side*.16,y+.51,z+.12,.10,.28,.10,row.color,0,0,-side*.33,false);
}
function drawWarVisual169(ctx){
 const v=warVisualState169();if(!v)return false;
 const ink=warVisualStyle169[v.mode].ink;
 ctx.save();
 ctx.lineCap='round';
 for(const [i,p] of (v.mode==='rally'?v.posts:v.columns).entries()){
  const x=p.x*20+10,y=p.y*20+10;
  ctx.fillStyle=v.mode==='retreat'?'#d8b7ff28':'#87d9ed28';
  ctx.beginPath();ctx.arc(x,y,26,0,Math.PI*2);ctx.fill();
  warVisualRing169(ctx,x,y,25,ink,2.5,v.mode==='retreat'?[3,6]:v.mode==='rally'?[6,4]:[]);
  warVisualRing169(ctx,x,y,10,ink,2,[2,5]);
  const tag=v.mode==='rally'?'集结点 '+(i+1):warVisualStyle169[v.mode].name;
  if(!i||v.mode==='rally')warVisualChip169(ctx,x,y-38,tag,ink);
 }
 const t=warVisualPulse169(v,performance.now());
 for(const [i,p] of v.contacts.entries()){
  const x=p.x*20+10,y=p.y*20+10;
  ctx.fillStyle='#ffd57f29';ctx.beginPath();ctx.arc(x,y,36,0,Math.PI*2);ctx.fill();
  warVisualRing169(ctx,x,y,18,'#fff2b8',4);
  warVisualRing169(ctx,x,y,34,'#ffd57fad',2,[5,8]);
  if(i<3){
   const poses=warVisualPose169(p,t);
   for(const row of poses)warVisualFigure2D169(ctx,row,t);
   if(poses[0]?.flash>.14){
    const glint=5+5*poses[0].flash;
    ctx.fillStyle='#fff6d0';ctx.beginPath();ctx.moveTo(x,y-7-glint);ctx.lineTo(x+glint*.55,y-7);
    ctx.lineTo(x,y-7+glint);ctx.lineTo(x-glint*.55,y-7);ctx.closePath();ctx.fill();
   }
  }
  if(!i)warVisualChip169(ctx,x,y-50,(v.history?'历史交锋':'已记录交锋')+' · '+v.count+' 次','#ffd57f');
 }
 if(!v.contacts.length&&v.center){
  warVisualChip169(ctx,v.center.x*20+10,v.center.y*20+(v.mode==='rally'?-58:60),
   v.history?'历史回放 · 第 '+v.day+' 天':warVisualStyle169[v.mode].hint,ink);
 }
 ctx.restore();return true;
}
function warVisualActors169(part,height,clock,focusX,focusZ,distance){
 const v=warVisualState169();if(!v)return false;
 const near=(x,z)=>!Number.isFinite(distance)||Math.hypot(x-focusX,z-focusZ)<distance*1.35+6;
 const marks=v.mode==='rally'?v.posts:v.columns;
 const style=warVisualStyle169[v.mode],phase=(Number.isFinite(clock)?clock:0);
 for(const p of marks){
  if(!near(p.x,p.y))continue;
  const y=height(p.x,p.y);
  if(!Number.isFinite(y))continue;
  const n=v.mode==='retreat'?6:8;
  for(let i=0;i<n;i++){
   const a=i/n*Math.PI*2,r=v.mode==='rally'?.74:v.mode==='retreat'?1.05:.82;
   part('box',p.x+r*Math.cos(a),y+.12,p.y+r*Math.sin(a),.24,v.mode==='rally'?.18:.10,.11,style.color,0,a,0,false);
  }
 }
 const t=warVisualPulse169(v,performance.now());
 for(const [i,p] of v.contacts.entries()){
  if(!near(p.x,p.y))continue;
  const y=height(p.x,p.y);
  if(!Number.isFinite(y))continue;
  for(let j=0;j<8;j++){
   const angle=j*Math.PI/4,pulse=t<1?(phase*.43)%1:1,r=.53+pulse*.67;
   part('round',p.x+Math.cos(angle)*r,y+.14+(1-pulse)*.18,p.y+Math.sin(angle)*r,.10,.10,.10,0xffd57f,0,0,0,false);
  }
  if(i<3){
   const poses=warVisualPose169(p,t);
   for(const row of poses)warVisualFigure3D169(part,row,height(row.x,row.y),t);
   if(poses[0]?.flash>.14){
    const r=.12+poses[0].flash*.22;
    part('box',p.x,y+.63,p.y,r,r,.07,0xfff2b8,0,0,Math.PI*.25,false);
   }
  }
 }
 return true;
}
function warVisualLabels169(label,height){
 const v=warVisualState169();if(!v||!v.center)return false;
 const suffix=v.history?'历史回放 · 第 '+v.day+' 天':'第 '+v.day+' 天';
 const mode=warVisualStyle169[v.mode],p=v.center,y=height(p.x,p.y);
 if(!Number.isFinite(y))return false;
 label('warvisual169-status',p.x,y+2.3,p.y,mode.name+' · '+suffix,mode.ink,true);
 if(v.contacts.length){
  for(const [i,hit] of v.contacts.slice(0,3).entries()){
   const z=height(hit.x,hit.y);
   if(Number.isFinite(z))label('warvisual169-hit'+i,hit.x,z+1.38,hit.y,(v.history?'历史交锋':'已记录交锋')+' · '+hit.n+' 次','#ffd57f',i===0);
  }
 }else label('warvisual169-quiet',p.x,y+1.45,p.y,v.history?'该帧未记录交锋':mode.hint,mode.ink,false);
 return true;
}
