"""I with paid freight rail, archived D2190-2310 pair protocol. No player directory."""
from pathlib import Path
import ast,gzip,sys,json,hashlib
here=Path(__file__).resolve().parent
root=here.parents[1]
sys.path.insert(0,str(root/'Evolution/tests'))
import baseline as b
from natural import STEP
A=b.AUD
Q=A/'独立验收'
def read(p):return p.read_text('utf-8-sig')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run():
    prev=json.loads(read(Q/'G与货铁H-同世界配对.json'))
    cp=next((A/'万人自然阶梯/D-s2026-w192-i120/逐期完整世界').glob('*2190*.gz'))
    assert sha(cp)==prev['checkpointSHA256']
    world=json.loads(gzip.decompress(cp.read_bytes()))['world']
    snippets={n.targets[0].id:ast.literal_eval(n.value) for n in ast.parse(read(Q/'复跑G与货铁H配对.py')).body
              if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) and n.targets[0].id in ('snap','obs')}
    result={'startFile':cp.name,'sha':sha(cp),'snapshots':[],'railModule':sha(b.APP/'web/freightRailI.js')}
    with b.browser_world() as (br,url):
        p=b.open_page(br,url)
        p.evaluate("s=>{running=false;valley3D?.enable(false);cancelPendingSave();restoreWorld(s);running=false;cancelPendingSave()}",world)
        assert p.evaluate("typeof railProject216==='object'")
        p.evaluate(snippets['obs'])
        for d in (2190,2205,2235,2280,2310):
            p.evaluate("x=>{while(day<x)step();cancelPendingSave()}",d)
            z=p.evaluate(snippets['snap'])
            result['snapshots'].append(z)
            print(z['day'],z['pop'],z['rail'],z['mov']['byMode'].get('train'),file=sys.stderr,flush=True)
        result['pairedWithH']=[z==v for z,v in zip(result['snapshots'],prev['arms']['G+H']['snapshots'])]
        result['audit']=p.evaluate(STEP,2310)['audit']
        result['lines']=p.evaluate("()=>tribes.flatMap(t=>t.freightRail216?.completed||[])")
        result['ui']=p.evaluate("""()=>{render();$('accountsButtonI').click();$('accountsI').querySelector('[data-page="2"]').click();
          const text=$('accountsI').innerText; $('closeI').click();running=false;cancelPendingSave();
          return text.slice(text.indexOf('有偿货运铁路'),text.indexOf('有偿货运铁路')+135)}""")
        result['restore']=p.evaluate("""async()=>{const data=()=>JSON.stringify([tribes.map(t=>t.freightRail216),[...railways],WorldI.state(),transport.loads]);
          const a=data();if(!saveWorld(false,true))return false;await saveQueue;
          const ok=await loadWorld(true);running=false;cancelPendingSave();return ok&&a===data()}""")
        result['errors']=p.errors
    return result
if __name__=='__main__':
    r=run()
    s=json.dumps(r,ensure_ascii=False,indent=2)
    if '--record' in sys.argv:
        with (here/'rail-results.json').open('x',encoding='utf8') as f:f.write(s+'\n')
    else:print(s)
    assert not r['errors'] and not r['audit']['errors'] and r['restore'] and r['lines']
    assert '有偿货运铁路' in r['ui']
    assert r['snapshots'][-1]['mov']['byMode']['train']==dict(tickets=23,units=128,unitDays=128)
