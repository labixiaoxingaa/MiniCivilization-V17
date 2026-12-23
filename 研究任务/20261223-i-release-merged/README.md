# 合并后 I 版发行包收口（122 份）

|项目|约定|
|---|---|
|任务名称|20261223-i-release-merged|
|所属层|I。不改动原版、G/H 冻结层、系统审计-20261222、观察记录与任何历史证据|
|研究目标|收口「工作树 122 份 vs 发行包/evidence 121 份」的分裂，让当前工作树有可独立验证、解压即玩的发行包，同时完整保留合并前 121 份的基线证据链|
|明确不修改|`MiniCivilization-I-Windows.zip`、`Evolution/evidence/release.json`、`I-map.json`、`package.json`、`研究任务/20261223-i-system-audit/verify.py`、`_backup/20261223-1507-i-freight/`|
|方案|保留 121 份旧证据链作为合并前锚点（`verify.py --hash` 继续通过）；新增 122 份独立清单与发行包|
|新增文件|`Evolution/evidence/merged-web-manifest.json`（122 份 Web 哈希）、`Evolution/evidence/merged-package.json`（ZIP 哈希与解压冒烟）、根目录 `MiniCivilization-I-Windows-122.zip`、`package_merged.py`、`verify_merged.py`|
|验收|`verify_merged.py` 通过（122 份 Web、354 个包内文件逐件哈希一致、解压冒烟 day=3）；`verify.py --hash` 仍通过（合并前 121 份基线锚点未破）|
|回退|删除本目录与上述三份新增产物即可；项目完整快照在 `../_backup-full-20261223-1605/`（位于项目父目录，含 1.6GB 全量数据）|

## 复核命令

~~~powershell
python -B -X utf8 研究任务/20261223-i-release-merged/verify_merged.py
python -B -X utf8 研究任务/20261223-i-system-audit/verify.py --hash
python -B -X utf8 研究任务/20261223-i-release-merged/package_merged.py
~~~

`package_merged.py` 会重新生成发行包与两份清单（仅在工作树变化后运行）；默认复核只用 `verify_merged.py`，只读输出。
