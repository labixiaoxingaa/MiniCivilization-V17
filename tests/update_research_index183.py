"""Local, read-only evidence inventory. Regeneration writes only three owner-facing navigation files."""
import argparse,datetime,hashlib,html,json,os,time
from pathlib import Path
from urllib.parse import quote
R=Path(__file__).resolve().parents[1];A=R/'系统审计-20261222';Q=A/'独立验收'
def rd(p):
 try:return json.loads(p.read_text(encoding='utf8'))
 except (OSError,ValueError):return {}
def url(p):return quote(p.relative_to(R).as_posix(),safe='/_.-')
def l(p,k=None):return '['+(k or p.name)+']('+url(p)+')'
def al(p,k=None):return '<a href="'+url(p)+'">'+html.escape(k or p.name)+'</a>'
def write(p,s):
 q=p.parent/(p.name+'.writing');q.write_text(s,encoding='utf8');q.replace(p)
def procs():
 jobs=[]
 try:
  import psutil
  for proc in psutil.process_iter(['name']):
   if str(proc.info['name']).lower() not in ('python.exe','pythonw.exe'):continue
   try:
    cwd=Path(proc.cwd());a=proc.cmdline()[1:]
    if R not in (cwd,*cwd.parents) and not any(str(R).lower() in v.lower() for v in a):continue
    s=' '.join(x.replace(str(R)+os.sep,'') for x in a)
    if len(s)>1000 or any(x in ('-','-c') for x in a) or 'update_research_index183' in s:continue
    if any(k in s for k in ('ladder','disaster_replay','evolution','accept','audit','联合','自然','验证','验收','回归','resume','fixture','verify','probe','phase','checkpoint')):jobs.append((proc.pid,s))
   except (psutil.AccessDenied,psutil.NoSuchProcess,OSError):pass
 except ImportError:pass
 return jobs
def run():
 dt=datetime.datetime.now().astimezone().isoformat(timespec='seconds');jobs=[]
 for lock in A.glob('万人自然阶梯/*/运行中.lock'):
  try:
   import psutil
   pid=int(lock.read_text());
   if not psutil.pid_exists(pid):continue
   pp=psutil.Process(pid);cs=pp.cmdline();cs=' '.join(cs[1:]);
   if 'natural_ladder183.py' in cs:jobs.append((pid,cs))
  except (OSError,ValueError,ImportError,RuntimeError):pass
 ix=R/'README_研究总索引.md';st=R/'当前续接状态.md';pg=R/'打开研究导航.html'
 g=(A/'独立验收/G_联合验收.json').exists() and (A/'候选G指纹.json').exists() and (A/'启动候选G试验局.cmd').exists()
 app='G' if g else 'F'
 sec={'从这里开始':['02-文明系统因果审计与整体验收.html','01-文明因果拓扑.svg','03-五条反馈链与断点.svg','04-灾年经济与设施实况.svg'],'能够实际运行的新机制':['启动候选'+app+'试验局.cmd','候选'+app+'指纹.json','独立验收/G_联合验收.json' if g else '独立验收/F_八系统联合回归.json','企业与资金验收.md','高阶工业采购候选/README-研究日志.md','教育科研与生产验收.md'],'真设施、合法土地与自治政府':['设施修复候选/民用配电公交货铁/README.md','06-客运铁路隔离候选/说明.md','08-和平联邦隔离候选/README.md','09-真实副田扩种隔离候选/README.md','09-都市空间隔离候选/README.md' if (A/'09-都市空间隔离候选/README.md').is_file() else '09-都市空间隔离候选/results.json'],'最关键的对照和继续工作':['04-万人科技都市与国家分层验收协议.md','人口与灾年专题.md','独立验收/00-研究索引与续接.md','120人灾年-联合E.json','万人自然阶梯/D-s2026-w192-i120/当前进度.json','万人自然阶梯/D-s2026-w192-i120/最近世界.json.gz','万人自然阶梯/D-s2026-w192-i120/上一世界.json.gz']}
 gp=A/'万人自然阶梯/G-s2026-w192-i120/当前进度.json'
 if g and gp.is_file():
  sec['最关键的对照和继续工作']=sec['最关键的对照和继续工作'][:-3]+['万人自然阶梯/D-s2026-w192-i120/当前进度.json','万人自然阶梯/G-s2026-w192-i120/当前进度.json','万人自然阶梯/G-s2026-w192-i120/最近世界.json.gz']
 if (A/'联合H-运行与验收.md').is_file():
  sec['能够实际运行的新机制'][1]='联合H-运行与验收.md'
  sec['最关键的对照和继续工作'][3]='120人灾年-联合G.json'
 man=rd(A/'放行档案指纹.json');active=next((k for k in ('original','safe','C') if man and all((R/n).exists() and hashlib.sha256((R/n).read_bytes()).hexdigest()==v.get(k) for n,v in man.items())),'超出最初11文件口径，读当前快照')
 idx=['# 微型文明 · 研究总索引','',f'最近更新：{dt}。新开世界请用最外层 00-启动微型文明（推荐G）.cmd；回原进度仍用原 Start.cmd，两者完全分开。整个目录可断网查看。','',l(st,'当前续接状态与命令')+' · '+l(pg,'浏览器导航'),'']
 for k,ls in sec.items():idx+=['## '+k,'']+['- '+l(A/x) for x in ls if (A/x).exists()]+['']
 idx+=['## 修改前备份及本地研究原件','',l(R/'_backup-before-causal-audit-20261222','最初修改前按名原文件')+'；'+l(R/'tests/release_safety183.py','只在指纹匹配时才可还原的工具')+'。玩家原局来源：观察记录/20261222152011514-pmzvfy84/运行进度.jsonl。','', '不再全盘罗列或新增归档淘汰试验。历史否决只保留必要指标和对应管理备份，保护重要用户原件。']
 idx+=['','## 重点验证与下一步','','- 只保留能复用的正反结论；A/B/C作为比较行，不提供一排历史启动器。下载离线工作副本时，可以只带本索引、总报告、关键专题、最新候选与正常版指纹、必要的当前与上一世界。','- 同一模拟日下，名义收费不等于实收、建成不等于运营、期末人口不等于持续一年的城市。详见报告和万人验收规范。','- '+l(R/'tests/disaster_replay183.py','重现120人真实灾年')+'；'+l(R/'tests/joint_candidate_e183.py','联合版受控业务验证')+'；'+l(R/'tests/natural_ladder183.py','可中断真实自然阶梯')+'；'+l(R/'tests/ladder_checkpoint_report183.py','逐镇财政、市政、经济与承载提取')+'。']
 status=['# 当前续接状态','',f'本机时间：{dt}。最初11项的原Start工作树指纹：{active}。当前推荐可玩版为独立G，原入口保留。','',l(ix,'返回研究总索引')+' · '+l(pg,'离线网页')+' · '+l(Q,'原始独立验收'),'','## 已知结论与版本边界','','- 原版120/96/2026：23个同日节点各7核心指标与真实玩家记录匹配。D1891原版228人/194死/7017次缺餐。当前保守诊断版重复上述23×7，不因美化数字而冒充修好。','- A扩围水费被撤回；B改公粮订单和录取/家庭/急食机制；C恢复合理提前备房。D新增依真实交期、货源和家庭余钱的提前预购。120人样本D1891有375人/0死/1431次缺餐，但80人2027样本D2300仅253人/331死，不能宣称跨种子抗灾成功。','- E联合企业实物交割、能源/公交/客货首轨与D；F再加真实工业采购和自愿服务登记。各联合、行业和失败测试有原始文件。对照期间不注人口、资金或粮；报名、在途、签收、消费和实产分别记账。','- 真实自然教育专项D3495首张大学证，人口专项D3555首次见到本地出生者再育。这些都不是多人城市或当前默认政策成绩。目标为同一真实主权国家或连续通勤都市在万人上至少维持一年，有企业、工业和公共服务，不能只加总地图人口。','- 恢复后的原生世界可以继续，但旧格式存在暂态寻路/市场订单造成的重启分歧；严格配对要用同一进程，未通过分叉验真的恢复需标注为新分支。','', '## 已修系统的最新证据','','- 同一120人种子，E于第1891日357人生101死74迁210，国库18.61，真公交42上车/18抵达，铁路仍0。','- 农田39项控制验真；工业采购、合法择址、有偿增班、末端电缆已分别打通。自然接线样本第1877日施工23格完成，1920仍无实产，不能把工单当销量。','- 联邦46项、实际住宅施工与入住29项，均是受控流程，不等于自然成立万人联邦。新存档候选两种子/两地图各15日连做与存读后全状态逐字一致，12项断路非法路线反例通过，仅涉及新候选而非旧D档。','','## 实际跑到哪了','']
 for p in [A/name for name in ('120人灾年-修改前.json','120人灾年-隔离提前订粮试验.json','120人灾年-联合E.json')]:
  d=rd(p);rs=d.get('snapshots') or []
  if rs:
   r=rs[-1];status+=['- '+l(p)+f"：D{r['day']}，{r['population']}人、生{r['births']}死{r['deaths']}、迁入{r['newcomers']}、累计缺餐{r['missed']}，"+('已完成' if d.get('complete') else '末次写盘')+'。']
 for p in [Q/name for name in ('2027_before.json','G_2027_2300.json')]:
  d=rd(p);rs=d.get('snaps') or []
  if rs:
   r=rs[-1];status+=['- '+l(p)+f"：D{r['day']}，{r['pop']}人、死{r['deaths']}、国库{r['treasury']}。"]
 for p in A.glob('万人自然阶梯/*/当前进度.json'):
  d=rd(p)
  if d and 'day' not in d:
   status+=['- '+l(p)+'：'+d.get('profile','')+'；状态 '+d.get('state','排队')+'。未启动不计入自然实绩。'];continue
  if d:
   status+=['- '+l(p)+f"：{d['profile']}；{d['map']}×{d['map']*2//3}，种子{d['seed']}，初始{d['initial']}；D{d['day']}有{d['pop']}人、最大登记聚落{d['largestTown']}。最大同一主权{d.get('largestSovereign','未测')}，最大实证连续建成区{d.get('largestBuilt','未测')}，已证多中心{d.get('largestProvenMetro','未测')}。最近检查点D{d['checkpoint']}。末次进程状态 {d['state']}。"]
   for q in sorted(p.parent.glob('*.gz')):status+=['  - '+l(q)+f'：{q.stat().st_size:,} 字节，原生模拟世界和随机状态（不是玩家档）。']
 status+=['','## 活动进程','']+(['- PID '+str(n)+'：'+s for n,s in jobs] or ['- 未能枚举活跃项目进程，核对上述JSON最后写入时间及阶梯目录运行中.lock，不要重复启动。'])
 status+=['','## 停机后怎样继续','','从项目根目录运行以下命令；不要同时运行两个进程写同一世界。','','    python -B -X utf8 tests/update_research_index183.py','    python -B -X utf8 tests/joint_development183.py' if g else '    python -B -X utf8 tests/joint_candidate_e183.py --profile F','    python -B -X utf8 tests/season_order_audit183.py --profile D --days 360','    python -B -X utf8 tests/ladder_checkpoint_report183.py','','45分钟单次自然验证、每360日备份。先确认旧进程停止；未经中断的样本与恢复分支分别记：','','    python -B -X utf8 tests/natural_ladder183.py --resume --map 192 --initial 120 --seed 2026 --milestone 500 --max-days 7200 --budget-min 45','','复现实验：tests/disaster_replay183.py --profile E --output 新路径.json；支持original/B/C/D/E/F/safe并拒绝覆盖旧结果。默认入口仍为Start.cmd；独立试验局启动器按中英文版本号分开，关闭其命令窗口就停止。','', '**下一步：** 联合G各真实环节的同源验收、原生启动、跨种子自然运行，特别核对实际首班工资、工业电耗及原料、农业开垦和单一可识别城市/国家持续规模；稳定且未让其他系统出现难以解释的总体退化后才更换正常默认。']
 if g:
  idx+=['',l(A/'联合G-运行与验收.md','联合G使用、保护原存档、重新启动方法及逐系统判据')]
  status+=['','## 联合G独立入口与自然进度','','正常版与G两个独立桌面、两个持久存储。G原生启动器已在同一冻结版本步进至第3日。'+l(A/'联合G-运行与验收.md','完整使用说明')+'。请只从对应版本的世界目录续接。','','    python -B -X utf8 tests/natural_ladder183.py --profile G --resume --map 192 --initial 120 --seed 2026 --milestone 10000 --max-days 7200 --budget-min 45','','G种子2027/96/80已验至2300日；H追加货铁的同源120日已验。G种子2026/192/120从零开局是另一世界；D旧阶梯冻结在最后的完整存档。不要在G已运行时手动执行上述命令。']
 if (A/'联合H-运行与验收.md').exists():
  status+=['','## 货运铁路H（已可启动）',l(A/'联合H-运行与验收.md')+'。在最外层双击 01-启动有偿货运铁路（实验H）.cmd，端口49274。仅增货铁，G推荐保持不变。']
 write(ix,'\n'.join(idx)+'\n');write(st,'\n'.join(status)+'\n')
 cards=''.join('<section><h2>'+html.escape(k)+'</h2><ul>'+''.join('<li>'+al(A/x)+'</li>' for x in xs if (A/x).exists())+'</ul></section>' for k,xs in sec.items())
 page='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>微型文明 · 本地研究导航</title><style>body{font:16px/1.7 Microsoft YaHei,sans-serif;background:#f3f3eb;color:#22392f;max-width:1050px;margin:auto;padding:24px}header,section{padding:17px 24px;border:1px solid #d6dcd3;border-radius:12px;background:white;margin:10px 0}header{background:#1b4336;color:white}header a{color:#ffe9aa}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:8px}a{color:#16583e}h2{font-size:1.2em}</style><header><h1>微型文明 · 本地研究导航</h1><p>可离线阅读。'+html.escape(dt)+'</p><p>'+al(A/'02-文明系统因果审计与整体验收.html','全貌报告')+'　'+al(st,'当前续接状态')+'　'+al(ix,'全部研究档案')+'</p></header><main>'+cards+'</main><section><h2>选择入口</h2><p>新开世界双击最外层【00-启动微型文明（推荐G）.cmd】，G有自己的持久进度。继续原游戏请用原Start.cmd，两者不共用存档。铁路体验用【01-启动有偿货运铁路（实验H）.cmd】，第三份持久进度。只通过受控用例不等于已跑出万人繁荣都市。</p></section></html>'
 from live_dashboard183 import render
 page=page.replace('</header><main>','</header>'+render(A)+'<main>')
 write(pg,page);print(dt,'indexed',sum(len(v) for v in sec.values()),'jobs',len(jobs),flush=True);return jobs
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--watch-seconds',type=int,default=0);args=p.parse_args()
 while True:
  jobs=run()
  if not args.watch_seconds or not (A/'万人自然阶梯'/'D-s2026-w192-i120'/'运行中.lock').exists():break
  time.sleep(max(30,args.watch_seconds))

