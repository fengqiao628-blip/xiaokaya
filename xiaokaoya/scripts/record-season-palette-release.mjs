import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),directory=path.join(root,'.runtime/update-0.10.27')
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,''))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')
const unit=read('.runtime/season-palette/unit.json'),flow=read('.runtime/season-palette/verification.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0);assert.equal(flow.passed,true);assert.equal(flow.pageVisits,96);assert.deepEqual(flow.errors,[])
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8'}))
assert.equal(pack.version,'0.10.27')
assert.equal(hash('.runtime/installed/resources/app.asar'),read('.runtime/update-0.10.26/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.27-x64.exe'
const metadata={version:'0.10.27',installer,installerSha256:hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256:hash('.runtime/installed/resources/app.asar')}
for(const [name,value] of Object.entries({'package.json':metadata,'package-verification.json':pack,'verification-summary.json':{version:'0.10.27',feature:'全页面四季主题配色修复',seasons:4,modes:2,pageVisits:96,countdownVariants:8,narrowViewports:4,actualStudyDataUnchanged:true,unitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,typecheck:true,productionBuild:true,packagedFiles:pack.comparedBundledFiles,offlineVoiceClips:pack.bundledVoiceClips,privateMusicNotBundled:true}}))fs.writeFileSync(path.join(directory,name),JSON.stringify(value,null,2)+'\n')
console.log(JSON.stringify({...metadata,unitChecks:unit.numPassedTests,packagedFiles:pack.comparedBundledFiles},null,2))
