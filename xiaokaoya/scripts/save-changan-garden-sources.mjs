import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/长安游园会-七位伙伴'),runtime=path.join(root,'.runtime/changan-garden-v1')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),selected=read(path.join(runtime,'selected-paths.json')),specs=read(path.join(design,'imagegen-动作完整提示词.json'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(selected.length,14)
const records=selected.map(r=>{
 const spec=specs.prompts.find(s=>s.id===r.id&&s.kind===r.kind),file=path.join(design,r.target),image=readRgbaPng(file)
 assert.ok(spec);assert.equal(hash(r.path),hash(file),'Source bytes changed: '+r.target);assert.equal(image.rgba[3],0,'Corner must be transparent: '+r.target)
 const cells=findAtlasCells(image,r.columns,r.rows);assert.equal(cells.length,r.kind==='base'?24:20)
 console.log(`${r.id}/${r.kind}: ${image.width}x${image.height}, ${cells.length} transparent cells`)
 return{...r,prompt:r.promptOverride??spec.prompt,width:image.width,height:image.height,sha256:image.sha256,sourcePoses:cells.length,sourcePixelsModified:false}
})
assert.equal(records.reduce((n,r)=>n+r.sourcePoses,0),308)
fs.writeFileSync(path.join(design,'生成动作文件记录-V1.json'),JSON.stringify({mode:'built-in imagegen',complete:true,records,unusedEarlierVariants:['assets/cat-base-v1.png','assets/panda-base-v1.png']},null,2)+'\n')
fs.writeFileSync(path.join(runtime,'atlas-inspection.json'),JSON.stringify({passed:true,sourceAtlases:14,drawnPoses:308,transparentCorners:true,sourceHashesMatch:true,sourcePixelsModified:false},null,2)+'\n')
