import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v3')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const edits=fs.readdirSync(out).filter(f=>/^generation-neutral-batch-\d+\.json$/.test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).flatMap(f=>read(path.join(out,f)).records)
const latest=new Map(edits.map(r=>[r.id+'/'+r.kind,r]))
if(latest.size!==14)throw Error('Expected14 neutral head atlases')
const records=[...latest.values()],errors=[]
for(const r of records){
 const target=path.join(design,r.target)
 if(fs.existsSync(target)){if(hash(target)!==hash(r.path))throw Error('Existing asset differs: '+r.target)}else fs.copyFileSync(r.path,target)
 const im=readRgbaPng(target)
 try{const cells=findAtlasCells(im,4,r.kind==='study'?5:6);r.sha256=hash(target);r.width=im.width;r.height=im.height;r.cornerAlpha=im.rgba[3];if(r.cornerAlpha>1)throw Error('Opaque background corner');console.log(r.id+'/'+r.kind+': '+cells.length+' poses')}catch(e){errors.push({id:r.id,kind:r.kind,error:e.message})}
}
if(errors.length)throw Error(JSON.stringify(errors))
fs.writeFileSync(path.join(design,'生成动作文件记录-V3.json'),JSON.stringify({mode:'内置 imagegen',complete:true,gazeRevision:3,records,discardedEdits:edits.filter(r=>latest.get(r.id+'/'+r.kind)!==r)},null,2)+'\n')
