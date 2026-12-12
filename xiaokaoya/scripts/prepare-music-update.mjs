import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..'),
  dir = path.join(root, '.runtime/update-0.10.15')
fs.mkdirSync(dir, { recursive: true })
for (const file of ['read-indexeddb-copy.cjs', 'backup-api.ts'])
  fs.copyFileSync(path.join(root, '.runtime/update-0.10.14', file), path.join(dir, file))
let exporter = fs.readFileSync(
  path.join(root, '.runtime/update-0.10.14/export-readonly-copy.mjs'),
  'utf8',
)
exporter = exporter
  .replaceAll('0.10.14', 'NEXT_VERSION')
  .replaceAll('0.10.13', '0.10.14')
  .replaceAll('NEXT_VERSION', '0.10.15')
  .replaceAll('tax-graduation', 'music')
  .replaceAll('星光毕业季通关礼更新', '森林小小乐团上架')
fs.writeFileSync(path.join(dir, 'export-readonly-copy.mjs'), exporter)
let install = fs.readFileSync(path.join(root, '.runtime/update-0.10.14/install.ps1'), 'utf8')
install = install
  .replaceAll('0.10.14', 'NEXT_VERSION')
  .replaceAll('0.10.13', '0.10.14')
  .replaceAll('NEXT_VERSION', '0.10.15')
  .replaceAll('10\\.14', '10\\.15')
const start = install.indexOf('$taskFlow = '),
  end = install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)')
if (start < 0 || end < start) throw Error('Installer flow guard missing')
const guard = `foreach ($taskPet in @('duck','cat','bear','rabbit','dog','pig','panda')) {
  $taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot ".runtime\\music-published-0.10.15\\$taskPet\\verification.json") -Raw | ConvertFrom-Json
  foreach ($taskFlag in @('productionReady','deduplicated','backupRestored','timerPreserved','desktopAndMobile','staticFirstFrame','equipUnequip','reopened','completeEnding')) {
    if (!$taskFlow.$taskFlag) { throw "Flow verification failed: $taskPet / $taskFlag" }
  }
  if ($taskFlow.price -ne 150 -or $taskFlow.approvedPreviewVersion -ne 3 -or $taskFlow.errors.Count -gt 0) { throw 'Music outfit verification failed' }
  if ($taskPet -eq 'cat' -and !$taskFlow.catQuietRestVerified) { throw 'Cat V3 quiet rest was not verified' }
}
`
install = install.slice(0, start) + guard + install.slice(end)
fs.writeFileSync(path.join(dir, 'install.ps1'), install)
console.log(JSON.stringify({ updateScriptsPrepared: true, from: '0.10.14', to: '0.10.15' }))
