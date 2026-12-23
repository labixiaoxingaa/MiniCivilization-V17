()=>{
 const X=fieldExtension213,H=homestead218,checks=[];
 const check=(ok,k)=>{if(!ok)throw Error(k);checks.push(k)};
 const h=lifeBook().houses[1],p=registry.get(h.owner),t=tribeOf(p),home=lineageDwelling(h.id);
 const trial=X.candidate(p,h,t),eq=(a,b)=>Math.abs(a-b)<1e-8;
 check(!!trial&&commuteOnSite(p,home)&&!!X.packable(p,h,home),'原生自耕户持有实料且在家');
 check(H.remote(home,trial)&&H.road(t,home,trial),'宅旁无地时沿辖内现有道路找到远田');
 const k=tileKey(trial.x,trial.y),orig={food:p.food,store:h.store,wood:p.wood,wear:h.land.implement.uses};
 check(H.season(h),'春季主田已种足并完成工班');
 const spring=day,work=h.work;
 h.work--;check(!H.season(h)&&!X.act(p,h,'prepare',k),'主田尚未做完时禁止分流');h.work=work;
 day=2880+100;check(!X.act(p,h,'prepare',k),'非开垦季拒绝领料');day=spring;
 const carried=H.provisions(p,h,home,trial);
 check(carried>0&&H.issue(p,h,carried),'真实家仓可负担出行及播种口粮');
 const road=streetEdges.map(r=>r.splice(0));
 check(!H.road(t,home,trial)&&!X.space(t,trial,null,home),'移除道路连接后不通过选址');
 road.forEach((r,i)=>streetEdges[i].push(...r));
 check(H.road(t,home,trial),'恢复道路后重新可达');
 check(!H.road(t,home,{x:home.x+13,y:home.y}),'控制运距');
 check(!H.issue(p,h,h.store)&&!H.issue(p,h,NaN)&&!H.issue(p,h,-1),'保护同住人口粮并拒绝非法数量');
 check(!H.ahead(people.find(q=>q!==p),h,home,trial),'保护产权');
 day=spring;
 const lease=h.tenancy?.active;
 if(h.tenancy){
  h.tenancy.active={id:'controlled'};
  check(!X.act(p,h,'prepare',k),'现有租约禁止擅自改良');
  h.tenancy.active=lease;
 }
 check(X.act(p,h,'prepare',k),'在宅真实领料');
 check(eq(p.wood,orig.wood-2)&&h.land.implement.uses===orig.wear-2&&p.annexKit213.wood===2,'实扣两木和两次农具寿命');
 check(eq(h.store+p.food+p.trip218.grain,orig.store+orig.food),'口粮守恒');
 check(!X.act(p,h,'prepare',k)&&!X.act(p,h,'clear',k),'同日不可重复领料、施工');
 let walks=0;
 const book=X.book();
 for(let i=0;i<14&&!book.plots[h.id]?.ready;i++){
  day++;
  const before=book.audit.wood,at=p.x===trial.x&&p.y===trial.y;
  const ok=X.act(p,h,'clear',k);
  if(!at){walks++;check(!ok&&book.audit.wood===before,'赶路当天不计施工 '+walks);}
  if(ok)check(at&&!X.act(p,h,'clear',k),'实际到场才消耗木料，每天一班 '+book.audit.wood);
 }
 check(walks>0&&book.plots[h.id]?.ready&&book.audit.wood===2&&!p.annexKit213,'逐日到场完工，无重复耗材');
 check(trial.foodCap===0&&trial.food===0&&book.audit.harvest===0,'开荒清除原有采集能力且未记收成');
 const left=p.trip218.grain,food=p.food;
 H.release(p);H.release(p);
 check(eq(p.food,food+left)&&!p.trip218,'解散计划只退一次背包余粮');
 return {controlled:true,checks,walks,house:h.id,owner:p.id,tile:k,audit:book.audit};
}
