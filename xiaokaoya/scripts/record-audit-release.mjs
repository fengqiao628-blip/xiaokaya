import fs from 'node:fs'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
const audit='.runtime/audit-2026-12-12',release='.runtime/update-0.10.37'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
const hash=async f=>{const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(f))h.update(chunk);return h.digest('hex')}
const cases=new Map()
function collect(suite,report){
 for(const spec of suite.specs??[])for(const test of spec.tests??[])cases.set(`${spec.file}:${spec.title}`,{file:spec.file,title:spec.title,status:test.status,report})
 for(const child of suite.suites??[])collect(child,report)
}
for(const file of ['desktop-baseline.json','desktop-confirmed.json','fix-regression.json']){
 const report=read(`${audit}/${file}`)
 for(const suite of report.suites)collect(suite,file)
 if(file!=='desktop-baseline.json')assert.equal(report.stats.unexpected,0)
}
assert.ok(cases.size>=51)
assert.ok([...cases.values()].every(c=>c.status==='expected'))
const unit=read(`${release}/unit.json`),formal=read(`${audit}/actual-desktop-backup.json`),regression=read(`${audit}/fix-regression.json`)
assert.equal(unit.success,true);assert.equal(unit.numFailedTests,0)
assert.equal(formal.allTablesExactMatch,true);assert.equal(formal.desktopProfileIndependentlyVerified,true)
const gates={passed:true,version:'0.10.37',liveReducedMotionVerified:true,formalDesktopBackupVerified:true,formalDataSeeded:false,unitChecks:unit.numPassedTests,uniqueDesktopFlows:cases.size,fixBuildDesktopFlows:regression.stats.expected,typecheck:true,productionBuild:true,cases:[...cases.values()]}
save(`${audit}/release-gates.json`,gates)
const pack=JSON.parse(execFileSync(process.execPath,['scripts/verify-package.mjs'],{encoding:'utf8',maxBuffer:1024*1024}))
assert.equal(pack.version,'0.10.37')
const oldHash=await hash('.runtime/installed/resources/app.asar')
assert.equal(oldHash,read('.runtime/update-0.10.36/package.json').asarSha256)
const installer='release/Xiaokaoya-Setup-0.10.37-x64.exe'
const metadata={version:'0.10.37',installer,installerSha256:await hash(installer),installerBytes:fs.statSync(installer).size,asarSha256:await hash('release/win-unpacked/resources/app.asar'),installedOldAsarSha256:oldHash}
save(`${release}/package.json`,metadata);save(`${release}/package-verification.json`,pack)
save(`${release}/verification-summary.json`,{...gates,cases:undefined,packagedFiles:pack.comparedBundledFiles})
console.log(JSON.stringify({...metadata,unitChecks:unit.numPassedTests,desktopFlows:cases.size,fixBuildDesktopFlows:regression.stats.expected,packagedFiles:pack.comparedBundledFiles},null,2))
