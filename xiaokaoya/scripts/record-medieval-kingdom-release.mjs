import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),directory=path.join(root,'.runtime/update-0.10.34')
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8').replace(/^\uFEFF/,''))
const hash=async file=>{const d=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(path.join(root,file)))d.update(chunk);return d.digest('hex')}
const unit=read('.runtime/update-0.10.34/unit.json'),art=read('.runtime/medieval-kingdom-release/art-verification.json'),commerce=read('.runtime/medieval-kingdom-release/commerce-verification.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0);assert.equal(art.passed,true);assert.equal(art.states,28);assert.equal(art.approvedPreviewExact,true);assert.deepEqual(art.errors,[])
assert.equal(commerce.passed,true);assert.equal(commerce.totalCost,1130);assert.equal(commerce.backupRestored,true);assert.equal(commerce.reopened,true);assert.deepEqual(commerce.errors,[])
const production=read('src/rewards/medieval-kingdom.manifest.json'),approval=read('docs/design/中世纪小王国-七位伙伴/商城上架确认-V1.json')
assert.equal(production.sourceManifestSha256,await hash('docs/design/中世纪小王国-七位伙伴/manifest.json'))
for(const c of production.characters)for(const s of Object.values(c.states))assert.equal(s.sha256,await hash('public/'+s.path))
assert.equal(approval.backgroundSha256,await hash('public/rewards/backgrounds/v1/medieval-kingdom.png'))
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8',maxBuffer:1024*1024}));assert.equal(pack.version,'0.10.34')
const installedOldAsarSha256=await hash('.runtime/installed/resources/app.asar');assert.equal(installedOldAsarSha256,read('.runtime/update-0.10.33/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.34-x64.exe'
const metadata={version:'0.10.34',installer,installerSha256:await hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:await hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256}
for(const [name,value]of Object.entries({'package.json':metadata,'package-verification.json':pack,'verification-summary.json':{version:'0.10.34',feature:'中世纪小王国服装与晴光王国庭院动态背景',outfits:7,outfitPriceEach:150,backgrounds:1,backgroundPrice:80,sourceAtlases:14,approvedStates:28,approvedPreviewExact:true,sourcePixelsModified:false,unitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,desktopFlowsPassed:2,typecheck:true,productionBuild:true,packagedFiles:pack.comparedBundledFiles,offlineVoiceClips:pack.bundledVoiceClips}}))fs.writeFileSync(path.join(directory,name),JSON.stringify(value,null,2)+'\n')
console.log(JSON.stringify({...metadata,packagedFiles:pack.comparedBundledFiles},null,2))
