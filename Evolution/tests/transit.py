"""Exercise an actual naturally issued grain shipment across a save and duplicate receipt."""
from baseline import *
from backend.verify import verify

def main():
    with browser_world() as (b,url):
        p=open_page(b,url)
        row=p.evaluate("""async()=>{
          while(day<120&&!transport.loads.some(x=>x.ordersI))step();
          cancelPendingSave();const j=transport.loads.find(x=>x.ordersI);
          if(!j)throw Error('no natural grain order');
          const ok=saveWorld(false,true);await saveQueue;
          if(!ok)throw Error('not saved');
          return {day,id:j.id,ref:j.ordersI[0],n:j.amount,town:j.tribe};
        }""")
        p.click('#accountsButtonI')
        with p.expect_download() as info:
            p.click('#exportI')
        data=json.loads(info.value.path().read_text('utf8'))
        result=verify(data)
        assert result['grainInTransit']>=row['n']
        p.click('#closeI')
        after=p.evaluate("""async r=>{
          running=false;
          if(!await loadWorld(true))throw Error('not loaded');
          const load=transport.loads.find(j=>j.id===r.id);
          const dup=structuredClone(load);
          if(!load||!LedgerI.grainDue(load))throw Error('invalid restored manifest');
          while(day<r.day+45&&WorldI.state().pending[r.ref])step();
          cancelPendingSave();
          const w=WorldI.state();
          const delivery=w.events.filter(e=>e.ref===r.ref&&e.type==='grain.delivered');
          if(delivery.length!==1||w.pending[r.ref]||w.errors)throw Error('receipt count');
          const s=ensureStock(tribes.find(t=>t.id===r.town)),before=s.food;
          const total=w.sums.grainReceived;
          transport.loads.push(dup);receiveCargo();
          if(s.food!==before||total!==w.sums.grainReceived||transport.loads.includes(dup))throw Error('duplicate credited');
          return {day,before,after:s.food,received:delivery[0].received,ledgerErrors:w.errors,duplicateIgnored:true};
        }""",row)
        assert not p.errors,p.errors
        assert after['received']==row['n']
        out={'naturalOrder':row,'pythonCheck':result,'saveAndReplay':after}
        (APP/'evidence/transit.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
        print(out)
if __name__=='__main__':main()
