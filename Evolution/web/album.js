'use strict';
let eraAlbum=[];
function prepareAlbum17(){
 eraAlbum=(economy.epochs||[]).filter(r=>cityAges[r.stage]).map(r=>({...r}));
 eraAlbum.push({day,stage:citySummary(),point:cityCenter(),pop:people.length,
  count:buildings.length,roads:roads.size,current:true});
}
function paintEpoch17(i){
 const frame=eraAlbum[i],prev=eraAlbum[i-1];
 $('epochStats17').innerHTML=[['pop','人口','人'],['count','建筑','座'],['roads','道路','格']].map(([key,label,unit])=>{
  const n=frame[key],peak=Math.max(1,...eraAlbum.map(r=>r[key]||0));
  const delta=prev?n-prev[key]:0;
  return `<div><span>${label}</span><b>${n} ${unit}</b><small>${prev?(delta>0?'+':'')+delta:'起点'}</small>
   <meter min="0" max="${peak}" value="${n}" aria-label="${label}"></meter></div>`;
 }).join('');
 const point=frame.point,box=$('ageDates');
 box.replaceChildren();
 if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return;
 const locate=document.createElement('button');
 locate.textContent='定位街区 · '+Math.floor(point.x)+', '+Math.floor(point.y)+' ↗';
 locate.onclick=()=>{closeAges();lookAtSite(point.x,point.y,frame.stage>=5?34:18);};
 box.append(locate);
}
