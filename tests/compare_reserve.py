"""Compare the same 2300-day natural runs across versions, validating all snapshots."""
import json
from pathlib import Path
import sys

from compare_civilization import summarize


ROOT = Path(__file__).resolve().parent / '_archive' / '20261223'
VERSIONS = [('浅滩', '_long_{}_ford.json'), ('税收与家庭', '_long_{}_system.json'),
            ('备荒与值班', '_reserve_{}.json'), ('家庭秋储', '_pantry_{}.json'),
            ('生产修正前', '_outputBefore_{}.json'), ('生产修正', '_output_{}.json'),
            ('家仓补种', '_sowing_{}.json'),
            ('按缺料采购', '_materials_{}.json'), ('跨岗响应', '_demand_{}.json'),
            ('对口响应', '_market_{}.json'), ('分工加权试验', '_trades_{}.json'),
            ('动态分工', '_specialization_{}.json')]
MARKET = ('tradeReturns182','tradeDispatches182','farmWoodOrders182','farmToolOrders157','millRequests182','farmRequests182',
          'farmRequestsPaid182','farmRequestsReceived182','millRequestsPaid182',
          'inputPostDays182','inputHires182','inputOpenings182','inputOutput182wood','inputOutput182tools')


def result(path, seed):
    row = summarize(path, True)
    report = json.loads(path.read_text(encoding='utf-8'))
    snaps = report['snaps']
    if report['seed'] != seed or [s['day'] for s in snaps] != list(range(27,2300,100))+[2300]:
        raise ValueError(f'{path} does not match the expected seed and observation days')
    last = snaps[-1]
    if path.name.startswith(('_pantry_', '_output', '_sowing_', '_materials_', '_demand_', '_market_', '_trades_', '_specialization_')):
        for snap in snaps:
            a = snap['daily']['autumn']
            if a['errors'] or a['grain'] < 0 or a['cellars'] != snap['daily']['phases'].get('修建地窖',{}).get('count',0):
                raise ValueError((path, snap['day'], 'autumn transaction', a))
        row['autumn'] = last['daily']['autumn']
    if 'agriculture' in last:
        for snap in snaps:
            farm, goods = snap['daily']['farming'], snap['agriculture']
            if path.name.startswith(('_demand_', '_market_', '_trades_', '_specialization_')):
                if not (0 <= goods['farmRequestsReceived182'] <= goods['farmRequestsPaid182'] <= goods['farmRequests182']
                        and 0 <= goods['millRequestsPaid182'] <= goods['millRequests182']
                        and goods['farmRequestsPaid182'] <= goods['farmWoodOrders182']+goods['farmToolOrders157']):
                    raise ValueError((path, snap['day'], 'input market', goods))
            if (farm['gross'] != goods['crop'] or not 0 <= farm['seed'] <= farm['sown']
                    or goods['used'] > goods['charged'] + 1e-6
                    or farm['overflow'] and not path.name.startswith('_outputBefore_')):
                raise ValueError((path, snap['day'], 'farm audit', farm, goods))
        row.update({k:v for k,v in farm.items() if k!='seed'}, retainedSeed=farm['seed'], **goods)
        row.setdefault('sownFromStore182', 0)
        productivity(row)
    if path.name.startswith(('_trades_', '_specialization_')):
        prior = {}
        for snap in snaps:
            current = {(r['key'], r['use']): r for r in snap['occupations']}
            if len(current) != len(snap['occupations']) or not prior.keys() <= current.keys():
                raise ValueError((path, 'occupation registry'))
            for key, role in current.items():
                if (not 0 <= role['active'] <= role['starts'] <= role['shifts']
                        or min(role['wages'], role['output']) <= 0
                        or any(role[k] < prior.get(key,{}).get(k,0)
                               for k in ('wages','output','starts','shifts'))):
                    raise ValueError((path,snap['day'],role))
            prior = current
        row['occupations'] = last['occupations']
    peak = max(zip(snaps, snaps[1:]), key=lambda pair: pair[1]['deaths']-pair[0]['deaths'])
    row.update(adult=last['cohort']['adult'], parents=last['cohort']['parents'],
               grain=round(last['tradeLedger'].get('received',{}).get('food',0),2),
               reserves=round(last['tribalFood'],1), registered=last['clinic']['checked'],
               assessed=last['clinic']['assessed'], wages=round(last['daily']['payroll']['paid'],1),
               waste=round(last['utilities']['wasteHandled'],1),
               sewage=round(last['utilities']['sewageHandled'],1),
               days_at_risk=last['daily']['careNeeded'], mobility=last['daily']['clinicStaff']['walking'],
               worst_interval=[s['day'] for s in peak] if row['deaths'] else [],
               worst_deaths=peak[1]['deaths']-peak[0]['deaths'])
    return row


def productivity(row):
    row['net'] = row['gross'] - row['retainedSeed']
    row['netPerShift'] = round(row['net']/row['labor'], 3)
    row['netPer1000Days'] = round(1000*row['net']/row['resident_days'], 2)
    row['afterSowing'] = row['gross'] - row['sown']
    row['afterSowingPerShift'] = round(row['afterSowing']/row['labor'], 3)
    row['grossPerSeed'] = round(row['gross']/row['sown'], 2)


def totals(rows):
    fields = ('population','births','deaths','starved','immigration','natural','adult','parents',
              'meal_shortfall_days','resident_days','repeat','workdays','seats','tech','tools',
              'receipts','grain','registered','assessed','treated','days_at_risk',
              'water','power','waste','sewage','wages')
    if 'gross' in rows[0]:
        fields += ('plots','sown','gross','retainedSeed','labor','downtime','overflow','installed',
                   'charged','used','shifts','additionalGrain','food','firmfood','eaten',
                   'farmMetalImplement','farmImplementWork','farmSimpleAdditional157','spoil12','sownFromStore182')
    fields += tuple(k for k in MARKET if k in rows[0])
    out = {key:round(sum(r[key] for r in rows),2) for key in fields}
    out['rate'] = round(10000*out['meal_shortfall_days']/out['resident_days'],2)
    if 'gross' in out:
        productivity(out)
    if 'occupations' in rows[0]:
        jobs = {}
        for run in rows:
            for job in run['occupations']:
                record = jobs.setdefault(job['name'], {})
                for k in ('active','starts','shifts','output','wages'):
                    record[k] = round(record.get(k,0)+job[k], 4)
        out['occupations'] = jobs
    return out


if __name__ == '__main__':
    data = {}
    for version,pattern in VERSIONS:
        runs = [result(ROOT/pattern.format(seed), seed) for seed in range(2026,2030)]
        data[version] = {'runs':runs,'total':totals(runs)}
        if version=='生产修正前':
            for old, replay in zip(data['家庭秋储']['runs'],runs):
                if any(replay[k]!=v for k,v in old.items()):
                    raise ValueError(('replay mismatch', old['seed']))
        if version=='动态分工':
            for run in runs:
                seed=run['seed']
                old=json.loads((ROOT/f'_market_{seed}.json').read_text(encoding='utf8'))['snaps']
                new=json.loads((ROOT/f'_specialization_{seed}.json').read_text(encoding='utf8'))['snaps']
                for a,b in zip(old,new):
                    for k,v in a.items():
                        if k=='agriculture':
                            if any(b[k][item]!=value for item,value in v.items()):
                                raise ValueError((seed,b['day'],'changed production'))
                        elif b[k]!=v:
                            raise ValueError((seed,b['day'],'changed behavior',k))
        print(version, data[version]['total'])
        for r in runs:
            print(*(r[k] for k in ('seed','population','births','deaths','starved','immigration',
                'meal_shortfall_days','rate','adult','parents','registered','assessed','treated',
                'worst_interval','worst_deaths')))
    if len(sys.argv)>1:
        Path(sys.argv[1]).write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
