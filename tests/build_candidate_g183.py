from pathlib import Path
import json,hashlib,tempfile,importlib.util,sys
ROOT=Path(__file__).resolve().parents[1];AUD=ROOT/'系统审计-20261222';QA=AUD/'独立验收'
CIV=AUD/'设施修复候选'/'民用配电公交货铁';GOV=AUD/'08-和平联邦隔离候选';FARM=AUD/'09-真实副田扩种隔离候选';IND=AUD/'高阶工业采购候选'
def sha(b):return hashlib.sha256(b).hexdigest()
def mod(name,path):
 sp=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
def build():
 orig=json.loads((AUD/'候选F指纹.json').read_text('utf8'));m=orig['F'];overlay=AUD/'冻结F变更文件';bs={}
 for k,h in m.items():
  p=overlay/k if (overlay/k).is_file() else ROOT/k;b=p.read_bytes();assert sha(b)==h,k;bs[k]=b
 with tempfile.TemporaryDirectory() as tmp:
  t=Path(tmp)
  for k in ['politicalAccession25.js','evolution14.js','metropolis17.js']:(t/k).write_bytes(bs[k])
  urban=AUD/'09-都市空间隔离候选'
  if (urban/'results.json').is_file():bs.update(mod('gurban',urban/'overlay.py').overlay(t))
  else:bs.update(mod('gcharter',GOV/'overlay.py').overlay(t))
 bs=mod('gclock',CIV/'phase_patch212.py').patch_phase(bs)
 p=IND/'commerce16.js';assert sha(p.read_bytes())=='e3a9b54e2a0c1dd939f2c0b92c55376ff983a3d8932f1f69494c575d4a37f71d';bs[p.name]=p.read_bytes()
 for name in ('transport.js','civilization.js','runtime16.js'):
  src=QA/'隔离续行候选'/name;assert sha((ROOT/name).read_bytes())==m[name],name;bs[name]=src.read_bytes()
  assert sha(bs[name]).startswith({'transport.js':'99a736823248','civilization.js':'3638f7d8f4b5','runtime16.js':'24a6b712b63b'}[name]),name
 addons=[CIV/'phase_service212.js',FARM/'fieldExtension213.js']
 if (IND/'现址与有偿增班验收.json').is_file():
  ix=json.loads((IND/'现址与有偿增班验收.json').read_text('utf8'));ip=IND/'industrialScale214.js';assert sha(ip.read_bytes())==ix['addon_sha256']=='1bec4740a5a99c86f45ac7fc4e302858187325743fd02dc490a465d682d1bab9';addons.append(ip)
 grid=CIV/'有偿电网工段';r=grid/'工段及收付控制.json'
 if r.is_file():
  data=json.loads(r.read_text('utf8'));fp=grid/'field_grid215.js';assert sha(fp.read_bytes())==data['candidate_sha256']=='b4648f87d5ef48ccd795118e3eed235fbeecd9da486d02e5abf258369b92e2bf','unfinished paid feeder trial';addons.append(fp)
 html=bs['index.html'];assert html.count(b'</body>')==1
 for p in addons:
  b=p.read_bytes();assert b'</script' not in b.lower();html=html.replace(b'</body>',b'<script>\n'+b+b'\n</script>\n</body>')
 bs['index.html']=html
 return bs,{'F':m,'G':{k:sha(v) for k,v in bs.items()},'components':{str(p.relative_to(AUD)):sha(p.read_bytes()) for p in addons},'scope':'development candidate, natural city/country 10000 not certified'}
def main():
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('--freeze',action='store_true');ap.add_argument('--verified-bundle');args=ap.parse_args();bs,r=build()
 key=sha(json.dumps(r['G'],sort_keys=True).encode());print('Bundle',key, 'F deltas:',[k for k in bs if r['F'][k]!=r['G'][k]],'addons:',list(r['components']))
 if not args.freeze:return
 assert args.verified_bundle==key,'Use only the exact bundle that passed the combined checks'
 checks=json.loads((QA/'G_联合验收.json').read_text('utf8'));assert checks['bundle']==key and not checks['errors'] and len(checks['results'])>=16,'must pass exact combined physical mechanisms'
 out=AUD/'冻结G变更文件';out.mkdir(exist_ok=True);old=json.loads((QA/'候选C入口指纹.json').read_text('utf8'))['before']
 for k,s in bs.items():
  if old[k]==sha(s):continue
  p=out/k;assert not p.exists() or p.read_bytes()==s,k;p.write_bytes(s)
 p=AUD/'候选G指纹.json';r['bundle']=key;txt=json.dumps(r,ensure_ascii=False,indent=2);assert not p.exists() or p.read_text('utf8')==txt;p.write_text(txt,'utf8')
if __name__=='__main__':main()

