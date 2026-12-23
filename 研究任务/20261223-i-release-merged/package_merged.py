"""Package the post-merge 122-file I worktree without touching the pre-merge 121-file evidence chain."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import tempfile, json, subprocess, hashlib

HERE = Path(__file__).resolve().parent
APP = HERE.parents[1] / 'Evolution'
ROOT = APP.parent
E = APP / 'evidence'


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main():
    web = {p.name: sha(p) for p in (APP / 'web').iterdir() if p.is_file()}
    assert len(web) == 122, f'expected 122 web files, got {len(web)}'
    assert 'freightRailI.js' in web and 'accountsI.js' in web and 'accountsI.css' in web
    bundle = hashlib.sha256(
        json.dumps(web, sort_keys=True, ensure_ascii=False).encode('utf8')
    ).hexdigest()

    # Independent manifest of the current worktree; no circular reference to the zip hash.
    manifest_record = {
        'profile': 'I-merged',
        'source': 'Evolution/web',
        'webFiles': len(web),
        'webBundle': bundle,
        'sourceHashes': web,
    }
    (E / 'merged-web-manifest.json').write_text(
        json.dumps(manifest_record, ensure_ascii=False, indent=2) + '\n', 'utf8'
    )

    files = [
        ROOT / '02-启动文明演化（研究I）.cmd',
        ROOT / 'server.py',
        APP / 'launch.py',
        APP / 'README.md',
        APP / 'backend/verify.py',
    ]
    for folder in [ROOT / 'runtime', ROOT / '.desktop-runtime', APP / 'web', APP / 'docs']:
        files.extend(
            p for p in folder.rglob('*')
            if p.is_file() and '__pycache__' not in p.parts and p.suffix != '.pyc'
        )
    for name in ['acceptance', 'transit', 'release', 'paired', 'regression'] + [
        f'{p}-{k}' for p in 'GHI' for k in ('trace', 'map')
    ]:
        files.append(E / (name + '.json'))
    assert all(p.is_file() for p in files), [str(p) for p in files if not p.is_file()]
    manifest = {p.relative_to(ROOT).as_posix(): sha(p) for p in files}

    dest = ROOT / 'MiniCivilization-I-Windows-122.zip'
    with tempfile.TemporaryDirectory(prefix='mini-I-merged-', ignore_cleanup_errors=True) as tmp:
        work = Path(tmp)
        z = work / 'release.zip'
        with ZipFile(z, 'w', compression=ZIP_DEFLATED) as pkg:
            for name in sorted(manifest):
                pkg.write(ROOT / name, name)
            pkg.writestr('SHA256.json', json.dumps(manifest, ensure_ascii=False, indent=2))
            pkg.writestr(
                '先读我.txt',
                '完整解压后双击 02-启动文明演化（研究I）.cmd。需要 Windows 和 WebView2。\n'
                '此包为 2026-12-23 合并 H 有偿货运铁路后的 I 版（122 份 Web 资源）。\n'
                '说明见 Evolution/README.md。根目录 MiniCivilization-I-Windows.zip 为合并前 121 份基线快照。\n',
            )
        with ZipFile(z) as pkg:
            assert pkg.testzip() is None
            pkg.extractall(work / 'I')
        root = work / 'I'
        assert all(sha(root / name) == expected for name, expected in manifest.items())
        result = subprocess.run(
            [str(root / 'runtime/python.exe'), '-B', '-X', 'utf8',
             str(root / 'Evolution/launch.py'), '--smoke'],
            cwd=root, check=True, timeout=110, capture_output=True,
            text=True, encoding='utf8',
        )
        smoke = json.loads(result.stdout)
        assert smoke['day'] >= 3 and smoke['open']
        dest.write_bytes(z.read_bytes())
        record = {
            'file': dest.name,
            'bytes': dest.stat().st_size,
            'filesVerified': len(manifest),
            'sha256': sha(dest),
            'webFiles': len(web),
            'webBundle': bundle,
            'extractedSmoke': smoke,
            'note': 'Post-merge 122-file worktree; pre-merge 121-file evidence chain left intact.',
        }
        (E / 'merged-package.json').write_text(
            json.dumps(record, ensure_ascii=False, indent=2) + '\n', 'utf8'
        )
        print(json.dumps(record, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
