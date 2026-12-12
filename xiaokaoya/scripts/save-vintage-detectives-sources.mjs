import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/复古侦探社-七位伙伴'),runtime=path.join(root,'.runtime/vintage-detectives-v1')
const specs=JSON.parse(fs.readFileSync(path.join(design,'imagegen-动作完整提示词.json'),'utf8'))
const selected=JSON.parse(fs.readFileSync(path.join(runtime,'selected-paths.json'),'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(selected.length,14)
const records=selected.map(r=>{
 const spec=specs.prompts.find(s=>s.id===r.id&&s.kind===r.kind)
 assert.ok(spec)
 let prompt=spec.prompt
 if(r.id==='pig'&&r.kind==='study')prompt=prompt.replaceAll('ONE cream hardback reading book with a dark teal spine and a little brass key motif','ONE deep-teal hardback reading book with a little brass key motif and cream pages')
 if(r.id==='cat'&&r.kind==='study')prompt+='\nThe cream clue notebook cover has the SAME gold PAWPRINT motif as the original approved board and resting poses. Keep this SAME notebook, not the star-marked closed-book variant from a celebration pose.'
 const target=path.join(design,r.target),image=readRgbaPng(target)
 assert.equal(hash(r.path),hash(target),'Generated original differs: '+r.target)
 assert.equal(image.rgba[3],0,'Transparent corner required')
 const cells=findAtlasCells(image,4,r.kind==='study'?5:6)
 return {...r,prompt,width:image.width,height:image.height,sha256:image.sha256,sourcePoses:cells.length,sourcePixelsModified:false}
})
assert.equal(records.reduce((sum,r)=>sum+r.sourcePoses,0),308)
fs.writeFileSync(path.join(design,'生成动作文件记录-V1.json'),JSON.stringify({mode:'built-in imagegen',complete:true,records,earlierBearBaseRetained:'assets/bear-base-v1.png'},null,2)+'\n')
fs.writeFileSync(path.join(design,'imagegen-实际执行提示词.json'),JSON.stringify({mode:'built-in imagegen',reference:specs.reference,selected:records.map(({id,kind,prompt,correction,target})=>({id,kind,prompt,correction,target}))},null,2)+'\n')
fs.writeFileSync(path.join(runtime,'atlas-inspection.json'),JSON.stringify({passed:true,sourceAtlases:14,drawnPoses:308,transparentCorners:true,sourcePixelsModified:false,sourceHashesMatch:true},null,2)+'\n')
console.log('Verified 14 original RGBA atlases / 308 drawn poses; complete prompts and provenance saved')
