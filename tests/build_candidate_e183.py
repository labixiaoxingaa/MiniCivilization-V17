"""Build frozen E from frozen D + controlled enterprise, passenger and freight/bus/grid repairs."""
from pathlib import Path
import hashlib,json,shutil,sys,tempfile
ROOT=Path(__file__).resolve().parents[1];A=ROOT/'系统审计-20261222'
D=A/'冻结D变更文件';E=A/'冻结E变更文件';PAX=A/'06-客运铁路隔离候选';CIV=A/'设施修复候选'/'民用配电公交货铁'
def sha(b):return hashlib.sha256(b).hexdigest()
def main():
 source=json.loads((A/'120人灾年-隔离提前订粮试验.json').read_text(encoding='utf8'))['source_files']
 sys.path.insert(0,str(PAX));from overlay import materialize
 E.mkdir(exist_ok=True)
 with tempfile.TemporaryDirectory() as tmp:
  before=Path(tmp)/'D';after=Path(tmp)/'E';before.mkdir()
  for k,want in source.items():
   p=D/k if (D/k).is_file() else ROOT/k;b=p.read_bytes()
   assert sha(b)==want,k;(before/k).write_bytes(b)
  materialize(before,after)
  corp=(A/'设施修复候选'/'society.js').read_bytes();assert sha(corp)!=sha((before/'society.js').read_bytes())
  (after/'society.js').write_bytes(corp)
  infra=(CIV/'infraCivic211.js').read_text(encoding='utf8');assert '</script' not in infra.lower()
  html=(after/'index.html').read_bytes();assert html.count(b'</body>')==1
  (after/'index.html').write_bytes(html.replace(b'</body>',('<script>\n'+infra+'\n</script>\n</body>').encode('utf8')))
  m={};diff=[]
  original=json.loads((A/'独立验收'/'候选C入口指纹.json').read_text(encoding='utf8'))['before']
  for k in source:
   b=(after/k).read_bytes();m[k]=sha(b)
   if m[k]!=original[k]:
    if (E/k).is_file() and (E/k).read_bytes()!=b:raise SystemExit('Refusing to rewrite a frozen candidate: '+k)
    (E/k).write_bytes(b);diff.append(k)
  d={'before':original,'D':source,'E':m,'changedFromOriginal':diff,'changedFromD':[k for k in m if source[k]!=m[k]],'components':{'realPaymentAndCargo':'society.js','passengerPlatform':'rail passenger module bundled in publicTransit10.js + planned entries in streets12.js/index.html','civic':'index.html loads civic wrapper after the original game scripts and main definition'}}
  (A/'候选E指纹.json').write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf8')
  print('E:',len(m),'files; D delta',d['changedFromD'])
if __name__=='__main__':main()

