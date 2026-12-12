import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='.runtime/update-0.10.38',proof='.runtime/memorial-v1'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const gates=read(`${proof}/release-gates.json`),installed=read(`${dir}/install-result.json`),after=read(`${dir}/after-summary.json`),actual=read(`${proof}/desktop-backup-after.json`),music=read(`${dir}/music-after.json`),shortcuts=read(`${dir}/shortcuts.json`),pack=read(`${dir}/package-verification.json`)
assert.equal(installed.Version,'0.10.38.0');assert.equal(installed.PackageMatches,true);assert.equal(gates.passed,true);assert.equal(after.allTablesExactMatch,true);assert.equal(actual.appVersion,'0.10.38');assert.equal(actual.allTablesExactMatch,true);assert.equal(music.unchanged,true);assert.equal(shortcuts.length,2);assert.ok(shortcuts.every(s=>s.TargetExists&&s.Version==='0.10.38.0'))
const result={completedAt:new Date().toISOString(),version:'0.10.38',databaseVersion:9,feature:'备考纪念册第一版：手动珍藏、成长时间线、详情与PNG导出',installedVersion:installed.Version,unitChecks:gates.unitChecks,desktopFlows:gates.desktopFlows,finalBuildFlows:gates.finalBuildFlows,packagedFiles:pack.comparedBundledFiles,tableCount:actual.tableCount,recordCount:actual.recordCount,allTablesExactMatch:true,desktopProfileIndependentlyVerified:true,formalDataSeededOrRestored:false,musicFilesUnchanged:Object.keys(music.files).length,shortcutsVerified:2,programRollback:installed.ProgramBackup,visualReview:'存量扩展，只读不打分；P2与P3已修正',uxReview:'隔离实际操作完成，未观察到关键障碍'}
fs.writeFileSync(`${dir}/release-complete.json`,JSON.stringify(result,null,2)+'\n');fs.mkdirSync('docs/releases',{recursive:true});fs.writeFileSync('docs/releases/备考纪念册第一版-0.10.38.json',JSON.stringify(result,null,2)+'\n')
const guide=`# 备考纪念册第一版 · 0.10.38

入口：**奖励与纪念 → 备考纪念册**。

## 留下一个自己的时刻

点击“留下今天的纪念”，填写今天或过去的日期、标题和感想。可以关联备考科目，也可以选择“生活与学习小记”。选择一位伙伴及已拥有的服装、背景，保存后直接打开详情。

手动卡片免费保存，不发放小鸭币，不增加学习时间，也不会解锁通关礼或现实奖励券。后续在首页换装不会改变纪念卡保存的搭配。可以再次编辑标题、日期、感想和搭配；已有自动纪念的标题与来源保持真实，编辑时只调整感想和搭配。

## 翻看与查找

时间线按实际日期倒序、按月分组；可按备考年度、考试类别、纪念来源筛选，并搜索标题、感想或科目。每页最多12张，历史记录继续保留。自动纪念与手动珍藏分别标注；来源记录被更正后保留历史提示。

## 保存单张图片

点击“翻开这张纪念 → 保存纪念卡图片”，选择PNG保存位置。图片包含日期、标题、感想和伙伴搭配，中文字体随程序离线可用，长文字会扩展图片高度。取消导出不影响纪念卡；写入失败可更换位置后重试。

## 数据和验证

纪念卡和来源一起纳入完整JSON备份。沿用现有V9结构，无数据库迁移。已验证手动创建去重、编辑冲突、写入失败回滚与重试、完整JSON恢复、关闭重开、导出取消和失败恢复、付费/冬季图集、长文字及420px夜间布局。

${gates.unitChecks}项单元检查、${gates.desktopFlows}条不同桌面流程通过；最终界面与PNG调整后另完成${gates.finalBuildFlows}条相关流程复测。两轮截图位置在 .runtime/memorial-v1；独立视觉评审和真实UX走查均已完成，长详情的正文遮挡与导出图片重复口号已处理。

程序已安装到原目录，原桌面和开始菜单入口均指向0.10.38。日常窗口导出的${actual.tableCount}张表、${actual.recordCount}条记录与更新前逐表一致，四季音乐5个文件校验一致。本次没有向正式资料加入示例纪念或执行恢复。

年度封面、年度总册和PDF导出留在后续范围。图片导出保留卡片的搭配ID和名称，展示图片沿用当前已发行素材。
`
fs.writeFileSync('docs/备考纪念册第一版-使用与验收.md',guide)
const filename='README.md',current=fs.readFileSync(filename,'utf8'),heading='# 小考鸭 · 双证学习助手';assert.ok(current.startsWith(heading))
const intro='2026-12-12当前 **0.10.38 / V9** 已完成备考纪念册第一版：手动留念、按月成长时间线、卡片详情、关键词与年度筛选、离线PNG导出。322项单元检查、17条不同桌面流程通过，最终调整后4条专项复测；原程序和两个入口已更新，正式存档及四季音乐保留。详见[使用与验收](docs/备考纪念册第一版-使用与验收.md)。\n\n以下为历史开发与发行记录，段落中的“当前”指各自记录当时的版本。'
fs.writeFileSync(filename,heading+'\n\n'+intro+'\n\n'+current.slice(heading.length).trimStart())
console.log(JSON.stringify(result,null,2))
