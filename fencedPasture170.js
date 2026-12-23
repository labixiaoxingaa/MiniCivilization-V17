'use strict';
// Ordinary simulated smallholding. A pen is a persistent parcel linked to an
// occupied household; it never creates animals, fodder, wealth, or buildings.
const FARM_PEN_WOOD170=1.5;
function farmPenValid170(h,home){
 const q=h.land?.enclosure170,c=q&&cellAt(q.x,q.y);
 return !!c&&q.home===h.id&&!c.water&&!c.building&&!roads.has(tileKey(c.x,c.y))&&
   Math.abs(home.x-c.x)+Math.abs(home.y-c.y)<=3&&
   waterways().every(x=>Math.sign(x-home.x)===Math.sign(x-c.x))&&transportLocalReachable(home,c,6);
}
function farmPenSite170(home){
 const held=new Set(Object.values(economy.valley?.houses||{}).map(h=>h.land?.enclosure170)
  .filter(Boolean).map(r=>tileKey(r.x,r.y)));
 const rows=[];
 for(let x=home.x-3;x<=home.x+3;x++)for(let y=home.y-3;y<=home.y+3;y++){
  const c=cellAt(x,y),k=tileKey(x,y);
  const d=Math.abs(x-home.x)+Math.abs(y-home.y);
  if(!c||d>3||!['plain','hill','wetland','forest'].includes(c.terrain)||c.water||c.building||
    roads.has(k)||held.has(k)||waterways().some(z=>Math.sign(z-home.x)!==Math.sign(z-x))||
    !transportLocalReachable(home,c,6))continue;
  rows.push({c,d});
 }
 return rows.sort((a,b)=>a.d-b.d||a.c.food-b.c.food||a.c.y-b.c.y||a.c.x-b.c.x)[0]?.c||null;
}
function farmPenWildNearby170(p,home){
 return Object.values(roots11().patches).some(q=>q?.site&&q.stock>=1.15&&dist(home,q.site)<=5&&
   transportLocalReachable(p,q.site,12));
}
function farmPenBuild170(p,h,home,cell){
 if(farmPenValid170(h,home)||p.home!==h.id||!p.alive||p.hunger||p.age<30||p.food<3.4||p.energy<.30||
    p.wood<FARM_PEN_WOOD170||!commuteOnSite(p,cell)||farmPenSite170(home)!==cell||!farmLivelihoodReady19(p)||!farmPastureForage(home))return false;
 p.wood-=FARM_PEN_WOOD170;p.energy=Math.max(0,p.energy-.14);
 farmTerms(h).enclosure170={home:h.id,x:cell.x,y:cell.y,day,builder:p.id,wood:FARM_PEN_WOOD170};
 if(economy.valley?.houses)farmPenIndexFor170(economy.valley.houses).add(tileKey(cell.x,cell.y));
 flow11('farmPastureWood',FARM_PEN_WOOD170);flow11('farmEnclosureBuild170',1);
 farmNote(h,'围栏',p.name+' 到实际空地用 1.5 份木料围起畜栏；没有自动新增牲畜。',p.id);
 return true;
}
function farmPenChoices170(p,h,home,choices){
 if(farmPenValid170(h,home))return true;
 if(!farmLivelihoodReady19(p)||!farmPastureForage(home)||p.wood<FARM_PEN_WOOD170||p.food<4.2||
    calendarDay()>calendarEnd169(75)||h.crop<2||!h.work||!farmPenWildNearby170(p,home))return false;
 const cell=farmPenSite170(home);
 if(!cell||!transportLocalReachable(p,cell,8))return false;
 choices.push({name:'建造院边畜栏',score:8.9,reason:'有附近野群及可达饲草；先搬运实木并实际到达围栏地块',perform:()=>{
  if(!commuteOnSite(p,cell)){moveToward(p,cell.x,cell.y,2,'walk');if(!commuteOnSite(p,cell))return;}
  farmPenBuild170(p,h,home,cell);
 }});
 return false;
}
function fencedPastureSummary170(t=null){
 const rows=[];
 for(const h of Object.values(economy.valley?.houses||{})){
  const r=h.land?.enclosure170;if(!r)continue;
  const b=buildings.find(b=>b.id===h.id&&b.type==='house');
  const owner=registry.get(h.owner),town=owner?.tribeId??(b&&cellTribe(cellAt(b.x,b.y))?.id);
  if(t&&town!==t.id)continue;
  const a=h.land?.pasture;
  rows.push({...r,town,valid:!!b&&farmPenValid170(h,b),herd:a?.stock||0,carrier:a?.carrier??null,
    species:a?.species170??null,feeds:a?.feeds||0,food:a?.produced||0});
 }
 return {count:rows.length,occupied:rows.filter(r=>r.herd>0).length,rows};
}

function drawFarmEnclosures170(ctx,unit=20){
 const rows=Object.values(economy.valley?.houses||{});
 ctx.save();
 for(const h of rows){
  const p=h.land?.enclosure170,c=p&&cellAt(p.x,p.y);
  if(!c||c.water||c.building||roads.has(tileKey(p.x,p.y)))continue;
  const x=p.x*unit+2,y=p.y*unit+2,n=unit-4;
  ctx.fillStyle='#7c5e36';ctx.strokeStyle='#e0ad67';ctx.lineWidth=2;
  ctx.fillRect(x,y,n,n);ctx.strokeRect(x,y,n,n);
  const stock=h.land?.pasture?.stock||0;
  if(stock>0){ctx.fillStyle='#fff0d5';ctx.fillRect(x+4,y+4,3,3);if(stock>.5)ctx.fillRect(x+9,y+8,3,3);}
 }
 ctx.restore();
}
function farmPenWorkSite170(h,home){
 return farmPenValid170(h,home)?cellAt(h.land.enclosure170.x,h.land.enclosure170.y):null;
}
function farmPenSpecies170(target){
 // Existing wild patches pool biomass, not species. This classifies actual
 // captures by habitat; it creates no additional stock or biological system.
 return ['wetland','plain'].includes(target?.terrain)?'fowl':'goat';
}
function drawFarmEnclosures3D170(part,level,clockMs=0,visible=()=>true){
 for(const h of Object.values(economy.valley?.houses||{})){
  const p=h.land?.enclosure170,c=p&&cellAt(p.x,p.y);
  if(!c||c.water||c.building||roads.has(tileKey(p.x,p.y))||!visible(p.x,p.y))continue;
  const x=p.x,z=p.y,r=.39,wood=0xa97847,dark=0x70482c;
  const base=level(x,z);
  part('box',x,base+.012,z,.75,.023,.75,0x806342);
  for(const i of [-1,1])for(const j of [-1,1]){
   const xx=x+i*r,zz=z+j*r;
   part('box',xx,level(xx,zz)+.14,zz,.067,.30,.067,dark);
  }
  // Leave a gate opening on the north edge. The household works at the pen
  // tile, so this inset fence never closes a road or changes graph topology.
  for(const height of [.09,.20]){
   for(const s of [-1,1]){
    part('box',x+s*r,level(x+s*r,z)+height,z,.055,.04,.79,wood);
    part('box',x+s*.27,level(x+s*.27,z-r)+height,z-r,.25,.04,.053,wood);
   }
   part('box',x,level(x,z+r)+height,z+r,.79,.04,.055,wood);
  }
  const a=h.land?.pasture;
  if(!a||a.carrier||!Number.isFinite(a.stock)||a.stock<=0)continue;
  // One model per .5 stock; a positive remainder below .5 still has one
  // representative, never a zero/dead household and never above four.
  const models=Math.min(4,Math.max(1,Math.floor(a.stock*2+1e-6)));
  for(let n=0;n<models;n++){
   const theta=clockMs*.0016+n*1.7+(h.id%17), ax=x+(n%2?.15:-.15)+Math.sin(theta)*.019,
    az=z+(n>=2?.16:-.12)+Math.cos(theta*.73)*.022, y=level(ax,az), nod=Math.sin(theta*2)*.008;
   if(a.species170==='fowl'){
    part('round',ax,y+.069,az,.108,.119,.15,0xc57336);
    part('round',ax,y+.132+nod,az+.043,.066,.072,.068,0xc57336);
    part('box',ax,y+.129+nod,az+.084,.026,.020,.028,0xe8a947);
    part('box',ax,y+.176+nod,az+.042,.019,.028,.034,0x9c3135);
    for(const s of [-1,1])part('box',ax+s*.022,y+.025,az,.012,.046,.015,0xd29b55);
   }else{
    const coat=a.species170==='goat'?0xe3dbbd:0xb99474;
    part('round',ax,y+.129,az,.121,.129,.201,coat);
    part('round',ax,y+.164+nod,az+.114,.092,.098,.082,coat);
    for(const s of [-1,1]){
     for(const j of [-1,1])part('box',ax+s*.039,y+.053,az+j*.058,.024,.105,.024,0x685448);
     if(a.species170==='goat')part('pine',ax+s*.024,y+.229+nod,az+.101,.023,.059,.024,0x785b44,.3,0,0);
    }
   }
  }
 }
}
const farmPenIndex170=new WeakMap();
function farmPenIndexFor170(houses){
 let x=farmPenIndex170.get(houses);
 if(!x){x=new Set(Object.values(houses).flatMap(h=>{const q=h.land?.enclosure170;return q?[tileKey(q.x,q.y)]:[];}));farmPenIndex170.set(houses,x);}
 return x;
}
function farmPenOccupies170(x,y){
 const houses=economy.valley?.houses;
 return !!houses&&farmPenIndexFor170(houses).has(tileKey(x,y));
}
