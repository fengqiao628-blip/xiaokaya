import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'

const root=path.resolve(import.meta.dirname,'..')
const design=path.join(root,'docs/design/雨天散步日-七位伙伴')
const out=path.join(root,'.runtime/rainy-walk-v1')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const save=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n')
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const manifest=read(path.join(design,'manifest.json'))
const config=read(path.join(design,'动作配置与提示词.json'))
const playback=read(path.join(out,'playback-check.json'))
const performance=read(path.join(out,'performance-check.json'))
const handFix=Boolean(config.characters.find(c=>c.id==='rabbit')?.idleFile)
const fixOut=path.join(root,'.runtime/rainy-walk-v2')
const visual=read(path.join(handFix?fixOut:out,'visual-review.json'))
assert.equal(playback.passed,true)
assert.equal(performance.passed,true)
assert.equal(visual.passed,true)
assert.equal(visual.independent,false)
assert.equal(manifest.characters.length,7)
assert.equal(manifest.published,false)
assert.equal(manifest.price,null)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
const provenance=read(path.join(design,'生成动作文件记录-V1.json'))
assert.equal(provenance.complete,true)
assert.equal(provenance.records.length,14)
const atlas=[]
for(const r of provenance.records){
 const file=path.join(design,r.target),image=readRgbaPng(file)
 assert.equal(hash(file),r.sha256)
 assert.equal(hash(r.path),r.sha256)
 assert.equal(image.rgba[3],0,'PNG corner must remain transparent')
 const cells=findAtlasCells(image,4,r.kind==='study'?5:6)
 assert.equal(cells.length,r.kind==='study'?20:24)
 atlas.push({id:r.id,kind:r.kind,path:r.target,sha256:r.sha256,width:image.width,height:image.height,sourcePoses:cells.length,originalPixelsPreserved:true,transparentCorner:true})
}
if(handFix){
 const fix=read(path.join(design,'糯糯收手修正-V2.json')),check=read(path.join(fixOut,'rabbit-hand-check-v2.json'))
 assert.equal(check.passed,true);assert.equal(check.unchangedStates,27)
 const rabbit=manifest.characters.find(c=>c.id==='rabbit')
 assert.equal(rabbit.stateAtlases.idle.path,fix.target)
 assert.equal(check.sourceSha256,fix.sha256)
 const file=path.join(design,fix.target),image=readRgbaPng(file),cells=findAtlasCells(image,4,6)
 assert.equal(hash(file),fix.sha256);assert.equal(hash(fix.source),fix.sha256);assert.equal(image.rgba[3],0)
 atlas.push({id:'rabbit',kind:'idle',path:fix.target,sha256:fix.sha256,width:image.width,height:image.height,sourcePoses:cells.length,usedPoses:8,originalPixelsPreserved:true,transparentCorner:true})
}
for(const c of manifest.characters){
 const settings=config.characters.find(x=>x.id===c.id)
 assert.equal(settings.quietRest,true)
 assert.deepEqual(settings.frameSelection.rest,Array(8).fill(0))
 const rest=c.stateAtlases.rest
 assert.deepEqual(rest.frameDurationsMs,Array(8).fill(1000))
 assert.ok(rest.frames.every(f=>Array.isArray(f.clip)&&f.clip.length===4))
 assert.equal(new Set(rest.frames.map(f=>JSON.stringify(f.clip))).size,1)
 assert.equal(new Set(rest.frames.map(f=>f.scale)).size,1)
 assert.equal(new Set(rest.frames.map(f=>f.x)).size,1)
}
save(path.join(out,'atlas-inspection.json'),{passed:true,mode:'内置 imagegen',sourcePixelsModified:false,atlases:atlas,sourcePoses:atlas.reduce((n,a)=>n+a.sourcePoses,0),loopPositions:252,studyEntryPositions:56,quietRest:'七位伙伴各自复用一张核对过的双眼闭合姿势，只有不超过0.35像素的整体纵向位移。'})
const reports=path.join(design,'检查记录')
fs.mkdirSync(reports,{recursive:true})
for(const file of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])fs.copyFileSync(path.join(file==='visual-review.json'&&handFix?fixOut:out,file),path.join(reports,file))
if(handFix)fs.copyFileSync(path.join(fixOut,'rabbit-hand-check-v2.json'),path.join(reports,'rabbit-hand-check-v2.json'))
console.log(JSON.stringify({readyToPackage:true,characters:7,states:28,sourceAtlases:atlas.length,catalogUnchanged:true,originalPixelsPreserved:true}))
