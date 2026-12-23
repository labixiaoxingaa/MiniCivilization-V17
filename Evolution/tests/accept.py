"""Order replay, negative controls, distinct RNG streams, storage, UI and external verification."""
from baseline import *
from backend.verify import verify
import copy

def ui(p):
    p.evaluate("()=>{render();running=true;document.getElementById('accountsButtonI').click()}")
    assert p.evaluate("()=>!running && document.getElementById('accountsI').open")
    before=p.evaluate("()=>JSON.stringify(WorldI.state())")
    buttons=p.locator('#accountsI nav button')
    assert buttons.count()==6
    for n in range(6):
        buttons.nth(n).click(timeout=6000)
        assert p.locator('#accountsI .i-body').inner_text()
    for w,h in [(1440,900),(960,630),(420,760)]:
        p.set_viewport_size({'width':w,'height':h})
        assert p.evaluate("()=>{let r=$('accountsI').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}")
    p.set_viewport_size({'width':1440,'height':900})
    buttons.nth(2).click()
    p.select_option('#iGroup','grain')
    p.locator('#accountsI details summary').first.click()
    assert p.locator('#accountsI details[open]').count()==1
    with p.expect_download(timeout=10000) as info:
        p.click('#exportI')
    data=json.loads(info.value.path().read_text('utf8'))
    assert before==p.evaluate("()=>JSON.stringify(WorldI.state())")
    verified=verify(data)
    altered=copy.deepcopy(data)
    altered['ledger']['sums']['grainReceived']+=1
    try:verify(altered)
    except ValueError:pass
    else:raise AssertionError('unnoticed grain mismatch')
    p.evaluate("()=>$('closeI').click()")
    p.wait_for_function("running",timeout=3000)
    p.evaluate("()=>{running=false;cancelPendingSave()}")
    assert not p.errors,p.errors
    return {'pages':6,'viewports':3,'export':verified,'badGrainRejected':True,'readOnlyLedger':True}

def continuation(p):
    result=p.evaluate("""async()=>{
      running=false;cancelPendingSave();
      const w=WorldI.state(),prior=random.state(),n=random.calls();
      const saved=JSON.stringify(w.streams),right=WorldI.draw('model-test');
      w.streams=JSON.parse(saved);WorldI.draw('research-test');
      if(WorldI.draw('model-test')!==right||random.state()!==prior||random.calls()!==n)throw Error('interference');
      w.streams=JSON.parse(saved);
      const from=day;
      if(!saveWorld(false,true))throw Error('store failed');
      await saveQueue;
      const backend=localStorage.getItem(SAVE_KEY)===BIG_WORLD?'IndexedDB':'localStorage';
      const run=()=>{for(let i=0;i<15;i++)step();cancelPendingSave();return JSON.stringify(worldSnapshot())};
      const first=run();
      if(!await loadWorld(true)||day!==from)throw Error('reload failed');
      const second=run(),a=JSON.parse(first),b=JSON.parse(second);
      return {from,to:day,backend,identical:first===second,diff:Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k])),
       sameRandom:a.randomState===b.randomState&&a.randomCallsI===b.randomCallsI,errors:WorldI.state().errors,isolatedStreams:true};
    }""")
    print('resume',result,flush=True)
    assert not result['errors'] and result['sameRandom'] and result['identical'],result
    return result

def replay(p):
    r=materials_probe(p)
    assert r['afterRepeat']==1 and r['replayedLedger']==2 and r['stockAfterCancelReplay']==4
    src=(AUD/'高阶工业采购候选/jointG_receipt214.js').read_text('utf8')
    start=src[:src.index(" const positive=variant")]
    js=start+""" reset(20);buy();
      const o=shipments16().active[0],copy=JSON.parse(JSON.stringify(o)),money0=ensureStock(t).money;
      if(delivery16(copy)!==false)throw Error('detached');
      day++;
      shipments16().active.push(copy);
      shipments16().active=shipments16().active.filter(delivery16);
      ok(!shipments16().active.length&&amount16(t,'steel')===1&&o.money===0,'duplicate queued');
      const sellerAfter=ensureStock(s).money;
      shipments16().active=[copy];
      day++;
      shipments16().active=shipments16().active.filter(delivery16);
      ok(!shipments16().active.length&&near(ensureStock(s).money,sellerAfter)&&amount16(t,'steel')===1,'replayed cloned prepayment');
      reset(20);buy();
      const cancelled=shipments16().active[0],stale=structuredClone(cancelled);
      diplomacy[pairKey(s.id,t.id)].embargo14=true;
      day++;
      shipments16().active=shipments16().active.filter(delivery16);
      const after=ensureStock(t).money;
      shipments16().active=[stale];day++;
      shipments16().active=shipments16().active.filter(delivery16);
      ok(b.inventory.steel===4&&near(after,ensureStock(t).money)&&cancelled.money===0,'repeat reversal');
      return {duplicateCopy:true,refundOnce:true,stock:b.inventory.steel};
    }"""
    return {'baselineReplay':r,'stale':p.evaluate(js,'candidate')}

def boundaries(p):
    return p.evaluate("""()=>{
     const assert=(x,s)=>{if(!x)throw Error(s)},w=WorldI.state();
     const prior=w.serial;
     for(let i=0;i<510;i++)WorldI.post('test',{ref:'T'+i});
     assert(w.events.length===400&&w.serial===prior+510,'retention');
     const repeated=WorldI.close();assert(!repeated,'repeat close');
     let illegal=false;
     try{WorldI.enter('night')}catch(e){illegal=true}
     assert(illegal,'invalid phase');
     WorldI.open();assert(!saveWorld(false,true),'midday write');
     let duplicate=false;try{WorldI.open()}catch{duplicate=true}assert(duplicate,'double begin');
     return {maxDetails:w.events.length,total:w.serial,duplicate,illegal,closedOnce:true,middaySaveBlocked:true};
    }""")

def main():
    out={}
    with browser_world() as (b,url):
        p=open_page(b,url,60)
        out['ui']=ui(p);print(out['ui'],flush=True)
        out['small']=continuation(p)
        out['replay']=replay(p)
        p.context.close()
        p=open_page(b,url,32,2031,120,192)
        out['large']=continuation(p)
        assert out['large']['backend']=='IndexedDB'
        out['negative']=boundaries(p)
        assert not p.errors,p.errors
        p.context.close()
    (APP/'evidence/acceptance.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
    print('PASS')
if __name__=='__main__':main()
