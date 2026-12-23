"""Locate treasury writes in a disposable I world, without changing the simulation files."""
from pathlib import Path
import sys,json
D=Path(__file__).resolve().parent
ROOT=D.parents[1]
sys.path.insert(0,str(ROOT/'Evolution/tests'))
import baseline as b
TRACE=r"""()=>{
 const open=fiscalOpen161,close=fiscalClose161;
 let moves=new Map(),current=[],sums={},sample=[],other=0,count=0,abs=0,notes={},days=[],rows=0;
 fiscalOpen161=function(){
  open();moves.clear();
  for(const t of tribes){
   const s=t.stock, entries=[];let value=s.money;moves.set(t,entries);
   Object.defineProperty(s,'money',{configurable:true,enumerable:true,get(){return value},set(n){
    if(Math.abs(n-value)>1e-9){
     const stack=new Error().stack.split('\n').slice(2,5).map(x=>x.trim().replace(/http:\/\/127.0.0.1:\d+\//g,''));
     entries.push([stack.find(x=>!x.includes('moveCash'))||stack[0],+(n-value).toFixed(9)]);
    }value=n;
   }});
  }
 };
 fiscalClose161=function(){
  close();
  for(const [t,items] of moves){
    Object.defineProperty(t.stock,'money',{value:t.stock.money,writable:true,enumerable:true,configurable:true});
    const r=t.fiscal161.rows.at(-1);if(r?.day!==day)continue;
    rows++;
    for(const [k,n] of Object.entries(r.flows))notes[k]=(notes[k]||0)+n;
    const bad=Math.abs(r.other)>1e-7;
    if(bad){days.push([day,t.id,r.other]);other+=r.other;count++;abs+=Math.abs(r.other)}
    for(const [f,x] of items){
      const q=sums[f]??={n:0,net:0,badNet:0,first:[day,t.id,x]};q.n++;q.net+=x;if(bad)q.badNet+=x;
    }
    if(bad&&sample.length<2)sample.push({day,t:t.id,money:r.other,items,flows:r.flows,tax:r.personal,corporate:r.corporate,wages:r.wages,aid:r.aid,material:r.material});
  }
 };
 window.readTrace=()=>({day,other,count,abs,sums,sample,notes,rows,days});
}"""
def trace(seed,days):
    with b.browser_world() as (br,url):
        p=b.open_page(br,url,0,seed,120 if seed==2031 else 80,144 if seed==2031 else 96)
        p.evaluate(TRACE)
        for end in range(30,days+30,30):
            p.evaluate("n=>{while(day<n&&people.length)step();cancelPendingSave()}",min(end,days))
        assert not p.errors,p.errors
        r=p.evaluate("readTrace()")
        from natural import STEP
        r["final"]=p.evaluate(STEP,days)
        return r
if __name__=='__main__':
    data=trace(int(sys.argv[1]),int(sys.argv[2]))
    if '--record' in sys.argv:
        with (D/('before-'+sys.argv[1]+'.json')).open('x',encoding='utf8') as f:json.dump(data,f,ensure_ascii=False,indent=2)
    else:print(json.dumps(data,ensure_ascii=False))
