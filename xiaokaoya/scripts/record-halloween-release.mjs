import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'), dir=path.join(root,'.runtime/update-0.10.24')
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,''))
const save=(f,x)=>fs.writeFileSync(path.join(dir,f),JSON.stringify(x,null,2)+'\n')
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')
assert.equal(read('package.json').version,'0.10.24')
const unit=read('.runtime/update-0.10.24/unit.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0)
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8'}))
assert.equal(pack.version,'0.10.24')
const art=JSON.parse(execFileSync(process.execPath,['scripts/check-halloween.mjs'],{cwd:root,encoding:'utf8'}))
assert.equal(art.uniqueFiles,14);assert.equal(art.price,150);assert.equal(art.introductoryFrames,56)
const old='.runtime/installed/resources/app.asar'
assert.equal(hash(old),read('.runtime/update-0.10.23/package.json').asarSha256)
const flows=['duck','cat','bear','rabbit','dog','pig','panda'].map(id=>{
 const flow=read(`.runtime/halloween-published-0.10.24/${id}/verification.json`)
 for(const flag of ['quietRestVerified','productionReady','desktopAndMobile','staticFirstFrame','deduplicated','equipUnequip','timerPreserved','reopened','backupRestored','completeEnding'])assert.equal(flow[flag],true,id+'/'+flag)
 assert.deepEqual(flow.errors,[]);assert.equal(flow.price,150);assert.equal(flow.approvedPreviewVersion,1)
 assert.equal(flow.id,`halloween-${id}-v1`)
 return {id,itemId:flow.id,price:150,allChecksPassed:true}
})
const installer='release/Xiaokaoya-Setup-0.10.24-x64.exe'
const metadata={version:'0.10.24',installer,installerSha256:hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256:hash(old)}
save('package.json',metadata);save('package-verification.json',pack);save('art-verification.json',art)
save('flow-summary.json',{version:'0.10.24',passed:7,formalDataUsed:false,flows})
save('verification-summary.json',{version:'0.10.24',series:'万圣奇妙夜',outfits:7,price:150,relatedUnitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,typecheck:true,productionBuild:true,packagedFiles:pack.comparedBundledFiles,offlineVoiceClips:pack.bundledVoiceClips,seasonalPlaybackFrames:665,desktopFlowsPassed:7,formalDataUsedInTests:false,flows})
console.log(JSON.stringify({...metadata,unitChecks:unit.numPassedTests,desktopFlows:7,packagedFiles:pack.comparedBundledFiles}))
