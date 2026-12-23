'use strict';

// Last allocation is used by the following day's production turns.
function districtFeed16(t,stations){
 const a=state16(t),ix=districtIndex16();
 a.feeders=[];
 for(const [key,s] of Object.entries(a.sites)){
  const b=ix.buildings.get(s.id);if(!b)continue;
  const station=stations.filter(v=>v10UtilitySite(v).day===day&&v10UtilitySite(v).staff!=null)
   .map(v=>({v,length:v10ConnectedUtility(v,b,22)})).filter(x=>Number.isFinite(x.length))
   .sort((x,y)=>x.length-y.length)[0];
  s.powerDay=station&&a.power>0?day:-1;
  if(station)a.feeders.push({from:station.v.id,to:s.id,key,live:s.powerDay===day});
 }
}
function plantPowered16(a,key){
 const s=a.sites[key];
 return !!s&&s.powerDay>=day-1&&a.allocated>=day-1&&a.power>0;
}
function localPower16(b,t){
 if(!t||!t.knowledge.includes('power'))return false;
 const a=t.modern16;
 if(b.facility16)return !!a&&plantState16(b)?.powerDay>=day-1;
 if(!['academy','market','school'].includes(b.type))return false;
 return b.servicePower16>=day-1;
}
function powerCivic16(t,rows,energy){
 const ix=districtIndex16(),town=ix.towns.get(t.id)||[];
 let spent=0;
 for(const b of town){
  if(!['market','school','academy'].includes(b.type)||spent+.15>energy)continue;
  const source=rows.find(o=>o.budget>=.15&&Number.isFinite(v10ConnectedUtility(o.station,b,20)));
  if(!source)continue;
  source.budget-=.15;source.s.used+=.15;spent+=.15;b.servicePower16=day;
 }
 return spent;
}
function districtLegend16(){
 const card=$('legend16');if(!card)return;
 card.hidden=layer16==='none';
 if(card.hidden)return;
 const meanings={
  industry:'绿灯 作业中　黄灯 待命　红灯 停机',
  power:'金色 实供　灰色 未供电',net:'青色 传输中　灰色 线路闲置',
  cargo:'橙线 在途订单　数字为货量',air:'红色覆盖越深，空气压力越高',
  tech:'当地发展阶段与掌握技术项数',ore:'资源名称与可采余量',
  economy:'近 30 日人均日产出指数',cloud:'可分配计算任务量',satellite:'在轨用途与轨道示意'
 };
 card.querySelector('b').textContent=layerNames16[layer16];
 card.querySelector('span').textContent=meanings[layer16]||'';
}
function drawFeeders16(ctx){
 if(layer16!=='power')return;
 const ix=districtIndex16();
 ctx.save();
 for(const t of tribes)for(const link of t.modern16?.feeders||[]){
  const b=ix.buildings.get(link.from),d=ix.buildings.get(link.to);if(!b||!d)continue;
  ctx.beginPath();ctx.strokeStyle=link.live?'#ffcf68':'#657478';ctx.lineWidth=1.5;
  ctx.moveTo(b.x*20+10,b.y*20+10);ctx.lineTo(d.x*20+10,d.y*20+10);ctx.stroke();
 }
 ctx.restore();
}
function modernLabels16(label){
 if(layer16==='none')return;
 const ix=districtIndex16();
 for(const t of tribes){
  const a=t.modern16;if(!a?.population)continue;
  if(layer16==='ore')for(const [key,d] of Object.entries(a.deposits)){
   const c=cells[d.key];if(c)label('ore16'+d.key,c.x,.72,c.y,goods16[key]+' '+d.left,'#ffd584');
  }
  if(layer16==='industry')for(const b of ix.towns.get(t.id)||[]){
   if(b.facility16)label('b'+b.id,b.x+b.w*.5,2.2,b.y,buildingTypes[b.type].name+' · '+plantStatus16(t,b),'#ffda9a');
  }
  const details={power:'实供 '+fmt15(t.grid?.delivered),net:a.network.online?'带宽 '+a.network.traffic+'/'+a.network.capacity:'离线',
   tech:eraLabel16(t),air:'空气压力 '+fmt15(a.air),cloud:'算力 '+a.compute,economy:'人均产出 '+fmt15(a.output),
   cargo:'货运量 '+fmt15(economy.industry15?.regions?.[t.id]?.freight||0),satellite:'在轨 '+a.orbits.length};
  if(details[layer16])label('zone16'+t.id,t.x,3.1,t.y,t.name+' · '+details[layer16],'#9df5d7');
 }
}
function drawGridModels16(part){
 if(layer16!=='power')return;
 const ix=districtIndex16();
 for(const t of tribes)for(const link of t.modern16?.feeders||[]){
  const b=ix.buildings.get(link.from),d=ix.buildings.get(link.to);if(!b||!d)continue;
  const dx=d.x-b.x,dz=d.y-b.y,length=Math.hypot(dx,dz);
  part('box',b.x+dx*.5,2.65,b.y+dz*.5,length,.045,.045,link.live?0xffcc58:0x70868c,0,-Math.atan2(dz,dx),0,false);
  for(let i=0;i<length;i+=5)part('post',b.x+dx*i/length,1.33,b.y+dz*i/length,.08,2.65,.08,0x62747e);
 }
}
