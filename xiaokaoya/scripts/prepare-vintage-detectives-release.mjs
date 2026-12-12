import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),previous=path.join(root,'.runtime/update-0.10.30'),directory=path.join(root,'.runtime/update-0.10.31')
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version,'0.10.31')
fs.mkdirSync(directory,{recursive:true})
const revise=text=>text.replaceAll('0.10.30','__NEXT__').replaceAll('0.10.29','0.10.30').replaceAll('__NEXT__','0.10.31').replaceAll('10\\.30','10\\.31').replaceAll('糯糯玉兔捣药灵动版','复古侦探社').replaceAll('rabbit-expressive-v2','vintage-detectives-release')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(previous,file),path.join(directory,file))
let exporter=revise(fs.readFileSync(path.join(previous,'export-readonly-copy.mjs'),'utf8')).replace(/^import \{verifyRabbitExpressiveData\}[^\n]*\n/,'')
exporter=exporter.replace("if(stage==='after')assert.equal(datasetId,prior.datasetId,'Formal dataset identity changed during installation')","assert.equal(datasetId,prior.datasetId,'Formal dataset identity differs from the previous verified backup')")
exporter=exporter.replace("const dataVerification=stage==='after'?verifyRabbitExpressiveData(prior.data,copied.data):undefined",`let dataVerification
if(stage==='after'){
 const changedTables=Object.keys(copied.data).filter(table=>JSON.stringify(copied.data[table])!==JSON.stringify(prior.data[table]))
 assert.equal(changedTables.length,0,'Formal tables changed: '+changedTables.join(', '))
 dataVerification={allTablesExactMatch:true,tables:Object.keys(copied.data).length,changedTables:[]}
}`)
fs.writeFileSync(path.join(directory,'export-readonly-copy.mjs'),exporter)
let install=revise(fs.readFileSync(path.join(previous,'install.ps1'),'utf8').replace(/^\uFEFF/,''))
const first=install.indexOf('$taskFlow ='),last=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)')
assert.ok(first>0&&last>first)
install=install.slice(0,first)+`$taskArt = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/vintage-detectives-release/art-verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$taskCommerce = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/vintage-detectives-release/commerce-verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json
if (!$taskArt.passed -or $taskArt.states -ne 28 -or !$taskArt.approvedPreviewExact -or $taskArt.sourceAtlases -ne 15 -or $taskArt.errors.Count -gt 0) { throw 'Detective art verification failed' }
if (!$taskCommerce.passed -or $taskCommerce.totalCost -ne 780 -or !$taskCommerce.timerPreserved -or !$taskCommerce.reopened -or !$taskCommerce.backupRestored -or $taskCommerce.errors.Count -gt 0) { throw 'Detective commerce verification failed' }
`+install.slice(last)
// Keep the current program rollback on D: so the NSIS extraction has ample C: space.
install=install.replace(/^\$taskBackup = .*$/m,String.raw`$taskBackupRoot = [IO.Path]::GetFullPath('D:\小考鸭安装包归档\程序回退副本')
$taskBackup = [IO.Path]::GetFullPath((Join-Path $taskBackupRoot '0.10.30'))
if ($taskBackup -ne ($taskBackupRoot+'\0.10.30')) { throw 'Unexpected rollback directory' }`)
install=install.replace('foreach ($taskTarget in @($taskInstalled, $taskBackup))','foreach ($taskTarget in @($taskInstalled))')
install=install.replace("if (!(Test-Path -LiteralPath $taskBackup)) { Copy-Item -LiteralPath $taskInstalled -Destination $taskBackup -Recurse }",String.raw`if (@(Get-ChildItem -LiteralPath $taskInstalled -Force -Recurse | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }).Count -gt 0) { throw 'Linked program entry' }
New-Item -ItemType Directory -Path $taskBackupRoot -Force | Out-Null
if ((Get-Item -LiteralPath $taskBackupRoot).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked rollback parent' }
if (!(Test-Path -LiteralPath $taskBackup)) { Copy-Item -LiteralPath $taskInstalled -Destination $taskBackup -Recurse }
if ((Get-Item -LiteralPath $taskBackup).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked rollback directory' }
$taskProgramFiles = @(Get-ChildItem -LiteralPath $taskInstalled -File -Force -Recurse)
if (@(Get-ChildItem -LiteralPath $taskBackup -File -Force -Recurse).Count -ne $taskProgramFiles.Count) { throw 'Rollback file count differs' }
$taskProgramHashes = foreach ($taskFile in $taskProgramFiles) {
  $taskRelative = $taskFile.FullName.Substring($taskInstalled.Length+1)
  $taskCopy = [IO.Path]::GetFullPath((Join-Path $taskBackup $taskRelative))
  if (!$taskCopy.StartsWith($taskBackup+'\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Rollback file escaped target' }
  $taskHash = (Get-FileHash -LiteralPath $taskFile.FullName).Hash
  if ((Get-FileHash -LiteralPath $taskCopy).Hash -ne $taskHash) { throw 'Rollback SHA256 differs' }
  [pscustomobject]@{RelativePath=$taskRelative;Sha256=$taskHash}
}
$taskProgramHashes | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $PSScriptRoot 'current-program-rollback.json') -Encoding UTF8`)
fs.writeFileSync(path.join(directory,'install.ps1'),'\uFEFF'+install)
fs.writeFileSync(path.join(root,'scripts/verify-vintage-detectives-shortcuts.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(root,'scripts/verify-rabbit-expressive-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
fs.writeFileSync(path.join(root,'scripts/check-vintage-detectives-music.mjs'),revise(fs.readFileSync(path.join(root,'scripts/check-rabbit-expressive-music.mjs'),'utf8')))
console.log('Prepared 0.10.31 installation and read-only backup helpers')
