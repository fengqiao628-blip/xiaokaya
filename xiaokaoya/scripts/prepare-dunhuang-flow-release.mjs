import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),previous=path.join(root,'.runtime/update-0.10.32'),directory=path.join(root,'.runtime/update-0.10.33')
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8')).version,'0.10.33')
fs.mkdirSync(directory,{recursive:true})
const revise=s=>s.replaceAll('0.10.32','__NEXT__').replaceAll('0.10.31','0.10.32').replaceAll('__NEXT__','0.10.33').replaceAll('10\\.32','10\\.33').replaceAll('changan-garden','dunhuang-flow').replaceAll('长安游园会','敦煌流彩').replaceAll('长安春游园','流彩月泉台')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts','export-readonly-copy.mjs'])fs.writeFileSync(path.join(directory,file),revise(fs.readFileSync(path.join(previous,file),'utf8')))
let install=revise(fs.readFileSync(path.join(previous,'install.ps1'),'utf8').replace(/^\uFEFF/,''));install=install.replace('totalCost -ne 780','totalCost -ne 1130').replaceAll('Chang-an','Dunhuang')
fs.writeFileSync(path.join(directory,'install.ps1'),'\uFEFF'+install)
let archive=fs.readFileSync(path.join(previous,'archive-installers.ps1'),'utf8').replace(/^\uFEFF/,'').replace(/\$taskNames=@\([^\n]*\)/,"$taskNames=@('Xiaokaoya-Setup-0.10.32-x64.exe','Xiaokaoya-Setup-0.10.32-x64.exe.blockmap')")
fs.writeFileSync(path.join(directory,'archive-installers.ps1'),'\uFEFF'+archive)
fs.writeFileSync(path.join(root,'scripts/verify-dunhuang-flow-shortcuts.ps1'),'\uFEFF'+revise(fs.readFileSync(path.join(root,'scripts/verify-changan-garden-shortcuts.ps1'),'utf8').replace(/^\uFEFF/,'')))
fs.writeFileSync(path.join(root,'scripts/check-dunhuang-flow-music.mjs'),revise(fs.readFileSync(path.join(root,'scripts/check-changan-garden-music.mjs'),'utf8')))
let recorder=revise(fs.readFileSync(path.join(root,'scripts/record-changan-garden-release.mjs'),'utf8')).replaceAll('commerce.totalCost,780','commerce.totalCost,1130').replaceAll('outfitPriceEach:100','outfitPriceEach:150')
fs.writeFileSync(path.join(root,'scripts/record-dunhuang-flow-release.mjs'),recorder)
let finalizer=revise(fs.readFileSync(path.join(root,'scripts/finalize-changan-garden-release.mjs'),'utf8')).replaceAll('308','310').replaceAll('839','854').replaceAll('277','280').replaceAll('100币','150币').replaceAll('outfitPriceEach:100','outfitPriceEach:150').replaceAll('2026-12-10','2026-12-11').replaceAll('两只轻摆纸鸢','两条轻摆丝带').replaceAll('六片缓慢飘落花瓣','六枚金色微光').replaceAll('轻摆纸鸢和少量落花','轻摆丝带和金色微光').replaceAll('轻摆纸鸢与少量落花','轻摆丝带与金色微光').replaceAll('两只轻摆纸鸢','两条轻摆丝带').replaceAll('青瓦朱柱亭台、曲桥、池水和石铺空地','壁画拱廊、沙丘、月泉和宽阔石台').replaceAll('两只轻摆纸鸢和少量飘落花瓣','两条轻摆丝带和少量金色微光')
fs.writeFileSync(path.join(root,'scripts/finalize-dunhuang-flow-release.mjs'),finalizer)
console.log('Prepared 0.10.33 release, read-only backup, installer and verification helpers')
