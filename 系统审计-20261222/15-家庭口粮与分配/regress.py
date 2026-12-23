"""Run all of G's reviewed joint fixtures in a temporary browser on the overlay."""
import sys,json,io,contextlib
from bundle import A,D,R,build
sys.path.insert(0,str(R/'tests'))
import joint_development183 as joint

def main():
    checks=list(json.loads((A/'独立验收/G_联合验收.json').read_text('utf8'))['results'])
    assert len(checks)==17
    # --only prevents this run from writing G's original results.
    sys.argv=['joint_development183.py','--only',','.join(checks)]
    joint.build=build
    log=io.StringIO()
    try:
        with contextlib.redirect_stdout(log):
            joint.main()
    finally:
        lines=log.getvalue().splitlines()
        done={c:any(s.startswith(c+' True') for s in lines) for c in checks}
        out={'controlled':True,'index':build()[1]['G']['index.html'],'tests':done,'log':lines}
        (D/'joint.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),'utf8')
        print('\n'.join(lines))
    assert all(done.values())
if __name__=='__main__':main()
