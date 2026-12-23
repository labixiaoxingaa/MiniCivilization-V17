"""Verify repeatability against the untraced run and summarize daily food exposure."""
import json
from pathlib import Path
from statistics import median

from compare_civilization import summarize


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def compare(trace, reference):
    summarize(trace, True)
    summarize(reference, True)
    report = load(trace)
    ref = {s['day']: s for s in load(reference)['snaps']}
    for snap in report['snaps']:
        for field in ('pop', 'births', 'deaths', 'deathCauses', 'newcomers', 'towns', 'daily',
                      'tradeLedger', 'clinic', 'cohort', 'utilities', 'lessonSeats'):
            if snap[field] != ref[snap['day']][field]:
                raise ValueError(('trace changed trajectory', snap['day'], field))
    rows = report['foodWindow']
    if len({(r['day'],r['id']) for r in rows}) != len(rows):
        raise ValueError('Duplicate town-day')
    days = sorted({r['day'] for r in rows})
    if days != list(range(days[0], days[-1]+1)):
        raise ValueError('Gaps in observation window')
    for kind in ('drought', 'cold', 'plague'):
        active = {r['day'] for r in rows if r[kind]}
        print(kind, len(active), min(active, default=None), max(active, default=None))
    print('town | days | missed meals | deficit | median stored days | empty public stores | '
          'local bulk stock days | public orders | treasury change at inheritance')
    for town in sorted({r['id'] for r in rows}):
        for start, end in [(1670,1710),(1711,1756),(1757,1804),(1805,1827)]:
            data = [r for r in rows if r['id']==town and start<=r['day']<=end and r['need']>0]
            if not data:
                continue
            stock = [(r['personal']+r['pantry']+r['firms']+r['grain']+r['common'])/r['need'] for r in data]
            print(town, f'{start}-{end}', sum(r['miss'] for r in data),
                  round(sum(r['shortfall'] for r in data), 2), round(median(stock), 2),
                  sum(r['grain']<1e-8 for r in data), sum(r['bulk']>0 for r in data),
                  sum(r['ordered'] for r in data), round(sum(r['estateTax'] for r in data),2), sep=' | ')


if __name__ == '__main__':
    root = Path(__file__).resolve().parent
    compare(root/'_archive'/'20261223'/'_window_2027.json', root/'_archive'/'20261223'/'_long_2027.json')
