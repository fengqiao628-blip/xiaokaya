import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),prior=path.join(root,'.runtime/update-0.10.37'),dir=path.join(root,'.runtime/update-0.10.38')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const revise=s=>s.replaceAll('0.10.37','__NEXT__').replaceAll('0.10.36','0.10.37').replaceAll('__NEXT__','0.10.38').replaceAll('10\\.37','10\\.38').replaceAll('whole-app-audit','memorial-v1').replaceAll('整体检查与动态响应修复','备考纪念册第一版')
fs.mkdirSync(dir,{recursive:true})
for(const name of ['read-indexeddb-copy.cjs','backup-api.ts','export-readonly-copy.mjs','build-installer.ps1'])fs.writeFileSync(path.join(dir,name),revise(read(path.join(prior,name))))
let install=revise(read(path.join(prior,'install.ps1')))
install=install.replaceAll('.runtime/audit-2026-12-12/release-gates.json','.runtime/memorial-v1/release-gates.json').replaceAll('liveReducedMotionVerified','personalMemoryVerified')
fs.writeFileSync(path.join(dir,'install.ps1'),install)
fs.writeFileSync(path.join(dir,'archive-installers.ps1'),read(path.join(prior,'archive-installers.ps1')).replaceAll('0.10.36','0.10.37'))
for(const [source,target]of [['verify-audit-shortcuts.ps1','verify-memory-shortcuts.ps1'],['check-audit-music.mjs','check-memory-music.mjs']])fs.writeFileSync(path.join(root,'scripts',target),revise(read(path.join(root,'scripts',source))))
console.log('Prepared 0.10.38 guarded backup and installation helpers')
