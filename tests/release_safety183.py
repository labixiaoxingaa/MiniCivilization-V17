"""Assemble the telemetry-only fallback; restoration is explicit and fingerprint-guarded.
Does not touch real worlds, credentials, saved games, launcher, or unrelated files."""
from pathlib import Path
import argparse,hashlib,json,shutil
ROOT=Path(__file__).resolve().parents[1]; AUD=ROOT/'系统审计-20261222'
QA=AUD/'独立验收'; OLD=ROOT/'_backup-before-causal-audit-20261222'
C=QA/'冻结C变更文件'; SAFE=AUD/'保守默认变更文件'
def sha(b):return hashlib.sha256(b).hexdigest()
def frag(s,a,b):return s[s.index(a):s.index(b,s.index(a))]
def read(p):return p.read_text(encoding='utf8')
def build():
 meta=json.loads(read(QA/'候选C入口指纹.json'))
 files=sorted(p.name for p in C.iterdir() if p.is_file());profiles={}
 for name in files:
  orig=(OLD/name).read_bytes(); cand=(C/name).read_bytes()
  assert sha(orig)==meta['before'][name] and sha(cand)==meta['C'][name],name
  target=orig
  if name in ('fiscal161.js','urbanUtilities10.js'):target=cand
  elif name in ('civilClock169.js','lineageWorld.js','continuity28.js'):
   a=orig.decode('utf8').replace('\r\n','\n');b=cand.decode('utf8').replace('\r\n','\n')
   if name=='civilClock169.js':
    before='function conceptionDecision169(';a=a.replace(before,'// Read-only demographic display; keep legacy decision/random sequence intact.\nfunction civilParentAgeMin169(){return civilYearDays169()===360?36:30;}\n'+before)
   if name=='continuity28.js':
    code=frag(b,'function familyNeedsReason28(','function readyFamily28(')
    a=a.replace('function readyFamily28(',code+'\nfunction readyFamily28(')
    # Only the diagnostic view changes; leave eligibility and all original decisions untouched.
    start='function demographicPanel28(';i=a.index(start);j=b.index(start)
    f='\nfunction ';endA=a.find(f,i+len(start));endB=b.find(f,j+len(start))
    a=a[:i]+b[j:endB if endB>=0 else len(b)]+a[endA if endA>=0 else len(a):]
   if name=='lineageWorld.js':
    st='function familyReadinessTrace142(';ed='function lineagePopulationSummary('
    c=frag(b,st,ed).replace('if(familyAge17(p))count.single++','if(p.age>=civilParentAgeMin169()&&p.age<=100)count.single++').replace('const status=birthStatus17(p,q);','const status=!pending&&(p.age<civilParentAgeMin169()||q.age<civilParentAgeMin169())?\'ageMismatch\':birthStatus17(p,q);')
    a=a.replace(frag(a,st,ed),c)
   target=a.replace('\n','\r\n').encode('utf8') if b'\r\n' in orig else a.encode('utf8')
  profiles[name]=(orig,cand,target)
 return profiles
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--activate',choices=['safe','C','original']);args=ap.parse_args()
 profiles=build();SAFE.mkdir(exist_ok=True)
 for k,(_,_,v) in profiles.items():
  if not (SAFE/k).is_file() or (SAFE/k).read_bytes()!=v:(SAFE/k).write_bytes(v)
 manifest={k:{c:sha(v) for c,v in zip(('original','C','safe'),vs)} for k,vs in profiles.items()}
 (AUD/'放行档案指纹.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
 if not args.activate:print('Prepared %s files; no source changed.'%len(profiles));return
 unknown=[k for k in profiles if sha((ROOT/k).read_bytes()) not in manifest[k].values()]
 if unknown:raise SystemExit('Refusing to replace files edited after snapshot: '+', '.join(unknown))
 idx={'original':0,'C':1,'safe':2}[args.activate]
 changed=[]
 for k,vs in profiles.items():
  if (ROOT/k).read_bytes()!=vs[idx]:(ROOT/k).write_bytes(vs[idx]);changed.append(k)
 for k,vs in profiles.items():assert sha((ROOT/k).read_bytes())==manifest[k][args.activate]
 print('Active',args.activate,'Changed',changed)
if __name__=='__main__':main()

