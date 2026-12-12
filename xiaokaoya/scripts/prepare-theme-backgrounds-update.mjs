import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.25'),old=path.join(root,'.runtime/update-0.10.24')
fs.mkdirSync(dir,{recursive:true})
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'))
assert.ok(['0.10.24','0.10.25'].includes(pkg.version))
if(pkg.version==='0.10.24') {
  fs.copyFileSync(path.join(root,'package.json'),path.join(dir,'previous-package.json'))
  pkg.version='0.10.25';fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n')
}
const rev=s=>s.replaceAll('0.10.24','NEXT_VERSION').replaceAll('0.10.23','0.10.24').replaceAll('NEXT_VERSION','0.10.25').replaceAll('10\\.24','10\\.25').replaceAll('万圣奇妙夜','全主题动态背景')
for(const f of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(old,f),path.join(dir,f))
fs.writeFileSync(path.join(dir,'export-readonly-copy.mjs'),rev(fs.readFileSync(path.join(old,'export-readonly-copy.mjs'),'utf8')).replaceAll('halloween-','theme-backgrounds-'))
let install=rev(fs.readFileSync(path.join(old,'install.ps1'),'utf8').replace(/^\uFEFF/,''))
const a=install.indexOf('foreach ($taskPet'),b=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)')
assert.ok(a>0&&b>a)
install=install.slice(0,a)+`$taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/theme-backgrounds/e2e/verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (!$taskFlow.passed -or $taskFlow.scenes.Count -ne 24 -or $taskFlow.price -ne 80 -or $taskFlow.errors.Count -gt 0) { throw 'Theme background desktop checks failed' }
foreach ($taskFlag in @('motionAndVisibility','reducedMotion','deduplicated','timerPreserved','reopened','backupRestored')) {
  if (!$taskFlow.$taskFlag) { throw ('Theme background check missing: ' + $taskFlag) }
}
`+install.slice(b)
fs.writeFileSync(path.join(dir,'install.ps1'),'\uFEFF'+install)
fs.writeFileSync(path.join(root,'scripts/verify-theme-backgrounds-shortcuts.ps1'),'\uFEFF'+rev(fs.readFileSync(path.join(root,'scripts/verify-halloween-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
console.log(JSON.stringify({version:pkg.version,prepared:true}))
