import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.35'),design=path.join(root,'docs/design/锦绣明风-七位伙伴')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
const install=read(path.join(dir,'install-result.json')),before=read(path.join(dir,'before-summary.json')),after=read(path.join(dir,'after-summary.json')),music=read(path.join(dir,'music-after.json')),shortcuts=read(path.join(dir,'shortcuts.json')),verification=read(path.join(dir,'verification-summary.json')),metadata=read(path.join(dir,'package.json'))
assert.equal(install.Version,'0.10.35.0');assert.equal(install.PackageMatches,true);assert.equal(install.AsarSha256.toLowerCase(),metadata.asarSha256)
const digest=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(path.join(root,'.runtime/installed/resources/app.asar')))digest.update(chunk);assert.equal(digest.digest('hex'),metadata.asarSha256)
assert.equal(after.allTablesExactMatch,true);assert.equal(after.datasetId,before.datasetId);assert.equal(after.formalDatabaseWritten,false);assert.equal(after.readbackValidated,true);assert.equal(after.sourceUnchangedAfterRead,true)
assert.equal(music.unchanged,true);assert.equal(music.sourceWritten,false);assert.equal(shortcuts.length,2);for(const s of shortcuts){assert.equal(s.Version,'0.10.35.0');assert.equal(s.TargetExists,true)}
assert.equal(verification.unitChecks,314);assert.equal(verification.desktopFlowsPassed,2);assert.equal(verification.packagedFiles,884)
const approvalPath=path.join(design,'商城上架确认-V1.json'),approval=read(approvalPath)
Object.assign(approval,{published:true,installedVersion:install.Version,publicationVerification:'.runtime/update-0.10.35/release-complete.json'});save(approvalPath,approval)
const bgFile=path.join(design,'背景/背景设计与提示词-V1.json'),background=read(bgFile)
Object.assign(background,{status:'published',published:true,agentVisualReviewPassed:true,installedVersion:install.Version,publicationApproval:'../商城上架确认-V1.json'});save(bgFile,background)
const conceptFile=path.join(design,'设计配置与完整提示词-V1.json'),concept=read(conceptFile)
Object.assign(concept,{animationApprovalPending:false,artApproved:true,published:true,price:150,installedVersion:install.Version,publicationApproval:'商城上架确认-V1.json'});save(conceptFile,concept)
const previewFile=path.join(design,'动态预览.html')
let preview=fs.readFileSync(previewFile,'utf8');preview=preview.replace('动作预览<small>待动作确认</small>','150币 / 套<small>已上架 0.10.35</small>').replaceAll('待预览确认','已上架 · 150币');fs.writeFileSync(previewFile,preview)
const complete={completedAt:new Date().toISOString(),version:'0.10.35',installedVersion:install.Version,feature:'锦绣明风七套服装与晴锦书院动态背景',outfits:7,outfitPriceEach:150,backgroundName:'晴锦书院',backgroundPrice:80,backgroundEffects:['两枚轻摆玉穗','六片飘落竹叶'],approvedOutfitSourceVersion:1,sourceAtlases:14,approvedStates:28,loopPositions:280,learningEntryPositions:56,sourcePixelsModified:false,unitChecks:314,desktopFlowsPassed:2,packagedFiles:884,installedPackageMatches:true,shortcutsVerified:2,backupReadbackValidated:true,toolVisibleStorage:{tableCount:after.tableCount,recordCount:after.recordCount,allTablesExactMatch:true,datasetIdPreserved:true,formalDatabaseWritten:false,desktopProfileIndependentlyVerified:false},musicFilesUnchanged:5,formalDataUsedInTests:false,programRollback:install.ProgramBackup,previousInstallerArchive:'D:\\小考鸭安装包归档',beforeBackup:before.output,afterBackup:after.output}
save(path.join(dir,'release-complete.json'),complete);save(path.join(design,'检查记录/上架验收-0.10.35.json'),complete)
const production=read(path.join(root,'src/rewards/jinxiu-ming.manifest.json'))
const names=production.characters.map(c=>`${c.name} · ${c.title}：150币`).join('\n')
fs.writeFileSync(path.join(design,'商城上架说明-0.10.35.txt'),`锦绣明风 · 0.10.35 / 数据库V9\n\n2026-12-12 用户授权制作背景并上架。\n${names}\n\n配套动态背景：晴锦书院，80币，七位伙伴共用。\n保留确认V1服装的14张原始PNG、28种状态、280个循环播放位置和56个学习入场位置。学习先放稳道具，再扶书完整翻页、抚平并收手；栗子沿用原有红色书册；竹竹所有表情保留黑眼圈，奶糖仅一条尾巴。\n背景以明式回廊、粉墙黛瓦、朱红窗棂和宽敞石铺庭院为主体。动态为两枚轻摆玉穗和六片飘落竹叶，支持关闭动态、减少动态和窗口隐藏暂停。\n\n314项单元检查、2条隔离桌面完整流程及884个发行文件核验通过。\n原目录程序、桌面和开始菜单入口已更新到0.10.35.0。\n工具可见存档${after.tableCount}表${after.recordCount}条安装前后完全一致；未写入测试资料或恢复正式数据，未另行独立核对用户日常窗口的资料路径。\n四首私人音乐与登记文件共5个文件SHA256安装前后一致。\n更新前后完整备份位于项目根目录「私人备份」。旧安装包及当前程序回退副本均校验后归档在D盘既有目录。\n\n背景使用内置imagegen生成，原图及完整提示词位于「背景」目录。\n`)
const entry=`2026-12-12当前 **0.10.35 / V9** 已上架「锦绣明风」七套服装，每套150币，配套「晴锦书院」动态背景80币。保留确认的14张PNG、28种动作及完整学习入场，背景增加轻摆玉穗和飘落竹叶。314项单元检查、2条隔离桌面完整流程及884个发行文件核验通过，原程序和两个快捷入口已更新。工具可见存档${after.tableCount}表${after.recordCount}条安装前后完全一致，四季私人音乐及登记文件SHA256一致；本轮未独立复核用户日常窗口资料路径。`
for(const [file,prefix]of [[path.join(root,'README.md'),''],[path.join(root,'../README.md'),'xiaokaoya/']]){let text=fs.readFileSync(file,'utf8');if(!text.includes('2026-12-12当前 **0.10.35 / V9**')){const at=text.indexOf('\n\n');text=text.slice(0,at+2)+entry+`[上架说明](${prefix}docs/design/锦绣明风-七位伙伴/商城上架说明-0.10.35.txt)。以下为历史记录。\n\n`+text.slice(at+2);fs.writeFileSync(file,text)}}
const readmeFile=path.join(design,'README.txt');let readme=fs.readFileSync(readmeFile,'utf8');readme=readme.replace('等待动作预览确认，尚未定价或上架商城。','已随配套动态背景上架并安装到0.10.35；服装每套150币，背景80币。');readme+='\n2026-12-12 当前已上架：晴锦书院动态背景80币，含轻摆玉穗与飘落竹叶。程序和原有快捷入口已更新；历史预览与生成素材保留。\n';fs.writeFileSync(readmeFile,readme)
readme=readme.replaceAll('动作预览待确认。','动作已确认并上架0.10.35，服装每套150币，配套背景80币。').replace('正式程序、商城和个人存档未在本轮更改；本轮未定价或上架。','服装与配套背景已上架并更新至0.10.35。').replace('本轮为动作设计预览，正式程序与商城沿用现有版本。','本目录保留已确认的动作原始预览与图集，发布版本和商城定价见商城上架说明-0.10.35.txt。');fs.writeFileSync(readmeFile,readme)
console.log(JSON.stringify({version:complete.version,installedVersion:complete.installedVersion,outfits:7,outfitPriceEach:150,backgroundPrice:80,unitChecks:314,desktopFlowsPassed:2,allTablesExactMatch:true,musicFilesUnchanged:5,shortcuts:2},null,2))
