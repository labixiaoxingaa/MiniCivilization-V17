'use strict';
// Isolated rain-fed annex; an additional field is a paid-in-kind, travelled-to piece of land, not a multiplier.
(function(){
 const book=()=>economy.fieldExpansion213??={plots:{},audit:{clears:0,wood:0,tools:0,seeds:0,work:0,harvest:0,keptSeed:0,grainLevy:0,collected:0,remitted:0,wildStocksCleared:0,lostCrop:0}};
 const near=(a,c)=>a.x===c.x&&a.y===c.y;
 const mark=(p)=>{p.annexActionDay213=day;p.energy=Math.max(0,p.energy-.08);};
 const can=p=>p?.alive&&p.age>=30&&p.energy>=.33&&!p.hunger&&!p.transit10&&!lineageInTransit(p)&&!campaignAssignment(p)&&p.annexActionDay213!==day&&!(p.commute?.status==='working'&&p.commute.day===day);
 function own(p,h){return h?.owner===p.id&&p.home===h.id; }
 function space(t,c,proposed,home){
  if(!t||!c||c.water||c.building||!['plain','wetland','hill'].includes(c.terrain)||roads.has(tileKey(c.x,c.y))||railways.has(tileKey(c.x,c.y))||cellTribe(c)?.id!==t.id)return false;
  if(Math.abs(c.x-home.x)+Math.abs(c.y-home.y)>5)return false;
  const k=tileKey(c.x,c.y);for(const pl of Object.values(economy.fieldExpansion213?.plots||{}))if(pl.tile===k&&pl!==proposed)return false;
  for(const h of Object.values(economy.valley?.houses||{})){const old=h.land?.cropLand;if(old&&old.x===c.x&&old.y===c.y)return false;}
  return transportLocalReachable(home,c,7);
 }
 function saturated(h){const r=h?.land?.accounts?.[0];return !!r&&r.year>=civilYear169()-1&&r.crop===18&&r.spring>=r.crop&&r.summer>=r.crop;}
 function packable(p,h,home){
  if(!home)return false;
  const sharedGrain=Math.max(0,(h.store||0)-3*(people.filter(q=>q.alive&&q.home===h.id).length||1));
  if(p.food+sharedGrain<4.000001)return false;
  const wear=h.land?.implement?.uses||0;
  return (wear>=2&&farmKit182(p,h,home,0,2))||farmKit182(p,h,home,1,2);
 }
 function candidate(p,h,t){if(!own(p,h)||!t?.knowledge.includes('farming')||!saturated(h))return;
  const home=buildings.find(b=>b.id===h.id);if(!home||(!(p.wood>=2&&p.tools>=1&&p.food>=4)&&!packable(p,h,home)))return;const opts=[];
  if(!t?.modern16?.metro17?.rows?.slice(-civilYearDays169()).some(r=>(r.hungry||0)>0))return;
  for(let y=Math.max(0,home.y-5);y<=Math.min(H-1,home.y+5);y++)for(let x=Math.max(0,home.x-5);x<=Math.min(W-1,home.x+5);x++){
   const c=cellAt(x,y);if(space(t,c,null,home))opts.push(c);}
  return opts.sort((a,b)=>dist(home,a)-dist(home,b)||tileKey(a.x,a.y)-tileKey(b.x,b.y))[0];
 }
 function move(p,target){if(near(p,target))return false;moveToward(p,target.x,target.y,2,'walk');p.last='前往已登记的自耕副田；赶路不加作物或工班';p.annexActionDay213=day;return true;}
 function proxy(h,x){return {id:'extension213:'+h.id,owner:h.owner,seed:0,crop:x.sown,work:x.spring+x.summer,spring:x.spring,stress:x.stress,land:{cropLand:{x:cells[x.tile].x,y:cells[x.tile].y},cropMix:{mixed:x.sown}}};}
 function tick(){const b=economy.fieldExpansion213;if(!b)return;const d=calendarDay(),yr=civilYear169();
  for(const [homeId,x] of Object.entries(b.plots)){if(x.lastClimate===day)continue;x.lastClimate=day;
   const h=lifeBook().houses[homeId],c=cells[x.tile],home=buildings.find(o=>o.id===+homeId),t=tribes.find(a=>a.id===x.town);
   if(!h||!home||!space(t,c,x,home)){if(x.sown>0)b.audit.lostCrop+=x.sown;x.sown=0;x.invalid=true;continue;}
   if(x.invalid||!x.ready)continue;
   if(d%10===0){const loss=(x.foodBin+x.taxBin)*.055;x.foodBin*=.945;x.taxBin*=.945;b.audit.spoilage=(b.audit.spoilage||0)+loss;flow11('spoil12',loss);}

   if(x.year!==yr){if(x.sown)b.audit.lostCrop+=x.sown;Object.assign(x,{year:yr,sown:0,spring:0,summer:0,stress:0,harvested:false});}
   if(x.sown>0&&!x.harvested&&d<farmPhenology170('mixed').harvest){
    const a=proxy(h,x),z=ecoPlot(a,c,true),loc=ecoSiteReach(c),rain=ecologyWeather(ecoBook().seed,day,loc.river*3+loc.reach).rain;
    const rainWater=rain*1.9,demand=Math.max(.22,.14*x.sown),stored=Math.min(z.moisture*.33,Math.max(0,demand-rainWater)),deficit=Math.max(0,demand-rainWater-stored);
    z.moisture=clamp(z.moisture*.83+Math.max(0,rainWater-demand)*.12-stored*.16,.01,1);z.lastActive=day;
    x.stress+=(deficit/demand+(frost?.6:0))/calendarScale169();}
  }}
 function act(p,h,method,tile){
  if(!can(p)||!own(p,h))return false;const b=book(),t=tribeOf(p),home=buildings.find(o=>o.id===h.id),c=cells[tile];let x=b.plots[h.id];
  if(!home||!space(t,c,x,home)||x?.invalid)return false;
  const d=calendarDay(),yr=civilYear169();
  if(method==='prepare'){
   if(x||p.annexKit213||d<=calendarEnd169(72)||!saturated(h)||!t.knowledge.includes('farming')||!packable(p,h,home))return false;
   if(!commuteOnSite(p,home)){move(p,home);return false;}
   const wear=(h.land?.implement?.uses||0)>=2, g=Math.max(0,4.01-p.food);
   if(h.store-g<3*(people.filter(q=>q.alive&&q.home===h.id).length||1)&&g>0)return false;
   if(!farmKit182(p,h,home,wear?0:1,2,true))return false;
   if(wear)h.land.implement.uses-=2;
   if(g>0){h.store-=g;p.food+=g;}
   p.annexKit213={home:h.id,tile,wood:2,tool:wear?0:1,wear:wear?2:0};
   b.audit.kitLoads=(b.audit.kitLoads||0)+1;b.audit.implementWear=(b.audit.implementWear||0)+(wear?2:0);mark(p);return true;
  }
  if(method==='tax'){
   const row=p.annexTax213;if(!row||row.town!==t.id)return false;
   if(move(p,t))return false;const n=row.amount;ensureStock(t).food+=n;fiscalGrain161(t,'副田实物税到库',n);b.audit.remitted+=n;delete p.annexTax213;mark(p);return true;
  }
  if(move(p,c))return false;
  if(method==='clear'){
   const kit=p.annexKit213?.tile===tile&&p.annexKit213.home===h.id?p.annexKit213:null;
   if(x?.ready||(x&&x.tile!==tile)||d<=calendarEnd169(72)||!saturated(h)||!t.knowledge.includes('farming')||p.food<3||(!kit&&p.wood<1)||(!x&&!kit&&p.tools<1))return false;
   if(!x){x=b.plots[h.id]={tile,town:t.id,steps:0,ready:false,year:yr,sown:0,spring:0,summer:0,stress:0,seedBin:0,foodBin:0,taxBin:0};if(kit){b.audit.tools+=kit.tool;}else{p.tools--;b.audit.tools++;}}
   if(kit){kit.wood--;if(!kit.wood)delete p.annexKit213;}else p.wood--;b.audit.wood++;x.steps++;if(x.steps===2){x.ready=true;x.beforeCap=c.foodCap;b.audit.wildStocksCleared+=c.food;c.foodCap=0;c.food=0;b.audit.clears++;}
  }else{
   if(!x?.ready||x.tile!==tile||x.year!==yr)return false;
   if(method==='sow'){
    if(!farmSowDay170('mixed')||x.sown>=4||x.harvested||(!x.seedBin&&p.food<5))return false;
    if(x.seedBin>=1)x.seedBin--;else p.food--;x.sown++;b.audit.seeds++;flow11('sown12',1);flow11('cropSeed:mixed',1);
   }else if(method==='spring'||method==='summer'){
    if(!x.sown||x.harvested||x[method]>=x.sown|| (method==='spring'?(d>calendarEnd169(30)):(d<=calendarEnd169(30)||d>calendarEnd169(60))))return false;
    x[method]++;b.audit.work++;
   }else if(method==='reap'){
    if(d<farmPhenology170('mixed').harvest||d>calendarEnd169(81)||!x.sown||x.harvested)return false;
    const rec=proxy(h,x);ecoPlot(rec,c,true);const gross=farmCropHarvest(rec,c).total,seed=Math.min(x.sown,Math.floor(gross*.25));
    const levy=Math.floor(gross*(t.commons?.policy==='private'?.05:t.commons?.policy==='reserve'?.30:.20));
    x.seedBin+=seed;x.taxBin+=levy;x.foodBin+=gross-seed-levy;x.harvested=true;x.lastGross=gross;
    b.audit.harvest+=gross;b.audit.keptSeed+=seed;b.audit.grainLevy+=levy;ecologyRecordHarvest(rec,c,gross);flow11('crop',gross);flow11('cropHarvest:mixed',gross);lifeBook().harvest+=gross;metric16(t,'crops',gross);x.sown=0;
   }else if(method==='pick'){
    const n=Math.min(4,x.foodBin,Math.max(0,6-p.food));if(!(n>0))return false;x.foodBin-=n;p.food+=n;b.audit.collected+=n;
   }else if(method==='carryTax'){
    if(p.annexTax213||x.taxBin<=0)return false;const n=Math.min(4,x.taxBin);x.taxBin-=n;p.annexTax213={town:t.id,home:h.id,amount:n};
   }else return false;
  }
  mark(p);p.last='以实际到场工班完成副田作业：'+method;return true;
 }
 function add(p,ch){if(!can(p)||!p.home)return;const h=lifeBook().houses[p.home],t=tribeOf(p);if(!own(p,h)||!t)return;
  let x=economy.fieldExpansion213?.plots[h.id];const d=calendarDay();let method=null,score=5,target=x?.tile;
  if(p.annexKit213?.home===h.id&&(!x||!x.ready)&&d>calendarEnd169(72)){target=p.annexKit213.tile;method='clear';score=7.2;}
  else if(p.annexTax213&&x){method='tax';score=8;}
  else if(x&&!x.invalid){if(!x.ready&&d>calendarEnd169(72)&&p.wood>=1&&p.food>=4){method='clear';score=6;}
   else if(x.ready){if(x.foodBin>0&&p.food<4){method='pick';score=9;}
    else if(!x.harvested&&x.sown&&d>=farmPhenology170('mixed').harvest&&d<=calendarEnd169(81)){method='reap';score=12;}
    else if(farmVacancy(h)===0&&farmSowDay170('mixed')&&!x.harvested&&x.sown<4&&(x.seedBin>0||p.food>=5)){method='sow';score=7;}
    else if(farmVacancy(h)===0&&x.sown&&!x.harvested){if(d<=calendarEnd169(30)&&x.spring<x.sown)method='spring';else if(d>calendarEnd169(30)&&d<=calendarEnd169(60)&&x.summer<x.sown)method='summer';score=7;}
    if(!method&&x.taxBin>0&&p.food>2){method='carryTax';score=5.7;}}
  }else if(!x&&d>calendarEnd169(72)&&day%9===p.id%9){const q=candidate(p,h,t);if(q){method=p.wood>=2&&p.tools>=1&&p.food>=4?'clear':'prepare';target=tileKey(q.x,q.y);score=5.9;}}
  if(method)ch.push({name:'副田·'+method,score,reason:'实物来自有地权的邻田，须付出行程、材料、劳作；无即食凭空补粮。',perform:()=>act(p,h,method,target)});
 }
 const old=window.fieldChoice,begin=window.beginFarms;
 window.fieldChoice=function(p,ch){const r=old.apply(this,arguments);add(p,ch);return r;};
 window.beginFarms=function(){const r=begin.apply(this,arguments);tick();return r;};
 window.fieldExtension213={book,space,saturated,packable,candidate,proxy,act,tick,add};
})();
