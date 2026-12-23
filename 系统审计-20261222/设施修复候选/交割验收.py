# -*- coding:utf-8 -*-
"""真实入口的同址/断路/实际运单测试。仅在临时浏览器中替换 society.js，不写游戏存档。
运行前已经安装 Playwright 和 Edge（与项目原有 tests 相同）。
"""
from pathlib import Path
import sys,tempfile,threading,json,hashlib
from urllib.parse import urlparse
D=Path(__file__).resolve().parent;ROOT=D.parents[1]
sys.path.insert(0,str(ROOT))
import server
from playwright.sync_api import sync_playwright
class Quiet(server.Handler):
    def log_message(self,*a): pass
CHECK=r"""()=>{
 const near=(a,b)=>Math.abs(a-b)<1e-8,ok=(v,msg)=>{if(!v)throw Error(msg)};
 for(let i=0;i<48;i++)step();running=false;cancelPendingSave();
 const f=economy.firms.find(x=>x.sector==='food'),t=f&&tribes.find(q=>q.id===f.tribe);ok(f&&t,'natural food company and treasury');
 const p=livingMembers(t).find(x=>x.age>=30),s=ensureStock(t);ok(p,'eligible real resident');
 const different=q=>q.x!==t.x||q.y!==t.y;
 const realRoad=q=>different(q)&&!cellAt(q.x,q.y)?.water&&(!cellAt(q.x,q.y)?.building||cellAt(q.x,q.y)?.building!==cellAt(t.x,t.y)?.building)&&streetFreightPlan(q,t)?.path?.length>=2;
 const road=[f,...buildings,...cells.filter(c=>roads.has(c.key??tileKey(c.x,c.y)))].find(realRoad);
 const blocked=cells.find(q=>!q.water&&!q.building&&dist(q,t)>25&&!streetFreightPlan(q,t)&&(!t.knowledge.includes('rail')||!streetFreightPlan(q,t,'rail')));
 ok(road&&blocked,'actual connected and disconnected sites');
 const onRoad={x:road.x,y:road.y};
 function trial(site,receipt){
  transport.loads=[];Object.assign(f,{x:site.x,y:site.y,stock:8,money:10,maintenance:true,wage:1.1,shifts:0,posts:2,cost:0});Object.assign(p,{x:site.x,y:site.y,walkout:null});Object.assign(finance(p),{job:f.id,contract25:{state:'在岗'},paid:0});const cash0=p.money,grain0=s.food;shift(p,f);
  const delta=x=>+x.toFixed(8);const awaiting=()=>transport.loads.filter(j=>j.tribe===t.id&&j.resource==='food'&&j.from===f.name);
  const out={source:f.stock,atPayment:delta(s.food-grain0),wage:delta(p.money-cash0),firmSpend:delta(10-f.money),shifts:f.shifts,orders:awaiting().length,dispatched:delta(totalOf(awaiting(),j=>j.amount)),blockedLogged:(f.dispatchNoRouteDays||[]).includes(day)};
  if(receipt){
   const beforeDay=day;
   for(let n=0;n<120&&awaiting().length;n++){day++;fiscalOpen161();receiveCargo();fiscalClose161();}
   const delivered=s.food-grain0;
   ok(!awaiting().length&&near(delivered,2),'real delivery within 120 simulated days; delta='+delivered);
   receiveCargo();out.atReceipt=delta(s.food-grain0);out.elapsed=day-beforeDay;out.unloadedOnce=near(s.food-grain0,delivered);ok(out.unloadedOnce,'no duplicate credit');
  }return out;
 }
 const oldBranch=shift.toString().includes('else if(pickup||localHandoff)');
 const no=trial(blocked,false),co=trial(t,false),go=trial(onRoad,true);
 if(oldBranch){ok(no.source===6&&no.atPayment===2&&no.wage===1.1&&no.orders===0,'old erroneous credit');}
 else{ok(no.source===8&&no.atPayment===0&&no.wage===0&&no.firmSpend===0&&no.shifts===0&&no.orders===0&&no.blockedLogged,'reject failed delivery, retain route signal');}
 ok(co.source===6&&co.atPayment===2&&co.wage===1.1&&co.orders===0&&co.shifts===1,'legitimate co-location');
 ok(go.source===6&&go.atPayment===0&&go.wage===1.1&&go.firmSpend===1.1&&go.orders>0&&go.dispatched===2&&go.atReceipt===2&&go.shifts===1,'real nonlocal consignment');
 return {oldBranch,town:t.id,firm:f.id,blocked:[blocked.x,blocked.y],depot:[t.x,t.y],route:[onRoad.x,onRoad.y],noRoute:no,sameSite:co,dispatchAndReceive:go};
}"""
def main():
    observed=[]
    with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as w:
        server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start()
        b=w.chromium.launch(channel='msedge',args=['--disable-gpu'])
        for v,p in [('original',ROOT/'society.js'),('candidate',D/'society.js')]:
            source=p.read_bytes();ctx=b.new_context(viewport={'width':1280,'height':720});pg=ctx.new_page();errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.route('**/society.js*',lambda r:r.fulfill(body=source,content_type='application/javascript; charset=utf-8'))
            pg.goto('http://127.0.0.1:%d/'%http.server_port);pg.wait_for_timeout(800)
            pg.evaluate("running=false;valley3D?.enable(false);cancelPendingSave()")
            pg.evaluate("()=>{$('seed').value=2026;$('initial').value=80;$('worldSize').value='96';init();step();step();running=false;cancelPendingSave()}")
            res=pg.evaluate(CHECK);assert not errs,errs
            observed.append(dict(variant=v,sha256=hashlib.sha256(source).hexdigest(),result=res,errors=errs));ctx.close()
        b.close();http.shutdown()
    print(json.dumps(observed,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
