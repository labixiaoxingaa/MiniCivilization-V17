()=>{
 const check=(label,ok)=>{if(!ok)throw Error(label);checks.push(label)},checks=[];
 const t=activeTribes().find(t=>t.knowledge.includes('trade'));
 const [p,q]=livingMembers(t).filter(x=>x.age>=30&&x.health>0&&!lineageInTransit(x)&&!campaignAssignment(x)&&!x.transit10);
 const c=cells.find(c=>!c.water&&!c.building&&groundHeight(c.x,c.y)<=.45&&people.every(x=>dist(c,x)>2));
 const price=quote(t,'food');
 Object.assign(p,{x:c.x,y:c.y,food:.3,money:price,last:'',lastMeal28:null});
 Object.assign(q,{x:c.x,y:c.y,food:5,hunger:0,nutrition28:0,money:1});
 p.home=null;q.home=null;p.parents=[];q.parents=[];p.partner=null;q.partner=null;
 q.relations[p.id]=.8;
 spatialStart14();
 const give=()=>household218.exchangeMeal(p,.8);
 const balance=()=>[p.food,q.food,p.money,q.money].join(',');

 give();
 check('different residents',p.id!==q.id);
 check('exact shortfall',Math.abs(q.food-4.5)<1e-8&&p.food===.8);
 check('price and cash conservation',Math.abs(p.money-price*.5)<1e-8&&Math.abs(q.money-1-price*.5)<1e-8);
 check('recorded sale',economy.meals218.sales===1&&economy.meals218.receipts.length===1);
 p.food=0;const after=balance();give();check('no second help',after===balance());
 delete p.received218;give();check('one source once',after===balance());delete q.shared218;
 q.food=2*baselineFoodNeed(q)+.7;give();check('two meal reserve',p.food===0);
 q.food=5;p.transit10={};give();check('no passenger transfer',p.food===0);delete p.transit10;
 p.lastMeal28={day};give();check('no retroactive filling',p.food===0);delete p.lastMeal28;
 q.x=c.x+4;give();check('no remote payment',p.food===0);
 q.x=c.x;q.hunger=1;give();check('no hungry donor',p.food===0);q.hunger=0;
 q.tribeId=-1;give();check('no unauthorized border trade',p.food===0);q.tribeId=p.tribeId;
 q.relations[p.id]=.1;give();check('refusal',p.food===0);
 p.age=10;p.parents=[q.id];const cash=p.money;
 give();check('dependent receives real food',p.food===.8&&q.food===4.2&&cash===p.money&&economy.meals218.gifts===1);
 meal28(p,.8);check('one meal consumed',p.food===0&&p.lastMeal28.eaten===.8&&q.food===4.2);
 return {controlled:true,checks};
}
