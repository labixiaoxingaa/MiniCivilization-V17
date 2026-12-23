"""Validate paired runs and print a Markdown table. No simulation state is changed."""
import json
import sys
from pathlib import Path

from check_prerequisites import audit


def summarize(path, revised):
    r = audit(path)
    data = json.loads(path.read_text(encoding='utf-8'))
    for s in data['snaps']:
        d = s['daily']
        if revised:
            pay = d['payroll']
            if pay['unverified'] or abs(pay['construction']) > 1e-8:
                raise ValueError((path, s['day'], 'public payroll', pay))
            if d['phases'].get('乞讨', {}).get('twoDays', 0):
                raise ValueError((path, s['day'], 'begging with two days of food'))
        if 'cohort' in s:
            c = s['cohort']
            if not (0 <= c['parents'] <= c['adult'] <= c['surviving'] <= c['registered'] <= s['births']):
                raise ValueError((path, s['day'], 'cohort', c))
    r['repeat'] = sum(t['repeat'] for t in d['mealGaps'].values())
    r['beg'] = d['phases'].get('乞讨', {}).get('count', 0)
    r['theft'] = d['phases'].get('偷窃', {}).get('count', 0)
    r['rate'] = round(10000 * r['meal_shortfall_days'] / r['resident_days'], 2)
    r['treated'] = r['clinic']['treated']
    r['power'] = round(r['utilities']['powerDelivered'], 1)
    r['water'] = round(r['utilities']['waterDelivered'], 1)
    return r


if __name__ == '__main__':
    root = Path(__file__).resolve().parent
    fields = 'seed day population births deaths immigration starved meal_shortfall_days resident_days rate repeat beg theft social workdays seats tech tools receipts treated water power'.split()
    print('|版本|种子|天|人口|出生|死亡|迁入|饿死|缺餐|居民日|每万日缺餐|连续缺餐|乞讨|偷窃|社交|工日|座次|科技|金属工具|签收|治疗|供水|配电|')
    print('|' + '---|' * (1 + len(fields)))
    for seed in (2026, 2027, 2028):
        for label, title in [('baseline','原版'), ('post','口粮'), ('combined','合并')]:
            row = summarize(root / f'_{label}_{seed}.json', label == 'combined')
            if row['seed'] != seed or row['day'] != 600:
                raise ValueError('Mismatched pair')
            print('|' + title + '|' + '|'.join(str(row[k]) for k in fields) + '|')
    for name in sys.argv[1:]:
        row = summarize(Path(name), True)
        print('|长跑|' + '|'.join(str(row[k]) for k in fields) + '|')
