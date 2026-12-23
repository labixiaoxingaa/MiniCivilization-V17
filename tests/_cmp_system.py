# -*- coding: utf-8 -*-
import json, sys
files = [('base26', 'tests/_archive/20261223/_system_baseline_2026.json'), ('fix26', 'tests/_archive/20261223/_system_fix_2026.json'),
         ('fix27', 'tests/_archive/20261223/_system_fix_2027.json')]
for tag, f in files:
    with open(f, encoding='utf-8') as fh:
        d = json.load(fh)
    print('=====', tag, 'seed', d['seed'], 'errors', d['errors'])
    for s in d['snaps']:
        T = s['towns']
        pf = sum(t['publicFood'] for t in T); tr = sum(t['treasury'] for t in T); fl = sum(t['floor'] for t in T)
        cm = sum(t['commons'] for t in T); st = sum(t['store'] for t in T)
        gt = sum(t['brief']['grainTax'] for t in T); gs = sum(t['brief']['grainSent'] for t in T)
        corp = sum(t['brief']['corporate'] for t in T); per = sum(t['brief']['personal'] for t in T); wag = sum(t['brief']['wages'] for t in T)
        print('d%4d pop%4d b%3d dth%3d new%3d | ages c%d a%d m%d e%d | treas %6.1f/%5.1f pFood %6.1f commons %5.1f store %7.1f | tax30d G%6.1f C%6.1f P%5.1f W%4.1f sent%6.1f | medMoney %.2f' % (
            s['day'], s['pop'], s['births'], s['deaths'], s['newcomers'], s['ages']['child'], s['ages']['adult'], s['ages']['mature'], s['ages']['elder'],
            tr, fl, pf, cm, st, gt, corp, per, wag, gs, s['money']['median']))
    s = d['snaps'][-1]
    print(' famReady', s['famReady'])
    print(' birthBook', s['birthBook'])
    print(' taxPot', s['taxPotential'])
    print(' sys', s['sys'])
    print(' coupleReasons', s['coupleReasons'])
    # final town detail
    for t in s['towns']:
        print('  town', t['id'], t['name'], 'pop', t['pop'], 'treas', t['treasury'], 'floor', t['floor'],
              'pFood', t['publicFood'], 'commons', t['commons'], 'store', t['store'], 'price', t['price'],
              'cov', t['coverage'], 'resD', t['reserveDays'], 'taxPot', s['taxPotential'],
              'brief', {k: t['brief'][k] for k in ('opening', 'closing', 'personal', 'corporate', 'aid', 'material', 'wages', 'grainTax', 'grainSent', 'grainStock')},
              'tech', t['techCount'], 'bld', t['buildings'])
        print('    firms', t['firms'])
