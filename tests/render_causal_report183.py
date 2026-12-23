"""Refresh the offline technical report from immutable measurements; PDF can be generated with --pdf."""
from pathlib import Path
import argparse,json,html,time
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parents[1];A=ROOT/'系统审计-20261222'
def j(p):return json.loads(p.read_text(encoding='utf8'))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--pdf',action='store_true');o=ap.parse_args()
 s=''.join(p.read_text(encoding='utf8') for p in sorted((A/'报告构件').glob('part-*.txt')))
 assert '<h1>' in s and '07　整体验收' in s and s.endswith('</html>')
 chart=(A/'04-灾年经济与设施实况.svg').read_text(encoding='utf8')
 if '<div id="realchart"></div>' in s:s=s.replace('<div id="realchart"></div>',chart)
 else:s=s.replace('<section id="chains">', '<section><h2>同一世界四条经济曲线</h2>'+chart+'</section><section id="chains">')
 status=[];safe=j(A/'120人灾年-保守默认复核.json')
 if safe['complete'] and all(all(r['matches_observed_fields'].values()) for r in safe['snapshots']):status.append('当前默认采用保守诊断版：120人种子2026全23个同日节点的7项核心指标与原记录一致，保留财政实收/名义/未收区分和人口准备度真因解释，不把任何会改变世界轨迹的候选静默写入。')
 d=A/'独立验收'/'D_2027_after.json'
 if d.exists():
  p=j(d);r=p['snaps'][-1];state='已到窗口终点' if p.get('complete') else '仍在运行，不能提前通过'
  status.append(f"独立D／80人／2027：截至第{r['day']}天，人口{r['pop']}、出生{r['births']}、死亡{r['deaths']}、迁入{r['newcomers']}、国库{r['treasury']}、课堂席次{r['lessonSeats']}；{state}。")
 if (A/'候选E指纹.json').is_file():status.append('可运行联合开发版E：以冻结D为底，加入企业实物交割、城市输电选址、公交候车采样、真实客运与货运铁路自举。双击本目录“启动候选E试验局.cmd”启动独立临时世界。E不继承D或各单项的宏观认证。')
 for q in (A/'万人自然阶梯').glob('*/当前进度.json'):
  x=j(q)
  if 'day' not in x:continue
  status.append(f"{x['profile']} · 192×128阶梯：第{x['day']}日{x['pop']}人（生{x['births']}、死{x['deaths']}、迁{x['newcomers']}），最大登记聚落{x['largestTown']}；当前断点D{x['checkpoint']}。这些不是万人达标证明。")
 para=''.join('<p>'+html.escape(t)+'</p>' for t in status)
 s=s.replace('<div id="dyn">D及最新自然阶梯进度见项目数据文件。</div>','<div id="dyn" class="note">'+para+'</div>')
 s=s.replace('另一个冻结的教育长跑第1802天已自然通过首次高考、第1980天3名入大学。入学不是毕业。','另一个冻结教育长跑第1802天自然首次通过高考，第1980天3人在大学；第3495天第一人被真实授予大学证。终点400人、63485席、大学证1，尚无实证大学学历本身已造出宏观额外产量。')
 s=s.replace('04　沿主循环走一遍','04　沿主循环走一遍').replace('05　现行入口系统清册','05　现行入口系统清册')
 s=s.replace('</main>', '<section><h2>原始证据与复跑入口</h2><p>在同一项目目录打开：<a href="企业与资金验收.md">企业与资金</a> · <a href="教育科研与生产验收.md">教育科研</a> · <a href="人口与灾年专题.md">人口与灾年</a> · <a href="04-万人科技都市与国家分层验收协议.md">万人分层验收</a> · <a href="独立验收/00-最终候选C独立验收.md">冻结C独立报告</a> · <a href="06-客运铁路隔离候选/说明.md">客铁补丁说明</a>。</p><p>原始120人各版本重跑：<code>tests/disaster_replay183.py</code>；独立经济/企业同条件测试和活动文件指纹在 <code>独立验收/</code>。默认、各候选与初始原版均能精确定位；切换请勿覆盖玩家存档。默认使用原 <code>Start.cmd</code>，试验局各有独立临时地址，关闭命令窗口即停。单拿这份HTML离线查看也可完整阅读，未内嵌的证据链接需同目录附件。</p></section></main>')
 s=s.replace('</style>','@page{size:A4 landscape;margin:12mm}@media print{h2,h3{break-after:avoid}tr,svg,summary{break-inside:avoid}header,section{margin:0 0 6mm;padding:4mm 6mm}body{font-size:11pt}header{color:#183d33;background:#edf2e9}.kicker{color:#375e47}a{color:#1b4937}}\n</style>')
 if (A/'候选G指纹.json').is_file():
  g=j(A/'独立验收/G_联合验收.json');desk=j(A/'独立验收/G_原生桌面验收.json');assert not g['errors'] and g['bundle']==desk['frozenBundle']
  section='<section><h2>最新联合开发G：真正运行的修复</h2><p><b>已过'+str(len(g['results']))+'个联合机制组，原生Windows试验版可以单独保存。尚未从荒地跑出稳态万人都市，也没有用财政收入上升、科技已解锁或地区总人口冒充这一目标。</b></p><p>启动：<code>系统审计-20261222/启动候选G试验局.cmd</code>。原生WebView2实际走至第'+str(desk['day'])+'日，用户独立地址端口49273，不覆盖正常版存档。<a href="联合G-运行与验收.md">本地使用、回退与续跑</a>。</p><table><thead><tr><th>系统链</th><th>实物流/收付已验证</th><th>不能据此宣称</th></tr></thead><tbody>'
  for line in [('财政与家庭','水费仍用原标准。松峰D2910近30日实收个税19.28、企税53.43；供水等市政值班37.40、客运工资25、急购11.86，国库8.36降至3.50。','有税不是总账自动结余，实物税不等于现金。'),('供电/公交/铁路','时段签交接，两种子公交抵达改善；实际同一D1830分支，议会同意、6带薪班后第1877日真实铺成23格支线。客铁、货铁分别以投票、开工、真乘客/货物验证。','第1920日已有线但该厂自然生产班仍0。旧实局有动物车不等于有火车。'),('企业与高级制造','1件钢实付1.40、实签收，送至可接电厂址，5施工班付7。买方实收33.95的受控例中第二班产出2→4、薪1.4→2.8，电和材料同步多耗。','建厂或有科研标志不等于有带薪制造首班、库存周转或可负担税基。'),('土地与能吃到的食物','满产田扩种：实料2木、真工具或既有耕具磨损、2个工班；4种粮、8季节工班，受控收91，其中实运税4抵公仓。原野生供给能力同时消失。','尚未证明无人干预的大规模自然扩种；需看采购、售粮、除去损耗和原田机会成本的净粮。'),('治理与都市','联邦须两地分别同意并兑现工资通勤，受控登记60、实际通勤覆盖14，不合并全部人口作城市。新区距镇心42格，以5木/8币/4真工日建房，1人缴租入住。','全球≥500维持一年，不等于同一城或国家≥500。万人需真实工企、设施、供养与360日承载。'),('可恢复性','双种子短程新档严格保存市场待约、行程、岸格、必要的待算收入；终日原生状态零差。','不倒推修好旧档已经丢失的信息。')]:
   section+='<tr>'+''.join('<td>'+html.escape(x)+'</td>' for x in line)+'</tr>'
  section+='</tbody></table><p>联合E的120人灾年1891日：357=120+101生−74死+210迁（34饥饿/40健康），真公交42上/18到，火车0；原版228人/194死。G在相同120人灾年329=120+89生−0死+120迁、缺餐1605/423857居民日，原版为7017/481335。公交59上47到，铁路0。本组没有比历史原版额外引入移民。另一独立80人/2027世界G连续2300天380人、117生0死183迁，真实货运93发93收、直接供电5946.55、客运83到、46/53设施竣工、普通工具88实耗176木；同日原版331人且死亡15。更强的交通、产业和治理闭环仍需逐项实证。<a href="独立验收/G_联合验收.json">17组原始证据</a> · <a href="独立验收/G_原生桌面验收.json">原生启动回读</a> · <a href="../当前续接状态.md">两条自然世界的实时口径</a>。</p></section>'
  s=s.replace('</main>',section+'</main>')
 if (A/'候选H指纹.json').is_file() and (A/'独立验收/H_原生桌面验收.json').is_file():
  s=s.replace('</main>','<section><h2>推荐G不变；新增可独立运行的H货运铁路</h2><p>在项目最外层双击 <b>01-启动有偿货运铁路（实验H）.cmd</b>。H获18组联调通过、实际原生启动到第3日。与G严格同一成熟世界第2190→2310日，仅增加铁路支线：H第2250日经13实薪工班、13木和6.5金属，建成双货台9格；实际23趟、128粮入库，G则0轨0趟。相同走廊货流G每份3.12日，H每份1日，窗口运量却从238降至128，国库亦未见改善。国内清库调运不是销售、不是税；未证铁路企业净利或自然客铁。</p><p>万人压力测试中人工放置10,000名居民，仅8840床；真实前进一步4.423秒、存0.936秒、读3.067秒。这是软件压力，非自然成城。<a href="联合H-运行与验收.md">H运行、证据和回退</a>。</p></section></main>')
 HTMLParser().feed(s);assert s.count('<svg')==3 and s.count('</svg>')==3 and '待回填' not in s
 h=A/'02-文明系统因果审计与整体验收.html';h.write_text(s,encoding='utf8')
 if o.pdf:
  from playwright.sync_api import sync_playwright
  with sync_playwright() as pw:
   b=pw.chromium.launch(channel='msedge',args=['--disable-gpu']);p=b.new_page();p.goto(h.as_uri());p.evaluate("()=>{for(const d of document.querySelectorAll('details'))d.open=true}");p.pdf(path=str(A/'02-文明系统因果审计与整体验收.pdf'),prefer_css_page_size=True,print_background=True);b.close()
 print('saved',h.stat().st_size,('with PDF' if o.pdf else ''))
if __name__=='__main__':main()

