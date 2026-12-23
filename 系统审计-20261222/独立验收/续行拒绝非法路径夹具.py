"""D/192已生成测试世界，两支同源短程：15+15 与中点原生存读+15。不读写玩家存档。"""
from pathlib import Path
import hashlib,tempfile,shutil,threading,sys,gzip,json,time,datetime,collections
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[1];AUD=HERE.parent
sys.path.insert(0,str(ROOT/'tests'));from diag_evolution import Quiet,server,sync_playwright
def digest(b):return hashlib.sha256(b).hexdigest()
def diff(a,b,limit=5):
    out=[]
    def detail(p,x,y):
        if len(out)>=limit or x==y:return
        if type(x)!=type(y):out.append([p,type(x).__name__,type(y).__name__]);return
        if isinstance(x,dict):
            for k in sorted(set(x)|set(y)):
                if k not in x or k not in y:out.append([p+'.'+k, n if (n:='present' if k in x else 'absent') else '', 'present' if k in y else 'absent'])
                else:detail(p+'.'+str(k),x[k],y[k])
                if len(out)>=limit:break
        elif isinstance(x,list):
            if len(x)!=len(y):out.append([p+'.length',len(x),len(y)])
            for i,(u,v) in enumerate(zip(x,y)):
                if len(out)>=limit:break
                detail(p+'['+str(i)+']',u,v)
        else:out.append([p,str(x)[:100],str(y)[:100]])
    detail('$',a,b);return out
def measure(pg):
    return pg.evaluate("""()=>{const m=people.filter(p=>p.alive),ts=activeTribes(),sum=(a,k)=>a.reduce((v,x)=>v+(Number(x[k])||0),0);return {day,rng:random.state(),pop:m.length,births,deaths,incoming:economy.newcomers||0,tech:techDiscoveries,ids:m.map(p=>p.id),residents:{cash:sum(m,'money'),food:sum(m,'food'),tools:sum(m,'tools')},treasuries:ts.map(t=>[t.id,t.stock?.money||0,t.stock?.food||0,t.stock?.wood||0]),firms:economy.firms.map(f=>[f.id,f.sector,f.money,f.stock,f.inputs,f.output,f.shifts,f.profit]),transport:transport.loads.map(j=>[j.id,j.amount,j.resource,j.remaining||0]),education:economy.education145?.lessonSeats||0,utilities:economy.utilities10&&[economy.utilities10.waterDelivered,economy.utilities10.powerDelivered],logCount:logs.length};}""")
def state(pg):return json.loads(pg.evaluate('JSON.stringify(worldSnapshot())'))
def compare(x,y):return {'different_top_keys':[k for k in sorted(set(x)|set(y)) if x.get(k)!=y.get(k)],'examples':diff(x,y,14)}
def go(pg,n):
    pg.evaluate("""n=>{for(let i=0;i<n;i++)step();cancelPendingSave();}""",n)
def main():
    path=HERE/'D_750日复现快照.gz';raw=path.read_bytes();cp=json.loads(gzip.decompress(raw));m=json.loads((HERE/'隔离D入口指纹.json').read_text(encoding='utf8'))['D']; assert all(m.get(k)==v for k,v in cp['profile'].items() if k in m)
    result={'checkpoint_sha256':digest(raw),'startDay':cp['world']['day'],'source':'冻结D/192地图/120人自然测试检查点','runUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'errors':[]}
    with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
        repo=Path(tmp)/'src';repo.mkdir();[shutil.copy2(p,repo/p.name) for p in ROOT.glob('*.css')]
        for k,v in m.items():
            paths=[AUD/'冻结D变更文件'/k,HERE/'冻结C变更文件'/k,ROOT/k]
            p=next((f for f in paths if f.is_file() and digest(f.read_bytes())==v),None);assert p,k;shutil.copy2(p,repo/k)
        [shutil.copy2(HERE/'隔离续行候选'/k,repo/k) for k in ('transport.js','civilization.js','runtime16.js')];shutil.copy2(ROOT/'metricsWorker16.js',repo/'metricsWorker16.js')
        result['candidateSources']={k:digest((repo/k).read_bytes()) for k in ('transport.js','civilization.js','runtime16.js','metricsWorker16.js')}
        server.ROOT=repo;server.OBSERVATION_ROOT=Path(tmp)/'observe';threading.Thread(target=http.serve_forever,daemon=True).start();br=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        def new(st):
            ctx=br.new_context(viewport={'width':1280,'height':720});p=ctx.new_page();p.on('pageerror',lambda e:result['errors'].append(str(e)))
            p.goto(f'http://127.0.0.1:{http.server_port}/',wait_until='domcontentloaded',timeout=180000);p.wait_for_function('!restoring&&day>0',timeout=180000)
            p.evaluate("""s=>{running=false;valley3D?.enable(false);cancelPendingSave();restoreWorld(s);running=false;cancelPendingSave();}""",st)
            return p
        p=new(cp['world']);other=len(sys.argv)>1 and sys.argv[1]=='2028'
        if other:p.evaluate("()=>{$('seed').value=2028;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave()}");go(p,110)
        result['testSeed']=2028 if other else 2026;result['startDay']=measure(p)['day'];go(p,15);mid=state(p);mm=measure(p);q=new(mid)
        meta=mid.get('continuation183',{}); result['midContinuation']={k:(len(v) if isinstance(v,list) else v)for k,v in meta.items()}
        result['controls']=q.evaluate("()=>{const s=journeySave183(),sample=s.routes.find(r=>r.path.length>=3&&r.level<=1);if(!sample)throw Error('no natural ongoing walk');const p=registry.get(sample.id),go=(z)=>{routeMemory=new WeakMap();journeyRestore183(z);return !!routeMemory.get(p);},mk=(r)=>({...s,routes:[r],orders:[],cool:[]});const result={validAccepted:go(mk(sample)),oldSaveRejected:!go(null),otherArchiveRejected:!go({...mk(sample),archive:s.archive+'bad'}),staleDayRejected:!go({...mk(sample),day:s.day-1}),wrongGraphRejected:!go({...mk(sample),graph:'broken'}),deadOrUnknownIdRejected:!go(mk({...sample,id:-999})),wrongFromRejected:!go(mk({...sample,from:sample.end})),wrongDestinationRejected:!go(mk({...sample,end:sample.from})),nonadjacentStepRejected:!go(mk({...sample,path:[sample.from,-123,sample.end]})),cycleRejected:!go(mk({...sample,path:[sample.from,sample.from,...sample.path.slice(1)]}))};const a=sample.path[0],b=sample.path[1],org=transport.trialClosure;transport.trialClosure={a,b};result.closedBeforeLoadRejected=!go(mk(sample));if(org)transport.trialClosure=org;else delete transport.trialClosure;\nconst ok=go(mk(sample));transport.trialClosure={a,b};const c=cells[sample.end],before=[p.x,p.y];moveToward(p,c.x,c.y);result.closedAfterLoadStopped=ok&&p.x===before[0]&&p.y===before[1]&&!routeMemory.get(p);if(org)transport.trialClosure=org;else delete transport.trialClosure;\nreturn {nativeSnapshotDay:s.day,actor:p.id,samplesAvailable:s.routes.length,result};}")
        result['allPass']=all(result['controls']['result'].values())
        br.close();http.shutdown()
    (HERE/'续行拒绝非法路径夹具.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');print(result['allPass'],result['controls'],flush=True)
if __name__=='__main__':main()
