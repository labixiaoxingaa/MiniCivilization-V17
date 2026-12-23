'use strict';
// Home improvements use the house's private materials and ordinary resident turns.
const ROOM26=[{wood:3,need:3,beds:2,stage:0},{wood:5,need:4,beds:2,stage:2},{wood:7,need:5,beds:4,stage:3},{wood:9,need:6,beds:5,stage:4}];
function homeRoomBeds26(b){
 return b?.roomDone26?.slice(0,ROOM26.length).reduce((n,j,i)=>n+(j?.done===ROOM26[i].need&&j.delivered===ROOM26[i].wood?ROOM26[i].beds:0),0)||0;
}
function homeRoomOwner26(b){
 const p=registry.get(economy.valley?.houses?.[b.id]?.owner);
 return p?.alive&&p.health>0&&p.age>=30&&p.home===b.id&&!lineageInTransit(p)&&!p.urbanMove?p:null;
}
function homeRoomPlan26(a,c){
 if(!a?.alive||!c?.alive||a.home!==c.home||a.partner!==c.id||c.partner!==a.id||a.hunger||c.hunger)return false;
 const b=lineageDwelling(a.home);
 if(!b||b.urban||b.works)return false;
 const owner=homeRoomOwner26(b);
 if(!owner||!(owner===a||owner===c||isFamily(owner,a)||isFamily(owner,c)))return false;
 const j=b.roomWork26;
 if(j){j.demand=day;return day-j.last<=16;}
 const n=b.roomDone26?.length||0,plan=ROOM26[n];
 if(n>=2&&era16(tribeOf(owner))<(n===2?5:7))return false;
 if(!plan||cityStage(b)<plan.stage||day-(b.roomDone26?.at(-1)?.end??-1000)<40)return false;
 b.roomWork26={start:day,demand:day,last:day,wood:plan.wood,need:plan.need,delivered:0,done:0,shifts:[],owner:owner.id};
 worldTrace('住房',{subject:'住宅 #'+b.id,action:'家户启动原地扩建',reason:'合住家庭已满员，产权人同住；备足木料、现场施工后才增加床位。',links:{home:b.id,person:owner.id}});
 return true;
}
function homeRoomChoices26(p,choices){
 if(!p.alive||!p.home||p.age<30||p.health<35||p.hunger||p.food<2.5||p.energy<.33||p.transit10||p.urbanMove||campaignAssignment(p))return;
 const b=lineageDwelling(p.home),j=b?.roomWork26;
 if(!j||b.urban||b.works||day-j.demand>22||j.turn===day)return;
 const owner=homeRoomOwner26(b);
 if(!owner||owner.id!==j.owner&&j.owner!=null&&registry.get(j.owner)?.alive&&registry.get(j.owner)?.home===b.id||
    owner!==p&&p.partner!==owner.id&&!isFamily(owner,p))return;
 // A single productive turn per extension per day; other household turns remain free.
 choices.push({name:'扩建自宅',score:11.9,fixedScore:true,reason:'保留原院落，筹木并到场增加居住空间',perform:()=>{
  if(b.roomWork26!==j||j.turn===day||homeRoomOwner26(b)?.id!==owner.id||p.home!==b.id||b.works)return;
  j.turn=day;j.owner=owner.id;
  const left=j.wood-j.delivered;
  if(left>1e-8&&p.wood<Math.min(1,left)){
   const before=p.wood;forage(p,'wood');if(p.wood>before||p.turnRoute?.length>1)j.last=day;
   p.last=p.wood>before?'为自宅扩建采集木料':p.last;
   return;
  }
  if(!homeRoomSite26(p,b)){
   const x=p.x,y=p.y;
   moveToward(p,b.x,b.y,3,'walk');
   if(!homeRoomSite26(p,b)){if(p.x!==x||p.y!==y)j.last=day;p.last=p.x!==x||p.y!==y?'运料返回自家工地':'回自家工地的路受阻';return;}
  }
  p.scene={kind:'build',site:[b.x,b.y]};j.last=day;
  if(left>1e-8){
   const n=Math.min(left,p.wood);p.wood-=n;j.delivered=Math.min(j.wood,j.delivered+n);
   if(j.wood-j.delivered<1e-8)j.delivered=j.wood;
   flow11('homeExtensionWood26',n);p.last='自宅工地已入料 '+j.delivered.toFixed(1)+' / '+j.wood;
   return;
  }
  j.shifts.push({day,id:p.id,x:p.x,y:p.y});j.done++;
  p.last='在自家住宅施工 '+j.done+' / '+j.need+' 工日';
  if(j.done!==j.need)return;
  (b.roomDone26??=[]).push({...j,end:day});delete b.roomWork26;
  cityRevision++;flow11('homeExtensionBeds26',2);
  worldTrace('住房',{subject:'住宅 #'+b.id,action:'原地扩建竣工',reason:'木料已实际入工地、施工到场；原住户、田契和共仓不变。',delta:{beds:2,wood:j.wood,labor:j.need},links:{home:b.id,person:owner.id}});
  p.last='原地扩建竣工，增加 2 个床位';
 }});
}
function homeRoomSite26(p,b){
 return p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h&&cellAt(p.x,p.y)?.building===b.id;
}
function homeRoomDetails26(b){
 const j=b.roomWork26,added=homeRoomBeds26(b),paused=b.works||!homeRoomOwner26(b)||j&&day-j.demand>22;
 return (added?' · 原地扩建 +'+added+' 个床位':'')+(j?' · 自宅扩建'+(paused?'（暂停）':'')+'：木料 '+j.delivered.toFixed(1)+' / '+j.wood+'，工日 '+j.done+' / '+j.need:'');
}
function homeRoomSummary26(){
 let added=0,active=0,done=0;
 for(const b of buildings)if(b.type==='house'){added+=homeRoomBeds26(b);active+=Number(!!b.roomWork26&&day-b.roomWork26.demand<=22);done+=b.roomDone26?.length||0;}
 return {added,active,done};
}
// If the best-looking nearby resource is unreachable, look for a real walking
// route on this side of the obstruction. Distinct building parcels are endpoints, not shortcuts.
function nearbyReachableResource26(p,resource,skip){
 if(routesDirty)networkChanged();
 const start=tileKey(p.x,p.y),origin=cells[start];
 if(!origin||origin.water||groundHeight(p.x,p.y)>.45)return null;
 const seen=new Set([start]),q=[[start,0]],limit=resource==='food'&&p.food<2?22:12;
 let best=null,value=0;const min176=forageMinimum176(p,resource);
 for(let i=0;i<q.length&&i<1000;i++){
  const [key,steps]=q[i];if(steps>=limit||best&&4/(steps+2)<=value)break;
  for(const e of walkingEdges[key]||[]){
   const k=e.key;if(seen.has(k))continue;
   seen.add(k);const c=cells[k],distance=steps+1;
   const amount=c===skip?0:c[resource]||0;
   if(amount+1e-8>=min176){
    const v=Math.min(4,amount)/(1+distance);if(v>value){best=c;value=v;}
   }
   if(!e.building||e.building===origin.building)q.push([k,distance]);
  }
 }
 return best;
}
function residentActivityText26(p){
 const a=p.activity||'生活';
 if(!['前线交战','反击夺回','袭击'].includes(a))return a;
 if(p.scene?.kind==='attack'&&Array.isArray(p.scene.to)&&p.lastActDay===day)return '交战';
 if(/受阻|限制/.test(p.last||''))return '行动受阻';
 if((p.turnRoute?.length||0)>1)return '前往前线';
 return '前线待命';
}
function creativeChoiceScore26(p){
 if(p.hunger||p.food<2.5||p.energy<.34)return 0;
 return 2.4+Math.min(5,1.15*Math.log1p(Math.max(0,p.skill||0)))+p.curiosity*1.6+(p.goal==='精进手艺'?1.5:0);
}
