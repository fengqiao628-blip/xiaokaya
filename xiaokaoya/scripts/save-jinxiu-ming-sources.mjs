import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/锦绣明风-七位伙伴'),runtime=path.join(root,'.runtime/jinxiu-ming-v1')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),selected=read(path.join(runtime,'selected-paths.json')),specs=read(path.join(design,'imagegen-动作完整提示词.json'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(selected.length,14)
const records=selected.map(r=>{
 const spec=specs.prompts.find(s=>s.id===r.id&&s.kind===r.kind),file=path.join(design,r.target),image=readRgbaPng(file)
 assert.ok(spec);assert.equal(hash(r.path),hash(file),'Source bytes changed: '+r.target)
 const rawCornerAlpha=[3,(image.width-1)*4+3,((image.height-1)*image.width)*4+3,(image.height*image.width-1)*4+3].map(i=>image.rgba[i]);assert.ok(rawCornerAlpha.every(a=>a<=8),'Corner opacity exceeds established display alpha floor: '+r.target)
 const cells=findAtlasCells(image,r.columns,r.rows);assert.equal(cells.length,r.kind==='base'?24:20)
 console.log(`${r.id}/${r.kind}: ${image.width}x${image.height}, ${cells.length} transparent cells`)
 return{...r,prompt:r.promptOverride??spec.prompt,width:image.width,height:image.height,sha256:image.sha256,sourcePoses:cells.length,rawCornerAlpha,sourcePixelsModified:false}
})
assert.equal(records.reduce((n,r)=>n+r.sourcePoses,0),308)
const selectedPaths=new Set(records.map(r=>r.target))
const unusedEarlierVariants=fs.readdirSync(path.join(design,'assets')).filter(f=>f.endsWith('.png')&&!selectedPaths.has('assets/'+f)).map(f=>({path:'assets/'+f,sha256:hash(path.join(design,'assets',f)),selected:false,reason:'Earlier unselected variant; corrections recorded in selected promptOverrides',sourcePixelsModified:false}))
fs.writeFileSync(path.join(design,'生成动作文件记录-V1.json'),JSON.stringify({mode:'built-in imagegen',complete:true,records,unusedEarlierVariants},null,2)+'\n')
fs.writeFileSync(path.join(runtime,'atlas-inspection.json'),JSON.stringify({passed:true,sourceAtlases:14,drawnPoses:308,transparentAtEstablishedDisplayFloor:true,displayAlphaFloor:8/255,maxRawCornerAlpha:Math.max(...records.flatMap(r=>r.rawCornerAlpha)),sourceHashesMatch:true,sourcePixelsModified:false},null,2)+'\n')
