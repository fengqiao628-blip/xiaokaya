import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..'),
  dir = path.join(root, '.runtime/update-0.10.16')
fs.mkdirSync(dir, { recursive: true })
for (const f of ['read-indexeddb-copy.cjs', 'backup-api.ts'])
  fs.copyFileSync(path.join(root, '.runtime/update-0.10.15', f), path.join(dir, f))
const brand = (s) =>
  s
    .replaceAll('0.10.15', 'NEXT_VERSION')
    .replaceAll('0.10.14', '0.10.15')
    .replaceAll('NEXT_VERSION', '0.10.16')
    .replaceAll('森林小小乐团', '缤纷小厨房')
    .replaceAll('music', 'chef')
    .replaceAll('Music', 'Chef')
    .replaceAll('10\\.15', '10\\.16')
let exporter = brand(
  fs.readFileSync(path.join(root, '.runtime/update-0.10.15/export-readonly-copy.mjs'), 'utf8'),
)
fs.writeFileSync(path.join(dir, 'export-readonly-copy.mjs'), exporter)
let install = brand(
  fs.readFileSync(path.join(root, '.runtime/update-0.10.15/install.ps1'), 'utf8'),
).replaceAll('approvedPreviewVersion -ne 3', 'approvedPreviewVersion -ne 2')
install = install.replace(
  "if ($taskPet -eq 'cat' -and !$taskFlow.catQuietRestVerified) { throw 'Cat V3 quiet rest was not verified' }",
  "if (!$taskFlow.quietRestVerified) { throw 'Chef quiet rest was not verified' }",
)
fs.writeFileSync(path.join(dir, 'install.ps1'), install)
let record = brand(
  fs.readFileSync(path.join(root, '.runtime/update-0.10.15/record-release.mjs'), 'utf8'),
)
  .replaceAll('653', '667')
  .replaceAll('sourceVersion,3', 'sourceVersion,2')
  .replaceAll('uniqueFiles,15', 'uniqueFiles,14')
  .replaceAll('approvedPreviewVersion,3', 'approvedPreviewVersion,2')
  .replaceAll('approvedPreviewVersion:3', 'approvedPreviewVersion:2')
  .replaceAll('catQuietRestVerified', 'quietRestVerified')
  .replaceAll(
    "if(pet==='cat')assert.equal(r.quietRestVerified,true)",
    'assert.equal(r.quietRestVerified,true)',
  )
  .replaceAll('relatedUnitChecks:48', 'relatedUnitChecks:33')
fs.writeFileSync(path.join(dir, 'record-release.mjs'), record)
console.log(JSON.stringify({ updateScriptsPrepared: true, from: '0.10.15', to: '0.10.16' }))
