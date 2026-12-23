
'use strict';
/* Desktop map weather overlay. The simulation is read-only to this renderer. */
const weatherLabels169={rain:'下雨',snow:'下雪',frost:'霜冻',drought:'干旱',flood:'洪涝',quake:'山崩',plague:'疫病'};
const weatherBurst169={drought:2400,flood:5700,quake:2600,plague:3800,frost:3500};
let weatherOverlay169=null,weatherEvents169=Object.create(null),weatherWorldRef169=null;
const weatherReduce169=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function weatherHash169(seed,i){
 let h=Math.imul(seed^Math.imul(i+1,0x9e3779b1),0x85ebca6b)>>>0;h=Math.imul(h^(h>>>13),0xc2b2ae35)>>>0;return ((h^(h>>>16))>>>0)/4294967296;
}
function weatherCurrentWorld169(){
 const w=typeof economy==='object'?economy:null;
 if(w!==weatherWorldRef169){weatherWorldRef169=w;weatherEvents169=Object.create(null);}
 return w;
}
function weatherVisualHazard169(type,when=typeof day==='number'?day:0){
 if(!Object.hasOwn(weatherBurst169,type))return false;
 weatherCurrentWorld169();
 weatherEvents169[type]={day:when,start:null};
 return true;
}
function weatherVisualModel169(s){
 const rain=weatherReduce169(Number.isFinite(s.rain)?s.rain:0,0,1),win=s.season===3;
 const snow=s.snow===true||(s.snow!==false&&win&&(s.frost>0&&rain>=.52||rain>=.66));
 const fall=snow?'snow':(s.wet===true||s.wet!==false&&rain>=(win?.60:.54))?'rain':'';
 const intensity=fall?weatherReduce169(.24+(rain-.50)*1.5,.16,.98):0;
 const hazards=['flood','quake','drought','frost','plague'].filter(k=>s.hazards?.[k]>0||(k==='frost'&&s.frost>0)||(k==='drought'&&s.drought>0)||(k==='plague'&&s.plague>0));
 return {fall,intensity,hazards};
}
function weatherVisualRead169(ms,opts){
 const w=weatherCurrentWorld169(),now=typeof day==='number'?day:0;
 const r=w?.origins11, season=typeof calendarSeason169==='function'?calendarSeason169():
   (typeof calendarDay==='function'?Math.floor((calendarDay()-1)/30)%4:0);
 const out={rain:opts.rain??r?.rain,wet:opts.wet,snow:opts.snow,season:opts.season??season,
  frost:typeof frost==='number'?frost:0,drought:typeof drought==='number'?drought:0,plague:typeof plague==='number'?plague:0,
  hazards:{...opts.hazards},day:now};
 if(w?.valley?.winter?.year===w?.valley?.year&&w?.valley?.winter&&!w.valley.winter.done&&out.season===3)out.frost=Math.max(out.frost,1);
 for(const [type,e] of Object.entries(weatherEvents169)){
  if(e.day>now||now-e.day>2){delete weatherEvents169[type];continue;}
  if(e.start===null)e.start=ms;
  const left=1-(ms-e.start)/weatherBurst169[type];
  if(left>0)out.hazards[type]=Math.max(out.hazards[type]||0,left);
  else delete weatherEvents169[type];
 }
 return out;
}
function weatherOverlayCreate169(anchor){
 if(typeof document!=='object'||!anchor)return null;
 const c=document.createElement('canvas'),badge=document.createElement('span');
 const x=c.getContext?.('2d',{alpha:true,desynchronized:true});
 if(!x)return null;
 c.id='weatherVisual169';c.setAttribute('aria-hidden','true');c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;display:none';
 badge.id='weatherBadge169';badge.setAttribute('role','status');badge.style.cssText='position:absolute;left:12px;top:53px;color:#e8f8ff;background:#12202bcf;border:1px solid #a5c9d3aa;border-radius:6px;padding:3px 7px;font-size:11px;pointer-events:none;z-index:7;display:none';
 anchor.appendChild(c);anchor.appendChild(badge);
 const o={anchor,c,x,badge,w:0,h:0,needsSize:true,lastMs:-Infinity,mark:'',badgeText:'',staticKey:'',reduce:false};
 if(typeof ResizeObserver==='function'){o.resize=new ResizeObserver(()=>o.needsSize=true);o.resize.observe(anchor);}
 if(typeof matchMedia==='function')o.reduce=matchMedia('(prefers-reduced-motion: reduce)');
 return o;
}
function weatherOverlaySize169(o){
 const w=Math.max(1,o.anchor.clientWidth||1),h=Math.max(1,o.anchor.clientHeight||1),ratio=Math.min(1.15,1680/w,1000/h);
 o.w=Math.max(1,Math.round(w*ratio));o.h=Math.max(1,Math.round(h*ratio));
 if(o.c.width!==o.w||o.c.height!==o.h){o.c.width=o.w;o.c.height=o.h;}
 o.needsSize=false;o.staticKey='';
}
function weatherWash169(x,w,h,top,bot){
 const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,top);g.addColorStop(1,bot);x.fillStyle=g;x.fillRect(0,0,w,h);
}
function weatherVisualDraw169(o,m,s,ms,fast,still){
 const {x,w,h}=o;
 x.clearRect(0,0,w,h);
 const clock=still?0:ms/1000,seed=(s.day||1)+12,dm=Math.min(1,Math.max(.22,w*h/630000)),pfx=fast?.46:1;
 const n=(count)=>Math.max(0,Math.floor(count*pfx*dm)),r=i=>weatherHash169(seed,i),pos=(coord,limit)=>((coord%limit)+limit)%limit;
 if(m.hazards.includes('drought')){
  weatherWash169(x,w,h,'rgba(228,143,53,0.04)','rgba(231,178,87,0.18)');
  x.fillStyle='rgba(236,189,119,.31)';
  for(let i=0;i<(still?0:n(36));i++){const px=pos(r(i)*w+clock*(14+r(i+204)*30),w),py=r(i+307)*h;x.fillRect(px,py,.8+r(i+108)*2,1);}
 }
 if(m.hazards.includes('frost')||m.fall==='snow')weatherWash169(x,w,h,'rgba(228,247,253,.09)','rgba(164,217,240,.11)');
 if(m.fall==='rain'){
  weatherWash169(x,w,h,'rgba(42,80,109,.10)','rgba(40,93,131,.03)');
  for(let band=0;band<2;band++){
   x.lineWidth=band?1.20:.8;x.strokeStyle=band?'rgba(211,239,251,.46)':'rgba(170,215,249,.30)';x.beginPath();
   for(let i=0;i<(still?n(29):n((band?58:86)*m.intensity));i++){
    const k=i+band*155,l=9+r(k+307)*19;
    const px=pos(r(k)*w-clock*(49+band*26),w),py=pos(r(k+108)*h+clock*(303+band*95+r(k+204)*152),h+33)-12;
    x.moveTo(px,py);x.lineTo(px-l*.32,py+l);
   }
   x.stroke();
  }
 }else if(m.fall==='snow'){
  x.fillStyle='rgba(244,251,255,.82)';x.beginPath();
  for(let i=0;i<(still?n(24):n(117*m.intensity));i++){
   const size=.7+r(i+215)*2.1,c=clock*(24+r(i+320)*34),px=pos(r(i)*w+Math.sin(c*.045+i)*15+clock*(11+r(i+714)*12),w);
   const py=pos(r(i+106)*h+c,h+8)-3;x.moveTo(px+size,py);x.arc(px,py,size,0,Math.PI*2);
  }
  x.fill();
 }
 if(m.hazards.includes('flood')){
  const a=weatherReduce169(s.hazards.flood??1,.15,1);
  weatherWash169(x,w,h,'rgba(25,112,143,0)','rgba(37,151,175,'+(.16+a*.17)+')');
  x.strokeStyle='rgba(142,228,239,'+(.3+a*.19)+')';x.lineWidth=2;
  for(let i=0;i<(fast?2:4);i++){
   const yy=h*(.62+i*.1)+(still?0:Math.sin(clock*1.8+i)*7);
   x.beginPath();x.moveTo(0,yy);
   for(let px=12;px<=w+12;px+=12)x.lineTo(px,yy+Math.sin(px*.023+i*2-clock*2.7)*(4+i*1.6));
   x.stroke();
  }
 }
 if(m.hazards.includes('quake')){
  const a=weatherReduce169(s.hazards.quake??1,.12,1);
  weatherWash169(x,w,h,'rgba(207,180,145,'+(.03+a*.08)+')','rgba(92,57,43,'+(.03+a*.15)+')');
  x.fillStyle='rgba(226,197,153,'+(.08+a*.34)+')';
  for(let i=0;i<(still?0:n(42));i++){
   const px=pos(r(i)*w+clock*(13+r(i+190)*42),w),py=pos(r(i+108)*h-clock*(9+r(i+305)*35),h),z=1+r(i+409)*6;
   x.fillRect(px,py,z,z*.55);
  }
 }
 if(m.hazards.includes('plague')){
  weatherWash169(x,w,h,'rgba(149,112,183,.10)','rgba(82,46,105,.17)');
  x.strokeStyle='rgba(207,173,227,.46)';x.lineWidth=1;
  for(let i=0;i<(fast?4:8);i++){
   const v=still?.6:(clock*.25+r(i+70))%1;
   x.beginPath();x.arc((.1+.8*r(i))*w,(.16+.68*r(i+100))*h,4+v*10,0,Math.PI*2);x.stroke();
  }
 }
}
function weatherVisualFrame169(ms,opts={}){
 if(typeof document!=='object'||document.hidden)return false;
 if(!weatherOverlay169){
  const anchor=document.getElementById('mapwrap');
  if(!anchor)return false;
  weatherOverlay169=weatherOverlayCreate169(anchor);if(!weatherOverlay169)return false;
 }
 const o=weatherOverlay169,fast=!!opts.fast;
 if(ms-o.lastMs<(fast?92:47))return false;
 o.lastMs=ms;
 const s=weatherVisualRead169(ms,opts),m=weatherVisualModel169(s);
 const active=!!(m.fall||m.hazards.length),title=[m.fall,...m.hazards].filter(k=>k).map(k=>weatherLabels169[k]).join(' · ');
 if(title!==o.badgeText){o.badgeText=title;o.badge.textContent=title;o.badge.style.display=title?'block':'none';}
 if(!active){if(o.mark!=='off'){o.mark='off';o.c.style.display='none';}return false;}
 if(o.mark!=='on'){o.mark='on';o.c.style.display='block';}
 if(o.needsSize||!o.resize&&Math.floor(ms/1000)!==Math.floor((ms-(fast?92:47))/1000))weatherOverlaySize169(o);
 const still=!!o.reduce?.matches;
 const key=[s.day,Math.round(m.intensity*13),title,o.w,o.h].join('|');
 if(still&&o.staticKey===key)return false;
 o.staticKey=key;weatherVisualDraw169(o,m,s,ms,fast,still);return true;
}
