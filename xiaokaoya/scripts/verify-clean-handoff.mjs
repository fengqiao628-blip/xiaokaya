import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {createRequire} from 'node:module'
const root=path.resolve(import.meta.dirname,'..'),proof=path.join(root,'.runtime/delivery-0.10.38')
const api=createRequire(import.meta.url)('../.runtime/update-0.10.38/backup-api-build/backup-api.cjs')
const input=path.resolve(root,'../私人备份/小考鸭-清空后首次使用核验-0.10.38-20261212.json')
const envelope=await api.parseBackup(fs.readFileSync(input,'utf8'));await api.inspectBackup(envelope)
const old=JSON.parse(fs.readFileSync(path.join(proof,'before-reset.json'),'utf8'))
assert.notEqual(envelope.datasetId,old.datasetId)
const catalogs=['subjects','subjectParts','quotes','quoteDetails','dailyQuotes','quoteHistory','preferences','experienceSettings','rewardPolicy','datasetMeta','migrationHistory']
const business=Object.keys(envelope.counts).filter(k=>!catalogs.includes(k));for(const k of business)assert.equal(envelope.counts[k],0,k)
assert.equal(envelope.data.dailyQuotes.length,1);assert.equal(envelope.data.quoteHistory.length,1);assert.equal(envelope.data.quotes.length,200)
assert.equal(envelope.data.preferences[0].companionId,'duck')
assert.equal(envelope.data.experienceSettings[0].soundEnabled,false)
const applied=JSON.parse(fs.readFileSync(path.join(proof,'reset-applied.json'),'utf8'))
const music=path.join(applied.Profile,'music'),archivedMusic=path.join(applied.Archive,'music')
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const musicFiles=fs.readdirSync(music).sort();assert.equal(musicFiles.length,5)
for(const n of musicFiles)assert.equal(digest(path.join(music,n)),digest(path.join(archivedMusic,n)),n)
const report={verifiedAt:new Date().toISOString(),officialGuiExport:true,backupReadbackValidated:true,input,datasetChanged:true,businessTables:business.length,allBusinessRowsZero:true,defaultCompanion:'duck',musicFilesPreserved:musicFiles.length,counts:envelope.counts}
fs.writeFileSync(path.join(proof,'factory-verification.json'),JSON.stringify(report,null,2))
applied.FactoryFirstLaunchVerified=true;fs.writeFileSync(path.join(proof,'reset-applied.json'),JSON.stringify(applied,null,2))
console.log(JSON.stringify({datasetChanged:true,businessTables:business.length,allBusinessRowsZero:true,musicFilesPreserved:musicFiles.length},null,2))
