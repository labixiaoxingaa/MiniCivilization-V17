from pathlib import Path
import sys,subprocess,tempfile,json,re,hashlib,shutil
d=Path('系统审计-20261222/独立验收/科研询问算法候选').resolve();q=d.parent;a=q.parent;r=a.parent;sys.path.insert(0,str(d));from overlay import apply
m=json.loads((a/'候选G指纹.json').read_text(encoding='utf8'));hash_=lambda x:hashlib.sha256(x).hexdigest()
src={}
for k,v in m['G'].items():
 p=next(p for p in(a/'冻结G变更文件'/k,r/k)if p.is_file()and hash_(p.read_bytes())==v);src[k]=p.read_bytes()
opt=apply(src)
def extract(s,name):
 m=re.search(r'function '+name+r'\([^)]*\)\s*\{',s);assert m,name;o=m.end()-1;depth=1;i=o+1
 while depth:
  c=s[i];depth+=int(c=='{')-int(c=='}');i+=1
 return s[m.start():i]
def code(bundle,mod):
 civ=bundle['civilization.js'].decode('utf8');tech=civ[civ.index('const technology = ['):];tech=tech[:tech.index('\n];')+3]
 ins=bundle['institutions.js'].decode('utf8');more=ins[ins.index('technology.push(...['):];more=more[:more.index('\nconst techBranch')]
 phy=bundle['physics.js'].decode('utf8');two=phy[phy.index("technology.push({id:'power'"):];two=two[:two.index('\nbranches[')]
 decl=tech+'\n'+more+'\n'+two+'\n'
 h=extract(ins,'nextInvention');h=h.replace('const weights=new Map();','cnt.rank++;const weights=new Map();')
 return decl+('let techLookup218=null;\n'+extract(ins,'techById218') if mod else '')+h+extract(phy,'unlockedCandidates')+extract(phy,'experimentTarget')
# Dependency boundary is documented: same small controlled law/site/source probes in both arms.
harness="""let cnt={port:0,academy:0,rank:0,field:0},ctx=null;
const principles=new Proxy({},{get:(_,id)=>[null,null,null,null,String(id).includes('wood')?'wood':'local']});
function livingMembers(t){return {length:t.pop}}
function academyCount(t){cnt.academy++;return t.build.filter(x=>x==='academy').length}
function spaceBase(t){cnt.port++;return t.build.find(x=>x==='port')}
function branchOf(k){return k.id.charCodeAt(0)%3}
function curiosity11(t,k){return (t.seed%3)*.03+((k.id.length+t.seed)%6)/10}
function missingLaw(t,k){return ((k.id.length+t.seed)%7===2)?null:'law_'+k.id}
function fieldSite(t,p,law){cnt.field++;return p.siteRule===0?false:p.siteRule===1?true:(p.id+law.length)%3===0}
function allCases(){const out=[],ids=technology.map(x=>x.id);for(let era=0;era<8;era++)for(const pop of [5,16,23,120])for(const acad of [0,1,2])for(const port of [false,true])for(const site of [-1,0,1,2])for(const path of [0,1]){
 const knowledge=ids.slice(0,Math.floor(ids.length*era/8));if(era===6||era===7){for(const id of ['rocketry','satellite'])if(!knowledge.includes(id))knowledge.push(id);if(era===6){let j=knowledge.indexOf('satellite');if(j!==-1)knowledge.splice(j,1);}}
 const build=Array.from({length:120},(_,i)=>i<acad?'academy':'house');if(port)build[118]='port';
 const t={knowledge,pop,build,seed:era,path,research:{education:era/3},evo14:{demands:{automation:2}}},p=site===-1?null:{id:pop,siteRule:site};
 const a=unlockedCandidates(t);const e=experimentTarget(t,p);out.push(JSON.stringify([a.map(q=>q.id),e??null]));
 }
 return {records:out,cnt,n:out.length,totalCatalog:ids.length};}
"""
with tempfile.TemporaryDirectory()as td:
 p=Path(td)/'unit.cjs';p.write_text("const vm=require('node:vm');const programs="+json.dumps([code(src,False),code(opt,True)])+";const setup="+json.dumps(harness)+";const [a,b]=programs.map(p=>vm.runInNewContext(setup+p+';allCases()'));const mismatch=a.records.filter((v,i)=>v!==b.records[i]).length;console.log(JSON.stringify({n:a.n,catalog:a.totalCatalog,before:a.cnt,after:b.cnt,mismatch}));if(mismatch)process.exit(1)",encoding='utf8')
 proc=subprocess.run([shutil.which('node'),'--max-old-space-size=96',str(p)],capture_output=True,text=True,timeout=22);print(proc.stdout,proc.stderr[:1100]);assert proc.returncode==0
 out=json.loads(proc.stdout);out.update(note='低内存单元测试：原G及候选的unlockedCandidates/experimentTarget/nextInvention原函数，主目录与制度/物理附加目录，固定研究证据/现场/库存/人口边界替身。不是原生游戏计时，也非全世界一致性证明。',bundle=m['bundle'])
 (d/'低内存决策验收.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
