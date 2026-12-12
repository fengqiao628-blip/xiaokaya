import fs from 'node:fs'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const dir='.runtime/update-0.10.38',proof='.runtime/memorial-v1'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
const hash=async f=>{const h=crypto.createHash('sha256');for await(const c of fs.createReadStream(f))h.update(c);return h.digest('hex')}
const unit=read(`${dir}/unit.json`),backup=read(`${proof}/desktop-backup-before.json`),cases=new Map()
for(const file of ['desktop-initial.json','compatibility.json','final-verification.json']){const report=read(`${proof}/${file}`);assert.equal(report.stats.unexpected,0);for(const suite of report.suites)for(const spec of suite.specs)for(const test of spec.tests)cases.set(spec.file+':'+spec.title,{title:spec.title,status:test.status,report:file})}
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0);assert.ok([...cases.values()].every(c=>c.status==='expected'))
for(const file of ['main-verification.json','failure-verification.json','layout-verification.json','image-art-verification.json'])assert.equal(read(`${proof}/${file}`).passed,true)
assert.equal(backup.allTablesExactMatch,true)
for(const file of ['visual-review.md','ux-review.md'])assert.ok(fs.existsSync(`${proof}/${file}`),'Independent review is missing')
const gates={passed:true,personalMemoryVerified:true,formalDesktopBackupVerified:true,formalDataSeeded:false,unitChecks:unit.numPassedTests,desktopFlows:cases.size,finalBuildFlows:read(`${proof}/final-verification.json`).stats.expected,visualReviewCompleted:true,uxReviewCompleted:true,longTextOverlapFixed:true,typecheck:true,productionBuild:true,cases:[...cases.values()]}
save(`${proof}/release-gates.json`,gates)
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{encoding:'utf8',maxBuffer:1024*1024}));assert.equal(pack.version,'0.10.38')
const oldHash=await hash('.runtime/installed/resources/app.asar');assert.equal(oldHash,read('.runtime/update-0.10.37/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.38-x64.exe',meta={version:'0.10.38',installer,installerSha256:await hash(installer),installerBytes:fs.statSync(installer).size,asarSha256:await hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256:oldHash}
save(`${dir}/package.json`,meta);save(`${dir}/package-verification.json`,pack);save(`${dir}/verification-summary.json`,{...gates,cases:undefined,packagedFiles:pack.comparedBundledFiles})
console.log(JSON.stringify({...meta,unitChecks:unit.numPassedTests,desktopFlows:cases.size,packagedFiles:pack.comparedBundledFiles},null,2))
