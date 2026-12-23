()=>{
 const d=window.diet218={meals:0,short:0,loss:0,by:{},actors:{},examples:[],actions:{},multiple:0};
 const add=(o,k)=>o[k]=(o[k]||0)+1, meal=meal28;
 meal28=function(p,need,travel){
   d.meals++;if(p.lastMeal28?.day===day)d.multiple++;
   const priorHunger=p.hunger,previous=p.food,ret=meal.apply(this,arguments);
   const eaten=p.lastMeal28.eaten;
   if(eaten+1e-8<need){
     d.short++;d.loss+=need-eaten;
     const h=lifeBook().houses[p.home],b=lineageDwelling(p.home),t=tribeOf(p);
     const group=p.home?residentsAtHome182(p.home):[];
     const store=h?.store||0,donors=group.filter(q=>q.alive&&q!==p&&!q.hunger&&q.food>2*foodNeed(q)+need-eaten);
     const shop=economy.firms.filter(f=>f.sector==='food'&&f.stock>=1&&f.tribe===t?.id);
     const tags=['p'+p.tribeId,p.age<6?'infant':p.age<30?'child':'adult',priorHunger?'repeated':'first',travel?'travel':'local',p.activity,p.last?.slice(0,7),'role'+p.role];
     if(p.energy<.15)tags.push('tired');
     const patch=cellAt(p.x,p.y);
     if(patch.food>0)tags.push('remnants');
     if(patch.food>=need-eaten)tags.push('enoughUnderfoot');
     if(p.turnRoute?.length>1){
       const keys=[...new Set(p.turnRoute.slice(-4).map(([x,y])=>tileKey(x,y)))];
       const grain=keys.reduce((n,k)=>n+cells[k].food,0);
       if(grain+1e-8>=need-eaten)tags.push('gleanable');
       d.canCollect=(d.canCollect||0)+Math.min(grain,need-eaten);
     }
     if(store>=need-eaten)tags.push('pantry',b&&commuteOnSite(p,b)?'atHome':b&&dist(p,b)<=3?'near':'away');
     if(donors.length)tags.push('donor',donors.some(q=>dist(q,p)<=2)?'close':'far');
     if(shop.length)tags.push('stock',shop.some(f=>dist(f,p)<=3)?'localShop':'farShop',p.money>=t?.prices?.food?'canPay':'poor');
     for(const k of tags)add(d.by,k);
     add(d.actors,p.id);
     if(d.examples.length<12)d.examples.push({day,id:p.id,age:p.age,home:p.home,need,food:previous,money:p.money,store,energy:p.energy,actions:p.todayActions.map(a=>a.action),last:p.last});
   }
   return ret;
 };
 const shift0=shift, roster0=employmentRoster25;
 const work=d.work={rosters:0,posted:0,hired:0,staffed:0,inReach:0,able:0,events:{},production:0,output:0,paid:0,maintenance:0};
 employmentRoster25=function(t,f,adults,rank,affordable){
   const workers=roster0.apply(this,arguments);
   if(f.sector==='food'){
     work.rosters++;work.posted+=Math.min(f.posts,affordable);work.hired+=workers.size;
     for(const p of workers){
       if(p.finance?.contract25?.state==='待岗')continue;
       work.staffed++;
       if(dist(p,f)<=3)work.inReach++;
       if(p.food>=2*foodNeed(p)&&!p.hunger)work.able++;
     }
   }
   return workers;
 };
 shift=function(p,f){
   if(f?.sector!=='food')return shift0.apply(this,arguments);
   const output=f.output||0,before=f.shifts||0;
   const ret=shift0.apply(this,arguments);
   add(work.events,p.commute?.status||'noStatus');
   if(f.shifts>before){
     if(f.maintenance)work.maintenance++;
     else{work.production++;work.output+=(f.output||0)-output;}
     work.paid+=f.wage;
   }else if(p.last?.includes('缺料'))add(work.events,'rawShortage');
   return ret;
 };
 const choose0=rememberChoice;
 work.choices={};
 rememberChoice=function(p,c,options){
    if(options.some(o=>o.name==='上班')&&business(p.finance?.job)?.sector==='food')add(work.choices,c.name);
    return choose0.apply(this,arguments);
 };
 const anticipation=d.anticipation={chosen:0,harvest:0,walking:0,arrived:0,amount:0},act0=act;
 act=function(p){const before=p.food,x=p.x,y=p.y,kit=p.annexKit213,r=act0.apply(this,arguments);add(d.actions,p.activity);
  if(kit||p.annexKit213||p.activity?.startsWith('副田·')||economy.fieldExpansion213?.plots?.[p.home]&&lifeBook().houses[p.home]?.owner===p.id){
   d.fields??=[];
   if(d.fields.length<400)d.fields.push([day,p.id,arguments[4],p.activity,x,y,p.x,p.y,+before.toFixed(2),+p.food.toFixed(2),+p.energy.toFixed(2),p.last?.slice(0,25)]);
  }
  if(p.activity==='觅食'&&p.reason?.includes('提前出发')){
   anticipation.chosen++;
   if(p.last==='采集食物'){anticipation.harvest++;if(p.x!==x||p.y!==y)anticipation.arrived++;}
   else if(p.x!==x||p.y!==y)anticipation.walking++;
   anticipation.amount+=Math.max(0,p.food-before+(p.lastMeal28?.day===day?p.lastMeal28.eaten:0));
  }return r;};
}
