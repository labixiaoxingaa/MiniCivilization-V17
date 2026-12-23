"""Package explicitly selected runtime files, verify their fingerprints, then smoke an extracted copy."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import tempfile, json,subprocess,hashlib

APP=Path(__file__).resolve().parents[1]
ROOT=APP.parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def main():
    evidence=APP/'evidence'
    release=json.loads((evidence/'release.json').read_text('utf8'))
    mapping=json.loads((evidence/'I-map.json').read_text('utf8'))
    assert release['hashes']==mapping['sourceHashes']=={p.name:sha(p) for p in (APP/'web').iterdir() if p.is_file()}
    assert all(release['sameSamples']) and len(release['sameSamples'])==3
    regression=json.loads((evidence/'regression.json').read_text('utf8'))
    assert len(regression['cases'])==17 and not regression['errors']
    assert not any(r['final']['audit']['errors'] for r in release['profiles']['I'])
    files=[ROOT/'02-启动文明演化（研究I）.cmd',ROOT/'server.py',APP/'launch.py',APP/'README.md',APP/'backend/verify.py']
    for folder in [ROOT/'runtime',ROOT/'.desktop-runtime',APP/'web',APP/'docs']:
        files.extend(p for p in folder.rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix!='.pyc')
    for name in ['acceptance','transit','release','paired','regression']+[f'{p}-{k}' for p in 'GHI' for k in ('trace','map')]:
        files.append(evidence/(name+'.json'))
    manifest={p.relative_to(ROOT).as_posix():sha(p) for p in files}
    dest=ROOT/'MiniCivilization-I-Windows.zip'
    with tempfile.TemporaryDirectory(prefix='mini-I-release-',ignore_cleanup_errors=True) as tmp:
        work=Path(tmp);z=work/'release.zip'
        with ZipFile(z,'w',compression=ZIP_DEFLATED) as pkg:
            for name in sorted(manifest):pkg.write(ROOT/name,name)
            pkg.writestr('SHA256.json',json.dumps(manifest,ensure_ascii=False,indent=2))
            pkg.writestr('先读我.txt','完整解压后双击 02-启动文明演化（研究I）.cmd。需要 Windows 和 WebView2。说明见 Evolution/README.md。')
        with ZipFile(z) as pkg:
            assert pkg.testzip() is None
            pkg.extractall(work/'I')
        root=work/'I'
        assert all(sha(root/name)==expected for name,expected in manifest.items())
        result=subprocess.run([str(root/'runtime/python.exe'),'-B','-X','utf8',str(root/'Evolution/launch.py'),'--smoke'],
            cwd=root,check=True,timeout=110,capture_output=True,text=True,encoding='utf8')
        smoke=json.loads(result.stdout)
        assert smoke['day']>=3 and smoke['open']
        dest.write_bytes(z.read_bytes())
        record={'file':dest.name,'bytes':dest.stat().st_size,'filesVerified':len(manifest),'sha256':sha(dest),
                'webBundle':mapping['bundle'],'extractedSmoke':smoke}
        (evidence/'package.json').write_text(json.dumps(record,ensure_ascii=False,indent=2),'utf8')
        print(record)
if __name__=='__main__':main()
