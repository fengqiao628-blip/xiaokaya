import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.31'),design=path.join(root,'docs/design/复古侦探社-七位伙伴')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
const install=read(path.join(dir,'install-result.json')),before=read(path.join(dir,'before-summary.json')),after=read(path.join(dir,'after-summary.json')),music=read(path.join(dir,'music-after.json')),shortcuts=read(path.join(dir,'shortcuts.json')),verification=read(path.join(dir,'verification-summary.json')),metadata=read(path.join(dir,'package.json'))
assert.equal(install.Version,'0.10.31.0');assert.equal(install.PackageMatches,true);assert.equal(install.AsarSha256.toLowerCase(),metadata.asarSha256)
const digest=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(path.join(root,'.runtime/installed/resources/app.asar')))digest.update(chunk);assert.equal(digest.digest('hex'),metadata.asarSha256)
assert.equal(after.allTablesExactMatch,true);assert.equal(after.datasetId,before.datasetId);assert.equal(after.formalDatabaseWritten,false);assert.equal(after.readbackValidated,true);assert.equal(after.sourceUnchangedAfterRead,true)
assert.equal(music.unchanged,true);assert.equal(music.sourceWritten,false);assert.equal(shortcuts.length,2);for(const s of shortcuts){assert.equal(s.Version,'0.10.31.0');assert.equal(s.TargetExists,true)}
assert.equal(verification.unitChecks,306);assert.equal(verification.desktopFlowsPassed,2);assert.equal(verification.packagedFiles,824)
const approvalPath=path.join(design,'商城上架确认-V2.json'),approval=read(approvalPath)
Object.assign(approval,{published:true,installedVersion:install.Version,publicationVerification:'.runtime/update-0.10.31/release-complete.json'})
save(approvalPath,approval)
const bgRecordPath=path.join(design,'背景/背景设计与提示词-V2.json'),bgRecord=read(bgRecordPath)
Object.assign(bgRecord,{status:'published',published:true,userApprovedBackground:true,installedVersion:install.Version,publicationApproval:'../商城上架确认-V2.json'})
save(bgRecordPath,bgRecord)
const preview=fs.readFileSync(bgRecord.previewPath,'utf8').replace('无花版 V2 · 暂未上架','无花版 V2 · 已上架 0.10.31').replace('当前仅预览，尚未写入商城。','已上架0.10.31，实际兑换请打开小考鸭的奖励商店。')
fs.writeFileSync(bgRecord.previewPath,preview)
const complete={completedAt:new Date().toISOString(),version:'0.10.31',installedVersion:install.Version,feature:verification.feature,outfits:7,outfitPriceEach:100,backgroundName:'暖灯侦探事务所',backgroundPrice:80,approvedOutfitSourceVersion:2,backgroundVersion:'无花版V2',sourceArtUnchanged:true,unitChecks:306,desktopFlowsPassed:2,packagedFiles:824,installedPackageMatches:true,shortcutsVerified:2,backupReadbackValidated:true,toolVisibleStorage:{tableCount:after.tableCount,recordCount:after.recordCount,allTablesExactMatch:true,datasetIdPreserved:true,formalDatabaseWritten:false,desktopProfileIndependentlyVerified:false},musicFilesUnchanged:5,formalDataUsedInTests:false,programRollback:install.ProgramBackup,previousInstallerArchive:'D:\\小考鸭安装包归档',beforeBackup:before.output,afterBackup:after.output}
save(path.join(dir,'release-complete.json'),complete)
save(path.join(design,'检查记录/上架验收-0.10.31.json'),complete)
const names=Object.entries(approval.titles).map(([id,title])=>`${({duck:'阿鸭',cat:'奶糖',bear:'栗子',rabbit:'糯糯',dog:'布丁',pig:'桃桃',panda:'竹竹'})[id]} · ${title}：100币`).join('\n')
fs.writeFileSync(path.join(design,'商城上架说明-0.10.31.txt'),`复古侦探社 · 0.10.31 / 数据库V9\n\n2026-12-10 用户确认后上架。\n${names}\n\n配套动态背景：暖灯侦探事务所（无花版V2），80币，七位伙伴共用。\n保留已确认15张PNG、28种状态、276个循环播放位置和53个学习入场位置，奶糖笔尖在书本朝上的内页。\n背景为暖灯、地图线索板、书桌与档案书柜；动态是柔和光影和少量微尘，支持关闭动态、减少动态和窗口隐藏暂停。\n\n已通过306项单元检查、2条隔离桌面完整流程及824个打包文件核验。\n原目录程序和桌面、开始菜单快捷方式已更新到0.10.31.0。\n工具可见存档41表563条安装前后完全一致；未写入测试资料或执行正式恢复。未另行独立核对用户日常窗口资料路径。\n4首私人音乐与登记文件共5个文件SHA256安装前后一致。\n更新前、后完整备份位于项目根目录的「私人备份」。旧程序回退副本和旧安装包已逐文件校验归档到D盘。\n\n生成方式为内置imagegen；背景原图、提示词和离线动态预览位于「背景」目录。\n`)
const entry='2026-12-10当前 **0.10.31 / V9** 已上架「复古侦探社」七套服装，每套100币，以及「暖灯侦探事务所」无花版动态背景80币。保留确认V2的15张PNG与28种动作，背景支持柔和灯光、微尘及动态开关。306项单元检查、2条隔离桌面完整流程及824个发行文件核验通过；原程序和两个快捷入口已更新。工具可见存档41表563条安装前后完全一致，四季私人音乐及登记文件SHA256一致；本轮未独立复核用户日常窗口的资料路径。'
for(const [file,prefix]of [[path.join(root,'README.md'),''],[path.join(root,'../README.md'),'xiaokaoya/']]){
 let text=fs.readFileSync(file,'utf8');if(!text.includes('2026-12-10当前 **0.10.31 / V9**')){const at=text.indexOf('\n\n');text=text.slice(0,at+2)+entry+`[上架说明](${prefix}docs/design/复古侦探社-七位伙伴/商城上架说明-0.10.31.txt)。以下为历史记录。\n\n`+text.slice(at+2);fs.writeFileSync(file,text)}
}
fs.appendFileSync(path.join(design,'README.txt'),'\n2026-12-10 用户确认新版背景后，七套服装与配套背景已一同上架并安装到0.10.31。服装100币/套，背景80币。此前暂停记录为过程历史；当前状态以上架确认和0.10.31验收记录为准。\n')
console.log(JSON.stringify({version:complete.version,installedVersion:complete.installedVersion,outfits:7,outfitPriceEach:100,backgroundPrice:80,unitChecks:306,desktopFlowsPassed:2,allTablesExactMatch:true,musicFilesUnchanged:5,shortcuts:2},null,2))
