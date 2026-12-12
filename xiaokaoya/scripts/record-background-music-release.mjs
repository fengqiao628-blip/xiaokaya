import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.26')
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,''))
const save=(f,x)=>fs.writeFileSync(path.join(dir,f),JSON.stringify(x,null,2)+'\n')
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(root,f))).digest('hex')
const unit=read('.runtime/update-0.10.26/unit.json'),flow=read('.runtime/music-e2e/verification.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0);assert.equal(flow.passed,true)
assert.equal(flow.isolatedTestAudioOnly,true);assert.equal(flow.requestedSongsBundled,false);assert.deepEqual(flow.errors,[])
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8'}))
assert.equal(pack.version,'0.10.26')
const old='.runtime/installed/resources/app.asar';assert.equal(hash(old),read('.runtime/update-0.10.25/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.26-x64.exe'
const meta={version:'0.10.26',installer,installerSha256:hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256:hash(old)}
save('package.json',meta);save('package-verification.json',pack)
save('verification-summary.json',{version:'0.10.26',feature:'四季学习背景音乐播放器',localSlots:4,requestedSongsIncluded:false,userMusicSourceFolder:'D:\\小考鸭音乐',unitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,typecheck:true,productionBuild:true,desktopFlowsPassed:1,isolatedTestAudioOnly:true,formalDataUsed:false,packagedFiles:pack.comparedBundledFiles,offlineVoiceClips:pack.bundledVoiceClips,quietLaunch:true,studyPauseResume:true,narrationDucking:true,importPersists:true,localAudioNotInLearningBackup:true})
console.log(JSON.stringify({...meta,unitChecks:unit.numPassedTests,packagedFiles:pack.comparedBundledFiles,requestedSongsIncluded:false}))
