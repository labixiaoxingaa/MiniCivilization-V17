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
    evidence=json.loads((HERE/'D_检查点续跑一致性.json').read_text(encoding='utf8'));sha=evidence['checkpoint_sha256']
    wd=AUD/'万人自然阶梯'/'D-s2026-w192-i120'
    paths=[HERE/'D_750日复现快照.gz',wd/'最近世界.json.gz',wd/'上一世界.json.gz'];found=None
    for path in paths:
        if path.is_file():
            blob=path.read_bytes()
            if digest(blob)==sha:found=blob;break
    if found is None: raise RuntimeError('原750日样本已滚动，不得冒充相同断点')
    if not paths[0].exists():paths[0].write_bytes(found)
    cp=json.loads(gzip.decompress(found));m=json.loads((HERE/'隔离D入口指纹.json').read_text(encoding='utf8'))['D']
    res={'origin_day':cp['world']['day'],'checkpoint_sha256':sha,'errors':[]}
    with tempfile.TemporaryDirectory() as tmp,server.WorldServer(('127.0.0.1',0),Quiet) as http,sync_playwright() as pw:
        repo=Path(tmp)/'src';repo.mkdir();[shutil.copy2(p,repo/p.name) for p in ROOT.glob('*.css')]
        for k,v in m.items():
            files=[AUD/'冻结D变更文件'/k,HERE/'冻结C变更文件'/k,ROOT/k];p=next((x for x in files if x.is_file() and digest(x.read_bytes())==v),None);assert p,k;shutil.copy2(p,repo/k)
        server.ROOT=repo;server.OBSERVATION_ROOT=Path(tmp)/'observe';threading.Thread(target=http.serve_forever,daemon=True).start();br=pw.chromium.launch(channel='msedge',args=['--disable-gpu'])
        def new(st):
            ctx=br.new_context(viewport={'width':1280,'height':720});pg=ctx.new_page();pg.on('pageerror',lambda e:res['errors'].append(str(e)));pg.goto(f'http://127.0.0.1:{http.server_port}/');pg.wait_for_function('!restoring&&day>0');pg.evaluate("""s=>{running=false;valley3D?.enable(false);cancelPendingSave();restoreWorld(s);running=false;cancelPendingSave();}""",st);return pg
        a=new(cp['world']);go(a,15);mid=state(a);b=new(mid);assert mid==state(b),'starting states differ'
        mm=a.evaluate("people.map(x=>[x.id,routeMemory.get(x)]).filter(x=>x[1])");b.evaluate("rows=>{for(const [id,r]of rows)routeMemory.set(registry.get(id),r);}",mm)
        hook=r"""()=>{window.qaAct183={rows:[],current:null};const qq=window.qaAct183;
        function diag(p){return [p.id,p.x,p.y,p.food,p.money,p.energy,p.hunger,p.social,p.activity,p.last,p.goal,random.state()];}
        const act0=window.act;window.act=function(p,cfg,plan,settle,phase){const rr={phase,b:diag(p),calls:[]};qq.rows.push(rr);qq.current=rr;
         try{return act0.apply(this,arguments)}finally{rr.a=diag(p);qq.current=null}};
        function wrap(nm,fn){const o=window[nm];if(typeof o!=='function')return;window[nm]=function(...args){const rr=qq.current;
         if(!rr)return o.apply(this,args);const entry={n:nm,...fn(args)};rr.calls.push(entry);
         try{return o.apply(this,args)}finally{const p=args[0];if(p&&p.id!=null)entry.a=[p.x,p.y,p.activity,p.last,random.state()];}};}
        wrap('socialAction',([p,near,cfg,to])=>({to:to?.id??null,near:near.map(x=>[x.id,x.x,x.y]),pos:[p.x,p.y],cfg}));
        wrap('moveToward',([p,x,y,pace,mode])=>({pos:[p.x,p.y],to:[x,y],pace,mode,mem:JSON.stringify(routeMemory.get(p)),dirty:routesDirty,roads:[roads.size,walkingEdges[tileKey(p.x,p.y)]?.map(e=>e.key)]}));
        for(const n of ['tradeAction','marketAction','foodAction','createAction','teachAction','restAction','projectWork','creativeChoiceScore26','beginResidentTurn182'])wrap(n,([p])=>({p:p?.id}));
        }"""
        for pg in (a,b):pg.evaluate(hook);go(pg,1)
        x=a.evaluate('window.qaAct183.rows');y=b.evaluate('window.qaAct183.rows');assert len(x)==len(y)
        firstAct=next((j for j in range(len(x)) if x[j]['a']!=y[j]['a']),len(x))
        initialD=[j for j in range(len(x)) if x[j]['b']!=y[j]['b']]
        allact=[j for j in range(len(x))if x[j]['a']!=y[j]['a']];keys=[j for j in allact if x[j]['b'][0] in (131,152)]
        res.update(day=mid['day']+1,total_slots=len(x),firstAct=firstAct,firstInput=(initialD or [None])[0],differentActs=len(allact),selected=[{'index':j,'left':x[j],'right':y[j]}for j in sorted(set(allact[:7]+keys[:6]))])
        br.close();http.shutdown()
    (HERE/'D_回填后首次行动差异.json').write_text(json.dumps(res,ensure_ascii=False,indent=2),encoding='utf8');print('firstAct',firstAct,'firstInput',res['firstInput'],'differentActs',len(allact),flush=True)
if __name__=='__main__':main()
