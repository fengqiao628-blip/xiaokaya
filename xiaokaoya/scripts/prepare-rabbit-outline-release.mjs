import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),previous=path.join(root,'.runtime/update-0.10.27'),directory=path.join(root,'.runtime/update-0.10.28')
fs.mkdirSync(directory,{recursive:true})
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version,'0.10.28')
const revise=text=>text.replaceAll('0.10.27','__NEXT__').replaceAll('0.10.26','0.10.27').replaceAll('__NEXT__','0.10.28').replaceAll('10\\.27','10\\.28').replaceAll('四季主题配色修复','糯糯玉兔捣药暗边修复').replaceAll('season-palette-','rabbit-outline-')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(previous,file),path.join(directory,file))
fs.writeFileSync(path.join(directory,'export-readonly-copy.mjs'),revise(fs.readFileSync(path.join(previous,'export-readonly-copy.mjs'),'utf8')))
let install=revise(fs.readFileSync(path.join(previous,'install.ps1'),'utf8').replace(/^\uFEFF/,''))
const first=install.indexOf('$taskFlow ='),last=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)')
assert.ok(first>0&&last>first)
install=install.slice(0,first)+`$taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/rabbit-outline/verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (!$taskFlow.passed -or !$taskFlow.originalPngUnmodified -or !$taskFlow.fourStatesChecked -or $taskFlow.seasonalSceneShadowDisabled -ne 8 -or $taskFlow.pixels.remainingDarkHalo -ne 0 -or $taskFlow.pixels.opaquePixelsChanged -ne 0 -or $taskFlow.errors.Count -gt 0) { throw 'Rabbit outline verification failed' }
`+install.slice(last)
fs.writeFileSync(path.join(directory,'install.ps1'),'\uFEFF'+install)
fs.writeFileSync(path.join(root,'scripts/verify-rabbit-outline-shortcuts.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(root,'scripts/verify-season-palette-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
fs.copyFileSync(path.join(root,'.runtime/rabbit-outline/unit.json'),path.join(directory,'unit.json'))
console.log('Prepared 0.10.28 backup and installation verification')
