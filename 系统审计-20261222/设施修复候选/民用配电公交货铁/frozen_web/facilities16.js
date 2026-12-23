'use strict';

Object.assign(lines16,{
 chemical:['化工厂','petroleum16',{steel:2,wire:1}],
 cells:['电池厂','grid16',{steel:1,wire:1}],
 computer:['计算机厂','chip16',{steel:1,part:1}],
 garage:['汽车维修厂','engine14',{steel:1,part:1}],
 fuelStop:['加油站','petroleum16',{steel:1,plastic:1}],
 charge:['充电站','grid16',{wire:1,cell:1}],
 depot:['综合物流园','machinery',{wood:3,steel:1}],
 cold:['冷链仓库','grid16',{cell:1,wire:1}],
 railhub:['大型货运站','rail',{steel:2,wood:2}],
 harbor:['集装箱码头','sailing',{steel:2,wood:2}],
 coach:['城际客运站','engine14',{steel:2,wood:1}],
 airport:['民航机场','satellite',{steel:4,part:2,wire:2}],
 exchange:['网络交换中心','fiber16',{wire:2,chip:1}],
 office:['软件与数字服务大厦','network14',{terminal:1,wire:1}],
 constellation:['卫星制造厂','satellite',{steel:2,chip:1,part:1}],
 lab:['应用研究院','university',{steel:1,terminal:1}],
 treatment:['工业净水厂','recycle16',{wire:1,steel:1}],
 electricRail:['电气化铁路站','grid16',{steel:2,wire:2}],
 speedRail:['高速铁路站','automation',{steel:3,chip:1,wire:2}],
 cable:['海缆登陆站','fiber16',{wire:3,chip:1}],
 repairWorks:['设备维修中心','materials16',{steel:1,wood:1}],
 industrialPark:['工业园仓配中心','materials16',{steel:1,wood:2}]
});
lines16.distribution=['小型配电站','power',{steel:1,wire:2,wood:1}];
lines16.refinery[0]='炼油厂';lines16.auto[0]='汽车制造厂';
Object.assign(goods16,{payload:'卫星载荷',resin:'化工原液',fastChip:'计算芯片',aiChip:'专用计算芯片',board:'基础电路板'});
Object.assign(values16,{payload:14,resin:.5,fastChip:5,aiChip:9,board:1.8});
for(const row of recipes16){
 if(row[2].cell)row[0]='cells';
 if(row[2].terminal||row[2].server)row[0]='computer';
 if(row[2].fuel)row[2]={fuel:6,resin:3};
}
recipes16.push(
 ['chemical',{resin:1,carbon:1},{plastic:4},.5,.3,.7,10],
 ['electronics',{wire:1,silicon:1},{board:3},.4,0,.1,8],
 ['wafer',{chip:2,board:1},{fastChip:2},1,.5,.2,6],
 ['wafer',{fastChip:2,rare:1},{aiChip:1},1.5,.5,.2,3],
 ['constellation',{steel:2,fastChip:1,cell:1},{payload:1},2,1,.1,2]
);
const campusGroups16={
 energy:'distribution turbine wind battery converter solar reactor charge',
 works:'furnace mill refinery machine auto chemical cells repairWorks industrialPark',
 digital:'wafer electronics control center robot computer office lab constellation',
 signal:'radio ground exchange cable',
 transit:'garage fuelStop depot cold railhub harbor coach airport electricRail speedRail',
 water:'recovery treatment'
};
const campusColors16={energy:'#e6ac48',works:'#d77b4d',digital:'#53b7c1',signal:'#ac99de',transit:'#628bcc',water:'#69ad72'};
const groupOf16=Object.fromEntries(Object.entries(campusGroups16).flatMap(([name,keys])=>keys.split(' ').map(k=>[k,name])));
function registerFacilities16(types){
 for(const [key,[name,unlock]] of Object.entries(lines16)){
  const small=['distribution','radio','charge','fuelStop','wind','converter','battery','cable'].includes(key);
  const large=['airport','harbor','industrialPark','solar','reactor','wafer','railhub','depot'].includes(key);
  const w=small?1:large?3:2,h=small?1:2;
  types['plant16_'+key]={name,unlock,w,h,cost:6+w*h*3,plantKey:key};
  if(['machine','turbine','repairWorks','mill','furnace','electronics','computer','control','center'].includes(key))
   types['plant16_compact_'+key]={name:'紧凑型'+name,unlock,w:1,h:1,cost:18,plantKey:key};
 }
}
function plantState16(b){
 const t=provinceAdministrationTown25(b.facility16.town);
 const s=t?.modern16?.sites?.[b.facility16.key];return s?.id===b.id?s:null;
}
function sitePlot16(t,key,origin,a,compact=false){
 const type=(compact?'plant16_compact_':'plant16_')+key,def=buildingTypes[type];
 const waterfront=['cable','harbor'].includes(key);
 const specialRail=['railhub','electricRail','speedRail'].includes(key);
 const deposits=new Set(Object.values(a.deposits).filter(d=>d.left>0).map(d=>d.key));
 const candidates=[];
 const x0=Math.round(origin.x),y0=Math.round(origin.y);
 for(let y=Math.max(0,y0-16);y<=Math.min(H-def.h,y0+16);y++){
  for(let x=Math.max(0,x0-16);x<=Math.min(W-def.w,x0+16);x++){
   const k=tileKey(x,y),cell=cells[k];
   if(!cell||cell.water||cell.building||territory[k]!==t.id||roads.has(k))continue;
   const plot={x,y,type};
   if(!urbanSiteLegal(t,plot))continue;
   const footprint=urbanLandFootprint(type,plot);
   if(footprint.some(c=>deposits.has(tileKey(c.x,c.y))||railways.has(tileKey(c.x,c.y))))continue;
   let water=false,road=false,rail=false;
   for(let j=y-1;j<=y+def.h;j++)for(let i=x-1;i<=x+def.w;i++){
    const c=cellAt(i,j);if(!c)continue;
    water||=c.water;road||=roads.has(tileKey(i,j));rail||=railways.has(tileKey(i,j));
   }
   if(waterfront&&!water||specialRail&&!rail)continue;
   const cost=dist(origin,plot)+Number(!road)*5+totalOf(footprint,c=>c.foodCap||0)*.06;
   candidates.push({...plot,cost});
  }
 }
 const chosen=candidates.sort((a,b)=>a.cost-b.cost).find(c=>Number.isFinite(urbanRoadWalk(origin,c)));
 if(!chosen&&!compact&&buildingTypes['plant16_compact_'+key])return sitePlot16(t,key,origin,a,true);
 return chosen;
}
function plantBook16(a){
 return a.estates??={pending:{},relocate:{},retry:{},reasons:{},retired:[]};
}
function initEstates16(t,a){
 const book=plantBook16(a);
 if(Object.keys(a.sites).length) economy.modernVisible16=true;
 for(const [key,s] of Object.entries(a.sites)){
  const b=buildings.find(x=>x.id===s.id);
  if(b?.facility16?.key===key&&b.facility16.town===t.id)continue;
  if(b&&!b.facility16)book.relocate[key]=s;
  delete a.sites[key];
 }
 for(const b of buildings){
  const f=b.facility16;
  if(!f||f.town!==t.id)continue;
  const owned=internetOwn148(t,b);
  if(!owned){
   f.outsideSince??=day;
   if(day-f.outsideSince>=30){
    if(book.pending[f.key]===b.id)delete book.pending[f.key];
    f.displaced=true;
   }
   if(a.sites[f.key]?.id===b.id){f.suspended=a.sites[f.key];delete a.sites[f.key];}
   continue;
  }
  delete f.outsideSince;
  if(f.displaced){
   if(a.sites[f.key]||book.pending[f.key])continue;
   if(f.done<f.need)book.pending[f.key]=b.id;
   delete f.displaced;
  }
  if(f.suspended&&!a.sites[f.key]&&!book.pending[f.key]){a.sites[f.key]=f.suspended;delete f.suspended;}
 }
}
function plantConstruction16(t,a,primary,tasks,missing){
 const book=plantBook16(a);
 for(const [key,id] of Object.entries(book.pending)){
  const b=buildings.find(v=>v.id===id&&v.facility16);
  if(!b){delete book.pending[key];continue;}
  if(internetOwn148(t,b))tasks.push({kind:'build',key,site:id,x:b.x,y:b.y,label:'施工 · '+lines16[key][0],score:14});
 }
 if(Object.keys(book.pending).length>=2||day<(book.review||0))return;
 book.review=day+2;
 const list=Object.keys(lines16).sort((x,y)=>Number(!!book.relocate[y])-Number(!!book.relocate[x]));
 for(const key of list){
  const [name,tech,parts]=lines16[key],old=book.relocate[key];
  if(a.sites[key]||book.pending[key]||book.retry[key]>day||buildings.some(b=>b.facility16?.key===key&&b.facility16.town===t.id&&!b.facility16.displaced))continue;
  if(!old&&!t.knowledge.includes(tech))continue;
  if(key==='distribution'&&buildings.some(b=>b.type==='substation'&&v9SiteTown(b)===t.id))continue;
  if(!old&&key==='reactor'&&t.civilAtomic159?.earned==null)continue;
  if(!old&&!enough16(t,parts)){
   for(const [k,n] of Object.entries(parts))if(amount16(t,k)<n)missing.add(k);
   book.reasons[key]='待料 · '+materialList16(parts,t);
   continue;
  }
  const plot=sitePlot16(t,key,primary,a);
  if(!plot){
   book.retry[key]=day+30;book.reasons[key]='缺可达用地'+(['harbor','cable'].includes(key)?' · 需临水':key.toLowerCase().includes('rail')?' · 需临轨':'');
   continue;
  }
  const b=makeBuilding(plot.type,plot.x,plot.y);if(!b)continue;
  b.stage=5;
  const need=old?1:plot.type.startsWith("plant16_compact_")?6:Math.max(2,Math.ceil(b.w*b.h*.8));
  b.facility16={town:t.id,key,start:day,need,done:0,crew:{},pay:0,parts:old?{}:{...parts}};
  if(!old)goodsMove16(t,parts,-1);
  book.pending[key]=b.id;delete book.reasons[key];
  tasks.push({kind:'build',key,site:b.id,x:b.x,y:b.y,label:(old?'迁建':'建设')+name,score:14});
  note16(t,old?'独立迁建':'工程开工',name+' · '+b.x+','+b.y+' · '+need+' 班');
  break;
 }
}
function materialList16(parts,t){
 return Object.entries(parts).map(([k,n])=>goods16[k]+' '+fmt15(amount16(t,k))+'/'+n).join('　');
}
function constructionShift16(t,a,job,p){
 const b=buildings.find(v=>v.id===job.site),f=b?.facility16;
 const book=plantBook16(a);
 if(!f||book.pending[f.key]!==b.id||!internetOwn148(t,b)||f.done>=f.need||f.town!==t.id||f.key!==job.key||f.last===day)return false;
 f.last=day;f.done++;f.crew[p.id]=(f.crew[p.id]||0)+1;
 if(f.done<f.need)return true;
 const old=book.relocate[f.key];
 const site={uses:60,repairs:0,built:day,last:-1,...old,id:b.id,x:b.x,y:b.y};
 a.sites[f.key]=site;f.open=day;cityRevision++;delete book.pending[f.key];delete book.relocate[f.key];
 note16(t,'独立设施投用',buildingTypes[b.type].name+' #'+b.id+' · '+p.name);
 return true;
}
function loseFacility16(b){
 const f=b.facility16;if(!f)return;
 const t=provinceAdministrationTown25(f.town);if(!t)return;
 const a=state16(t),book=plantBook16(a);
 if(a.sites[f.key]?.id===b.id)delete a.sites[f.key];
 if(book.pending[f.key]===b.id){delete book.pending[f.key];delete book.relocate[f.key];}
 book.retired.unshift({day,id:b.id,key:f.key,done:f.done});book.retired.length=Math.min(30,book.retired.length);
 goodsMove16(t,{scrap:1},1);note16(t,'设施损毁',buildingTypes[b.type].name+' #'+b.id);
}
function stampFacility16(t,a,job,p,wage,grain){
 const b=buildings.find(v=>v.id===job.site);
 if(!b?.facility16)return;
 const f=b.facility16;
 f.grainPay=(f.grainPay||0)+grain;
 if(job.kind==='build'){f.pay+=wage;return;}
 const s=plantState16(b);if(!s)return;
 s.operator=p.id;s.lastShift=day;s.shifts=(s.shifts||0)+1;s.pay=(s.pay||0)+wage;
 s.activity=job.label;
}
