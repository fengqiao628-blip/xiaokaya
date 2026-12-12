import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),previous=path.join(root,'.runtime/update-0.10.33'),directory=path.join(root,'.runtime/update-0.10.34')
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version,'0.10.34')
fs.mkdirSync(directory,{recursive:true})
const revise=s=>s.replaceAll('0.10.33','__NEXT__').replaceAll('0.10.32','0.10.33').replaceAll('__NEXT__','0.10.34').replaceAll('10\\.33','10\\.34').replaceAll('dunhuang-flow','medieval-kingdom').replaceAll('敦煌流彩','中世纪小王国').replaceAll('流彩月泉台','晴光王国庭院')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts','export-readonly-copy.mjs'])fs.writeFileSync(path.join(directory,file),revise(fs.readFileSync(path.join(previous,file),'utf8')))
fs.writeFileSync(path.join(directory,'install.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(previous,'install.ps1'),'utf8').replace(/^\uFEFF/,'')).replaceAll('Dunhuang','Medieval'))
fs.writeFileSync(path.join(directory,'archive-installers.ps1'),'\uFEFF'+fs.readFileSync(path.join(previous,'archive-installers.ps1'),'utf8').replace(/^\uFEFF/,'').replaceAll('0.10.32','0.10.33'))
fs.writeFileSync(path.join(root,'scripts/verify-medieval-kingdom-shortcuts.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(root,'scripts/verify-dunhuang-flow-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
fs.writeFileSync(path.join(root,'scripts/check-medieval-kingdom-music.mjs'),revise(fs.readFileSync(path.join(root,'scripts/check-dunhuang-flow-music.mjs'),'utf8')))
fs.writeFileSync(path.join(root,'scripts/record-medieval-kingdom-release.mjs'),revise(fs.readFileSync(path.join(root,'scripts/record-dunhuang-flow-release.mjs'),'utf8')))
let finalizer=revise(fs.readFileSync(path.join(root,'scripts/finalize-dunhuang-flow-release.mjs'),'utf8')).replaceAll('310','312').replaceAll('854','869').replaceAll('设计配置与完整提示词-V1.json','设计配置与完整提示词-V3.json').replaceAll('approvedOutfitSourceVersion:1','approvedOutfitSourceVersion:3').replaceAll('保留确认V1的14张原始PNG','保留确认V3服装的14张原始PNG').replaceAll('两条轻摆丝带','三面轻摆纹章旗').replaceAll('轻摆丝带','轻摆纹章旗').replaceAll('壁画拱廊、沙丘、月泉和宽阔石台','奶油色城堡、晴蓝尖塔和宽敞石铺庭院')
finalizer=finalizer.replaceAll('本轮为动作设计预览，未定价、未上架，正式商城配置与学习存档未改动。','本轮为动作设计预览，正式程序与商城沿用现有版本。')
fs.writeFileSync(path.join(root,'scripts/finalize-medieval-kingdom-release.mjs'),finalizer)
console.log('Prepared 0.10.34 installer, verification and read-only backup helpers')
