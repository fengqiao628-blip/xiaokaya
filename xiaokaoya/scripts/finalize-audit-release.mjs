import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='.runtime/update-0.10.37',audit='.runtime/audit-2026-12-12'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const gates=read(`${audit}/release-gates.json`),installed=read(`${dir}/install-result.json`),after=read(`${dir}/after-summary.json`),actual=read(`${audit}/actual-desktop-backup-after.json`),music=read(`${dir}/music-after.json`),shortcuts=read(`${dir}/shortcuts.json`),pack=read(`${dir}/package-verification.json`)
assert.equal(installed.Version,'0.10.37.0');assert.equal(installed.PackageMatches,true)
assert.equal(gates.passed,true);assert.equal(after.allTablesExactMatch,true)
assert.equal(actual.appVersion,'0.10.37');assert.equal(actual.allTablesExactMatch,true)
assert.equal(actual.desktopProfileIndependentlyVerified,true);assert.equal(music.unchanged,true)
assert.equal(shortcuts.length,2);assert.ok(shortcuts.every(s=>s.TargetExists&&s.Version==='0.10.37.0'))
const result={completedAt:new Date().toISOString(),version:'0.10.37',databaseVersion:9,installedVersion:installed.Version,feature:'系统减少动态设置改变时，服装动画立即停止或恢复',unitChecks:gates.unitChecks,uniqueDesktopFlows:gates.uniqueDesktopFlows,fixBuildDesktopFlows:gates.fixBuildDesktopFlows,packagedFiles:pack.comparedBundledFiles,desktopProfileIndependentlyVerified:true,tableCount:actual.tableCount,recordCount:actual.recordCount,allTablesExactMatch:true,formalDatabaseRestoredOrSeeded:false,musicFilesUnchanged:Object.keys(music.files).length,shortcutsVerified:shortcuts.length,programRollback:installed.ProgramBackup}
fs.writeFileSync(`${dir}/release-complete.json`,JSON.stringify(result,null,2)+'\n')
fs.mkdirSync('docs/releases',{recursive:true})
fs.writeFileSync('docs/releases/整体检查与动态响应修复-0.10.37.json',JSON.stringify(result,null,2)+'\n')
const report=`# 整体检查与动态响应修复 · 2026-12-12

当前版本 **0.10.37 / 数据库 V9**，已安装到原目录并核对桌面与开始菜单入口。作为个人离线桌面学习助手，核心流程已经完整，可进入连续日常试用。本轮未发现计时重复累计、购买重复扣币或备份恢复丢记录的故障；这不代表未来完全没有 Bug。

## 发现并修复

- 在程序已经打开、动态效果选择“跟随系统”时，更改系统“减少动态效果”设置，部分服装的 JavaScript 图集动画没有立即停止。此前只在组件重新绘制时读取系统设置；现在监听系统设置变化，停止和恢复即时生效。专项用例先复现失败，修复后通过。
- 回归用例仍有 V7 的固定版本假设、未限定任务列表的同名文字选择器，以及要求重新购买已移除旧睡衣的历史流程。已更新为当前 V9 和旧持有兼容流程。旧版服装仍不在商城展示。
- README 顶部仍显示旧版本，已统一当前入口。测试产生的程序副本一度耗尽 C 盘；已清理经过路径与链接检查的隔离测试缓存，并在空间恢复后重跑受影响测试。正式资料没有用于测试恢复或注入。

## 验证范围

| 检查 | 结果 |
| --- | --- |
| 类型检查、生产构建 | 通过 |
| 单元检查 | ${gates.unitChecks} 项通过 |
| 核心与兼容桌面流程 | ${gates.uniqueDesktopFlows} 条不同流程最终通过；完整核心回归基于 0.10.36，修复构建 0.10.37 另完成 ${gates.fixBuildDesktopFlows} 条相关专项复测 |
| 学习计时 | 暂停、跨天、睡眠/锁屏、关闭恢复、检查点失败、确认失败重试 |
| 日记、科目、日历、错题与统计 | 保存、失败后重试、分页、归档、导出、离线重开 |
| 备份 | JSON 校验、预检、恢复失败回滚、历史版本迁移；恢复演练全部使用隔离资料 |
| 商城与伙伴 | 兑换、去重、试穿与衣橱、旧持有兼容、四态动画、四季配色、音乐导入和播放 |
| 模拟长期数据 | 五个年度、5万条学习记录及5万段时间、1万条任务及1万条错题；导出约60.7MB并通过回读与重开检查 |
| 打包 | ${pack.comparedBundledFiles} 个发行文件与构建一致，未携带开发资料或语音模型 |

模拟数据测试不等同于真实连续使用五年；本轮也没有逐帧重新进行全部历史主题的美术验收。

## 日常存档与安装

从实际使用的程序窗口导出完整 JSON，再用现有备份实现独立解析。更新前后实际窗口均核验，${actual.tableCount} 张表、${actual.recordCount} 条记录与更新前基线逐表完全一致。待核对的有效陪伴保持，未执行正式资料恢复或写入测试成绩。

四首私人音乐与登记文件共5个文件校验一致；原程序回退副本已保留。商品ID、价格、服装图片和动作设计没有改变。

## 还建议补什么

1. 先让妹妹实际使用一至两周，验证日常操作是否顺手。
2. 持续保留系统盘以外的完整 JSON 备份；换电脑时另行导入音乐。
3. 后续优先优化当前约1.3GB安装包及素材加载，再考虑商城按主题搜索、按价格筛选。

具体操作见[日常使用与收尾建议](日常使用与收尾建议.md)。原始检查报告位于项目的 .runtime/audit-2026-12-12，安装核验位于 .runtime/update-0.10.37。
`
fs.writeFileSync('docs/整体检查与收尾建议-2026-12-12.md',report)
const file='README.md',text=fs.readFileSync(file,'utf8'),heading='# 小考鸭 · 双证学习助手'
assert.ok(text.startsWith(heading))
const intro='2026-12-12当前 **0.10.37 / V9** 已完成整体检查，并修复运行中切换系统“减少动态效果”时服装动画未即时响应的问题。315项单元检查、51条不同桌面流程最终通过；修复构建另完成8条专项复测。原程序和两个入口已更新；日常窗口导出的41表567条记录更新前后逐表一致，四季音乐保留。[整体检查记录](docs/整体检查与收尾建议-2026-12-12.md) · [日常使用说明](docs/日常使用与收尾建议.md)。\n\n以下为历史开发与发行记录，段落中的“当前”指各自记录当时的版本。'
fs.writeFileSync(file,heading+'\n\n'+intro+'\n\n'+text.slice(heading.length).trimStart())
console.log(JSON.stringify(result,null,2))
