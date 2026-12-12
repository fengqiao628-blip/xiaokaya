import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const root=path.resolve(import.meta.dirname,'../..'),out=path.join(root,'xiaokaoya/.runtime/delivery-0.10.38')
fs.mkdirSync(out,{recursive:true})
const files=[...new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,maxBuffer:32*1024*1024}).toString().split('\0').filter(Boolean))]
const rows=files.flatMap(name=>{const p=path.join(root,name);try{const s=fs.lstatSync(p);return s.isFile()?[{name,bytes:s.size}]:[]}catch{return[]}})
const groups={};for(const f of rows){const key=f.name.startsWith('xiaokaoya/docs/design/')?'design':f.name.startsWith('xiaokaoya/public/')?'public':f.name.split('/').slice(0,2).join('/');groups[key]=(groups[key]??0)+f.bytes}
const privacyPaths=rows.filter(f=>/(?:^|\/)(?:私人备份|node_modules|\.runtime|release|out|交付包|交付)(?:\/|$)|(?:^|\/)\.env(?:\.|$)|\.(?:pem|key|mp3)$/i.test(f.name))
fs.writeFileSync(path.join(out,'source-inventory.json'),JSON.stringify({root,count:rows.length,bytes:rows.reduce((s,f)=>s+f.bytes,0),groups,privacyPaths,largest:rows.toSorted((a,b)=>b.bytes-a.bytes).slice(0,30),files:rows},null,2))
console.log(JSON.stringify({count:rows.length,totalGB:rows.reduce((s,f)=>s+f.bytes,0)/1024**3,groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,Math.round(v/1024**2)+' MiB'])),privacyPaths,largest:rows.toSorted((a,b)=>b.bytes-a.bytes).slice(0,12)},null,2))
