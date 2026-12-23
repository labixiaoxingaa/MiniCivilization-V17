'use strict';
// Only personal experience and local contacts enter a resident's expectations.
const ambitions12={
 '安稳度日':['觅食','狩猎','工作','备荒','取回储粮'],
 '抚养家人':['抚育','照顾家人','结识伴侣','家庭采购','购置家具'],
 '偿还负债':['上班','出工','用品加工','加工木板','制作家具','经营货摊','摆摊'],
 '积累家业':['上班','出工','用品加工','摆摊','加工木板','制作家具','经营货摊','采集贝壳'],
 '学习手艺':['跟师学艺','研读手稿','削制木器','研究技术','教书','编录手稿'],
 '营建家园':['建设城镇','备建材','削制木器','围火议事','修路','购置家具'],
 '照料身体':['休息','疗养','取回储粮'],
 '维系关系':['社交','结识伴侣','围火议事','抚育','照顾家人','施舍']
};
function mind12(p){
 return p.mind12??={learn:{},ties:{},episodes:[],focus:null,stress:0,miss:0,delay:0,meals:0,paid:0,experiments:0};
}
function episode12(p,message){
 const a=mind12(p);a.episodes.unshift({day,message});if(a.episodes.length>9)a.episodes.pop();
}
function help12(p,q,n){
 const a=mind12(q),friend=a.ties[p.id]??={n:0};
 friend.n=Math.min(12,friend.n+n);friend.day=day;
 if(friend.n===n)episode12(q,p.name+' 在口粮紧张时帮助了我');
}
function aim12(p,family){
 const a=mind12(p),t=tribeOf(p),dependent=family.filter(q=>q.age<30&&q.food<3).length;
 const rations=p.food/foodNeed(p),loan=p.loan,home=p.home;
 a.stress=clamp(a.stress*.965+(p.hunger?.3:0)+(p.ill11?.045:0),0,1);
 const opts=[
 ['安稳度日',Math.max(0,8-rations)*1.4+3*a.stress,'口粮可维持 '+rations.toFixed(1)+' 天'],
 ['照料身体',Math.max(0,55-p.health)*.2+Math.max(0,.4-p.energy)*18,'健康 '+Math.round(p.health)+'，精力 '+Math.round(p.energy*100)+'%'],
 ['抚养家人',dependent*3.4+p.kind*2+(p.goal==='守护家人'?2:0),dependent+' 个孩子缺粮'],
 ['偿还负债',loan?4+Math.min(6,loan.left/Math.max(1,p.money)+loan.late):0,'应付本金 '+(loan?.left||0).toFixed(1)],
 ['积累家业',p.age>=30?1.2+p.ambition*2+(p.money<6&&t?.shell12?2:0)+(p.goal==='积累财富'?1.4:0):0,'已有积蓄 '+netAssets(p).toFixed(1)],
 ['学习手艺',p.curiosity*2.6+(p.age<30?2:.8)+(p.goal==='精进手艺'?1.3:0),'掌握 '+Object.values(p.lore11||{}).filter(x=>x>=1).length+' 项技艺'],
 ['营建家园',p.age<30?0:(!home?5:t?.project?2.5:1)+p.kind+(p.goal==='拓荒建国'?2:0),'住房与公共工程需要劳力'],
 ['维系关系',(1-p.social)*5+p.outgoing+(p.goal==='结交朋友'?1:0),'需要结识或探望同伴']
 ];
 const old=opts.find(o=>o[0]===a.focus);
 if(old&&old[1]>0&&a.miss<3)old[1]+=Math.max(.25,1.7-(day-a.since)*.08);
 const [next,weight,why]=opts.sort((x,y)=>y[1]-x[1])[0];
 if(next!==a.focus){
  if(a.focus)episode12(p,why+'，从「'+a.focus+'」转向「'+next+'」');
  a.focus=next;a.since=day;a.miss=0;
 }
 a.why=why;a.weight=weight;
 return a;
}
function consider12(p,family,near,choices){
 if(p.transit10)return;
 const a=aim12(p,family),f=business(p.finance?.job),kin=near.filter(q=>q.age<30&&q.food<2&&p.children.includes(q.id));
 if(!campaignAssignment(p)&&!(p.strikeUntil>=day)){
  routeWork12(p,choices);supplyChoices12(p,choices);shellChoice12(p,choices);pantry12(p,choices);
 }
 const alternatives=choices.filter(c=>c.score>0);
 for(const c of alternatives){
  const record=a.learn[c.name],fit=ambitions12[a.focus].includes(c.name);
  let expected=record?record.value*record.n/(record.n+2):.12*p.curiosity;
  if(record&&record.fail>=2)expected-=Math.max(0,2-(day-record.day)*.25);
  let incentive=fit?Math.min(3,1+a.weight*.24):0;
  if(c.name==='上班'&&f){
   const away=dist(p,f),travel=away/Math.max(2,hasTech(p,'machinery')?6:3)+a.delay;
   const net=f.wage/(1+travel);
   incentive+=clamp(net-.95,-1.3,1.3)-Math.min(2,a.delay*.5);
   c.reason+='，含通勤预计每行动 '+net.toFixed(2)+' 币';
  }
  if(c.name==='照顾家人'&&family.some(q=>q.food<3&&a.ties[q.id]))incentive+=1.25;
  if(c.name==='抚育'&&kin.length)incentive+=p.kind*1.5;
  if(['上班','加工木板','制作家具','经营货摊','研究技术'].includes(c.name)&&p.food<1.5)incentive-=6;
  if(c.name==='休息'&&p.ill11)incentive+=2;
  if(c.name==='觅食'&&p.food<foodNeed(p))incentive+=5;
  c.score+=clamp(expected,-2,2)+incentive;
  if(fit)c.reason+=' · '+a.focus;
  if(record?.n>=2)c.reason+=' · 以往收益分 '+record.value.toFixed(1);
 }
 a.before={x:p.x,y:p.y,food:p.food,wood:p.wood,tools:p.tools,cash:p.money,social:p.social,energy:p.energy,skill:p.skill,science:p.science||0,health:p.health};
}
function experience12(p,name){
 const a=p.mind12,b=a?.before;if(!b)return;
 delete a.before;
 const r=a.learn[name]??={n:0,value:0,fail:0};
 const cash=p.money-b.cash,grain=p.food-b.food,travel=p.x!==b.x||p.y!==b.y;
 const blocked=/受阻|耗尽|无路|无法|找不到|缺料|已满|缺库存|等待学生/.test(p.last||'');
 const service=['抚育','照顾家人','施舍','备建材','备荒','跟师学艺','编录手稿','围火议事','购置家具','家庭采购'].includes(name)&&!blocked;
 const result=clamp(Math.max(service?0:-5,grain*.55+cash*.52+(p.wood-b.wood)*.32+(p.tools-b.tools)*.4)+
  (p.social-b.social)*1.8+(p.energy-b.energy)*2+(p.skill-b.skill)*4+((p.science||0)-b.science)*.35+
  (p.health-b.health)*.12+(service?.7:0)-(blocked?1.7:travel?.14:0),-3,3);
 r.value=r.value*.7+result*.3;r.n++;r.day=day;r.fail=blocked?r.fail+1:0;
 a.miss=blocked?a.miss+1:Math.max(0,a.miss-1);
 if(name==='上班')a.delay=clamp(a.delay*.72+(cash<=0?.65:0),0,6);
 if(r.fail===2)episode12(p,name+' 连续受阻，降低再次尝试的意愿');
 if(cash>0)a.paid+=cash;
 a.last={name,day,cash,grain,result,blocked};
}
function nextGoal12(p,other){
 const a=mind12(p),score={'守护家人':p.kind+p.children.length*.2,'积累财富':p.ambition+(p.loan?1:0),'精进手艺':p.curiosity+p.skill*.01,'结交朋友':1-p.social+p.outgoing,'探索小镇':p.curiosity,'自给自足':a.stress+.5,'拓荒建国':p.ambition+(!p.home?.8:0)};
 return other.slice().sort((x,y)=>(score[y]||0)-(score[x]||0))[0]||p.goal;
}
function pantry12(p,choices){
 const h=lifeBook().houses[p.home],b=buildings.find(x=>x.id===p.home);if(!h||!b||p.age<12)return;
 const withdraw=p.food<2&&h.store>=1,save=p.food>7&&(calendarDay()>calendarEnd169(55)||mind12(p).stress>.18)&&h.store<22;
 if(!withdraw&&!save)return;
 choices.push({name:withdraw?'取回储粮':'备荒',score:withdraw?12.4:5.8,reason:'共仓现有 '+h.store.toFixed(1)+' 粮',perform:()=>{
  if(dist(b,p)>2){moveToward(p,b.x,b.y);p.last='回家搬运粮食';return;}
  const n=withdraw?Math.min(3,h.store):-Math.min(2,p.food-6);h.store-=n;p.food+=n;
  p.last=(withdraw?'从共仓取出':'向共仓存入')+Math.abs(n).toFixed(1)+' 份粮食';
 }});
}
