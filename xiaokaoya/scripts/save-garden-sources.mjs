import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v1')
const rawRecords=fs.readdirSync(out).filter(f=>/^generation-batch-\d+\.json$/.test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).flatMap(f=>JSON.parse(fs.readFileSync(path.join(out,f),'utf8')).records)
const byKey=new Map(rawRecords.map(r=>[r.id+'/'+r.kind,r]))
const records=[...byKey.values()]
const discardedRecords=rawRecords.filter(r=>byKey.get(r.id+'/'+r.kind)!==r)
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
for(const r of records){
 const file=path.join(design,r.target)
 if(fs.existsSync(file)){if(hash(file)!==hash(r.path))throw Error('Existing generated asset differs: '+r.target)}else fs.copyFileSync(r.path,file)
 const image=readRgbaPng(file),cells=findAtlasCells(image,4,r.kind==='study'?5:6)
 r.sha256=hash(file);r.width=image.width;r.height=image.height
 console.log(r.target+' '+cells.length+' poses; original pixels preserved')
}
if(new Set(records.map(r=>r.id+'/'+r.kind)).size===14)fs.writeFileSync(path.join(design,'生成动作文件记录-V1.json'),JSON.stringify({mode:'内置 imagegen',complete:true,records,discardedRecords},null,2)+'\n')
