"""Unattended school outcomes, immutable local source snapshot, isolated saves.
python -B tests/education_feedback_long.py [seed=2026] [limit=4200]
Stops at first college credential, extinction or horizon; no injection of goods or people.
"""
from pathlib import Path
import ctypes, datetime as dt, hashlib, json, os, sys, tempfile, threading, time
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
import server
from playwright.sync_api import sync_playwright
class Quiet(server.Handler):
    def log_message(self,*args):pass
seed=int(sys.argv[1]) if len(sys.argv)>1 else 2026
limit=int(sys.argv[2]) if len(sys.argv)>2 else 4200
if os.name=='nt':
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
folder=root/'系统审计-20261222';folder.mkdir(exist_ok=True)
name='education-long-'+str(seed)+'-'+dt.datetime.now().strftime('%Y%m%d-%H%M%S-%f')+'.json'
path=folder/name
data={'seed':seed,'days_limit':limit,'map':96,'initial':80,'origin':'wild','finished':False,'snapshots':[],'page_errors':[]}
def save():
    # Only this new, run-specific audit artifact is replaced at each checkpoint.
    scratch=path.with_suffix('.partial');scratch.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8');scratch.replace(path)
with tempfile.TemporaryDirectory() as td:
    temp=Path(td);source=temp/'source';source.mkdir();dig=hashlib.sha256()
    for f in sorted(root.iterdir(),key=lambda x:x.name):
        if f.is_file() and (f.name=='index.html' or f.suffix.lower() in ('.js','.css','.jpg','.jpeg','.png','.svg')):
            raw=f.read_bytes();(source/f.name).write_bytes(raw);dig.update(f.name.encode()+b'\0'+hashlib.sha256(raw).digest())
    data['source_sha256']=dig.hexdigest();data['started_utc']=dt.datetime.now(dt.timezone.utc).isoformat()
    server.ROOT=source;server.OBSERVATION_ROOT=temp/'observations';server.OBSERVATION_ROOT.mkdir()
    print('FILE',name,'SOURCE',dig.hexdigest(),flush=True);save()
    with server.WorldServer(('127.0.0.1',0),Quiet) as http, sync_playwright() as pw:
        threading.Thread(target=http.serve_forever,daemon=True).start()
        b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);pg=b.new_page()
        pg.on('pageerror',lambda e:data['page_errors'].append(str(e)))
        try:
            pg.goto(f'http://127.0.0.1:{http.server_port}/');pg.wait_for_function('!restoring')
            pg.evaluate("""seed=>{$('seed').value=seed;$('initial').value=80;$('worldSize').value='96';init();running=false;valley3D?.enable(false);cancelPendingSave();
            const c=window.__eduAudit={firstDegree:{},firstExam:{},firstBoost:null,boost:0,total:0,byDegree:{},maximum:1};
            const issue=window.educationIssue145,assess=window.educationAssess145,factor=window.researchEducationFactor155;
            window.educationIssue145=function(p,s,stage){const v=issue.apply(this,arguments);if(v&&c.firstDegree[stage]==null)c.firstDegree[stage]=day;return v;};
            window.educationAssess145=function(p,t,s){const v=assess.apply(this,arguments);
              if(v)for(const [key,e] of Object.entries(s.exams||{}))if(e.passed&&c.firstExam[key]==null)c.firstExam[key]=e.passDay;return v;};
            window.researchEducationFactor155=function(p,k){const x=factor.apply(this,arguments);c.total++;if(x>1){
              const degree=educationCredential145(p).level;c.boost++;c.firstBoost??={day,degree,tech:k.id};c.byDegree[degree]=(c.byDegree[degree]||0)+1;c.maximum=Math.max(c.maximum,x);}return x;};
            }""",seed)
            snap="""()=>{const e=economy.education145||{},t=activeTribes();return {day,pop:people.length,towns:t.length,eduTowns:t.filter(v=>v.knowledge.includes('education')).length,universities:t.filter(v=>v.knowledge.includes('university')).length,registered:Object.keys(e.pupils||{}).length,seats:e.lessonSeats||0,graduates:e.graduations||{},exams:e.exams||{},stages:Object.values(e.pupils||{}).reduce((n,s)=>(n[s.stage]=(n[s.stage]||0)+1,n),{}),projects:t.reduce((n,v)=>n+(v.projects164?.shifts||0),0),...window.__eduAudit};}"""
            last=pg.evaluate(snap);milestones='';nextmark=180
            while last['day']<limit and last['pop'] and not last['firstDegree'].get('college'):
                now=time.monotonic()
                pg.evaluate("""bound=>{for(let i=0;i<16&&people.length&&day<bound&&!window.__eduAudit.firstDegree.college;i++)step();cancelPendingSave();}""",min(nextmark,limit))
                last=pg.evaluate(snap);signature=str(last['firstDegree'])+str(last['firstExam'])+str(last['firstBoost'])
                if last['day']>=nextmark or signature!=milestones or last['day']>=limit or not last['pop']:
                    milestones=signature;nextmark=max(nextmark,(last['day']//180+1)*180)
                    data['snapshots'].append(last);save()
                    print('CHECK',last['day'],last['pop'],last['firstDegree'],last['firstExam'],last['firstBoost'],last['boost'],flush=True)
                # Yield between batches so final independent acceptance takes precedence.
                time.sleep(min(.50,.22*(time.monotonic()-now)))
            data['finished']=True;data['stop']='college' if last['firstDegree'].get('college') else 'extinction' if not last['pop'] else 'horizon'
        finally:
            save();b.close();http.shutdown()
    print('FINAL',json.dumps(data['snapshots'][-1],ensure_ascii=False),flush=True)

