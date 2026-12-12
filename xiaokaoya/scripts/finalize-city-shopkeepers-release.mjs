import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'), dir=path.join(root,'.runtime/update-0.10.22')
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8').replace(/^\uFEFF/,''))
const install=read('install-result.json'), data=read('after-summary.json'), summary=read('verification-summary.json'), shortcuts=read('shortcuts.json')
assert.match(install.Version,/^0\.10\.22(?:\.0)?$/);assert.equal(install.PackageMatches,true)
assert.equal(data.allTablesExactMatch,true);assert.equal(data.formalDatabaseWritten,false)
assert.equal(summary.desktopFlowsPassed,7);assert.equal(shortcuts.length,2)
assert.ok(shortcuts.every(s=>s.Version==='0.10.22.0'&&s.TargetExists))
const art=JSON.parse(fs.readFileSync(path.join(root,'src/rewards/city-shopkeepers.manifest.json'),'utf8'))
const rows=art.characters.map(c=>`| ${c.name} | ${c.title} | 100币 |`).join('\n')
const doc=`# 0.10.22 · 城市小店员上架

2026-12-04（Asia/Shanghai）原程序已更新为0.10.22.0，数据库沿用V9。桌面和开始菜单的原有「小考鸭」入口均已核对至新版本。

主题「城市小店员」共七套，每位伙伴一套，每套固定100小鸭币，兑换后永久拥有，在搭配衣橱中手动应用。

| 伙伴 | 服装名称 | 价格 |
| --- | --- | --- |
${rows}

入口为「奖励与纪念 → 奖励商店」，选择伙伴后查看对应的「城市小店员」服装；兑换后点「去衣橱搭配 → 应用这套搭配」。

采用用户确认的第一版服装与V1四态动作，14张确认的透明PNG按字节复制，保留28组状态、252个循环播放位置和56个学习入场位置的裁剪、整体配准与时长。主页分别展示面包篮、理齐图书页口、查看购物篮、整理花束包装、抚平包裹标签、展示玩具火车和扶齐彩铅。学习先放稳道具再收爪和翻页，奶糖继续使用原有图书。休息双眼一致闭合，结束空爪鼓掌。保留奶糖鼓掌时膝上的书本、糯糯可见的收爪、竹竹双眼一致的鼓掌姿势与睁闭眼时的完整黑眼圈。

${summary.relatedUnitChecks}项单元检查、类型检查与生产构建通过。七条隔离桌面完整流程逐一验证七位伙伴的四态、学习入场、正常与静态显示、桌面与手机布局、固定100币、并发兑换只扣一次、穿戴与卸下、计时保持、重启和完整JSON备份恢复。测试使用独立资料，未向正式资料写入测试记录。主代理核对了实际程序中的关键四态与手机截图。

${summary.packagedFiles}个发行文件逐项与生产构建比对一致，离线语音${summary.offlineVoiceClips}条与四季665个播放位置检查通过；发行包不包含测试、设计文件和私人备份。

安装前保留旧程序目录并完成工具可见存储路径的稳定只读备份。该路径共${data.tableCount}表${data.recordCount}条记录，安装前后数据集ID、全部表和全部记录完全一致；数据库保持V9。本轮未通过用户日常窗口独立核对存储位置，desktopProfileIndependentlyVerified为false。历史备份未覆盖当前资料。

安装包：release/Xiaokaoya-Setup-0.10.22-x64.exe。
动作确认：design/城市小店员-七位伙伴/商城上架确认-V1.json。
验证记录：.runtime/update-0.10.22/；七位完整桌面流程：.runtime/city-shopkeepers-published-0.10.22/。
`
fs.writeFileSync(path.join(root,'docs/安装与数据说明-0.10.22.md'),doc)
const insert=(file,text)=>{const old=fs.readFileSync(file,'utf8');if(old.includes(text))return;const m=/\r?\n\r?\n/.exec(old);assert.ok(m);const p=m.index+m[0].length;fs.writeFileSync(file,old.slice(0,p)+text+'\n\n'+old.slice(p))}
const line=`2026-12-04当前 **0.10.22 / V9** 已上架「城市小店员」七套服装，每套100币，接入确认的V1四态动作。${summary.relatedUnitChecks}项单元检查、七位隔离桌面完整流程及${summary.packagedFiles}个发行文件核验通过，原程序与两个快捷入口已更新。工具可见存档${data.tableCount}表${data.recordCount}条记录安装前后完全一致；本轮未重新独立核对用户日常窗口。详见[0.10.22安装说明](docs/安装与数据说明-0.10.22.md)。以下为历史记录。`
insert(path.join(root,'README.md'),line)
insert(path.resolve(root,'../README.md'),line.replace('docs/安装与数据说明','xiaokaoya/docs/安装与数据说明'))
insert(path.join(root,'docs/design/城市小店员-七位伙伴/DESIGN.md'),'2026-12-04正式上架：「城市小店员」七套服装，每套固定100币。正式程序0.10.22沿用确认的V1造型与V1动作，独立预览保留历史确认标记。详见[安装与数据说明](../../安装与数据说明-0.10.22.md)。')
summary.installedVersion=install.Version;summary.shortcutsVerified=true;summary.dataVerification={tableCount:data.tableCount,recordCount:data.recordCount,allTablesExactMatch:true,desktopProfileIndependentlyVerified:false}
fs.writeFileSync(path.join(dir,'verification-summary.json'),JSON.stringify(summary,null,2)+'\n')
console.log(JSON.stringify({published:true,series:art.series,outfits:7,price:100,installed:install.Version,unitChecks:summary.relatedUnitChecks,desktopFlows:7,toolVisibleDataPreserved:true}))
