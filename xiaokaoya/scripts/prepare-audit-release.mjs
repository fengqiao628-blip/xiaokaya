import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),prior=path.join(root,'.runtime/update-0.10.36'),dir=path.join(root,'.runtime/update-0.10.37')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const revise=s=>s.replaceAll('0.10.36','__NEXT__').replaceAll('0.10.35','0.10.36').replaceAll('__NEXT__','0.10.37').replaceAll('10\\.36','10\\.37').replaceAll('star-pajamas-removal','whole-app-audit').replaceAll('星星睡衣商城移除','整体检查与动态响应修复')
fs.mkdirSync(dir,{recursive:true})
for(const name of ['read-indexeddb-copy.cjs','backup-api.ts','export-readonly-copy.mjs','build-installer.ps1'])fs.writeFileSync(path.join(dir,name),revise(read(path.join(prior,name))))
let install=revise(read(path.join(prior,'install.ps1'))),start=install.indexOf('$taskStore = '),end=install.indexOf('if ((Get-FileHash -LiteralPath $taskInstaller)',start)
if(start<0||end<start)throw Error('Missing verification gates')
const gates="$taskGates = Get-Content -LiteralPath (Join-Path $taskRoot '.runtime/audit-2026-12-12/release-gates.json') -Raw -Encoding UTF8 | ConvertFrom-Json\nif (!$taskGates.passed -or !$taskGates.liveReducedMotionVerified -or !$taskGates.formalDesktopBackupVerified -or $taskGates.formalDataSeeded) { throw 'Audit verification failed' }\n"
fs.writeFileSync(path.join(dir,'install.ps1'),install.slice(0,start)+gates+install.slice(end))
fs.writeFileSync(path.join(dir,'archive-installers.ps1'),read(path.join(prior,'archive-installers.ps1')).replaceAll('0.10.35','0.10.36'))
for(const [source,target]of [['verify-stars-removal-shortcuts.ps1','verify-audit-shortcuts.ps1'],['check-stars-removal-music.mjs','check-audit-music.mjs']])fs.writeFileSync(path.join(root,'scripts',target),revise(read(path.join(root,'scripts',source))))
console.log('Prepared guarded 0.10.37 release helpers')
