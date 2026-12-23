"""Observe real seasonal household preorders; never changes eligibility, assets, people or random calls."""
from pathlib import Path
import argparse,json,hashlib,threading,tempfile
from diag_evolution import server,Quiet,sync_playwright
R=Path(__file__).resolve().parents[1];A=R/'系统审计-20261222'
PROBE=r"""()=>{window.ob183={eligible:0,actualOrders:0,units:0,paid:0,arrivedOrders:0,arrivedUnits:0,examples:[],errors:[],byId:{},seen:{}};const a=window.ob183;
const realRetail=window.retailCheckout,realPolicy=window.householdFoodPolicy,recv=window.receiveRetail;let rows=[];
window.retailCheckout=function(p,key,count,limit,offer){const v=lifeBook(),f=offer?.f;
const prev=f&&{p:p.money,s:f.money,stock:f.stock,hand:p.food,home:v.houses[p.home]?.store||0,orders:v.orders.length,approved:limit};const result=realRetail.apply(this,arguments);
if(prev&&result&&key==='food'&&v.orders.length===prev.orders+1){const o=v.orders.at(-1);rows.push({id:o.id,pid:p.id,home:p.home,day,unit:o.n,cost:o.amount,eta:o.eta-o.depart,protected:prev.approved,stockAfter:f.stock,buyerSpent:prev.p-p.money,firmReceived:f.money-prev.s,removed:prev.stock-f.stock,noImmediateIntake:Math.abs(p.food-prev.hand)<1e-7&&Math.abs((v.houses[p.home]?.store||0)-prev.home)<1e-7});}return result;};
window.householdFoodPolicy=function(groups){rows=[];const ret=realPolicy.apply(this,arguments),v=lifeBook();
for(const x of rows){const f=v.houses[x.home]?.foodDecision;if(f?.day!==day||f.kind!=='reserveOrder')continue;
if(a.byId[x.id])a.errors.push('duplicate paid order '+x.id);
if(x.unit<1||x.unit>3||x.eta<2||x.eta>3||x.stockAfter<4||x.cost>x.protected+1e-7||!x.noImmediateIntake||Math.abs(x.buyerSpent-x.cost)>1e-7||Math.abs(x.firmReceived-x.cost)>1e-7||Math.abs(x.removed-x.unit)>1e-7)a.errors.push('order mismatch '+x.id);
a.byId[x.id]=x.unit;a.actualOrders++;a.units+=x.unit;a.paid+=x.cost;if(a.examples.length<3)a.examples.push(x);}
return ret;};
window.receiveRetail=function(){const z=recv.apply(this,arguments),v=lifeBook();for(const r of v.trafficReceipts||[]){if(r.day!==day||!a.byId[r.id]||a.seen[r.id])continue;a.seen[r.id]=true;a.arrivedOrders++;a.arrivedUnits+=r.amount;if(Math.abs(r.amount-a.byId[r.id])>1e-7)a.errors.push('receipt mismatch '+r.id);}return z;};}"""
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--profile',choices=['D','E','F'],default='D');ap.add_argument('--days',type=int,default=360);args=ap.parse_args();prof=args.profile
 m=json.loads((A/'120人灾年-隔离提前订粮试验.json').read_text(encoding='utf8'))['source_files'] if prof=='D' else json.loads((A/('候选'+prof+'指纹.json')).read_text(encoding='utf8'))[prof];o=A/('冻结'+prof+'变更文件');assets={}
 for k,h in m.items():
  p=o/k if (o/k).is_file() else R/k;b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==h,k;assets[k]=b
 with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
  server.OBSERVATION_ROOT=Path(tmp);threading.Thread(target=http.serve_forever,daemon=True).start();b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   k=r.request.url.split('?')[0].rsplit('/',1)[-1] or 'index.html'
   if k in assets:r.fulfill(body=assets[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8')
   else:r.continue_()
  p.route('**/*',route);p.goto(f'http://127.0.0.1:{http.server_port}/');p.wait_for_function('!restoring');p.evaluate("()=>{running=false;valley3D?.enable(false);$('seed').value=2026;$('initial').value=120;$('worldSize').value=96;init();running=false;cancelPendingSave();}");p.evaluate(PROBE)
  for end in range(30,args.days+30,30):p.evaluate("end=>{while(day<end&&people.length)step();cancelPendingSave()}",min(args.days,end))
  x=p.evaluate("()=>{const {seen,byId,...s}=window.ob183;return {day,pop:people.length,sourceBook:lifeBook().seasonPreorder183,tracked:s,openOrders:lifeBook().orders.filter(o=>byId[o.id]).map(o=>({id:o.id,n:o.n,blocked:!!o.blocked})),pendingOrReturned: Object.keys(byId).filter(id=>!seen[id]).length}}")
  x.update(profile=prof,pageErrors=errors);o=A/'独立验收'/(prof+'真实预购逐笔签收.json');o.write_text(json.dumps(x,ensure_ascii=False,indent=2),encoding='utf8')
  s=x['tracked'];book=x['sourceBook'];assert not errors and not s['errors'] and s['actualOrders']>0 and s['arrivedOrders']>0 and s['actualOrders']==book['orders'] and s['units']==book['units'] and abs(s['paid']-book['paid'])<1e-6
  print('Orders/real receipts/units/paid',s['actualOrders'],s['arrivedOrders'],s['units'],s['arrivedUnits'],s['paid'],flush=True);b.close();http.shutdown()
if __name__=='__main__':main()

