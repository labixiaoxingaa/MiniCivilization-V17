"""核对原始报告，按原版/A/B分栏生成摘要；仅处理已完成的报告。"""
from pathlib import Path
import json,sys
HERE=Path(__file__).resolve().parent;root=HERE.parents[1]
sys.path.insert(0,str(root/'tests'))
from check_prerequisites import audit
def read(p):
    d=json.loads(p.read_text(encoding='utf-8'))
    assert d['complete'];result=audit(p);s=d['snaps'][-1];q=s.get('qa183') or {}
    return dict(seed=d['seed'],days=s['day'],count=result['snapshots'],pop=s['pop'],b=s['births'],d=s['deaths'],net=s['births']-s['deaths'],im=s['newcomers'],hun=s['deathCauses'].get('hunger',0),cash=s['treasury'],low=sum(t['treasury']+1e-7<t['fiscalFloor'] for t in s['towns']),towns=len(s['towns']),miss=s['daily']['missedMeals'],daysPop=s['daily']['residentDays'],missR=round(10000*s['daily']['missedMeals']/s['daily']['residentDays'],2),seats=s['lessonSeats'],tech=s['tech'],receipts=s['tradeLedger'].get('receipts',0),agri=s['agriculture']['farmSimpleAdditional157'],powered=s['agriculture']['additionalGrain'],shop=q.get('urgentStoreMeals'),fish=q.get('urgentLandings'),portions=q.get('urgentPortions'),birthCohort=s['cohort'],file=p.name)
def generate():
    rows=[]
    for seed,days in ((2026,600),(2027,2300),(2028,627),(2029,627)):
        for ver in (['原版','候选A','正式B'] if seed<=2027 else ['原版','正式B']):
            if seed<=2027: n=f'{seed}_before.json' if ver=='原版' else (f'{seed}_after.json' if ver=='候选A' else f'B_{seed}_after.json')
            else:n=f'{"original" if ver=="原版" else "B"}_{seed}_627days.json'
            p=HERE/n
            if p.is_file() and json.loads(p.read_text(encoding='utf-8')).get('complete'):rows.append(dict(version=ver,**read(p)))
    cols=['seed','days','version','pop','b','d','net','im','cash','missR','hun','receipts','seats','agri','powered']
    doc=['# 独立整体验收：原始版本、被撤回的 A 和正式候选 B',
    '## 检查口径',
    '本地规则模式，开局80人、96×64地图；固定随机种子，不投放资源、不修改真实玩家存档。同种子比较不等同于灾害时间和行动完全相同：机制改变会使后续轨迹和随机抽样顺序分叉。不能把一次分叉当作单条改动的效应量。四种子观察窗口不同，不能跨窗口排名或取简单平均。',
    '冻结入口包括启动脚本、服务端、HTML和105个活动脚本，共109个文件。原版2027的24个本轮完整快照与仓内最新相同种子历史记录逐字段一致；其它表格行均由本轮独立运行生成。每个完整快照都核对人口恒等式、死因、库存、工时和代谢、货运发/收/在途、课堂来源和医疗账。守恒/无报错只证明软件账目可核，并不证明福利改善。',
    '## 实测对比',
    '|种子|天|版本|人口|出生|死亡|自然净增|迁入|国库合计|每万居民日缺餐|饿死|货运签收|课堂席次|普通农具额外粮|动力农具额外粮|',
    '|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    doc+=['|'+'|'.join(str(x[k]) for k in cols)+'|' for x in rows]
    doc+=['','原版/A/B 2026和2027，2028和2029仅原版/B。A的扩大水费规则已撤回，A的结果不能当正式B的效果。生计、财政、教育、总人口不能互相代替。以上普通/动力农具增粮是仿真计数；课堂席次是累计到课，不是毕业人数或教育净增产。',
    '## B的实际机制与局限',
    '|种子/天|低于财政缓冲线的聚落|紧急步行购粮成功|紧急捕鱼成功|实捕食物|出生队列成年人数/成为本地父母人数|',
    '|---|---|---:|---:|---:|---|']
    doc += [f"|{r['seed']}/{r['days']}|{r['low']}/{r['towns']}|{r['shop']}|{r['fish']}|{r['portions']:.2f}|{r['birthCohort']['adult']} / {r['birthCohort']['parents']}|" for r in rows if r['version']=='正式B']
    doc+=['新历从出生到可孕至少2,880天，再加270天孕期，才能完成下一胎；这里最长2,300天的基础长跑不足以证明本地出生人口多代更替。教育/科研的单条因果要用受控同人/同地块试验或对应自然观测，不能从累计课堂数推导。自然轨迹受地图、出生人口、灾害、迁入等影响；这里未验证所有种子、外部模型模式和所有历史存档。',
    '## 真入口与复跑',
    '- **真桌面：** 使用随包运行时，以 `Start.cmd --smoke` 在隔离副本运行真实 WebView2，退出0、读回第2日及正确标题；不动用户桌面存储。',
    '- **存档/UI：** 开工指纹还原原版，真实创建第350日 IndexedDB 分块存档，进 B 读取并对齐 103 人、5名待产者、4个国库与802堂席；单步/快进启停后续至第360日再次保存和恢复。1280/960/390 宽度无横向溢出。详见 `B_桌面及跨版存档.json`。',
    '- **受控实验：** `B_五项机制实跑.json` 独立复跑口粮、教育、生育78边界、供水账务、公共余量订单。正式水费7户名义4.2、实付0.6、豁免3.6；在途22.4、目标24时买1份付1.28，不把未签收运单作现金或现粮。',
    '- **复跑：** 项目根目录下执行 `python -B -X utf8 "系统审计-20261222/独立验收/复跑自然对照.py" B 2027 2300 <一个不存在的输出文件.json>`；将 B 换成 original 重放原版。需本机原项目、原版备份、Python、Playwright和Edge。独立程序先校验源码指纹，再使用临时世界。',
    '- 逐文件指纹：`候选B入口指纹.json`。本目录未带 B_ 前缀的 `2026_after.json`、`2027_after.json` 是**已撤回A**的证据，非最终版。`原版_B_候选验收数据.json` 为可机读汇总。']
    if len(rows)<10:doc.insert(1,f'阶段快照：目标10组，已完成{len(rows)}组。未列出的版本/运行未完成，勿先判定最终结果。')
    (HERE/'独立整体验收摘要.md').write_text('\n\n'.join(doc[:4])+'\n\n'+'\n'.join(doc[4:])+'\n',encoding='utf-8')
    (HERE/'原版_B_候选验收数据.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
    print('audited rows=',len(rows),[(r['seed'],r['days'],r['version']) for r in rows])
if __name__=='__main__':generate()
