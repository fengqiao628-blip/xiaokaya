import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'), previous=path.join(root,'.runtime/update-0.10.18'), dir=path.join(root,'.runtime/update-0.10.19')
fs.mkdirSync(dir,{recursive:true})
const brand=s=>s.replaceAll('0.10.18','NEXT_VERSION').replaceAll('0.10.17','0.10.18').replaceAll('NEXT_VERSION','0.10.19').replaceAll('星曜荣誉殿堂','晴日运动会').replaceAll('cpa-honor','sunny-sports').replaceAll('10\\.18','10\\.19')
for(const f of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(previous,f),path.join(dir,f))
fs.writeFileSync(path.join(dir,'export-readonly-copy.mjs'),brand(fs.readFileSync(path.join(previous,'export-readonly-copy.mjs'),'utf8')))
let install=brand(fs.readFileSync(path.join(previous,'install.ps1'),'utf8'))
const a=install.indexOf('foreach ($taskCase in'),b=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)',a)
assert.ok(a>0&&b>a)
install=install.slice(0,a)+`foreach ($taskPet in @('duck','cat','bear','rabbit','dog','pig','panda')) {
  $taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot ".runtime\\sunny-sports-published-0.10.19\\$taskPet\\verification.json") -Raw | ConvertFrom-Json
  foreach ($taskFlag in @('quietRestVerified','productionReady','desktopAndMobile','staticFirstFrame','deduplicated','equipUnequip','timerPreserved','reopened','backupRestored','completeEnding')) {
    if (!$taskFlow.$taskFlag) { throw "Sports verification failed: $taskPet / $taskFlag" }
  }
  if ($taskFlow.price -ne 100 -or $taskFlow.approvedPreviewVersion -ne 1 -or $taskFlow.errors.Count -gt 0) { throw 'Sports verification failed' }
}
`+install.slice(b)
fs.writeFileSync(path.join(dir,'install.ps1'),install)
fs.writeFileSync(path.join(root,'scripts/verify-sunny-sports-shortcuts.ps1'),brand(fs.readFileSync(path.join(root,'scripts/verify-cpa-honor-shortcuts.ps1'),'utf8')))
console.log(JSON.stringify({prepared:true,from:'0.10.18',to:'0.10.19'}))
