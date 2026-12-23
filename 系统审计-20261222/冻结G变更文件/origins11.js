'use strict';
// All durable state travels in the world snapshot. Logging never grants rewards.
function roots11(){
 return economy.origins11??={patches:{},rain:.5,moist:.56,news:[],series:[],totals:{},today:{},contacts:{},first:{}};
}
function trace11(t,kind,cause,result,once){
 const s=roots11(),key=(t?.id||0)+':'+once;
 if(once&&s.first[key])return;
 if(once)s.first[key]=day;
 s.news.unshift({day,town:t?.id||0,name:t?.name||'荒野',kind,cause,result});
 if(s.news.length>160)s.news.length=160;
 if(once)civilizationEvent(kind,(t?.name||'荒野')+' · '+cause+' → '+result);
}
function flow11(k,n){
 const s=roots11();
 for(const list of [s.today,s.totals])list[k]=(list[k]||0)+n;
}
function climate11(){
 const s=roots11();s.today={};s.contacts={};
 s.rain=ecologyWeather(ecoBook().seed,day,0).rain;
 const dry=economy.map==='dry',winter=calendarDay()>calendarEnd169(90);
 s.moist=clamp(s.moist*.88+.12*s.rain-(dry?.013:0),.03,1);
 const old=drought;
 drought=s.moist<(old?.37:.26)?1:0;
 frost=winter&&s.rain>.55?1:0;
 if(!!old!==!!drought)trace11(null,'水文','土壤湿度 '+Math.round(100*s.moist)+'%',drought?'进入干旱':'旱情缓解');
 // Habitat is a finite breeding population shared by everyone entering a 4x4 patch.
 const land=s.patches;
 for(const a of Object.values(land)){a.cap=0;a.forage=0;a.site=null;}
 for(const c of cells){
  if(c.water||c.building||roads.has(tileKey(c.x,c.y))||!c.foodCap)continue;
  const id=(c.x>>2)+':'+(c.y>>2),a=land[id]??={cap:0,forage:0,site:null,stock:null};
  const canopy=c.woodCap?(.45+.55*c.wood/c.woodCap):1;
  const w=c.terrain==='forest'?.38:c.terrain==='wetland'?.28:.09;
  a.cap+=w*canopy;a.forage+=w*canopy*c.food/c.foodCap;
  if(!a.site||c.food>cellAt(a.site.x,a.site.y).food)a.site={x:c.x,y:c.y};
 }
 for(const a of Object.values(land)){
  if(a.stock===null)a.stock=a.cap*.74;
  const support=Math.min(a.cap,a.forage*1.65)*(.6+s.moist*.8);
  a.stock=clamp(a.stock+.046*a.stock*(1-a.stock/Math.max(.18,support))*(winter?.45:1),0,a.cap);
 }
}

function riverFoodBook176(){return economy.riverFood176??={waters:{},landings:0,portions:0};}
function fishHabitat176(w){
 const book=riverFoodBook176(),gx=(w.x/6)|0,gy=(w.y/6)|0,key=gx+':'+gy;
 let s=book.waters[key];
 if(!s){
  let area=0;for(let y=gy*6;y<gy*6+6;y++)for(let x=gx*6;x<gx*6+6;x++)if(cellAt(x,y)?.water)area++;
  if(!area)return null;
  const cap=1.25*area;s=book.waters[key]={cap,stock:cap*.56,last:day};
 }
 if(day>s.last){
  const season=calendarSeason169(),r=(drought?.0035:.013)*(season===3?.50:1);
  s.stock=Math.min(s.cap,s.cap-(s.cap-s.stock)*Math.exp(-Math.min(8,(day-s.last)*r)));s.last=day;
 }
 return s;
}
function riverCatch176(p,shore,w){
 if(!p.alive||p.x!==shore.x||p.y!==shore.y||shore.water||shore.building||!w.water||
  Math.abs(shore.x-w.x)+Math.abs(shore.y-w.y)!==1||p.riverWork176===day)return 0;
 const s=fishHabitat176(w);if(!s)return 0;
 const n=Math.min(s.stock*.70,.85+Math.min(.65,(p.practice11?.fish||0)*.025)+(p.tools>=1?.25:0));
 if(n<.35)return 0;
 p.riverWork176=day;s.stock-=n;p.food+=n;p.energy=Math.max(0,p.energy-.055);
 const b=riverFoodBook176();b.landings++;b.portions+=n;
 practice11(p,'fish',1);flow11('fish176',n);metric16(tribeOf(p),'gathered',n);
 p.last='已在岸边捕获 '+n.toFixed(2)+' 份水产';p.scene={kind:'food'};
 return n;
}
function riverChoice176(p,choices,oneAction=false){
 if(!p.alive||p.age<18||p.energy<.22||p.food>=3*foodNeed(p)||p.riverWork176===day||p.transit10||lineageInTransit(p))return;
 const urgent=p.food<foodNeed(p),reach=oneAction?3:urgent?5:3,options=[];
 for(let dy=-reach;dy<=reach;dy++)for(let dx=-reach;dx<=reach;dx++){
  const steps=Math.abs(dx)+Math.abs(dy);if(steps>reach)continue;
  const c=cellAt(p.x+dx,p.y+dy);if(!c||c.water||c.building||groundHeight(c.x,c.y)>.45)continue;
  const t=cellTribe(c),mine=tribeOf(p);if(t&&mine&&t.id!==mine.id&&!allowedTrade14(mine.id,t.id))continue;
  for(const [x,y] of [[c.x-1,c.y],[c.x+1,c.y],[c.x,c.y-1],[c.x,c.y+1]]){
   const w=cellAt(x,y);if(!w?.water)continue;
   const s=fishHabitat176(w);if(!s||s.stock<.55)continue;
   options.push({c,w,steps,score:Math.min(s.stock,4)/(2+steps)});
  }
 }
 options.sort((a,b)=>b.score-a.score||a.steps-b.steps||a.c.y-b.c.y||a.c.x-b.c.x);
 const hit=options.slice(0,8).find(o=>o.steps===0||transportLocalReachable(p,o.c,oneAction?3:reach+2));if(!hit)return;
 choices.push({name:'捕鱼',fixedScore:true,score:urgent?(hit.steps===0?24:20.2):(hit.steps===0?11:8.5),reason:'水域有鱼，岸边可到达',
  perform:()=>{if(p.x!==hit.c.x||p.y!==hit.c.y)moveToward(p,hit.c.x,hit.c.y,3,'walk');
   if(p.x!==hit.c.x||p.y!==hit.c.y){p.last='前往可通行的岸边捕鱼';return;}
   if(!riverCatch176(p,hit.c,hit.w))p.last='鱼群余量不足，今日不捕';}});
}
function urgentFoodAlternative183(p,t){
 // Try a new source after an unsuccessful search or a missed meal. Keep existing
 // emergency, energy, mobility, harvest and trader constraints; never create food.
 if(p.transit10||lineageInTransit(p)||campaignAssignment(p)||
    !(p.hunger>0||p.todayActions?.at(-1)?.action==='觅食')||
    (cellAt(p.x,p.y)?.food||0)+1e-8>=forageMinimum176(p,'food'))return null;
 if(walkFoodPurchase183(p,t))return '前往食品铺';
 const options=[];riverChoice176(p,options,true);if(!options.length)return null;
 const before=p.food,wasX=p.x,wasY=p.y;options[0].perform();
 if(p.food>before){const b=riverFoodBook176();b.urgentLandings183=(b.urgentLandings183||0)+1;
  b.urgentPortions183=(b.urgentPortions183||0)+p.food-before;return '捕鱼';}
 return p.x!==wasX||p.y!==wasY?'前往可捕捞河岸':null;
}
function forageMinimum176(p,resource){
 return resource==='food'&&p.food+1e-8<foodNeed(p)?Math.min(.35,Math.max(.10,foodNeed(p)-p.food)):1;
}

function hunt11(p,choices){
 if(p.age<18||p.food>5.2||p.energy<.18)return;
 const land=roots11().patches;
 let pick,score=0;
 for(let x=(p.x>>2)-1;x<=(p.x>>2)+1;x++)for(let y=(p.y>>2)-1;y<=(p.y>>2)+1;y++){
  const a=land[x+':'+y];if(!a?.site||a.stock<1.4)continue;
  const d=dist(p,a.site),v=(a.stock+.5)/(1+d);
  if(v>score&&d<=5&&transportLocalReachable(p,a.site,7)){score=v;pick=a;}
 }
 if(!pick)return;
 const site=pick.site;
 choices.push({name:'狩猎',fixedScore:true,score:(p.food<foodNeed(p)&&dist(p,site)<=1?22:p.food<2?12:6.7)+Math.min(3,score)+(p.tools>=1?.7:0),reason:'附近有猎物，口粮不足',perform:()=>{
  if(dist(p,site)>1)moveToward(p,site.x,site.y);
  if(dist(p,site)>1){p.last='追踪猎物至 '+site.x+','+site.y;return;}
  const trained=p.practice11?.hunt||0,armed=p.tools>=1;
  if(pick.stock<1.4){p.last='猎群余量不足，今日未收获';return;}
  pick.stock-=1;
  const n=2.4+Math.min(1.6,trained*.12)+(armed?1:0);
  p.food+=n;p.energy=Math.max(0,p.energy-.12);if(armed)p.tools-=.125;
  practice11(p,'hunt',1);flow11('game',n);metric16(tribeOf(p),'gathered',n);registerBorderUse(p,cellAt(site.x,site.y),n);
  p.last='捕获猎物，获得 '+n.toFixed(1)+' 份口粮';p.scene={kind:'food'};
  trace11(tribeOf(p),'狩猎',p.name+' 在 '+site.x+','+site.y+' 捕猎',p.last+'，猎群余量 '+pick.stock.toFixed(1),'hunt');
 }});
}
function kinCare11(p,near,choices){
 if(p.transit10||campaignAssignment(p)||lineageInTransit(p))return;
 gatherCouncil11(p,near,choices);earlyTasks11(p,choices);hunt11(p,choices);riverChoice176(p,choices);
 if(p.age>=30){
  const child=near.filter(q=>q.age<30&&q.food<2&&p.children.includes(q.id)).sort((a,b)=>a.food-b.food)[0];
  if(child&&p.food>3)choices.push({name:'抚育',score:10+(child.food<.6?4:0),reason:'孩子缺少口粮',perform:()=>{
   if(dist(p,child)>1)moveToward(p,child.x,child.y);
   if(dist(p,child)>1){p.last='赶往孩子身边';return;}
   const n=Math.min(p.food-2,3-child.food);p.food-=n;child.food+=n;help12(p,child,n);flow11('care',n);
   child.care11=(child.care11||0)+n;child.health=Math.min(100,child.health+.4);
   relation(child,p,.045);familyAids++;p.last='照料 '+child.name+'，分给孩子 '+n.toFixed(1)+' 粮';
  }});
 }
 apprentice11(p,near,choices);
}
function familyProspect11(a,b){
 const n=a.children.reduce((s,id)=>{const q=registry.get(id);return s+Number(!!q?.alive&&q.age<30);},0);
 const reserve=(lifeBook().houses[a.home]?.store||0);
 const margin=a.food+b.food+Math.min(6,reserve*.2)-6-1.6*n;
 return clamp((.45+margin*.09)*(a.health+b.health)/180,.08,1.15);
}
function exposure11(){
 // Simultaneous exposure: new cases cannot infect anyone else on the same day.
 const clusters=new Map(),s=roots11();let cases=0;
 for(const p of people){
  const k=p.transit10?'ride:'+p.transit10.line:'place:'+(p.x>>1)+':'+(p.y>>1);
  if(!clusters.has(k))clusters.set(k,[]);clusters.get(k).push(p);
 }
 for(const m of clusters.values()){
  const sick=m.filter(p=>p.ill11>0).length;
  for(const p of m){
   const h=economy.utilities10?.houses?.[p.home],t=tribeOf(p);
   const hygiene=(h?.pollution||0)*(1-(h?.access||0)*.7);
   const resistant=t?.knowledge.includes('medicine')||p.health>85;
   if(p.ill11>0){
    p.health=Math.max(0,p.health-(resistant?.42:1.15)-(p.hunger?.55:0));
    p.ill11=Math.max(0,p.ill11-(resistant?1.5:1));if(!p.ill11)p.immunity11=day+30;
   }else if(!(p.immunity11>day)){
    const contact=sick/Math.max(1,m.length)*(t?.knowledge.includes('quarantine')?.15:.58);
    const dirty=Math.max(0,hygiene-.38)*(1+s.moist)*.17;
    p.load11=Math.max(0,(p.load11||0)*.82+(contact+dirty)*(p.hunger?1.8:1));
    if(p.load11>=1){p.ill11=7;p.load11=0;flow11('cases',1);
     trace11(t,'疾病',p.name+' 所在区域有 '+sick+' 名病人，居所污染 '+Math.round(hygiene*100)+'%','累积暴露导致发病','sickness');}
   }
   if(p.ill11>0)cases++;
  }
 }
 s.cases=cases;
}
function closeOrigins11(){
 exposure11();economyCycle11();const s=roots11();
 for(const t of activeTribes()){
  const m=livingMembers(t);
  continuity11(t,m);politics11(t,m);custom11(t,m);
 }
 s.series.push({day,pop:people.length,short:people.filter(p=>p.hunger>0).length,cases:s.cases,...s.today});
 if(s.series.length>120)s.series.shift();
}

// Direct double coincidence of wants. No intermediary, debt or unbacked goods.
function swap11(p,near,key){
 const keep={food:4,wood:1,tools:0},worth={food:1,wood:2,tools:4};
 for(const q of near){
  if(q.age<12||q.transit10||dist(p,q)>1.5||q[key]<(keep[key]+1))continue;
  for(const give of ['food','wood','tools']){
   if(give===key||q[give]>keep[give]+1)continue;
   const n=Math.max(1,worth[give]/worth[key]),cost=Math.max(1,worth[key]/worth[give]);
   if(p[give]<cost+keep[give]||q[key]<n+keep[key])continue;
   p[give]-=cost;q[give]+=cost;p[key]+=n;q[key]-=n;
   swapNotice12(p,q,n,key,cost,give);flow11('barter',1);practice11(p,'market');practice11(q,'market');trades++;
   relation(p,q,.04);relation(q,p,.04);p.scene={kind:'trade',with:q.id};
   p.last='与 '+q.name+' 用 '+cost+' '+goods[give]+' 换 '+n+' '+goods[key];
   trace11(tribeOf(p),'交换',p.name+' 和 '+q.name+' 各有所需',p.last,'swap');
   return true;
  }
 }
 return false;
}
function gatherCouncil11(p,near,choices){
 if(p.age<30||p.food<3||p.tribeId!=null)return;
 const company=near.filter(q=>q.age>=30&&q.tribeId==null&&(q.x-p.x)**2+(q.y-p.y)**2<=16&&q.food>=2&&!q.transit10);
 if(company.length<2)return;
 choices.push({name:'围火议事',score:5.6+p.outgoing,reason:'与附近同伴约定互助',perform:()=>{
  const others=company.slice().sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,5);
  for(const q of others){
   relation(p,q,.07);relation(q,p,.055);
   for(const [a,b] of [[p,q],[q,p]]){
    const list=a.pacts11??={};list[b.id]=day;
   }
  }
  p.last='与 '+others.length+' 人约定共同守护营地';p.social=Math.min(1,p.social+.24);
 }});
}
function councilTie11(p,q){
 return p.id!==q.id&&dist(p,q)<=8&&((p.pacts11?.[q.id]??-100)>=day-16||
  (p.contacts?.[q.id]>=2&&(p.relations?.[q.id]||0)>.55));
}
function earlyTasks11(p,choices){
 if(p.age<18||p.food<3||p.energy<.25)return;
 const t=tribeOf(p);
 if(p.tools<1&&p.wood>=2&&!t?.knowledge.includes('craft')){
  choices.push({name:'削制木器',score:5.8+p.curiosity,reason:'用随身木料削制采猎工具',perform:()=>{
   p.wood-=2;p.tools+=1;practice11(p,'tools');p.last='用两份木料做成一件简易工具';p.scene={kind:'tools'};
  }});
 }
 if(!t||t.construction>=46||p.wood<1||p.age<30)return;
 const home=buildings.find(b=>b.id===p.home);if(!home)return;
 choices.push({name:'备建材',score:(t.construction<12?5:3.4)+p.kind,reason:'为聚落备料，积累公共建设力',perform:()=>{
  if(dist(p,home)>2){moveToward(p,home.x,home.y);p.last='把木材带回营地';return;}
  p.wood--;ensureStock(t).wood++;p.energy=Math.max(0,p.energy-.07);
  const gain=1+Math.min(1,p.skill*.04)+(p.tools>=1?.5:0);
  t.construction+=gain;practice11(p,'wood');flow11('work',gain);
  p.last='向公库交付一份木材，完成 '+gain.toFixed(1)+' 建设力的备料';
 }});
}
