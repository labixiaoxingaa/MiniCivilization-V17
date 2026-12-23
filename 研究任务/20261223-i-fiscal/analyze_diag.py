"""Aggregate 360-day cash deltas vs fiscalNote161 registrations by source site."""
from pathlib import Path
import json, re, collections

D = Path(__file__).resolve().parent
LOC = re.compile(r'([A-Za-z0-9_]+\.js):(\d+)')


def loc(site):
    m = LOC.search(site)
    return (m.group(1), int(m.group(2))) if m else ('other', 0)


def load():
    out = []
    for s in ('2026', '2027', '2031'):
        d = json.loads((D / f'diag-{s}-360.json').read_text('utf8'))
        out.append((s, d))
    return out


def main():
    data = load()
    items = collections.defaultdict(lambda: [0, 0.0, 0.0])
    notes = collections.defaultdict(lambda: [0, 0.0])
    for s, d in data:
        for r in d['rows']:
            for site, x in r['items']:
                f, line = loc(site)
                q = items[(f, line)]
                q[0] += 1
                q[1] += x
                q[2] += abs(x)
        for day, town, kind, amount, site in d['notes']:
            f, line = loc(site)
            notes[(f, line)][0] += 1
            notes[(f, line)][1] += amount

    allkeys = sorted(set(items) | set(notes))
    print('=== deltas vs fiscalNote161 by file:line (all rows, sorted by |delta - note|) ===')
    rows = []
    for k in allkeys:
        dn = items[k][1]
        nn = notes[k][1]
        rows.append((abs(dn - nn), k, items[k], notes[k]))
    for gap, k, it, nt in sorted(rows, reverse=True)[:45]:
        print(f'{k[0]}:{k[1]:<5d} delta={it[1]:10.3f} (n={it[0]:5d}) note={nt[1]:10.3f} (n={nt[0]:5d}) gap={it[1]-nt[1]:10.3f}')
    print('=== totals ===')
    print('items', sum(v[1] for v in items.values()), 'notes', sum(v[1] for v in notes.values()))
    print('bad rows', sum(len(d['rows']) for _, d in data),
          'abs', round(sum(abs(r['other']) for _, d in data for r in d['rows']), 3),
          'net', round(sum(r['other'] for _, d in data for r in d['rows']), 3))
    print('rejected', sum(len(d['rejected']) for _, d in data))


if __name__ == '__main__':
    main()
