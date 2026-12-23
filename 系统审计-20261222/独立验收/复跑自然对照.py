"""固定源快照，复跑原版或正式B的自然仿真；不加载玩家存档。"""
import argparse,hashlib,json,pathlib,sys,tempfile,shutil
HERE=pathlib.Path(__file__).resolve().parent
ROOT=HERE.parents[1]
sys.path.insert(0,str(ROOT));sys.path.insert(0,str(ROOT/'tests'))
import diag_evolution as diag
def main():
    ap=argparse.ArgumentParser();ap.add_argument('version',choices=('original','B','C'));ap.add_argument('seed',type=int);ap.add_argument('days',type=int);ap.add_argument('output',type=pathlib.Path)
    args=ap.parse_args();target=args.output.resolve()
    if target.exists():raise FileExistsError('Specify a new output filename: '+str(target))
    manifest=json.loads((HERE/('候选C入口指纹.json' if args.version=='C' else '候选B入口指纹.json')).read_text(encoding='utf-8'));hashes=manifest[args.version if args.version in ('B','C') else 'before']
    if args.version in ('B','C'):diag.SNAP='()=>{const o=('+diag.SNAP+')();const r=riverFoodBook176();o.qa183={urgentStoreMeals:lifeBook().urgentStoreMeals183||0,urgentLandings:r.urgentLandings183||0,urgentPortions:r.urgentPortions183||0};return o;}'
    with tempfile.TemporaryDirectory() as t:
        d=pathlib.Path(t)
        for pat in ('*.css','*.html','*.js'):
            for p in ROOT.glob(pat):shutil.copy2(p,d/p.name)
        for name,digest in hashes.items():
            p=ROOT/name
            if hashlib.sha256(p.read_bytes()).hexdigest()!=digest:
                p=(HERE/('冻结'+args.version+'变更文件')/name) if args.version in ('B','C') else ROOT/'_backup-before-causal-audit-20261222'/name
            if not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest()!=digest:
                raise RuntimeError('No verified source: '+name)
            shutil.copy2(p,d/name)
        diag.server.ROOT=d;sys.argv=['diag',str(args.seed),str(args.days),str(target)];diag.main()
    from check_prerequisites import audit
    r=audit(target);print('All snapshot checks passed:',r['snapshots'])
if __name__=='__main__':main()
