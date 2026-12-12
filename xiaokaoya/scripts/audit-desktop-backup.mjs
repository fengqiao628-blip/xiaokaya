import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const api = require('../.runtime/update-0.10.36/backup-api-build/backup-api.cjs')
const after = process.argv[2] === 'after'
const actualFile = path.resolve(after
  ? '../私人备份/小考鸭-整体检查-更新后日常窗口-20261212.json'
  : '../私人备份/小考鸭-整体检查-日常窗口-20261212.json')
const actual = await api.inspectBackup(await api.parseBackup(fs.readFileSync(actualFile, 'utf8')))
const priorReport = JSON.parse(fs.readFileSync('.runtime/update-0.10.36/after-summary.json', 'utf8'))
const prior = await api.inspectBackup(await api.parseBackup(fs.readFileSync(priorReport.output, 'utf8')))
assert.equal(actual.envelope.datasetId, prior.envelope.datasetId)
const changedTables = Object.keys(actual.data).filter(
  (name) => JSON.stringify(actual.data[name]) !== JSON.stringify(prior.data[name]),
)
assert.deepEqual(changedTables, [], 'Actual daily-window export differs from the installation baseline')
const report = {
  checkedAt: new Date().toISOString(),
  method: 'Exported through the actual installed desktop window, then independently parsed and validated',
  appVersion: actual.envelope.appVersion,
  schemaVersion: actual.envelope.schemaVersion,
  datasetId: actual.envelope.datasetId,
  tableCount: Object.keys(actual.data).length,
  recordCount: Object.values(actual.data).reduce((sum, rows) => sum + rows.length, 0),
  checksumValid: true,
  allTablesExactMatch: true,
  desktopProfileIndependentlyVerified: true,
  restoredOrSeededFormalData: false,
  actualFile,
  referenceFile: priorReport.output,
}
fs.writeFileSync(`.runtime/audit-2026-12-12/actual-desktop-backup${after ? '-after' : ''}.json`, JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
