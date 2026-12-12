import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..')
const dir = path.join(root, '.runtime/update-0.10.17')
fs.mkdirSync(dir, { recursive: true })
const previous = path.join(root, '.runtime/update-0.10.16')
for (const file of ['read-indexeddb-copy.cjs', 'backup-api.ts'])
  fs.copyFileSync(path.join(previous, file), path.join(dir, file))
const brand = (text) =>
  text
    .replaceAll('0.10.16', 'NEXT_VERSION')
    .replaceAll('0.10.15', '0.10.16')
    .replaceAll('NEXT_VERSION', '0.10.17')
    .replaceAll('缤纷小厨房', '花间小园丁')
    .replaceAll('chef', 'garden')
    .replaceAll('Chef', 'Garden')
    .replaceAll('10\\.16', '10\\.17')
fs.writeFileSync(
  path.join(dir, 'export-readonly-copy.mjs'),
  brand(fs.readFileSync(path.join(previous, 'export-readonly-copy.mjs'), 'utf8')),
)
fs.writeFileSync(
  path.join(dir, 'install.ps1'),
  brand(fs.readFileSync(path.join(previous, 'install.ps1'), 'utf8'))
    .replaceAll('price -ne 150', 'price -ne 100')
    .replaceAll('approvedPreviewVersion -ne 2', 'approvedPreviewVersion -ne 6'),
)
fs.writeFileSync(
  path.join(dir, 'record-release.mjs'),
  brand(fs.readFileSync(path.join(previous, 'record-release.mjs'), 'utf8'))
    .replaceAll('667', '681')
    .replaceAll('sourceVersion,2', 'sourceVersion,6')
    .replaceAll('approvedPreviewVersion,2', 'approvedPreviewVersion,6')
    .replaceAll('approvedPreviewVersion:2', 'approvedPreviewVersion:6')
    .replaceAll('r.price,150', 'r.price,100')
    .replaceAll('price:150', 'price:100'),
)
fs.writeFileSync(
  path.join(root, 'scripts/verify-garden-shortcuts.ps1'),
  brand(fs.readFileSync(path.join(root, 'scripts/verify-chef-shortcuts.ps1'), 'utf8')),
)
console.log(JSON.stringify({ updateScriptsPrepared: true, from: '0.10.16', to: '0.10.17' }))
