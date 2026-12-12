import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.26'),old=path.join(root,'.runtime/update-0.10.25')
fs.mkdirSync(dir,{recursive:true})
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'))
assert.ok(['0.10.25','0.10.26'].includes(pkg.version))
if(pkg.version==='0.10.25'){fs.copyFileSync(path.join(root,'package.json'),path.join(dir,'previous-package.json'));pkg.version='0.10.26';fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n')}
const rev=s=>s.replaceAll('0.10.25','NEXT_VERSION').replaceAll('0.10.24','0.10.25').replaceAll('NEXT_VERSION','0.10.26').replaceAll('10\\.25','10\\.26').replaceAll('全主题动态背景','四季学习背景音乐')
for(const f of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(old,f),path.join(dir,f))
fs.writeFileSync(path.join(dir,'export-readonly-copy.mjs'),rev(fs.readFileSync(path.join(old,'export-readonly-copy.mjs'),'utf8')).replaceAll('theme-backgrounds-','background-music-'))
let install=rev(fs.readFileSync(path.join(old,'install.ps1'),'utf8').replace(/^\uFEFF/,''))
const a=install.indexOf('$taskFlow ='),b=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)')
assert.ok(a>0&&b>a)
install=install.slice(0,a)+`$taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/music-e2e/verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (!$taskFlow.passed -or !$taskFlow.isolatedTestAudioOnly -or $taskFlow.requestedSongsBundled -or $taskFlow.errors.Count -gt 0) { throw 'Background music desktop checks failed' }
foreach ($taskFlag in @('fourLocalSlots','quietLaunch','masterMute','studyTransitions','seasonSwitch','narrationDucking','desktopAndMobile','reopenSilent','importsPersist')) {
  if (!$taskFlow.$taskFlag) { throw ('Background music check missing: ' + $taskFlag) }
}
`+install.slice(b)
fs.writeFileSync(path.join(dir,'install.ps1'),'\uFEFF'+install)
fs.writeFileSync(path.join(root,'scripts/verify-background-music-shortcuts.ps1'),'\uFEFF'+rev(fs.readFileSync(path.join(root,'scripts/verify-theme-backgrounds-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
const unit=JSON.parse(fs.readFileSync(path.join(root,'.runtime/music-unit-report.json'),'utf8'))
assert.equal(unit.success,true);fs.copyFileSync(path.join(root,'.runtime/music-unit-report.json'),path.join(dir,'unit.json'))
console.log(JSON.stringify({version:pkg.version,unitChecks:unit.numPassedTests,prepared:true,actualMusicFilesIncluded:false}))
