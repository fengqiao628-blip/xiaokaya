import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root = path.resolve(import.meta.dirname, '..'),
  previous = path.join(root, '.runtime/update-0.10.17'),
  dir = path.join(root, '.runtime/update-0.10.18')
fs.mkdirSync(dir, { recursive: true })
for (const file of ['read-indexeddb-copy.cjs', 'backup-api.ts'])
  fs.copyFileSync(path.join(previous, file), path.join(dir, file))
const brand = (s) =>
  s
    .replaceAll('0.10.17', 'NEXT_VERSION')
    .replaceAll('0.10.16', '0.10.17')
    .replaceAll('NEXT_VERSION', '0.10.18')
    .replaceAll('花间小园丁', '星曜荣誉殿堂')
    .replaceAll('garden', 'cpa-honor')
    .replaceAll('10\\.17', '10\\.18')
fs.writeFileSync(
  path.join(dir, 'export-readonly-copy.mjs'),
  brand(fs.readFileSync(path.join(previous, 'export-readonly-copy.mjs'), 'utf8')),
)
let install = brand(fs.readFileSync(path.join(previous, 'install.ps1'), 'utf8'))
const start = install.indexOf('foreach ($taskPet in'),
  end = install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)', start)
assert.ok(start > 0 && end > start)
install =
  install.slice(0, start) +
  `foreach ($taskCase in @('cpa-honor-gift-0.10.18','tax-graduation-regression-0.10.18')) {
  $taskFlow = Get-Content -LiteralPath (Join-Path $taskRoot ".runtime\\$taskCase\\verification.json") -Raw | ConvertFrom-Json
  foreach ($taskFlag in @('lockedBeforeAllPassed','officialResultEntry','atomicClaim','deduplicated','noCoinsDebited','noAutoWear','sevenFourStatePlayback','desktopAndMobile','correctionRetainsOwnership','reopened','backupRestored')) {
    if (!$taskFlow.$taskFlag) { throw "Gift verification failed: $taskCase / $taskFlag" }
  }
  if ($taskFlow.formalDataUsed -or $taskFlow.price -ne 0 -or $taskFlow.bundleSize -ne 7 -or $taskFlow.errors.Count -gt 0) { throw 'Gift verification failed' }
}
` +
  install.slice(end)
fs.writeFileSync(path.join(dir, 'install.ps1'), install)
fs.writeFileSync(
  path.join(root, 'scripts/verify-cpa-honor-shortcuts.ps1'),
  brand(fs.readFileSync(path.join(root, 'scripts/verify-garden-shortcuts.ps1'), 'utf8')),
)
console.log(JSON.stringify({ prepared: true, from: '0.10.17', to: '0.10.18' }))
