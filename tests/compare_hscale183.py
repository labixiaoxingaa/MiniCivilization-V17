"""Compare only the G3990 branched H trial with its real G parent at identical simulation days."""
from pathlib import Path
import gzip,hashlib,json,sys
A=Path(__file__).resolve().parents[1]/'系统审计-20261222';L=A/'万人自然阶梯';G=L/'G-s2026-w192-i120';H=L/'H-s2026-w192-i120-G3990'
sha=lambda x:hashlib.sha256(x).hexdigest()
def get(f):return json.loads(f.read_text('utf8'))
def sums(f):return {p['day']:p for p in (json.loads(t) for t in f.read_text('utf8').splitlines() if t.strip())}
def main():
 h=get(H/'当前进度.json')
 if int(h.get('day',0))<4350:print('WAIT',h.get('state'),h.get('day'));return
 assert not h['errors'] and h['bundle']=='a34efa04dc0936308e314f6399492d00c5485e166dc75d4c6f9c1d7833259ccc' and h['branchProvenance']['startSnapshotSHA256']=='cdaf7bf188b626c70f6f2ffbcb3ac27ffb66846854b6ed0085f2ffc7ddb47710'
 parent=next((G/'关键自然世界').glob('G-D3990-*'));assert sha(parent.read_bytes())==h['branchProvenance']['startSnapshotSHA256']
 rowsG=sums(G/'自然经济指标.jsonl');rowsH=sums(H/'自然经济指标.jsonl')
 assert 3990 in rowsG and 4350 in rowsG and 4350 in rowsH
 base=rowsG[3990];assert base['population']==602 and base['rng']==2222460948
 def summ(r,source):
  z=r['development'];c=r['causes'];tk=z.get('naturalRail') or [];fi=r['industry'];cash=r['realCash'];p=r['realPassenger'];g=r['grain']
  a0=0 if source=='H' else base['residentDays'];m0=0 if source=='H' else base['missed']
  days=r['residentDays']-a0;m=r['missed']-m0
  return {'day':r['day'],'pop':r['population'],'birthSinceFork':r['births']-base['births'],'deathSinceFork':r['deaths']-base['deaths'],'migrationSinceFork':r['newcomers']-base['newcomers'],'largestSovereign':z['largestSovereign'],'largestBuilt':z['largestBuilt'],'polycentric':z['largestProvenMetro'],'missingPer10000days':round(10000*m/days,3) if days else None,'treasury':round(cash,2),'personFood':round(g['householdGrain'],2),'houseFood':round(g['pantryGrain'],2),'merchantFood':round(g['sellerGrain'],2),'toolsFoodGain':r['agTools']-base['agTools'],'signedTrainDeliveries':sum(v['realLoads'] for v in tk),'HrouteGoods':sum(v['signedGrain'] for v in tk),'nativeTrainTripsSinceFork':r['freight']['trainTrips']-base['freight']['trainTrips'],'actualBusArrivalsSinceFork':sum(v['completed'] for v in p if v['mode']=='bus')-sum(v['completed'] for v in base['realPassenger'] if v['mode']=='bus'),'electricMeteredSinceFork':round(r['power']-base['power'],2),'eduSeatsSinceFork':r['educationSeats']-base['educationSeats'],'industry':fi,'towns':z['townFinance']}
 times=sorted(set(rowsH)&set(rowsG)&set(range(3991,4351)))
 assert times and times[-1]==4350
 both={t:{v:summ(rows[t],v) for v,rows in [('G',rowsG),('H',rowsH)]} for t in times}
 for pair in both.values():
  for a in pair.values():assert a['pop']==602+a['birthSinceFork']-a['deathSinceFork']+a['migrationSinceFork']
 out=H/'G3990至4350同口径对照.json';out.write_text(json.dumps({'immutableParent':parent.name,'H':h['bundle'],'note':'H原生迁入G3990。零额外居民/钱粮；观察窗和连续达标日从分支算，G的累计量减去D3990。轨道货量是国内实物交割而非销售收入。','worldDays':times,'results':both},ensure_ascii=False,indent=2),'utf8')
 z=both[4350]
 for v,f in [('G',next((G/'关键自然世界').glob('G-D4350-*'))),('H',H/'最近世界.json.gz')]:
  snap=json.loads(gzip.decompress(f.read_bytes()))['world'];assert snap['day']==4350
  regs=snap['registry'];regs=[p[1] for p in regs] if regs and isinstance(regs[0],list) else regs
  dead=[p for p in regs if 3990<(p.get('deathDay') or -1)<=4350];health=[p for p in dead if p.get('deathCause141')=='health'];battle=[p for p in health if p.get('fatalBattle17')==p['deathDay']]
  z[v]['healthInclusive']=len(health);z[v]['battleSubset']=len(battle);z[v]['nonCombatHealth']=len(health)-len(battle)
  serv=snap['economy'].get('urbanServices',{}).get('totals',{});z[v]['clinicLifetimeChecked']=serv.get('checked',0);z[v]['clinicLifetimeTreated']=serv.get('treated',0)
 out.write_text(json.dumps({'immutableParent':parent.name,'H':h['bundle'],'worldDays':times,'results':both,'note':'阵亡是健康死亡的子类，不能相加。G与H同源但独立走360日；村镇、国与世界不混用。'},ensure_ascii=False,indent=2),'utf8')
 table=[('终日人口','pop'),('本窗出生','birthSinceFork'),('本窗死亡（总数）','deathSinceFork'),('其中健康大类（含阵亡）','healthInclusive'),('其中阵亡（姓名逐人去重）','battleSubset'),('非战斗的健康类死亡','nonCombatHealth'),('截至终点诊所累计登记','clinicLifetimeChecked'),('截至终点诊所累计完成治疗','clinicLifetimeTreated'),('本窗迁入','migrationSinceFork'),('最大主权登记人口','largestSovereign'),('最大连续实住建成片','largestBuilt'),('实名多中心覆盖','polycentric'),('每万居民日缺餐','missingPer10000days'),('所有地方库现金合计','treasury'),('居民身上实物粮','personFood'),('家庭仓粮','houseFood'),('粮商实物库存','merchantFood'),('普通工具增粮/本窗','toolsFoodGain'),('原生货运火车签收趟','nativeTrainTripsSinceFork'),('有偿新支线的签收实物粮','HrouteGoods'),('公交实际完成新增乘次','actualBusArrivalsSinceFork'),('直供住户与普通企业电量增量','electricMeteredSinceFork'),('完成的教学席次累计增量','eduSeatsSinceFork')]
 note=['# G3990真实同源大图：一整个模拟年的G/H比较','',f'种子2026，192×128，首局初始120人。D3990原生G已有602人，RNG 2222460948。H仅增加真实货运铁路，未额外放人、钱、粮，未把G的历史达标日带入H。全部{len(times)}组同日人口守恒。','','| 同一指标，第4350日 | 原G | H货铁 |','|---|---:|---:|']+[f"|{k}|{z['G'][v]}|{z['H'][v]}|" for k,v in table]+['','铁路更快不保证产量、税收或人口必然增多。世界合计人口不等于单一国家、都会或受供养的人数。健康大类若包含阵亡，不能自动归因疾病或诊所。','[逐镇真实税款、实际班次、材料与各期证据](G3990至4350同口径对照.json)']
 (H/'大图360日比较.md').write_text('\n'.join(note)+'\n','utf8');print({k:[z['G'][v],z['H'][v]] for k,v in table})
if __name__=='__main__':main()
