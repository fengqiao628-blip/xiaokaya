import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const root=path.resolve(import.meta.dirname,'..')
const previous=path.join(root,'.runtime/update-0.10.29'), directory=path.join(root,'.runtime/update-0.10.30')
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version,'0.10.30')
fs.mkdirSync(directory,{recursive:true})
const revise=text=>text.replaceAll('0.10.29','__NEXT__').replaceAll('0.10.28','0.10.29').replaceAll('__NEXT__','0.10.30').replaceAll('10\\.29','10\\.30').replaceAll('糯糯玉兔捣药四态精修','糯糯玉兔捣药灵动版').replaceAll('rabbit-refinement','rabbit-expressive-v2')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(previous,file),path.join(directory,file))
let exporter=revise(fs.readFileSync(path.join(previous,'export-readonly-copy.mjs'),'utf8'))
exporter="import {verifyRabbitExpressiveData} from '../../scripts/rabbit-expressive-data-check.mjs'\n"+exporter
exporter=exporter.replace("if(stage==='after')assert.deepEqual(copied.data,prior.data,'Installed update must preserve every table before first startup')","const dataVerification=stage==='after'?verifyRabbitExpressiveData(prior.data,copied.data):undefined")
exporter=exporter.replace("allTablesExactMatch:stage==='after'?true:undefined","allTablesExactMatch:dataVerification?.allTablesExactMatch,dataVerification")
fs.writeFileSync(path.join(directory,'export-readonly-copy.mjs'),exporter)
let install=revise(fs.readFileSync(path.join(previous,'install.ps1'),'utf8').replace(/^\uFEFF/,''))
const first=install.indexOf('$taskFlow ='), last=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)')
assert.ok(first>0&&last>first)
install=install.slice(0,first)+`$taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/rabbit-expressive-v2/verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (!$taskFlow.passed -or $taskFlow.states -ne 4 -or !$taskFlow.completeLoops -or !$taskFlow.approvedPreviewAssets -or !$taskFlow.facialActingPreserved -or $taskFlow.sourcePoses -ne 52 -or $taskFlow.errors.Count -gt 0) { throw 'Expressive rabbit verification failed' }
`+install.slice(last)
fs.writeFileSync(path.join(directory,'install.ps1'),'\uFEFF'+install)
fs.writeFileSync(path.join(root,'scripts/verify-rabbit-expressive-shortcuts.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(root,'scripts/verify-rabbit-refinement-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
console.log('Prepared 0.10.30 installation and read-only backup helpers')
