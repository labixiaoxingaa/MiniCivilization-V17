()=>{const X=fieldExtension213,out=[],need=(v,k)=>{if(!v)throw Error(k);out.push(k)};const eq=(a,b)=>Math.abs(a-b)<1e-7;
const h=Object.values(lifeBook().houses).find(h=>{const p=registry.get(h.owner);return p?.alive&&p.age>=30&&p.home===h.id&&tribeOf(p)});need(h,'真实产权及家庭存在');const p=registry.get(h.owner),t=tribeOf(p),home=buildings.find(b=>b.id===h.id),B=X.book();
t.knowledge.includes('farming')||t.knowledge.push('farming');t.modern16??=state16(t);t.modern16.metro17??={rows:[]};t.modern16.metro17.rows.push({day,hungry:1});
day=250;Object.assign(p,{food:8,wood:4,tools:1,hunger:0,health:100,energy:1,commute:null,transit10:null});delete p.annexActionDay213;
const hist=h.land??={};hist.accounts=[{year:1,crop:18,spring:18,summer:17,gross:140}];need(!X.candidate(p,h,t),'原田两季未做满不扩张');hist.accounts[0].summer=18;
const other=people.find(q=>q.id!==p.id);need(!X.candidate(other,h,t),'非产权本人不能擅开田');const oldTool=p.tools,oldImp=hist.implement,houseTools=people.filter(q=>q.home===h.id&&q.id!==p.id).map(q=>[q,q.tools]);p.tools=0;hist.implement={uses:0};for(const [q] of houseTools)q.tools=0;need(!X.candidate(p,h,t),'无个人、同住或实存耐用工具时不提案');p.tools=oldTool;
const c=X.candidate(p,h,t);need(c,'存在真实可达且未占用的同辖区邻地');const k=tileKey(c.x,c.y),cap=c.foodCap;const savedStore=h.store,oldWood=p.wood,initialKitFood=p.food;hist.implement={uses:3};p.tools=0;p.food=2;p.wood=2;h.store=3*people.filter(q=>q.alive&&q.home===h.id).length+3;Object.assign(p,{x:home.x,y:home.y});const a0=h.store;
need(X.packable(p,h,home)&&X.act(p,h,'prepare',k),'本人在家领取既有耐用农具和两份实木');
need(p.wood===0&&p.tools===0&&hist.implement.uses===1&&p.annexKit213.wood===2,'两次实际农具寿命和两木离开原库存，无新工具');
need(eq(a0-h.store,p.food-2)&&p.food>=4&&h.store>=3*people.filter(q=>q.alive&&q.home===h.id).length,'备料拿走的口粮来自家庭余粮，至少保留三份每人');
need(!X.act(p,h,'prepare',k),'同人同日不能再领一套');day++;Object.assign(p,{x:c.x,y:c.y,energy:1});
need(X.act(p,h,'clear',k)&&p.annexKit213.wood===1&&!B.plots[h.id].ready,'真实携带的耗材抵田后施工第一班');day++;p.energy=1;
need(X.act(p,h,'clear',k)&&!p.annexKit213&&B.plots[h.id].ready,'第二班消耗第二木，原农具不重复扣/凭空返还');
delete B.plots[h.id];Object.assign(B.audit,{clears:0,tools:0,wood:0,kitLoads:0,implementWear:0});c.foodCap=cap;c.food=cap*.1;h.store=savedStore;hist.implement=oldImp;for(const [q,v] of houseTools)q.tools=v;p.tools=oldTool;p.wood=oldWood;p.food=initialKitFood;day++;p.energy=1;
Object.assign(p,{x:c.x,y:c.y});const beforeFields=B.audit.clears,wood=p.wood;
need(X.act(p,h,'clear',k)&&!B.plots[h.id].ready,'首个清垦工班只登记未完工');need(p.wood===wood-1&&p.tools===0,'首班实耗1木1工具');need(!X.act(p,h,'clear',k),'一名工人一天不能在副田重复劳动');day++;need(X.act(p,h,'clear',k)&&B.plots[h.id].ready&&p.wood===wood-2,'第二个真实工班完成、实耗第二份木');
const x=B.plots[h.id];need(c.foodCap===0&&c.food===0&&B.audit.clears===beforeFields+1,'野采土地改农田后不保留同时产两份粮的容量');
const offset=360,sow=farmPhenology170('mixed').sow;let startFood=p.food;
for(let i=0;i<4;i++){day=offset+sow+i;X.tick();p.energy=1;need(X.act(p,h,'sow',k),'农户自带实物播种 '+i);}
need(p.food===startFood-4&&x.sown===4&&x.seedBin===0,'4个播种单位真实自携粮被扣除');day++;p.energy=1;need(!X.act(p,h,'sow',k),'不可越过单个已开垦地面积');
for(const [name,d] of [['spring',50],['summer',110]])for(let i=0;i<4;i++){day=offset+d+i;p.energy=1;X.tick();need(X.act(p,h,name,k),'实际季节工作 '+name+i);}
need(x.spring===4&&x.summer===4,'春、夏工班分别实记');const oldPublic=t.stock.food,oldHome=h.store,oldFood=p.food;day=offset+farmPhenology170('mixed').harvest-1;p.energy=1;need(!X.act(p,h,'reap',k),'未到成熟期不可收');day++;X.tick();need(X.act(p,h,'reap',k),'到场完成一次秋收');need(x.lastGross>0&&eq(x.lastGross,x.foodBin+x.taxBin+x.seedBin),'总收=待取食粮+待运实物税+原地留种');
need(eq(t.stock.food,oldPublic)&&eq(h.store,oldHome)&&eq(p.food,oldFood),'地头收获不直接加国库、家仓、居民口粮');day++;p.energy=1;need(!X.act(p,h,'reap',k),'不能重收');const pre=x.foodBin;p.food=2;need(X.act(p,h,'pick',k)&&eq(pre-x.foodBin,p.food-2),'在田才可实际领取；田头库减=个人所得');const levy=x.taxBin;day++;p.energy=1;need(X.act(p,h,'carryTax',k)&&p.annexTax213.amount>0&&eq(t.stock.food,oldPublic),'实物税在途不算国库');const amt=p.annexTax213.amount;day++;p.energy=1;Object.assign(p,{x:t.x,y:t.y});need(X.act(p,h,'tax',k)&&!p.annexTax213&&eq(t.stock.food-oldPublic,amt),'到真实公库坐标后才入公仓');return {checks:out,capBefore:cap,wood:B.audit.wood,tools:B.audit.tools,sown:B.audit.seeds,shifts:B.audit.work,fieldGross:x.lastGross,heldSeed:x.seedBin,publicDelivery:amt,fieldFood:x.foodBin,previousLevy:levy};}
