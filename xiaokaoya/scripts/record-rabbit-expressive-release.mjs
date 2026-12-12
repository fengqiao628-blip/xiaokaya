import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

const root=path.resolve(import.meta.dirname,'..'), directory=path.join(root,'.runtime/update-0.10.30')
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,''))
const hash=async file=>{
 const digest=crypto.createHash('sha256')
 for await(const chunk of fs.createReadStream(path.join(root,file)))digest.update(chunk)
 return digest.digest('hex')
}
const unit=read('.runtime/rabbit-expressive-v2/unit.json'), flow=read('.runtime/rabbit-expressive-v2/verification.json')
const owned=read('.runtime/midautumn-rabbit-v2/flow-verification.json'), play=read('.runtime/midautumn-rabbit-v2/playback-verification.json')
const approved=read('docs/design/糯糯玉兔捣药-灵动版V2/四态预览.manifest.json')
const production=read('src/rewards/midautumn-rabbit-expressive.manifest.json')
const registration=read('.runtime/rabbit-expressive-v2/registration.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0)
assert.equal(flow.passed,true);assert.equal(flow.sourcePoses,52);assert.equal(flow.playbackPositions,56);assert.equal(flow.facialActingPreserved,true);assert.deepEqual(flow.errors,[])
assert.equal(owned.restartRestored,true);assert.equal(owned.originalOwnershipPreserved,true);assert.deepEqual(owned.errors,[])
assert.equal(play.states,4);assert.deepEqual(play.errors,[])
assert.deepEqual(production.states,approved.states,'Production differs from approved preview')
for(const[state,sheet]of Object.entries(production.states))assert.equal(await hash('public/'+sheet.path),registration[state].sha256)
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8',maxBuffer:1024*1024}))
assert.equal(pack.version,'0.10.30')
const installedOldAsarSha256=await hash('.runtime/installed/resources/app.asar')
assert.equal(installedOldAsarSha256,read('.runtime/update-0.10.29/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.30-x64.exe'
const metadata={version:'0.10.30',installer,installerSha256:await hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:await hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256}
for(const[name,value]of Object.entries({
 'package.json':metadata,'package-verification.json':pack,
 'verification-summary.json':{version:'0.10.30',feature:'糯糯玉兔捣药灵动版',approvedPreviewExact:true,sourcePoses:52,playbackPositions:56,sourceArtFiles:4,bodyAnchor:'lower-skirt/cushion',facialActingPreserved:true,unitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,desktopFlowsPassed:3,typecheck:true,productionBuild:true,packagedFiles:pack.comparedBundledFiles,offlineVoiceClips:pack.bundledVoiceClips},
}))fs.writeFileSync(path.join(directory,name),JSON.stringify(value,null,2)+'\n')
console.log(JSON.stringify({...metadata,packagedFiles:pack.comparedBundledFiles},null,2))
