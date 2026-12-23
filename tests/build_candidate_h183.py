from pathlib import Path
import sys,json,hashlib,argparse
from build_candidate_g183 import ROOT,AUD,QA,CIV,sha
G='744de7fcc8aedb97034d4cb2694befd864c03891e552e8653d744c7f5e6be520'
HJS='9ab0ff0ab1fa03a9532782c26c160445d7f617e2f4f2a83bbe46db2cea3342e0'
def bundle(d):return sha(json.dumps(d,sort_keys=True).encode())
def buildH():
 r=json.loads((AUD/'候选G指纹.json').read_text('utf8'));assert r['bundle']==bundle(r['G'])==G
 out={}
 for k,hh in r['G'].items():
  f=AUD/'冻结G变更文件'/k
  if not f.exists():f=ROOT/k
  out[k]=f.read_bytes();assert sha(out[k])==hh,k
 add=CIV/'货铁现金与真实货场'/'freight_rail216.js';js=add.read_bytes();assert sha(js)==HJS
 old=out['index.html'];assert old.count(b'</body>')==1 and b'</script' not in js.lower() and b'function fieldWireOffer215' in old
 out['index.html']=old.replace(b'</body>',b'<script>\n'+js+b'\n</script>\n</body>')
 hashes={k:sha(v) for k,v in out.items()};assert len(out)==106 and [k for k in out if r['G'][k]!=hashes[k]]==['index.html']
 return out,{'H':hashes,'bundle':bundle(hashes),'parent':G,'onlyAddon':HJS,'onlyChangedEntry':'index.html','scope':'完整G＋有真实回执和资金、施工、占道签收的货铁，未加入其他实验'}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--freeze',action='store_true');a=ap.parse_args()
 bs,m=buildH();print('bundle H:',m['bundle'],flush=True)
 if a.freeze:
  result=json.loads((QA/'H_联合验收.json').read_text('utf8'));assert result['bundle']==m['bundle'] and not result['errors'] and len(result['results'])==18
  p=AUD/'冻结H变更文件';p.mkdir(exist_ok=True);ix=p/'index.html';assert not ix.exists() or ix.read_bytes()==bs['index.html'];ix.write_bytes(bs['index.html'])
  f=AUD/'候选H指纹.json';txt=json.dumps(m,ensure_ascii=False,indent=2);assert not f.exists() or f.read_text('utf8')==txt;f.write_text(txt,'utf8')
if __name__=='__main__':main()
