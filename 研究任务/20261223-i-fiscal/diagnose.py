"""Read-only 360-day treasury attribution across the three comparable I seeds."""
from pathlib import Path
import json, sys

D = Path(__file__).resolve().parent
ROOT = D.parents[1]
sys.path.insert(0, str(ROOT / 'Evolution/tests'))
import baseline as b

TRACE = r"""()=>{
 const open=fiscalOpen161, close=fiscalClose161, note=fiscalNote161;
 let entries=new Map(), rows=[], rejected=[], notes=[];
 const sum=arr=>arr.reduce((a,x)=>a+x,0);
 const siteOf=()=>new Error().stack.split('\n').map(x=>x.trim().replace(/http:\/\/127\.0\.0\.1:\d+\//g,''))
   .find(x=>/\.js:\d+/.test(x)&&!x.includes('moveCash')&&!x.includes('fiscalNote161')&&!x.includes('siteOf'))||'';
 fiscalOpen161=function(){
  open(); entries.clear();
  for(const t of tribes){
   const s=t.stock, items=[]; entries.set(t,items);
   let value=s.money;
   Object.defineProperty(s,'money',{configurable:true,enumerable:true,get(){return value},set(n){
    const d=n-value;
    if(Math.abs(d)>1e-9)items.push([siteOf(),+d.toFixed(9)]);
    value=n;
   }});
  }
 };
 fiscalNote161=function(t,kind,amount){
  const before=t?.fiscal161?.open?.flows?.[kind]||0;
  const ret=note(t,kind,amount);
  const after=t?.fiscal161?.open?.flows?.[kind]||0;
  const accepted=after-before;
  if(Math.abs(accepted)<1e-9 && Number.isFinite(amount) && amount && t?.fiscal161?.open?.day!==day)
   rejected.push([day,t?.id,kind,+amount.toFixed(9)]);
  else if(accepted)notes.push([day,t?.id,kind,+accepted.toFixed(9),siteOf()]);
  return ret;
 };
 fiscalClose161=function(){
  close();
  for(const [t,items] of entries){
   Object.defineProperty(t.stock,'money',{value:t.stock.money,writable:true,enumerable:true,configurable:true});
   const r=t.fiscal161.rows.at(-1);if(r?.day!==day)continue;
   const reported=r.personal+r.corporate-r.aid-r.material-r.wages+sum(Object.values(r.flows));
   const delta=sum(items.map(x=>x[1]));
   const bad=Math.abs(r.other)>1e-7;
   if(bad)rows.push({day,town:t.id,other:+r.other.toFixed(9),delta:+delta.toFixed(9),
    reported:+reported.toFixed(9),check:+(delta-reported-r.other).toFixed(9),
    tax:r.personal,corporate:r.corporate,aid:r.aid,material:r.material,wages:r.wages,
    flows:r.flows,items});
  }
 };
 window.readDiag=()=>({day,pop:people.length,badRows:rows.length,
  badAbs:+sum(rows.map(x=>Math.abs(x.other))).toFixed(6),
  badNet:+sum(rows.map(x=>x.other)).toFixed(6),rejected,rows,notes});
}"""

def diagnose(seed, days):
    with b.browser_world() as (br, url):
        p = b.open_page(br, url, 0, seed, 120 if seed == 2031 else 80, 144 if seed == 2031 else 96)
        p.evaluate(TRACE)
        for end in range(60, days + 60, 60):
            p.evaluate("n=>{while(day<n&&people.length)step();cancelPendingSave()}", min(end, days))
            print('diagnose', seed, p.evaluate('()=>day'), flush=True)
        assert not p.errors, p.errors
        return p.evaluate("readDiag()")


if __name__ == '__main__':
    seed = int(sys.argv[1])
    days = int(sys.argv[2])
    data = diagnose(seed, days)
    out = D / f'diag-{seed}-{days}.json'
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', 'utf8')
    print('wrote', out, 'badRows', data['badRows'], 'badAbs', data['badAbs'], 'badNet', data['badNet'], 'rejected', len(data['rejected']))
