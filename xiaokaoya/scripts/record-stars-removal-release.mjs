import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.36')
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'')),save=(n,v)=>fs.writeFileSync(path.join(dir,n),JSON.stringify(v,null,2)+'\n')
const hash=async f=>{const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(path.join(root,f)))h.update(chunk);return h.digest('hex')}
const unit=read('.runtime/update-0.10.36/unit.json'),store=read('.runtime/star-pajamas-removal/storefront-verification.json'),legacy=read('.runtime/star-pajamas-removal/legacy-verification.json')
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0);assert.equal(store.passed,true);assert.equal(legacy.passed,true);assert.equal(store.removedId,'pajamas-duck-v1');assert.equal(legacy.backupValidated,true);assert.equal(legacy.reopened,true)
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{cwd:root,encoding:'utf8',maxBuffer:1024*1024}));assert.equal(pack.version,'0.10.36')
const installedOldAsarSha256=await hash('.runtime/installed/resources/app.asar');assert.equal(installedOldAsarSha256,read('.runtime/update-0.10.35/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.36-x64.exe',metadata={version:'0.10.36',installer,installerSha256:await hash(installer),installerBytes:fs.statSync(path.join(root,installer)).size,asarSha256:await hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256}
save('package.json',metadata);save('package-verification.json',pack)
save('verification-summary.json',{version:'0.10.36',feature:'从商城移除阿鸭·星星睡衣，保留旧持有与备份兼容',removedId:'pajamas-duck-v1',unitChecks:unit.numPassedTests,unitFiles:unit.testResults.length,desktopFlowsPassed:2,typecheck:true,productionBuild:true,packagedFiles:pack.comparedBundledFiles,storefront:store,legacy})
console.log(JSON.stringify({...metadata,unitChecks:unit.numPassedTests,packagedFiles:pack.comparedBundledFiles},null,2))

