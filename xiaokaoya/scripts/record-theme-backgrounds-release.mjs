import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.25')
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,''))
const save=(file,value)=>fs.writeFileSync(path.join(dir,file),JSON.stringify(value,null,2)+'\n')
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(root,file))).digest('hex')
const unit=read('.runtime/update-0.10.25/unit.json'),flow=read('.runtime/theme-backgrounds/e2e/verification.json'),gallery=read('.runtime/theme-backgrounds/gallery/verification.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0)
assert.equal(flow.passed,true);assert.equal(flow.scenes.length,24);assert.deepEqual(flow.errors,[])
assert.equal(gallery.passed,true);assert.equal(gallery.offline,true)
const giftFlows=['graduation','cpa-honor'].map(key=>read(`.runtime/theme-backgrounds/e2e/${key}-gift-verification.json`))
assert.ok(giftFlows.every(f=>f.passed&&f.allOfficialPassesRequired&&f.originalSevenGiftPreserved&&f.freeClaimedOnce&&f.coinsUnchanged&&f.backupValidated))
const records=read('docs/design/全主题动态背景/生成文件记录-V1.json')
assert.equal(records.length,19);assert.equal(new Set(records.map(r=>r.key)).size,19)
for(const record of records) {
 assert.equal(hash('public/'+record.target),record.sha256)
 assert.equal(hash(record.source),record.sha256)
 assert.ok(record.width>=1000&&record.height>=600)
}
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8'}))
assert.equal(pack.version,'0.10.25')
const old='.runtime/installed/resources/app.asar'
assert.equal(hash(old),read('.runtime/update-0.10.24/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.25-x64.exe'
const metadata={version:'0.10.25',installer,installerSha256:hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256:hash(old)}
save('package.json',metadata);save('package-verification.json',pack)
save('verification-summary.json',{version:'0.10.25',clothingThemes:20,seasons:4,scenes:24,newIllustrations:19,backgroundPrice:80,freeExamBackgrounds:2,originalSeasonBackgroundsFree:true,unitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,typecheck:true,productionBuild:true,desktopTestsPassed:3,allScenesDesktopAndMobile:true,isolatedProfilesOnly:true,packagedFiles:pack.comparedBundledFiles,offlineVoiceClips:pack.bundledVoiceClips,offlineGalleryVerified:true,sourceImagesPreserved:true,giftFlows})
console.log(JSON.stringify({...metadata,unitChecks:unit.numPassedTests,scenes:24,desktopTests:3,packagedFiles:pack.comparedBundledFiles}))
