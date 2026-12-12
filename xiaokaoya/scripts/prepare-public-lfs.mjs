import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
const root=path.resolve(import.meta.dirname,'../..'),proof=path.join(root,'xiaokaoya/.runtime/delivery-0.10.38')
const inventory=JSON.parse(fs.readFileSync(path.join(proof,'source-inventory.json'),'utf8'))
const largeHtml=inventory.files.filter(f=>/\.html$/i.test(f.name)&&f.bytes>5*1024**2)
const attrs=['# Source artwork and large self-contained previews use Git LFS.','*.png filter=lfs diff=lfs merge=lfs -text','*.jpg filter=lfs diff=lfs merge=lfs -text','*.jpeg filter=lfs diff=lfs merge=lfs -text','*.webp filter=lfs diff=lfs merge=lfs -text','*.pdf filter=lfs diff=lfs merge=lfs -text',...largeHtml.map(f=>`"${f.name}" filter=lfs diff=lfs merge=lfs -text`)]
fs.writeFileSync(path.join(root,'.gitattributes'),attrs.join('\n')+'\n')
const files=inventory.files.filter(f=>/\.(png|jpg|jpeg|webp|pdf)$/i.test(f.name)||largeHtml.includes(f)),unique=new Map()
for(const f of files){const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f.name))).digest('hex');unique.set(hash,f.bytes)}
console.log(JSON.stringify({lfsFiles:files.length,uniqueLfsObjects:unique.size,uniqueLfsMiB:Math.round([...unique.values()].reduce((a,b)=>a+b,0)/1024**2),largeHtml:largeHtml.length},null,2))
