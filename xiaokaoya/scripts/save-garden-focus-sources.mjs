import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v4')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const edits=fs.readdirSync(out).filter(f=>/^generation-focus-batch-\d+\.json$/.test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).flatMap(f=>read(path.join(out,f)).records)
const latest=new Map(edits.map(r=>[r.id+'/'+r.kind,r]))
if(latest.size!==6)throw Error('Expected6 updated atlases')
const old=read(path.join(design,'生成动作文件记录-V3.json')).records
const records=old.filter(r=>!['duck','rabbit','dog'].includes(r.id)||r.kind==='base').map(r=>({...r,preserved:true,usage:['duck','rabbit','dog'].includes(r.id)?['rest','celebrate']:r.kind==='base'?['idle','rest','celebrate']:['study']}))
records.push(...[...latest.values()].map(r=>({...r,preserved:false,usage:r.kind==='base'?['idle']:['study']})))
const errors=[]
for(const r of records){
 const target=path.join(design,r.target)
 if(fs.existsSync(target)){if(hash(target)!==hash(r.path))throw Error('Existing asset differs: '+r.target)}else fs.copyFileSync(r.path,target)
 const im=readRgbaPng(target)
 try{const cells=findAtlasCells(im,4,r.kind==='study'?5:6);r.sha256=hash(target);r.width=im.width;r.height=im.height;r.cornerAlpha=im.rgba[3];if(r.cornerAlpha>1)throw Error('Opaque background corner');console.log(r.id+'/'+r.kind+': '+cells.length+' poses'+(r.preserved?' preserved':''))}catch(e){errors.push({id:r.id,kind:r.kind,error:e.message})}
}
if(errors.length)throw Error(JSON.stringify(errors))
fs.writeFileSync(path.join(design,'生成动作文件记录-V4.json'),JSON.stringify({mode:'内置 imagegen',complete:true,gazeRevision:4,records,updatedAtlases:6,preservedAtlases:11,discardedEdits:edits.filter(r=>latest.get(r.id+'/'+r.kind)!==r)},null,2)+'\n')
