import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.36')
const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8').replace(/^\uFEFF/,'')),save=(n,v)=>fs.writeFileSync(path.join(dir,n),JSON.stringify(v,null,2)+'\n')
const install=read('install-result.json'),metadata=read('package.json'),before=read('before-summary.json'),after=read('after-summary.json'),music=read('music-after.json'),shortcuts=read('shortcuts.json'),verification=read('verification-summary.json')
assert.equal(install.Version,'0.10.36.0');assert.equal(install.PackageMatches,true);assert.equal(install.AsarSha256.toLowerCase(),metadata.asarSha256)
const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(path.join(root,'.runtime/installed/resources/app.asar')))h.update(chunk);assert.equal(h.digest('hex'),metadata.asarSha256)
assert.equal(after.allTablesExactMatch,true);assert.equal(after.datasetId,before.datasetId);assert.equal(after.formalDatabaseWritten,false);assert.equal(after.sourceUnchangedAfterRead,true);assert.equal(after.readbackValidated,true)
assert.equal(music.unchanged,true);assert.equal(music.sourceWritten,false);assert.equal(shortcuts.length,2);for(const s of shortcuts){assert.equal(s.Version,'0.10.36.0');assert.equal(s.TargetExists,true)}
assert.equal(verification.unitChecks,315);assert.equal(verification.desktopFlowsPassed,2);assert.equal(verification.packagedFiles,884)
const complete={completedAt:new Date().toISOString(),version:'0.10.36',installedVersion:install.Version,feature:verification.feature,removedItem:'阿鸭 · 星星睡衣',removedId:'pajamas-duck-v1',hiddenFromReadyAllWishlistAndTryon:true,replacementId:'cozy-pajamas-duck-v1',legacyOwnershipAndArtPreserved:true,unitChecks:verification.unitChecks,desktopFlowsPassed:2,packagedFiles:verification.packagedFiles,installedPackageMatches:true,musicFilesUnchanged:5,shortcutsVerified:2,toolVisibleStorage:{tableCount:after.tableCount,recordCount:after.recordCount,allTablesExactMatch:true,formalDatabaseWritten:false,desktopProfileIndependentlyVerified:false},beforeBackup:before.output,afterBackup:after.output,programRollback:install.ProgramBackup}
save('release-complete.json',complete)
const docs=path.join(root,'docs/releases');fs.mkdirSync(docs,{recursive:true});fs.writeFileSync(path.join(docs,'商城移除星星睡衣-0.10.36.json'),JSON.stringify(complete,null,2)+'\n')
const entry='2026-12-12当前 **0.10.36 / V9** 已从商城商品、全部筛选、心愿单筛选与试穿选项中移除旧版「阿鸭·星星睡衣」，默认展示改为「晚安软梦」睡衣。旧持有、衣橱、收支和备份仍兼容，不删除历史资料或图片。315项单元检查、2条隔离桌面流程及884个发行文件核验通过，程序和两个快捷入口已更新；工具可见存档'+after.tableCount+'表'+after.recordCount+'条更新前后完全一致，私人四季音乐及登记文件一致；未独立复核用户日常窗口的资料路径。'
for(const f of [path.join(root,'README.md'),path.join(root,'../README.md')]){let text=fs.readFileSync(f,'utf8');if(!text.includes('2026-12-12当前 **0.10.36 / V9**')){const at=text.indexOf('\n\n');text=text.slice(0,at+2)+entry+'\n\n'+text.slice(at+2);fs.writeFileSync(f,text)}}
console.log(JSON.stringify({version:complete.version,installedVersion:complete.installedVersion,removedItem:complete.removedItem,unitChecks:315,desktopFlowsPassed:2,allTablesExactMatch:true,shortcuts:2},null,2))

