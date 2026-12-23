"""微型文明本地服务：静态页面托管 + 观察记录落盘（纯规则引擎，无需任何模型）。"""
import json
import re
import hashlib
from datetime import datetime, timezone
import os
import threading
import webbrowser
import sys
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

class WorldServer(ThreadingHTTPServer):
    request_queue_size = 128


ROOT = Path(__file__).resolve().parent
PORT = int(os.environ.get('TOWN_PORT', '18790'))

# 运行进度只保留最近这么多条，避免长跑日志无限膨胀。
MAX_PROGRESS_LINES = 2000
# 文明事件日志同样限制行数，避免存档无限膨胀。
MAX_JOURNAL_LINES = 20000

OBSERVATION_ROOT = ROOT / '观察记录'
OBSERVATION_LOCK = threading.Lock()
OBSERVATION_KEYS = {}


# Bound work on the hot path: append only; compact in batches every 64 overflow rows.
PROGRESS_TRIM_BATCH = 64
_PROGRESS_COUNTS = {}

def _line_count(path):
    if not path.exists():
        return 0
    with path.open('rb') as stream:
        return sum(block.count(b'\n') for block in iter(lambda: stream.read(1024 * 1024), b''))

def trim_file(path, max_lines, overflow=0):
    if not path.exists() or max_lines <= 0:
        return
    from collections import deque
    temp = path.with_suffix('.compact.tmp')
    try:
        with path.open('rb') as stream:
            if overflow:
                # Normal batch: stream the exact tail, no full decoded copy.
                for _ in range(overflow):
                    stream.readline()
                with temp.open('wb') as output:
                    import shutil
                    shutil.copyfileobj(stream, output, length=1024 * 1024)
            else:
                tail = deque(stream, maxlen=max_lines)
                with temp.open('wb') as output:
                    output.writelines(tail)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)

def append_progress(path, line):
    # A single server owns this archive, and callers hold OBSERVATION_LOCK.
    if path not in _PROGRESS_COUNTS:
        count = _line_count(path)
        # A previous interrupted append must not swallow the next complete JSON record.
        if path.exists() and path.stat().st_size:
            with path.open('rb+') as existing:
                existing.seek(-1, os.SEEK_END)
                if existing.read(1) != b'\n':
                    existing.write(b'\n')
                    count += 1
        _PROGRESS_COUNTS[path] = count
    with path.open('ab') as output:
        output.write(line)
    _PROGRESS_COUNTS[path] += 1
    overflow = _PROGRESS_COUNTS[path] - MAX_PROGRESS_LINES
    if overflow >= PROGRESS_TRIM_BATCH:
        try:
            trim_file(path, MAX_PROGRESS_LINES, overflow)
        except PermissionError:
            # A reader can briefly hold the file open on Windows. Keep all records and retry later.
            return
        _PROGRESS_COUNTS[path] = MAX_PROGRESS_LINES


def write_observation(body):
    world_id = body.get('id')
    if not isinstance(world_id, str) or not re.fullmatch(r'[0-9]{17}-[a-z0-9]{1,12}', world_id):
        raise ValueError('invalid world id')
    if not isinstance(body.get('day'), int) or not isinstance(body.get('summary'), dict):
        raise ValueError('invalid observation')
    observed_at = datetime.now(timezone.utc).isoformat()
    directory = OBSERVATION_ROOT / world_id
    journal = directory / '文明事件.jsonl'
    records = []
    for kind in ('activity', 'civilization', 'events', 'conversations', 'history'):
        items = body.get(kind, [])
        if not isinstance(items, list) or len(items) > 2000:
            raise ValueError('invalid observation entries')
        for item in reversed(items) if kind != 'history' else items:
            if not isinstance(item, dict):
                raise ValueError('invalid observation item')
            signature = hashlib.sha256(json.dumps([kind, item], ensure_ascii=False, sort_keys=True).encode('utf-8')).hexdigest()
            records.append((signature, {'observed_at': observed_at, 'kind': kind, 'event': item}))
    with OBSERVATION_LOCK:
        directory.mkdir(parents=True, exist_ok=True)
        if world_id not in OBSERVATION_KEYS:
            known = set()
            if journal.exists():
                with journal.open(encoding='utf-8') as source:
                    for line in source:
                        try:
                            known.add(json.loads(line)['key'])
                        except (ValueError, KeyError):
                            continue
            OBSERVATION_KEYS[world_id] = known
        known = OBSERVATION_KEYS[world_id]
        with journal.open('a', encoding='utf-8') as output:
            for signature, entry in records:
                if signature in known:
                    continue
                output.write(json.dumps({'key': signature, **entry}, ensure_ascii=False) + '\n')
                known.add(signature)
        # 裁剪文明事件日志，避免无限膨胀；裁剪后重建去重集合与磁盘保持一致。
        if journal.exists() and _line_count(journal) > MAX_JOURNAL_LINES:
            try:
                trim_file(journal, MAX_JOURNAL_LINES)
            except PermissionError:
                # Windows 下读取器可能短暂占用文件，保留全部记录下次再试。
                pass
            else:
                known = OBSERVATION_KEYS[world_id] = set()
                with journal.open(encoding='utf-8') as source:
                    for line in source:
                        try:
                            known.add(json.loads(line)['key'])
                        except (ValueError, KeyError):
                            continue
        summary = {'observed_at': observed_at, 'day': body['day'], 'cursor': body.get('cursor'), **body['summary']}
        latest = directory / '最新状态.json'
        previous = json.loads(latest.read_text(encoding='utf-8')) if latest.exists() else None
        if previous is None or (summary['day'], summary['cursor'] if summary['cursor'] is not None else 10000) >= (previous['day'], previous['cursor'] if previous['cursor'] is not None else 10000):
            temp = directory / '最新状态.tmp'
            temp.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding='utf-8')
            temp.replace(latest)
            if previous is None or (summary['day'], summary['cursor']) != (previous['day'], previous['cursor']):
                progress = directory / '运行进度.jsonl'
                append_progress(progress, (json.dumps(summary, ensure_ascii=False) + '\n').encode('utf-8'))
    return {'ok': True, 'world_id': world_id}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        # 观察内容不含敏感信息，访问日志保持安静。
        pass

    def safe_host(self):
        host = self.headers.get('Host', '').lower()
        origin = self.headers.get('Origin')
        allowed = {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}
        return host in allowed and (origin is None or origin in {f'http://{x}' for x in allowed})

    def send_json(self, status, body):
        data = json.dumps(body, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except ConnectionError:
            pass

    def do_GET(self):
        if not self.safe_host():
            self.send_json(403, {'error': '仅允许本机访问'})
            return
        if self.path == '/favicon.ico':
            self.send_response(204)
            self.end_headers()
            return
        if self.path == '/api/health':
            self.send_json(200, {'ready': True, 'engine': 'rules', 'port': self.server.server_port})
        elif self.path in ('/', '/index.html','/metropolis17.js','/facilities16.js','/gridDistrict16.js','/services16.js','/operations16.js','/serviceArt16.js','/districtArt16.js','/facilityDesk16.js','/runtime16.js','/metricsWorker16.js','/commerce16.js','/supply163.js','/recovery162.js','/development16.js','/industry16.js','/networks16.js','/dashboard16.js','/modern16.css','/industry15.js','/supply15.js','/economy15.js','/industryDesk15.js','/industry15.css','/album.js', '/civilization.js','/society.js','/civilClock169.js','/hazards169.js','/weatherVisual169.js','/warVisual169.js','/fencedPasture170.js','/meatMarket170.js','/householdGoods170.js','/armyRoles169.js','/institutions.js','/physics.js','/transport.js','/eras.js','/three.min.js','/world3d.js','/atlas.js','/storage.js','/screen.js','/valley.css','/valleyLife.js','/lifeEconomy148.js','/life.css','/farmland.js','/cropResearch20.js','/soilCycle21.js','/civilPowerSupply22.js','/farmInputs22.js','/associations.js','/ecologyWorld.js','/lineageWorld.js','/crossKin24.js','/crossHousehold24.js','/homeRoom26.js','/residency26.js','/externalMigration27.js','/continuity28.js','/evolution14.js','/recovery141.js','/fiscal161.js','/freight142.js','/history14.js','/polityPressure25.js','/governanceWorld.js','/observerWorld.js','/commonsWorld.js','/tenancyWorld.js','/adoptionWorld.js','/trafficCapacity.js','/commuteDemand.js','/educationProgress145.js','/academyProjects164.js','/educationExam166.js','/talentMobility145.js','/roadWorks.js','/urbanLand.js','/urbanServices.js','/culturalLegacy.js','/cultureLife148.js','/trafficView.js','/trafficView.css','/urbanEconomy9.js','/leisureEconomy13.js','/recreation29.js','/cinemaEconomy149.js','/cityPlanning9.js','/cityDesk9.js','/cityDesk9.css','/roadNetwork10.js','/publicTransit10.js','/urbanUtilities10.js','/cityAtlas10.js','/origins11.js','/traditions11.js','/commonwealth11.js','/stateGovernance23.js','/stateServices23.js','/voluntaryAccession25.js','/polityContinuity24.js','/politicalAccession25.js','/provinceAdministration25.js','/chronicle11.js','/agency12.js','/materials12.js','/streets12.js','/digitalServices146.js','/internet148.js','/worldDesk12.js','/worldDesk12.css','/chronicle11.css','/cityAtlas10.css'):
            filename = self.path[1:] or 'index.html'
            data = (ROOT / filename).read_bytes()
            self.send_response(200)
            self.send_header('Content-Type', 'image/jpeg' if filename.endswith('.jpg') else 'application/javascript; charset=utf-8' if filename.endswith('.js') else 'text/css; charset=utf-8' if filename.endswith('.css') else 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(data)
        else:
            self.send_json(404, {'error': '未找到页面'})

    def do_POST(self):
        if not self.safe_host():
            self.send_json(403, {'error': '仅允许本机访问'})
            return
        if self.path == '/api/observe':
            try:
                size = int(self.headers.get('Content-Length', '0'))
                if not 0 < size <= 2097152:
                    raise ValueError('bad observation length')
                body = json.loads(self.rfile.read(size))
                self.send_json(200, write_observation(body))
            except ConnectionError:
                return
            except (OSError, ValueError, KeyError, TypeError):
                self.send_json(400, {'error': '观察记录写入失败'})
            return
        self.send_json(404, {'error': '未找到接口'})


def check_health(url):
    with urllib.request.urlopen(url, timeout=2) as response:
        return json.load(response)


if __name__ == '__main__':
    try:
        server = WorldServer(('127.0.0.1', PORT), Handler)
    except OSError:
        try:
            check_health(f'http://127.0.0.1:{PORT}/api/health')
        except (OSError, ValueError, AttributeError):
            raise
        print(f'微型文明已在本机运行：http://127.0.0.1:{PORT}/', flush=True)
        if '--open' in sys.argv:
            webbrowser.open(f'http://127.0.0.1:{PORT}/')
        sys.exit(0)
    print(f'微型文明 http://127.0.0.1:{PORT}/（纯规则引擎，无需本地模型或联网）', flush=True)
    if '--open' in sys.argv:
        threading.Thread(target=webbrowser.open, args=(f'http://127.0.0.1:{PORT}/',), daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
