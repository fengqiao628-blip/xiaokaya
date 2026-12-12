import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),previous=path.join(root,'.runtime/update-0.10.31'),directory=path.join(root,'.runtime/update-0.10.32')
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version,'0.10.32')
fs.mkdirSync(directory,{recursive:true})
const revise=s=>s.replaceAll('0.10.31','__NEXT__').replaceAll('0.10.30','0.10.31').replaceAll('__NEXT__','0.10.32').replaceAll('10\\.31','10\\.32').replaceAll('vintage-detectives-release','changan-garden-release').replaceAll('vintage-detectives','changan-garden').replaceAll('复古侦探社','长安游园会').replaceAll('暖灯侦探事务所','长安春游园')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts','export-readonly-copy.mjs'])fs.writeFileSync(path.join(directory,file),revise(fs.readFileSync(path.join(previous,file),'utf8')))
let install=revise(fs.readFileSync(path.join(previous,'install.ps1'),'utf8').replace(/^\uFEFF/,''));assert.ok(install.includes('sourceAtlases -ne 15'))
install=install.replace('sourceAtlases -ne 15','sourceAtlases -ne 14').replaceAll('Detective','Chang-an')
fs.writeFileSync(path.join(directory,'install.ps1'),'\uFEFF'+install)
fs.writeFileSync(path.join(root,'scripts/verify-changan-garden-shortcuts.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(root,'scripts/verify-vintage-detectives-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
fs.writeFileSync(path.join(root,'scripts/check-changan-garden-music.mjs'),revise(fs.readFileSync(path.join(root,'scripts/check-vintage-detectives-music.mjs'),'utf8')))
let recorder=revise(fs.readFileSync(path.join(root,'scripts/record-vintage-detectives-release.mjs'),'utf8'))
recorder=recorder.replaceAll('商城上架确认-V2.json','商城上架确认-V1.json').replace('sourceAtlases:15','sourceAtlases:14')
fs.writeFileSync(path.join(root,'scripts/record-changan-garden-release.mjs'),recorder)
console.log('Prepared 0.10.32 installation, verification and read-only backup helpers')
