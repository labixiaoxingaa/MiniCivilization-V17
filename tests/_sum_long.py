# -*- coding: utf-8 -*-
import json
seeds = [2026, 2027, 2028, 2029]
def row(tag, s):
    cohort = s.get('cohort', {})
    dc = s.get('deathCauses', {})
    towns = s.get('towns', [])
    tr = sum(t.get('treasury', 0) for t in towns)
    pf = sum(t.get('publicFood', 0) for t in towns)
    seats = s.get('lessonSeats', 0)
    return dict(tag=tag, day=s['day'], pop=s['pop'], births=s['births'], deaths=s['deaths'],
                dh=dc.get('hunger', 0), dhd=dc.get('health', 0), newcomers=s.get('newcomers', 0),
                natural=s['births'] - s['deaths'], tech=s.get('tech', 0), tools=s.get('metalTools', 0),
                seats=seats, receipts=s.get('tradeLedger', {}).get('receipts', 0),
                treasury=round(tr, 1), pfood=round(pf, 1), cohort=cohort,
                missed=s.get('daily', {}).get('missedMeals', 0), resident=s.get('daily', {}).get('residentDays', 0),
                drought=s.get('drought'), tribes=s.get('tribes'))
for tag, pattern in [('ford', 'tests/_archive/20261223/_long_%d_ford.json'), ('system', 'tests/_archive/20261223/_long_%d_system.json')]:
    print('=====', tag)
    for sd in seeds:
        d = json.load(open(pattern % sd, encoding='utf-8'))
        r = row(sd, d['snaps'][-1])
        print(sd, r)
    print('mid snapshots (1200/1727/2127):')
    for sd in seeds:
        d = json.load(open(pattern % sd, encoding='utf-8'))
        for s in d['snaps']:
            if s['day'] in (1200, 1727, 2127):
                r = row(sd, s)
                print('  ', sd, r['day'], 'pop', r['pop'], 'b', r['births'], 'd', r['deaths'], 'dh', r['dh'], 'dhd', r['dhd'], 'new', r['newcomers'], 'tears', r['treasury'], 'pFood', r['pfood'], 'drought', r['drought'])
