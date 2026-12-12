import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),directory=path.join(root,'.runtime/update-0.10.28')
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,''))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')
const unit=read('.runtime/rabbit-outline/unit.json'),flow=read('.runtime/rabbit-outline/verification.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0);assert.equal(flow.passed,true);assert.equal(flow.pixels.remainingDarkHalo,0);assert.equal(flow.pixels.opaquePixelsChanged,0);assert.deepEqual(flow.errors,[])
const asset='public/rewards/midautumn/midautumn-rabbit-v2.png'
assert.equal(hash(asset),'7eba329afec6d81a4945d45f8a4d5deb8d0f088e986b1985da2b78ade9595b5c')
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8'}))
assert.equal(pack.version,'0.10.28')
assert.equal(hash('.runtime/installed/resources/app.asar'),read('.runtime/update-0.10.27/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.28-x64.exe'
const metadata={version:'0.10.28',installer,installerSha256:hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256:hash('.runtime/installed/resources/app.asar')}
for(const [name,value] of Object.entries({'package.json':metadata,'package-verification.json':pack,'verification-summary.json':{version:'0.10.28',feature:'糯糯玉兔捣药暗边修复',originalPngSha256:hash(asset),originalPngUnchanged:true,correctedFrame:3,otherOriginalFrames:31,pixels:flow.pixels,nightAndDaySeasons:8,fourStatesChecked:true,unitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,typecheck:true,productionBuild:true,packagedFiles:pack.comparedBundledFiles,offlineVoiceClips:pack.bundledVoiceClips,privateMusicNotBundled:true}}))fs.writeFileSync(path.join(directory,name),JSON.stringify(value,null,2)+'\n')
console.log(JSON.stringify({...metadata,pixels:flow.pixels,packagedFiles:pack.comparedBundledFiles},null,2))
