import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),previous=path.join(root,'.runtime/update-0.10.28'),directory=path.join(root,'.runtime/update-0.10.29')
fs.mkdirSync(directory,{recursive:true})
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version,'0.10.29')
const revise=text=>text.replaceAll('0.10.28','__NEXT__').replaceAll('0.10.27','0.10.28').replaceAll('__NEXT__','0.10.29').replaceAll('10\\.28','10\\.29').replaceAll('糯糯玉兔捣药暗边修复','糯糯玉兔捣药四态精修').replaceAll('rabbit-outline-','rabbit-refinement-')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(previous,file),path.join(directory,file))
fs.writeFileSync(path.join(directory,'export-readonly-copy.mjs'),revise(fs.readFileSync(path.join(previous,'export-readonly-copy.mjs'),'utf8')))
let install=revise(fs.readFileSync(path.join(previous,'install.ps1'),'utf8').replace(/^\uFEFF/,''))
const first=install.indexOf('$taskFlow ='),last=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)')
assert.ok(first>0&&last>first)
install=install.slice(0,first)+`$taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/rabbit-refinement/verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (!$taskFlow.passed -or $taskFlow.states -ne 4 -or !$taskFlow.completeLoops -or !$taskFlow.fixedHead -or $taskFlow.errors.Count -gt 0) { throw 'Refined rabbit verification failed' }
`+install.slice(last)
fs.writeFileSync(path.join(directory,'install.ps1'),'\uFEFF'+install)
fs.writeFileSync(path.join(root,'scripts/verify-rabbit-refinement-shortcuts.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(root,'scripts/verify-rabbit-outline-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
fs.copyFileSync(path.join(root,'.runtime/rabbit-refinement/unit.json'),path.join(directory,'unit.json'))
for(const file of ['flow-verification.json','playback-verification.json'])fs.copyFileSync(path.join(root,'.runtime/midautumn-rabbit-v2',file),path.join(root,'.runtime/rabbit-refinement',file))
console.log('Prepared 0.10.29 backup and installation verification')
