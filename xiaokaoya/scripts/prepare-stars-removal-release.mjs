import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),prior=path.join(root,'.runtime/update-0.10.35'),dir=path.join(root,'.runtime/update-0.10.36')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const revise=s=>s.replaceAll('0.10.35','__NEXT__').replaceAll('0.10.34','0.10.35').replaceAll('__NEXT__','0.10.36').replaceAll('10\\.35','10\\.36').replaceAll('jinxiu-ming','star-pajamas-removal').replaceAll('锦绣明风','星星睡衣商城移除')
fs.mkdirSync(dir,{recursive:true})
for(const name of ['read-indexeddb-copy.cjs','backup-api.ts','export-readonly-copy.mjs','build-installer.ps1'])fs.writeFileSync(path.join(dir,name),revise(read(path.join(prior,name))))
let install=revise(read(path.join(prior,'install.ps1'))),start=install.indexOf('$taskArt = '),end=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)',start)
if(start<0||end<start)throw Error('Install verification block not found')
const gates="$taskStore = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/star-pajamas-removal/storefront-verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json\n$taskLegacy = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/star-pajamas-removal/legacy-verification.json') -Raw -Encoding UTF8 | ConvertFrom-Json\nif (!$taskStore.passed -or !$taskStore.hiddenFromAll -or !$taskStore.hiddenFromTryon -or !$taskStore.hiddenFromWishlist -or !$taskStore.currentPajamasPurchased -or !$taskStore.mingItemsPresent -or $taskStore.formalDataUsed) { throw 'Storefront removal verification failed' }\nif (!$taskLegacy.passed -or !$taskLegacy.oldOutfitStillWearable -or !$taskLegacy.backupValidated -or !$taskLegacy.reopened -or !$taskLegacy.ownershipUnchanged -or !$taskLegacy.ledgerUnchanged -or $taskLegacy.formalDataUsed) { throw 'Legacy ownership verification failed' }\n"
fs.writeFileSync(path.join(dir,'install.ps1'),install.slice(0,start)+gates+install.slice(end))
fs.writeFileSync(path.join(dir,'archive-installers.ps1'),read(path.join(prior,'archive-installers.ps1')).replaceAll('0.10.34','0.10.35'))
fs.copyFileSync(path.join(root,'.runtime/star-pajamas-removal/unit.json'),path.join(dir,'unit.json'))
for(const[source,target]of [['verify-jinxiu-ming-shortcuts.ps1','verify-stars-removal-shortcuts.ps1'],['check-jinxiu-ming-music.mjs','check-stars-removal-music.mjs']])fs.writeFileSync(path.join(root,'scripts',target),revise(read(path.join(root,'scripts',source))))
const standard=path.join(root,'tests/e2e/rewards.spec.ts'),text=read(standard),split=text.indexOf("test('phase 3:"),title=JSON.parse(read(path.join(root,'src/rewards/cozy-pajamas.manifest.json'))).characters.find(c=>c.id==='duck').title
if(split>0)fs.writeFileSync(standard,text.slice(0,split).replaceAll('pajamas-duck-v1','cozy-pajamas-duck-v1').replaceAll('阿鸭 · 星星睡衣','阿鸭 · 晚安软梦 · '+title)+text.slice(split))
const rabbit=path.join(root,'tests/e2e/midautumn-rabbit-flow.spec.ts')
fs.writeFileSync(rabbit,read(rabbit).replaceAll("'pajamas-duck-v1'","'cozy-pajamas-duck-v1'"))
console.log('Prepared 0.10.36 backup, guarded installer, archive and shortcut/music checks')

