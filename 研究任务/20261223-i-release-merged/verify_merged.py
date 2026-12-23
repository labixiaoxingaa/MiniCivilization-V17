"""Read-only verification of the post-merge 122-file I worktree and its release package."""
from pathlib import Path
from zipfile import ZipFile
import json, hashlib, sys

HERE = Path(__file__).resolve().parent
APP = HERE.parents[1] / 'Evolution'
ROOT = APP.parent
E = APP / 'evidence'


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main():
    web_manifest = json.loads((E / 'merged-web-manifest.json').read_text('utf8'))
    pkg_record = json.loads((E / 'merged-package.json').read_text('utf8'))
    web = {p.name: sha(p) for p in (APP / 'web').iterdir() if p.is_file()}
    assert web == web_manifest['sourceHashes'], 'worktree web hashes != merged-web-manifest.json'
    assert len(web) == web_manifest['webFiles'] == 122
    bundle = hashlib.sha256(
        json.dumps(web, sort_keys=True, ensure_ascii=False).encode('utf8')
    ).hexdigest()
    assert bundle == web_manifest['webBundle'] == pkg_record['webBundle']

    zip_path = ROOT / pkg_record['file']
    assert sha(zip_path) == pkg_record['sha256'], 'zip hash != merged-package.json'
    with ZipFile(zip_path) as pkg:
        assert pkg.testzip() is None
        inner = json.loads(pkg.read('SHA256.json').decode('utf8'))
        assert len(inner) == pkg_record['filesVerified']
        for name, expected in inner.items():
            assert hashlib.sha256(pkg.read(name)).hexdigest() == expected, name
        zipped_web = {
            Path(n).name: hashlib.sha256(pkg.read(n)).hexdigest()
            for n in pkg.namelist()
            if n.startswith('Evolution/web/') and not n.endswith('/')
        }
        assert zipped_web == web, 'zip Evolution/web != current worktree'
    summary = {
        'ok': True,
        'webFiles': len(web),
        'webBundle': bundle,
        'package': pkg_record['file'],
        'packageSha256': pkg_record['sha256'],
        'filesVerified': len(inner),
        'extractedSmoke': pkg_record['extractedSmoke'],
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
