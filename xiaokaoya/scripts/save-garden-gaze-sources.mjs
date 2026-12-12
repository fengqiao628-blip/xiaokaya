import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v2')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const edits=fs.readdirSync(out).filter(f=>/^generation-gaze-batch-\d+\.json$/.test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).flatMap(f=>read(path.join(out,f)).records)
const latest=new Map(edits.map(r=>[r.id+'/'+r.kind,r]))
if(latest.size!==14)throw Error('Expected14 gaze atlases')
const active=[...latest.values()].map(r=>({...r,usage:r.kind==='base'?['idle']:['study','study-intro']}))
const old=read(path.join(design,'生成动作文件记录-V1.json')).records
for(const r of old.filter(r=>r.kind==='base'))active.push({...r,kind:'preserved-base',usage:['rest','celebrate']})
const errors=[]
for(const r of active){
 const target=path.join(design,r.target)
 if(fs.existsSync(target)){if(hash(target)!==hash(r.path))throw Error('Existing asset differs: '+r.target)}else fs.copyFileSync(r.path,target)
 const im=readRgbaPng(target)
 try{const cells=findAtlasCells(im,4,r.kind==='study'?5:6);r.sha256=hash(target);r.width=im.width;r.height=im.height;r.cornerAlpha=im.rgba[3];console.log(r.id+'/'+r.kind+': '+cells.length+' poses, corner alpha '+r.cornerAlpha)}catch(e){errors.push({id:r.id,kind:r.kind,error:e.message})}
}
if(errors.length)throw Error(JSON.stringify(errors))
fs.writeFileSync(path.join(design,'生成动作文件记录-V2.json'),JSON.stringify({mode:'内置 imagegen',complete:true,gazeRevision:2,records:active,gazeEdits:14,preservedOriginalBaseAtlases:7,discardedGazeEdits:edits.filter(r=>latest.get(r.id+'/'+r.kind)!==r)},null,2)+'\n')
