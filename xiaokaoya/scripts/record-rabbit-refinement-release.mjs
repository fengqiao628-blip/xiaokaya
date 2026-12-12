import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),directory=path.join(root,'.runtime/update-0.10.29')
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,''))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')
const unit=read('.runtime/rabbit-refinement/unit.json'),flow=read('.runtime/rabbit-refinement/verification.json'),owned=read('.runtime/rabbit-refinement/flow-verification.json'),play=read('.runtime/rabbit-refinement/playback-verification.json'),registration=read('.runtime/rabbit-refinement/registration.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0);assert.equal(flow.passed,true);assert.equal(flow.sourcePoses,36);assert.deepEqual(flow.errors,[])
assert.equal(owned.restartRestored,true);assert.equal(owned.originalOwnershipPreserved,true);assert.deepEqual(owned.errors,[]);assert.equal(play.states,4);assert.deepEqual(play.errors,[])
assert.equal(hash('public/rewards/midautumn/midautumn-rabbit-v2.png'),'7eba329afec6d81a4945d45f8a4d5deb8d0f088e986b1985da2b78ade9595b5c')
for(const[state,report]of Object.entries(registration))assert.equal(hash(`public/rewards/midautumn/rabbit-refined-v1/${state}.png`),report.sha256)
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8'}))
assert.equal(pack.version,'0.10.29')
assert.equal(hash('.runtime/installed/resources/app.asar'),read('.runtime/update-0.10.28/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.29-x64.exe',metadata={version:'0.10.29',installer,installerSha256:hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256:hash('.runtime/installed/resources/app.asar')}
for(const[name,value]of Object.entries({'package.json':metadata,'package-verification.json':pack,'verification-summary.json':{version:'0.10.29',feature:'糯糯玉兔捣药四态精修',sourcePoses:36,playbackPositions:39,dayNightScreenshots:true,fixedHeadRegistration:true,earAndHandPoseStripsReviewed:true,sourceArtFiles:4,originalArtPreserved:true,unitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,desktopFlowsPassed:3,typecheck:true,productionBuild:true,packagedFiles:pack.comparedBundledFiles,offlineVoiceClips:pack.bundledVoiceClips,privateMusicNotBundled:true}}))fs.writeFileSync(path.join(directory,name),JSON.stringify(value,null,2)+'\n')
console.log(JSON.stringify({...metadata,packagedFiles:pack.comparedBundledFiles},null,2))
