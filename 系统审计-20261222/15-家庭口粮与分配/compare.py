"""Follow a verified G checkpoint in an isolated browser with no mutations to player saves."""
from pathlib import Path
from urllib.parse import urlsplit
import argparse, json, gzip, threading, tempfile, sys
D=Path(__file__).resolve().parent
A=D.parent
R=A.parent
sys.path.insert(0,str(R/'tests'))
from diag_evolution import Quiet,server,sync_playwright
from natural_ladder183 import SNAP,G_METRICS
G=A/'万人自然阶梯/G-s2026-w192-i120'
from bundle import sha,sources,overlay
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('start',type=int)
    ap.add_argument('days',type=int)
    ap.add_argument('name')
    mode=ap.add_mutually_exclusive_group()
    mode.add_argument('--trial',choices=['early','wage','share','local','autumn'])
    mode.add_argument('--farm',action='store_true')
    ap.add_argument('--seed',type=int,default=2026)
    ap.add_argument('--land',action='store_true')
    ap.add_argument('--fixture',action='store_true')
    args=ap.parse_args()
    if not args.name.replace('_','').replace('-','').isalnum() or args.days<0:ap.error('bad filename or duration')
    if args.fixture and not args.farm:ap.error('fixture requires --farm')
    dest=D/(args.name+'.json')
    if dest.exists():raise FileExistsError(dest)
    bs,meta=sources()
    if args.farm:
        bs['index.html']=overlay(bs['index.html'])
    if args.trial=='autumn':
        sys.path.insert(0,str(D/'试验留档'))
        from autumn import overlay as original
        bs['index.html']=original(bs['index.html'])
    elif args.trial:
        js=(D/'试验留档'/(args.trial+'.js')).read_bytes()
        assert b'</script' not in js and bs['index.html'].count(b'</body>')==1
        bs['index.html']=bs['index.html'].replace(b'</body>',b'<script>\n'+js+b'\n</script>\n</body>')
    start=args.start
    ws=None
    if start:
        f=G/'最近世界.json.gz' if start==4590 else next((G/'关键自然世界').glob(f'G-D{start}-*.json.gz'))
        raw=f.read_bytes()
        if start==4590 and sha(raw)!='dd06d6539afa6f9326eb7254e9d24bef955eb6e8fa6907e3a9ed4cea2eebcdb3':
            raise ValueError('The latest G checkpoint has changed. Restore the matching research snapshot first.')
        ck=json.loads(gzip.decompress(raw))
        assert ck['profile']==meta['G'] and ck['world']['day']==start
        ws=json.dumps(ck['world'],ensure_ascii=False,separators=(',',':')).encode()
    out={'mode':'spring' if args.farm else args.trial or 'G','parent':meta['bundle'],'index':sha(bs['index.html']),'world':sha(raw) if ws else None,'seed':args.seed if not ws else 2026,'target':start+args.days,'rows':[],'errors':[],'complete':False}
    with tempfile.TemporaryDirectory() as tmp, server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
        server.OBSERVATION_ROOT=Path(tmp)
        threading.Thread(target=http.serve_forever,daemon=True).start()
        b=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        p=b.new_page()
        p.on('pageerror',lambda e:out['errors'].append(str(e)))
        def route(r):
            k=urlsplit(r.request.url).path.lstrip('/') or 'index.html'
            if k=='world.json':return r.fulfill(body=ws,content_type='application/json')
            if k in bs:return r.fulfill(body=bs[k],content_type='text/html; charset=utf-8' if k=='index.html' else 'application/javascript; charset=utf-8')
            r.continue_()
        p.route('**/*',route)
        p.goto(f'http://127.0.0.1:{http.server_port}/',wait_until='domcontentloaded',timeout=120000)
        p.wait_for_function('!restoring',timeout=120000)
        p.evaluate("""async ([resume,seed])=>{
            running=false;valley3D?.enable(false);
            if(resume)restoreWorld(await (await fetch('/world.json')).json());
            else{$('seed').value=seed;$('initial').value=80;$('worldSize').value=96;init();}
            running=false;cancelPendingSave();
            window.ladder183={misses:0,rdays:0};
        }""",[bool(ws),args.seed])
        if ws:assert p.evaluate('[day,people.length,random.state()]')==[start,len(ck['world']['peopleIds']),ck['world']['randomState']]
        if args.land:
            row=p.evaluate((D/'land.js').read_text('utf8'))
            assert not out['errors'] and row['rng']==p.evaluate('random.state()')
            dest.write_text(json.dumps(dict(out,land=row,complete=True),ensure_ascii=False,indent=2),'utf8')
            print(row['day'],len(row['owners']),flush=True)
            b.close()
            http.shutdown()
            return
        if args.fixture:
            result=p.evaluate((D/'farm_fixture.js').read_text('utf8'))
            assert not out['errors'],out
            result['index']=out['index']
            dest.write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf8')
            print(result,flush=True)
            b.close()
            http.shutdown()
            return
        p.evaluate((D/'observe.js').read_text('utf8'))
        while True:
            row=p.evaluate(SNAP)
            row['development']=p.evaluate(G_METRICS)
            row['diet']=p.evaluate('diet218')
            row['meals']=p.evaluate('economy.meals218||null')
            row['battleDeaths']=p.evaluate('[...registry.values()].filter(p=>p.deathDay&&p.fatalBattle17===p.deathDay).length')
            row['field']=p.evaluate('()=>({audit:economy.fieldExpansion213?.audit,plots:economy.fieldExpansion213?.plots,packs:people.filter(p=>p.trip218).map(p=>[p.id,p.trip218]),kits:people.filter(p=>p.annexKit213).map(p=>[p.id,p.annexKit213])})')
            out['rows'].append(row)
            assert not out['errors'] and not row['foreignModelRequests'] and row['population']==(120 if ws else 80)+row['births']-row['deaths']+row['newcomers'],out['errors']
            out['complete']=row['day']>=out['target']
            tmpfile=dest.with_suffix('.tmp')
            tmpfile.write_text(json.dumps(out,ensure_ascii=False,indent=1),'utf8')
            tmpfile.replace(dest)
            print(args.name,row['day'],row['population'],row['missed'],row['diet']['loss'],flush=True)
            if out['complete']:break
            p.evaluate("""n=>{for(let i=0;i<n;i++){
              step();cancelPendingSave();ladder183.rdays+=people.length;
              for(const p of people){const m=p.lastMeal28;if(m?.day===day&&m.eaten+1e-8<m.required)ladder183.misses++;}
            }}""",min(30 if ws else 100,out['target']-row['day']))
        b.close()
        http.shutdown()
if __name__=='__main__':main()
