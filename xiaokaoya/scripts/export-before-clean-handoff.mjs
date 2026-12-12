import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import electronPath from 'electron'
const root=path.resolve(import.meta.dirname,'..'),proof=path.join(root,'.runtime/delivery-0.10.38'),stamp=new Date().toISOString().replace(/[:.]/g,'-')
const source=path.join(process.env.APPDATA,'Xiaokaoya/profile/IndexedDB/app_xiaokaoya_0.indexeddb.leveldb'),clone=path.join(proof,'readonly-before-'+Date.now()),target=path.join(clone,'profile/IndexedDB',path.basename(source))
fs.mkdirSync(path.dirname(target),{recursive:true})
const digest=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),manifest=()=>Object.fromEntries(fs.readdirSync(source).filter(n=>n!=='LOCK').sort().map(n=>[n,digest(path.join(source,n))]))
assert.equal(fs.lstatSync(source).isSymbolicLink(),false);const before=manifest();fs.cpSync(source,target,{recursive:true,filter:p=>path.basename(p)!=='LOCK'});assert.deepEqual(manifest(),before)
const raw=path.join(clone,'records.json'),env=Object.fromEntries(Object.entries(process.env).filter(([k,v])=>v!==undefined&&!['ELECTRON_RUN_AS_NODE','ELECTRON_RENDERER_URL','XIAOKAOYA_E2E_PROFILE'].includes(k)))
await new Promise((resolve,reject)=>{const p=spawn(electronPath,[path.join(root,'.runtime/update-0.10.38/read-indexeddb-copy.cjs'),clone,raw],{env,windowsHide:true,stdio:['ignore','ignore','pipe']});let errors='';p.stderr.on('data',c=>errors+=c);p.on('error',reject);p.on('exit',c=>c===0?resolve():reject(Error(errors)))})
const copied=JSON.parse(fs.readFileSync(raw,'utf8')),api=createRequire(import.meta.url)('../.runtime/update-0.10.38/backup-api-build/backup-api.cjs')
const envelope=await api.sealBackup({data:copied.data,schemaVersion:copied.version/10,appVersion:'0.10.38',backupId:crypto.randomUUID(),datasetId:copied.data.datasetMeta[0].datasetId,exportedAt:new Date().toISOString(),purpose:'export'})
const output=path.resolve(root,`../私人备份/小考鸭-清空测试记录前-0.10.38-${stamp}.json`)
fs.writeFileSync(output,JSON.stringify(envelope,null,2),{flag:'wx'});await api.inspectBackup(await api.parseBackup(fs.readFileSync(output,'utf8')));assert.deepEqual(manifest(),before)
const report={output,outputSha256:digest(output),readbackValidated:true,sourceUnchanged:true,source,datasetId:envelope.datasetId,counts:envelope.counts,tableCount:Object.keys(copied.data).length,recordCount:Object.values(copied.data).reduce((s,r)=>s+r.length,0)}
fs.writeFileSync(path.join(proof,'before-reset.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({output,tableCount:report.tableCount,recordCount:report.recordCount,readbackValidated:true},null,2))
