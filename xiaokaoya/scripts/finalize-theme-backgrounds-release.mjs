import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.25')
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8').replace(/^\uFEFF/,''))
const install=read('install-result.json'),data=read('after-summary.json'),shortcuts=read('shortcuts.json'),report=read('verification-summary.json')
assert.match(install.Version,/^0\.10\.25(?:\.0)?$/);assert.equal(install.PackageMatches,true)
assert.equal(data.allTablesExactMatch,true);assert.equal(data.formalDatabaseWritten,false)
assert.equal(shortcuts.length,2);assert.ok(shortcuts.every(s=>s.Version==='0.10.25.0'&&s.TargetExists))
const art=JSON.parse(fs.readFileSync(path.join(root,'src/rewards/theme-backgrounds.manifest.json'),'utf8'))
const effects={petals:'花瓣飘落',fireflies:'萤光浮动',lanterns:'暖灯呼吸',snow:'轻雪飘落',ripples:'水波舒展',balloons:'气球轻摆',notes:'音符缓升',steam:'热气缓升',butterflies:'蝴蝶轻飞',confetti:'彩纸飘落',starlight:'星光明灭',pennants:'小旗轻摆',rain:'细雨落下',leaves:'叶片飘落',bubbles:'小泡浮动',dandelions:'蒲公英飘动',dreams:'梦中星光',osmanthus:'桂花飘落'}
const rows=art.themes.map(t=>`| ${t.series} | ${t.name} | ${effects[t.effect]} | ${t.gate?'全科通关免费':'80币'} |`).join('\n')
const text=`# 0.10.25 · 全主题动态背景

2026-12-08（Asia/Shanghai）原程序已更新至0.10.25.0，继续使用V9存档。桌面与开始菜单原快捷方式均指向新版本。

为20个已上架服装主题各接入一个配套动态背景，另保留4个免费四季场景。19张新插画由内置image_gen逐张生成，原始PNG按字节保存在public/rewards/backgrounds/v1/。月光卧室和四季原图保留，所有伙伴都能使用背景。未设计的「学者纪念」占位不计入实际服装主题。

| 服装主题 | 背景 | 动态 | 获取方式 |
| --- | --- | --- | --- |
${rows}

春、夏、秋、冬四个原场景保持免费，并能在预览和穿戴时使用动态。新主题背景固定80币；已有月光卧室保留原商品ID、所有权和原背景价格规则，默认80币，以兼容历史兑换记录。

税务师背景须正式通过五科，CPA背景须正式通过专业六科及综合阶段，支持跨年度累计。到「奖励与纪念 → 通关礼」免费领取配套背景，也可在商店对应背景页领取。背景与七套通关服装分别领取，已有七套礼服的存档不必重新领取服装。领取不扣币、重复点击不重复发放；没有降低原考试条件，也不改变原七套礼服的完整性规则。

普通背景入口：「奖励与纪念 → 奖励商店」，筛选背景，预览后单独兑换，在搭配衣橱应用。服装与背景可分别搭配，预览不改变实际穿戴；应用背景保留伙伴、原服装和学习计时。主页「背景动态」可单独开关，继续尊重伙伴动画偏好和系统减少动态设置，隐藏窗口和离屏场景暂停装饰动画。夜间使用柔和色调覆盖，四季沿用原有独立夜景，不声称新插画另有逐张生成的夜景原画。

离线预览：[双击预览全部动态背景](design/全主题动态背景/双击预览全部动态背景.html)。包含全部24个场景，可暂停、查看夜间和窄屏，不需要本地HTTP服务。

${report.unitChecks}项单元检查（${report.unitFiles}个文件）、类型检查、生产构建、原有322条离线语音和665个四季播放位置检查通过。3条隔离桌面流程覆盖全部24场景宽窄屏、动态/静态、隐藏暂停、80币只扣一次、应用与计时保护、重启与完整备份恢复，以及两类通关背景在真实界面录入正式通过成绩、原七套礼服领取及背景免费领取。发行${report.packagedFiles}个文件逐项核对生产构建，未打入测试或私人备份。离线预览已在浏览器验证无网络请求。

独立静态视觉评审由/root/theme_background_visual_review完成，认可场景构图和层级，发现手机导航滚动条挤压文字。已保留原横向滑动导航，隐藏其滚动条并消除纵向溢出；主代理在修复后实际界面确认导航文字完整，24场景手机检查也断言导航无纵向溢出。静态评审未验证动态连续性；动态播放、暂停和减少动态由实际浏览器/桌面自动检查验证。

安装前保留0.10.24程序目录并创建只读存档备份。工具可见存储路径的${data.tableCount}张表、${data.recordCount}条记录，安装前后数据集与每一条记录完全一致，数据库仍为V9。本轮未通过用户日常窗口独立确认存储路径，desktopProfileIndependentlyVerified为false；没有向正式存档写入测试记录。

验证记录：.runtime/update-0.10.25/，.runtime/theme-backgrounds/。逐张提示词、来源和SHA256记录：docs/design/全主题动态背景/。安装包：release/Xiaokaoya-Setup-0.10.25-x64.exe。
`
fs.writeFileSync(path.join(root,'docs/安装与数据说明-0.10.25.md'),text)
const insert=(file,line)=>{const old=fs.readFileSync(file,'utf8');if(old.includes(line))return;const match=/\r?\n\r?\n/.exec(old);assert.ok(match);const p=match.index+match[0].length;fs.writeFileSync(file,old.slice(0,p)+line+'\n\n'+old.slice(p))}
const line=`2026-12-08当前 **0.10.25 / V9** 已接入20个服装主题的动态背景和4个免费四季场景。主题背景80币，两类全科通关背景免费领取。${report.unitChecks}项单元检查、3条隔离桌面完整流程与离线预览核验通过；原程序与两个快捷入口已更新。工具可见存档${data.tableCount}表${data.recordCount}条记录安装前后完全一致。详见[0.10.25安装说明](docs/安装与数据说明-0.10.25.md)和[全部动态背景离线预览](docs/design/全主题动态背景/双击预览全部动态背景.html)。以下为历史记录。`
insert(path.join(root,'README.md'),line)
insert(path.resolve(root,'../README.md'),line.replaceAll('(docs/','(xiaokaoya/docs/'))
report.installedVersion=install.Version;report.shortcutsVerified=true;report.dataVerification={tableCount:data.tableCount,recordCount:data.recordCount,allTablesExactMatch:true,desktopProfileIndependentlyVerified:false}
fs.writeFileSync(path.join(dir,'verification-summary.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({installed:install.Version,scenes:24,unitChecks:report.unitChecks,toolVisibleDataPreserved:true,offlinePreviewReady:true}))
