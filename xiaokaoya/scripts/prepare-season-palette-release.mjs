import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),previous=path.join(root,'.runtime/update-0.10.26'),directory=path.join(root,'.runtime/update-0.10.27')
fs.mkdirSync(directory,{recursive:true})
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version,'0.10.27')
const revise=text=>text.replaceAll('0.10.26','__NEXT__').replaceAll('0.10.25','0.10.26').replaceAll('__NEXT__','0.10.27').replaceAll('10\\.26','10\\.27').replaceAll('四季学习背景音乐','四季主题配色修复').replaceAll('background-music-','season-palette-')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(previous,file),path.join(directory,file))
fs.writeFileSync(path.join(directory,'export-readonly-copy.mjs'),revise(fs.readFileSync(path.join(previous,'export-readonly-copy.mjs'),'utf8')))
let install=revise(fs.readFileSync(path.join(previous,'install.ps1'),'utf8').replace(/^\uFEFF/,''))
const first=install.indexOf('$taskFlow ='),last=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)')
assert.ok(first>0&&last>first)
install=install.slice(0,first)+`$taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/season-palette/verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (!$taskFlow.passed -or $taskFlow.seasons -ne 4 -or $taskFlow.modes -ne 2 -or $taskFlow.pageVisits -ne 96 -or !$taskFlow.actualStudyDataUnchanged -or $taskFlow.errors.Count -gt 0) { throw 'Seasonal palette desktop checks failed' }
`+install.slice(last)
fs.writeFileSync(path.join(directory,'install.ps1'),'\uFEFF'+install)
fs.writeFileSync(path.join(root,'scripts/verify-season-palette-shortcuts.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(root,'scripts/verify-background-music-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
fs.copyFileSync(path.join(root,'.runtime/season-palette/unit.json'),path.join(directory,'unit.json'))
console.log('Prepared 0.10.27 backup, installation, and shortcut verification scripts')
