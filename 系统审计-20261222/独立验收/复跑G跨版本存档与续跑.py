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
    g=json.loads((AUD/'候选G指纹.json').read_text(encoding='utf8'));m=g['G']; assert digest(json.dumps(m,sort_keys=True).encode())==g['bundle']=='744de7fcc8aedb97034d4cb2694befd864c03891e552e8653d744c7f5e6be520'
    result={'bundleG':g['bundle'],'checkpoint_sha256':digest(raw),'startDay':cp['world']['day'],'source':'冻结D/192地图/120人自然测试检查点','runUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'errors':[]}
    with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
        repo=Path(tmp)/'src';repo.mkdir();[shutil.copy2(p,repo/p.name) for p in ROOT.glob('*.css')]
        for k,v in m.items():
            paths=[AUD/'冻结G变更文件'/k,ROOT/k]
            p=next((f for f in paths if f.is_file() and digest(f.read_bytes())==v),None);assert p,k;shutil.copy2(p,repo/k)
        shutil.copy2(ROOT/'metricsWorker16.js',repo/'metricsWorker16.js')
        result['candidateSources']={k:digest((repo/k).read_bytes()) for k in ('transport.js','civilization.js','runtime16.js','metricsWorker16.js')}
        server.ROOT=repo;server.OBSERVATION_ROOT=Path(tmp)/'observe';threading.Thread(target=http.serve_forever,daemon=True).start();br=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        def new(st):
            ctx=br.new_context(viewport={'width':1280,'height':720});p=ctx.new_page();p.on('pageerror',lambda e:result['errors'].append(str(e)))
            p.goto(f'http://127.0.0.1:{http.server_port}/',wait_until='domcontentloaded',timeout=180000);p.wait_for_function('!restoring&&day>0',timeout=180000)
            p.evaluate("""s=>{running=false;valley3D?.enable(false);cancelPendingSave();restoreWorld(s);running=false;cancelPendingSave();}""",st)
            return p
        p=new(cp['world']);other=len(sys.argv)>1 and sys.argv[1]=='2028'
        ww=cp['world'];ww2=state(p)
        def principal(w):
            people={ids:v for ids,v in w['registry']};live=[people[i]for i in w['peopleIds']]
            return {'clock':[w['day'],w['randomState'],w['births'],w['deaths']],'people':[[v['id'],v['x'],v['y'],v.get('food'),v.get('money')]for v in live], 'towns':[[t['id'],t.get('stock',{})]for t in w['tribes']], 'buildings':[b['id']for b in w['buildings']], 'roads':w['roads'], 'rail':w['railways']}
        result['D_into_G_immediate']=compare(principal(ww),principal(ww2))
        if other:p.evaluate("()=>{$('seed').value=2028;$('initial').value=80;$('worldSize').value='96';init();running=false;cancelPendingSave()}");go(p,110)
        result['testSeed']=2028 if other else 2026;result['startDay']=measure(p)['day'];go(p,15);mid=state(p);mm=measure(p);q=new(mid)
        meta=mid.get('continuation183',{}); result['midContinuation']={k:(len(v) if isinstance(v,list) else v)for k,v in meta.items()}
        rest=state(q);rm=measure(q)
        result['midDay']=mid['day'];result['immediateMeasured']=compare(mm,rm);result['immediateState']=compare(mid,rest)
        checkpoints=[]
        for i in range(15):
            go(p,1);go(q,1);ll,rr=measure(p),measure(q);delta=compare(ll,rr)
            checkpoints.append({'day':ll['day'],'rng_equal':ll['rng']==rr['rng'],'economic_differences':[x for x in delta['different_top_keys'] if x!='logCount'],'population':[ll['pop'],rr['pop']]})
            if i==0:result['firstStep']=delta
        l=state(p);r=state(q);result['endDay']=l['day'];result['endMeasured']=compare(measure(p),measure(q));result['endState']=compare(l,r);result['daily']=checkpoints
        result['identicalAllEconomicObservables']=all(not k['economic_differences'] for k in checkpoints) and not [k for k in result['immediateMeasured']['different_top_keys']if k!='logCount']
        result['identicalNativeStateExceptLogs']=not (set(result['endState']['different_top_keys'])-{'logs','history','conversationLog'})
        br.close();http.shutdown()
    (HERE/('G_跨版本迁移与同版续跑_'+str(result['testSeed'])+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');print('D-RESUME',result['startDay'],result['midDay'],result['endDay'],result['identicalAllEconomicObservables'],result['immediateMeasured'],result['endMeasured'],result['endState']['different_top_keys'],flush=True)
if __name__=='__main__':main()
