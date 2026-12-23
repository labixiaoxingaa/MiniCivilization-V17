$ErrorActionPreference='Stop'
$base=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$destination=Join-Path $base '00-项目导航'
$shell=New-Object -ComObject WScript.Shell
$count=0
function Add-ProjectLink([string]$group,[string]$name,[string]$target) {
 if(![IO.Path]::IsPathRooted($target)){$target=Join-Path $base $target}
 $full=(Resolve-Path -LiteralPath $target).Path
 if(!$full.StartsWith($base+'\',[StringComparison]::OrdinalIgnoreCase)){throw $full}
 $folder=Join-Path $destination $group
 [void][IO.Directory]::CreateDirectory($folder)
 $path=Join-Path $folder ($name+'.lnk')
 $link=$shell.CreateShortcut($path)
 if(!(Test-Path -LiteralPath $path)){
  $link.TargetPath=$full
  $link.WorkingDirectory=Split-Path -Parent $full
  $link.Description=$name
  $link.Save()
 }
 if($shell.CreateShortcut($path).TargetPath -ne $full){throw $path}
 $script:count++
}
$a='01 游戏启动'
Add-ProjectLink $a '01 当前 I 版 · 已合并货铁' '02-启动文明演化（研究I）.cmd'
Add-ProjectLink $a '02 稳定对照 G' '00-启动微型文明（推荐G）.cmd'
Add-ProjectLink $a '03 货铁对照 H' '01-启动有偿货运铁路（实验H）.cmd'
Add-ProjectLink $a '04 原版' 'Start.cmd'
Add-ProjectLink $a '05 原版使用说明' '使用说明.txt'
$a='02 计划与报告'
foreach($n in '长期改进与完善计划.md','审计与整合报告.md','模块清册.md'){Add-ProjectLink $a $n (Join-Path $PSScriptRoot $n)}
Add-ProjectLink $a '本轮任务目录' $PSScriptRoot
Add-ProjectLink $a '全部研究任务' '研究任务'
Add-ProjectLink $a '研究导航网页' '打开研究导航.html'
$a='03 AI 开发与交接'
foreach($n in 'AGENTS.md','00-AI开发准则公告.md','00-入口说明.md','当前续接状态.md','README_研究总索引.md','方法论.md','文明系统链路与整体验收.md','交接报告.md','前置条件验收.md','粮食根因分析.md','经济演化根因与方案.md','脱产职业食物链根因与方案.md'){Add-ProjectLink $a $n $n}
Add-ProjectLink $a '万人分层验收协议' '系统审计-20261222\04-万人科技都市与国家分层验收协议.md'
$a='04 I 版源码'
foreach($n in 'web','backend','docs','tests','evidence','launch.py','README.md'){Add-ProjectLink $a $n ('Evolution\'+$n)}
Add-ProjectLink $a '当前 I 工作树' 'Evolution'
$groups=(Get-Content -LiteralPath (Join-Path $base 'Evolution\evidence\I-map.json') -Raw -Encoding UTF8|ConvertFrom-Json).files
foreach($p in $groups.PSObject.Properties){
 Add-ProjectLink ($a+'\按系统\'+$p.Value.domain) $p.Name ('Evolution\web\'+$p.Name)
}
Add-ProjectLink ($a+'\按系统\交通与物流') 'freightRailI.js' 'Evolution\web\freightRailI.js'
Get-ChildItem -LiteralPath (Join-Path $base 'Evolution\web') -File -Filter '*.css'| ForEach-Object {Add-ProjectLink ($a+'\按系统\界面样式') $_.Name $_.FullName}
$a='05 实验与验收'
foreach($n in 'results.json','merged-results.json','rail-results.json'){Add-ProjectLink $a $n (Join-Path $PSScriptRoot $n)}
Add-ProjectLink $a '历史测试与原始数据' 'tests'
Add-ProjectLink $a '实验档案总目录' '系统审计-20261222'
foreach($d in (Get-ChildItem -LiteralPath (Join-Path $base '系统审计-20261222') -Directory)){
 if($d.Name -match '^(0[6-9]|1[0-5]|独立验收|设施修复|高阶工业|万人自然阶梯|冻结[GH])'){Add-ProjectLink ($a+'\历史分支') $d.Name $d.FullName}
}
$a='06 备份与旧版本'
Add-ProjectLink $a '01 本次合并前的五个文件' '_backup\20261223-1507-i-freight'
Add-ProjectLink $a '02 备份总目录' '_backup'
Add-ProjectLink $a '03 合并前旧 I 发行包' 'MiniCivilization-I-Windows.zip'
foreach($d in (Get-ChildItem -LiteralPath $base -Directory -Filter '_backup-*')){Add-ProjectLink ($a+'\历史备份') $d.Name $d.FullName}
"Verified $count shortcuts"
