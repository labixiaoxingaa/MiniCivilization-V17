from pathlib import Path
import gzip,json,hashlib,collections,math
D=Path(__file__).resolve().parent;ROOT=D.parents[1]
base=D.parent/'万人自然阶梯/D-s2026-w192-i120'
def checkpoint():
 for p in [base/'上一世界.json.gz',base/'最近世界.json.gz',*base.glob('逐期完整世界/*2910*.gz')]:
  if not p.is_file():continue
  raw=p.read_bytes();w=json.loads(gzip.decompress(raw))['world']
  if w['day']==2910:return w,hashlib.sha256(raw).hexdigest()
 raise RuntimeError('Original autosave rolled over; use the preserved minimized evidence JSON rather than replaying a different world.')
w,digest=checkpoint();e=w['economy'];flows=collections.Counter();tt=next(t for t in w['tribes'] if t['id']==2);rows=tt['fiscal161']['rows']
assert len(rows)==30 and (rows[0]['day'],rows[-1]['day'])==(2881,2910)
for r in rows:flows.update(r['flows'])
fields=['id','tribe','sector','name','money','stock','inputs','wage','sales','cost','output','profit','shifts','posts','salesAvg','cashTrend11','loss11','distress11','powerDelivered10','gridInvestment163','cost','capital16','loan']
firms=[{k:f[k] for k in fields if k in f} for f in e['firms'] if f.get('tribe')==2]
lines=[{k:v for k,v in l.items() if k not in ['path','actualPath','stops','manifest','passengers']} for l in e.get('transit10',{}).get('lines',{}).values() if l.get('town')==2]
summaries={k:sum(r[k] for r in rows) for k in ('personal','corporate','aid','material','wages','other')}
record={'scope':'Actual D2881-2910 fiscal bridge (30 daily cash entries) and D2910 operating snapshot; company daily fields are not 30-day tax histories. No world replay.','world_sha256':digest,'town':tt['name'],'opening':rows[0]['opening'],'closing':rows[-1]['closing'],'category':summaries,'flows':dict(flows),'taxReceived':summaries['personal']+summaries['corporate'],'rows':[{k:r[k] for k in ['day','opening','closing','personal','corporate','aid','material','wages','flows','other','grainOpening','grainClosing','grainFlows','meteredWater210']} for r in rows],'firmsAtEnd':firms,'localTransitAtEnd':lines,'ofTotalWorldTransit':{k:v for k,v in e['transit10'].items() if isinstance(v,(int,float))},'tIndustry':{k:tt.get('modern16',{}).get(k) for k in ['power','water','era','totals']},'utilitiesAtEnd':{k:v for k,v in e['utilities10'].items() if isinstance(v,(int,float))},'treasuryStock':tt.get('stock') }
record['reconcile']=sum(r['closing']-r['opening']-(r['personal']+r['corporate']-r['aid']-r['material']-r['wages']+sum(r['flows'].values())+r['other']) for r in rows)
(D/'松峰D2881至2910财政关键证据.json').write_text(json.dumps(record,ensure_ascii=False,indent=2),'utf8')
print(json.dumps({k:record[k] for k in ['town','opening','closing','category','flows','taxReceived','reconcile']},ensure_ascii=False));print('firms',len(firms),'lines',len(lines))
