"""Read-only extraction of real checkpoint town-year services, cash, industrial flows and a bounded landscape calculation."""
import argparse,gzip,statistics,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];A=ROOT/'系统审计-20261222';base=A/'万人自然阶梯'
def main():
 ap=argparse.ArgumentParser();ap.add_argument('checkpoint',nargs='?',type=Path);a=ap.parse_args();p=a.checkpoint or next(base.glob('D-s2026-w192-i120/最近世界.json.gz'))
 with gzip.open(p,'rt',encoding='utf8') as f:z=json.load(f)
 w=z['world'];econ=w['economy'];reg=dict(w['registry']);pop=[reg[i] for i in w['peopleIds']];n=len(pop)
 output={'day':w['day'],'map':[w['W'],w['H']],'pop':n,'compressedBytes':p.stat().st_size,'towns':[]}
 for t in w['tribes']:
  rows=t.get('modern16',{}).get('metro17',{}).get('rows',[]);f=t.get('fiscal161',{}).get('rows',[])
  row={'id':t['id'],'name':t['name'],'govMoney':t.get('stock',{}).get('money',0),'publicFood':t.get('stock',{}).get('food',0),'sites':list(t.get('modern16',{}).get('sites',{}))}
  for days in (30,360):
   rr=rows[-days:];tot={k:sum(float(r.get(k,0) or 0) for r in rr) for k in ['pop','housed','water','power','hungry','worked','blocked','rides','lessons','primary','industry','services','gdp','tax']}
   den=tot['pop'];work=tot['worked']+tot['blocked'];row[str(days)]={'observedDays':len(rr),'from':rr[0]['day'] if rr else None,'to':rr[-1]['day'] if rr else None,'sums':tot,'sharesOfResidentDays':{k:round(tot[k]/den,6) if den else None for k in ('housed','water','power','hungry')},'workedOfWorkedPlusBlocked':round(tot['worked']/work,6) if work else None}
  permitted=['personal','corporate','wages','material','aid','other'];row['fiscal30']={'days':len(f),**{k:round(sum(float(r.get(k,0) or 0) for r in f),4) for k in permitted}}
  output['towns'].append(row)
 cap=sum(float(c.get('foodCap',0) or 0) for c in w['cells']);regen=float(w.get('settings',{}).get('regen',65))/100;child=sum(p['age']<30 for p in pop)
 rate=sum([.94,1.12,.68,.16])/4;ideal=cap*regen*.082*rate*1.26*1.5*1.25;per=(.55*child+.8*(n-child))/max(1,n)
 output['capacityBound']={'landscapeTotalFoodCap':cap,'currentFieldStock':sum(c.get('food',0) or 0 for c in w['cells']),'regenSlider':regen,'meanSeasonMultiplier':rate,'bestMoisture':1.26,'maximumTerritoryMultiplier':1.875,'conditionalIdealDailyWildRenewal':round(ideal,2),'currentChildShare':child/n,'similar10000BaselineMealDemandDaily':round(10000*per,2),'lowerBoundNonWildNeededDailyAtSameMix':round(max(0,10000*per-ideal),2),'scope':'假设全年每格采到增长不封顶、土壤水分全年最高、每格最高技术、无旱无冬季额外减产。同一静态地图粮浆容量，不是实产，不包含田收/捕鱼/养殖/储藏；也不等于可达家庭的实物。需求仅年龄基础餐，不含冬季和其他额外需要。'}
 output['firmSectors']={k:{'companies':len(fs),'cash':sum(f.get('money',0) or 0 for f in fs),'stock':sum(f.get('stock',0) or 0 for f in fs),'profit':sum(f.get('profit',0) or 0 for f in fs)} for k in set(f['sector'] for f in econ.get('firms',[])) if (fs:=[f for f in econ['firms'] if f['sector']==k])}
 output['tracedFlows']= {k:v for k,v in econ.get('origins11',{}).get('totals',{}).items() if k in ['food','firmfood','crop','eaten','spoil12','farmSimpleAdditional157','farmRigAdditionalCrop']}
 out=p.parent/('逐镇服务与承载-D'+str(w['day'])+'.json');out.write_text(json.dumps(output,ensure_ascii=False,indent=2),encoding='utf8')
 print(w['day'],n,'towns',len(output['towns']),output['capacityBound'],flush=True)
if __name__=='__main__':main()

