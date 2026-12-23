'use strict';
// A finite hand-cranked silent program, preserving the real work and credit chain.
function cinemaBook149(){return economy.cinema149??={next:1,programs:{},produced:0,delivered:0,screenings:0,tickets:0,wages:0,materials:0,studioWages:0};}
function cinemaWork149(p,id){
 const w=economy.cultureLife148?.works?.[id];
 return w?.town===p.tribeId&&w.last>=0&&w.holders?.[p.id]?.practice>=2?w:null;
}
function cinemaStudio149(p,near){
 return buildings.filter(b=>['academy','council','workshop'].includes(b.type)&&leisureMarketTown13(near)?.id===p.tribeId&&
  cellTribe(cellAt(b.x,b.y))?.id===p.tribeId&&dist(b,near)<=12&&(commuteOnSite(p,b)||retailRoute(p,b).length))
  .sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id)[0];
}
function cinemaCommit149(p,site,venue,work){
 const sponsor=registry.get(venue.owner),hall=buildings.find(b=>b.id===venue.site),t=tribeOf(p),s=cinemaBook149(),cost=1.5,isState=venue.mode166==='state';
 if(!cinemaWork149(p,work.id)||!t?.laws?.optics||economy.leisure13?.venues?.[venue.site]!==venue||!['academy','council','workshop'].includes(site?.type)||cellTribe(cellAt(site.x,site.y))?.id!==t.id||!sponsor?.alive||sponsor.id===p.id||sponsor.tribeId!==t.id||
  !hall||!buildings.includes(site)||!commuteOnSite(p,site)||p.wood<1||p.energy<.52||p.leisureAction13===day||
  (isState?(!publicOfficerPrimary144(sponsor,t)||!leisureStateMoney166(t,cost)):sponsor.money-cost<leisureCashReserve13(sponsor,t)||sponsor.loan?.late||typeof discretionaryCash148==='function'&&discretionaryCash148(sponsor)<cost)||
  p.cinemaCarry149||Object.values(s.programs).some(x=>x.hall===hall.id&&x.work===work.id&&x.uses>0&&day-x.day<60))return false;
 // No reel or payroll exists until the material is actually used onsite.
 p.wood--;p.energy=Math.max(0,p.energy-.14);p.leisureAction13=day;
 const wage=moveCash(isState?ensureStock(t):sponsor,p,cost);
 finance(p).earned+=wage;finance(p).paid+=wage;recordCash(p,wage,'默片制作班薪');if(isState)fiscalNote161(t,'国营默片制作班薪',-wage);else recordCash(sponsor,-wage,'委托制作默片');
 const id=s.next++;
 // Store visible frame motions authored from actual work practice; no imaginary named actor.
 const span=clamp(Math.round(work.holders[p.id].practice),2,8);
 const frames=Array.from({length:12},(_,i)=>[i*7+9,40- Math.round(Math.sin(i*Math.PI/6)*span*1.4)]);
 s.programs[id]={id,work:work.id,title:work.name,author:work.author,maker:p.id,studio:site.id,hall:hall.id,
  town:t.id,day,arrived:null,uses:3,frames,material:1,studioWage:wage};
 p.cinemaCarry149=id;s.produced++;s.materials++;s.studioWages+=wage;
 p.last='制作并携带默片《'+work.name+'》，未送达不能放映';
 return true;
}
function cinemaDeliver149(p,reel,hall){
 if(!hall||!reel||p.cinemaCarry149!==reel.id||reel.maker!==p.id||reel.hall!==hall.id||reel.arrived!=null||
    p.leisureAction13===day||!commuteOnSite(p,hall)||leisureMarketTown13(hall)?.id!==reel.town)return false;
 reel.arrived=day;delete p.cinemaCarry149;p.leisureAction13=day;cinemaBook149().delivered++;
 p.last='已将实体默片交至放映点';return true;
}
function cinemaChoices149(p,choices){
 if(!leisureFree13(p)||leisureHasPaidWork13(p)||p.leisureAction13===day)return;
 const s=economy.cinema149,held=s?.programs?.[p.cinemaCarry149];
 if(held){
  const hall=buildings.find(b=>b.id===held.hall);
  if(hall&&(commuteOnSite(p,hall)||retailRoute(p,hall).length))choices.push({name:'送交默片',score:10.5,reason:'必须将实体节目送达市场才能放映',perform:()=>{if(!commuteOnSite(p,hall)){moveToward(p,hall.x,hall.y,3,'walk');return;}cinemaDeliver149(p,held,hall);}});
  return;
 }
 const t=tribeOf(p);
 if(!t?.laws?.optics||p.wood<1||p.energy<.52)return;
 const venue=Object.values(economy.leisure13?.venues||{}).find(v=>v.town===t.id&&v.owner!==p.id&&
   !Object.values(s?.programs||{}).some(r=>r.hall===v.site&&r.uses>0&&day-r.day<60));
 const hall=venue&&buildings.find(b=>b.id===venue.site);
 const work=Object.values(economy.cultureLife148?.works||{}).find(w=>cinemaWork149(p,w.id));
 const site=work&&hall&&cinemaStudio149(p,hall);
 if(!site)return;
 const sponsor=registry.get(venue.owner);
 if(!sponsor?.alive||(venue.mode166==='state'?(!publicOfficerPrimary144(sponsor,t)||!leisureStateMoney166(t,1.5)):sponsor.money-1.5<leisureCashReserve13(sponsor,t)))return;
 choices.push({name:'制作手摇默片',score:10.0,reason:'把已演出过的本地文化作品制成有实际班薪的有限默片节目',perform:()=>{if(!commuteOnSite(p,site)){moveToward(p,site.x,site.y,3,'walk');return;}cinemaCommit149(p,site,venue,work);}});
}
function cinemaProgram149(hall){
 return Object.values(economy.cinema149?.programs||{}).filter(r=>r.hall===hall&&r.arrived!=null&&r.arrived<day&&r.uses>0&&day-r.day<60)
  .sort((a,b)=>a.arrived-b.arrived||a.id-b.id)[0]||null;
}
function cinemaScreen149(run,hired,operator){
 const r=economy.cinema149?.programs?.[run.reel149],s=economy.cinema149;
 if(!r||r.arrived==null||r.arrived>=day||r.uses<=0||r.hall!==run.site||!operator?.alive||operator.energy<.24)return null;
 // Hand-cranking spends actual human work; no citywide electricity bonus.
 operator.energy=Math.max(0,operator.energy-.12);r.uses--;s.screenings++;s.wages+=hired?run.wage:0;
 return r;
}
function cinemaMetrics149(){
 const s=economy.cinema149;
 return {produced:s?.produced||0,delivered:s?.delivered||0,screenings:s?.screenings||0,tickets:s?.tickets||0,wages:s?.wages||0,studioWages:s?.studioWages||0,materials:s?.materials||0,
  recent:Object.values(s?.programs||{}).slice(-5).map(r=>({...r,frames:r.frames.map(f=>f.slice())}))};
}

// Optional observation panel: a real recorded frame path, not a generic poster.
function cinemaCard149(){
 const l=leisureSummary13();
 const money=n=>Number(n||0).toFixed(2);
 const operating='<p>国营演出摊位 '+l.stateVenues+' · 累计演出 '+l.stateSessions+' 场 · 实收门票 '+money(l.stateRevenue)+' 币 · 艺人班薪 '+money(l.stateWages)+' 币</p>'+
  '<p>民营演出已缴经营税 '+money(l.privateTax)+' 币 · 未到场、未开演均不扣门票。</p>';
 const a=cinemaMetrics149(),r=a.recent.findLast(r=>r.arrived!=null);
 if(!r)return operating+'<p>没有已送达的实体默片。</p>';
 const path=r.frames.map((f,i)=>(i?'L':'M')+Number(f[0])+' '+Number(f[1])).join(' ');
 if(!/^[ML0-9 .-]+$/.test(path))return operating;
 return operating+'<p>手摇默片《'+escapeHTML(r.title)+'》 · 已放映 '+a.screenings+' 场</p><svg viewBox="0 0 100 60" role="img" aria-label="默片动画片段"><rect width="100" height="60" fill="#31291b"/><circle r="5" fill="#ecdcad"><animateMotion dur="4s" repeatCount="2" fill="freeze" path="'+path+'"/></circle></svg>';
}
