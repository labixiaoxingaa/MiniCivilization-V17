"""Actual page regression for the emergency-food decision; no player save or external model."""
import argparse
import json
import sys
import tempfile
import threading
from pathlib import Path
from diag_evolution import Quiet, server, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
FIXTURE=r"""baseline=>{
 running=false;valley3D?.enable(false);$('seed').value=2027;$('initial').value=80;$('worldSize').value=96;init();step();step();running=false;cancelPendingSave();
 const out=[],check=(name,ok)=>{if(!ok)throw Error(name);out.push(name)};
 const p=people.find(o=>o.alive&&o.age>=36&&tribeOf(o)&&!lineageInTransit(o)&&!campaignAssignment(o)),t=tribeOf(p);
 const reset=(x,y)=>{Object.assign(p,{x,y,alive:true,age:48,energy:1,health:90,food:0,money:0,hunger:1,home:null,tools:0,todayActions:[],transit10:null});
  cellAt(x,y).food=0;delete p.riverWork176;};
 const oldFirms=economy.firms;economy.firms=[];
 const shore=cells.find(c=>!c.water&&!c.building&&groundHeight(c.x,c.y)<=.45&&(!cellTribe(c)||allowedTrade14(t.id,cellTribe(c).id))&&
   [[-1,0],[1,0],[0,-1],[0,1]].some(([dx,dy])=>cellAt(c.x+dx,c.y+dy)?.water));
 check('river bank found',!!shore);reset(shore.x,shore.y);
 const available=[];riverChoice176(p,available);check('fish option is available in isolation',available.length===1);
 const initial=riverFoodBook176().landings, fishStock=()=>Object.values(riverFoodBook176().waters).reduce((v,x)=>v+x.stock,0);
 // Initialize candidate habitat cells before measuring changes due to harvest.
 const before=fishStock();act(p,config(),null,false,'eve');
 if(baseline){check('old urgent route bypasses available fishing',riverFoodBook176().landings===initial&&p.activity!=='捕鱼');}
 else {check('real urgent route catches fish',p.activity==='捕鱼'&&p.food>0&&riverFoodBook176().landings===initial+1);
  check('actual habitat stock transferred only once',Math.abs(before-fishStock()-p.food)<1e-7);
  const again=[];riverChoice176(p,again,true);check('no second catch in a day',again.length===0);
  p.age=12;delete p.riverWork176;p.food=0;const young=[];riverChoice176(p,young,true);check('minimum age retained',!young.length);}
 const pair=(()=>{for(const a of cells){if(a.water||a.building||groundHeight(a.x,a.y)>.45)continue;
  for(const e of walkingEdges[tileKey(a.x,a.y)]||[]){const b=cells[e.key];if(b&&!b.water&&!b.building&&a!==b&&dist(a,b)<=2&&transportLocalReachable(a,b,2))return [a,b];}}})();
 check('walkable pair found',!!pair);const [start,place]=pair;reset(start.x,start.y);
 const f={id:99001,name:'测试食品铺',sector:'food',tribe:t.id,x:place.x,y:place.y,stock:2,sales:0,money:0};economy.firms=[f];
 const price=quote(t,'food');p.money=price;const orders=lifeBook().orders.length;
 if(baseline){check('old shop not recognized from next tile',!onsiteFoodOffer28(p,t));}
 else {check('not an onsite sale before physical arrival',!onsiteFoodOffer28(p,t));
  act(p,config(),null,false,'eve');check('real urgent route walks to the affordable shop',commuteOnSite(p,f)&&p.activity==='前往食品铺');
  check('food and cash transfer exactly once',p.food===1&&f.stock===1&&Math.abs(f.money-price)<1e-8&&Math.abs(p.money)<1e-8);
  check('no shipment or duplicate credit',lifeBook().orders.length===orders&&f.sales===price);
  reset(start.x,start.y);p.money=price*.5;check('no purchase without budget',!walkFoodPurchase183(p,t)&&f.stock===1);
  p.money=price;p.transit10={};check('no purchase in transit',!walkFoodPurchase183(p,t)&&f.stock===1);p.transit10=null;
  f.stock=0;check('no purchase without inventory',!walkFoodPurchase183(p,t)&&p.money===price);
  f.stock=1;f.x=Math.min(W-1,start.x+10);check('no long distance transfer',!walkFoodPurchase183(p,t)&&f.stock===1&&p.money===price);}
 economy.firms=oldFirms;return out;
}"""

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--baseline',action='store_true');args=ap.parse_args()
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp)
  threading.Thread(target=http.serve_forever,daemon=True).start()
  browser=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);page=browser.new_page()
  if args.baseline:
   source=ROOT/'_backup-before-causal-audit-20261222'
   def intercept(route):
    url=route.request.url.split('?',1)[0];name=url.rsplit('/',1)[-1] or 'index.html'
    if name in {'index.html','valleyLife.js','origins11.js'}:route.fulfill(path=str(source/name),content_type='text/html; charset=utf-8' if name.endswith('html') else 'application/javascript; charset=utf-8')
    else:route.continue_()
   page.route('**/*',intercept)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:%d/'%http.server_port);page.wait_for_function('!restoring')
  print(json.dumps({'baseline':args.baseline,'checks':page.evaluate(FIXTURE,args.baseline),'errors':errors},ensure_ascii=False),flush=True);assert not errors
  browser.close();http.shutdown()
if __name__=='__main__':main()
