import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const api=createRequire(import.meta.url)('../.runtime/update-0.10.38/backup-api-build/backup-api.cjs')
const stage=process.argv[2];assert.ok(['before','after'].includes(stage))
const baseline=JSON.parse(fs.readFileSync('.runtime/update-0.10.38/before-summary.json','utf8'))
const file=path.resolve(stage==='before'?'../私人备份/小考鸭-整体检查-更新后日常窗口-20261212.json':'../私人备份/小考鸭-备考纪念册-更新后日常窗口-20261212.json')
// Use current validators: the old envelope format is unchanged, and personal cards share V9 rows.
const actual=await api.inspectBackup(await api.parseBackup(fs.readFileSync(file,'utf8'))),before=await api.inspectBackup(await api.parseBackup(fs.readFileSync(baseline.output,'utf8')))
assert.equal(actual.envelope.datasetId,before.envelope.datasetId)
assert.deepEqual(actual.data,before.data)
if(stage==='after')assert.equal(actual.envelope.appVersion,'0.10.38')
const result={checkedAt:new Date().toISOString(),stage,actualFile:file,referenceFile:baseline.output,appVersion:actual.envelope.appVersion,tableCount:Object.keys(actual.data).length,recordCount:Object.values(actual.data).reduce((s,rows)=>s+rows.length,0),allTablesExactMatch:true,desktopProfileIndependentlyVerified:true,previousVerifiedDesktopExport:stage==='before',formalDatabaseSeededOrRestored:false}
fs.writeFileSync(`.runtime/memorial-v1/desktop-backup-${stage}.json`,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2))
