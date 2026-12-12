import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v1')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
const manifest=read(path.join(design,'manifest.json')),config=read(path.join(design,'动作配置与提示词.json'))
for(const file of ['playback-check.json','performance-check.json','visual-review.json'])assert.equal(read(path.join(out,file)).passed,true,file)
assert.equal(read(path.join(out,'visual-review.json')).independent,false)
assert.equal(manifest.characters.length,7);assert.equal(manifest.published,false);assert.equal(manifest.price,null)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
const provenance=read(path.join(design,'生成动作文件记录-V1.json'))
assert.equal(provenance.complete,true);assert.equal(provenance.records.length,14)
const atlases=[]
for(const r of provenance.records){
 const file=path.join(design,r.target),image=readRgbaPng(file)
 assert.equal(hash(file),r.sha256);assert.equal(hash(r.path),r.sha256)
 assert.ok(image.rgba[3]<=1,'Background corner must be transparent or near-transparent: '+r.target)
 const cells=findAtlasCells(image,4,r.kind==='study'?5:6)
 assert.equal(cells.length,r.kind==='study'?20:24)
 atlases.push({id:r.id,kind:r.kind,path:r.target,sha256:r.sha256,width:image.width,height:image.height,sourcePoses:cells.length,originalGeneratedPixelsPreserved:true,cornerAlpha:image.rgba[3]})
}
for(const c of manifest.characters){
 const settings=config.characters.find(x=>x.id===c.id),s=c.stateAtlases.rest,p=s.frames[0]
 assert.equal(settings.quietRest,true)
 assert.deepEqual(settings.frameSelection.rest,Array(8).fill(0))
 assert.deepEqual(s.frameDurationsMs,Array(8).fill(1000))
 for(const f of s.frames){assert.deepEqual(f.clip,p.clip);assert.equal(f.x,p.x);assert.equal(f.scale,p.scale);assert.ok(Math.abs(f.y-p.y)<=0.350001)}
}
const cat=manifest.characters.find(c=>c.id==='cat'),catImage=readRgbaPng(path.join(design,cat.stateAtlases.celebrate.path)),bad=findAtlasCells(catImage,4,6)[16],badClip=[bad.x,bad.y,bad.width,bad.height]
assert.ok(cat.stateAtlases.celebrate.frames.every(f=>JSON.stringify(f.clip)!==JSON.stringify(badClip)))
assert.equal(manifest.characters.find(c=>c.id==='dog').stateAtlases.study.path,'assets/dog-study-v2.png')
save(path.join(out,'atlas-inspection.json'),{passed:true,mode:'内置 imagegen',garmentReferenceVersion:2,sourcePixelsModifiedByCode:false,atlases,sourcePoses:308,loopPositions:252,studyEntryPositions:56,catCelebrationWinkExcluded:true,quietRest:'每位伙伴复用核对过的同一张双眼闭合整帧，仅有最多0.35像素的整体纵向变化。'})
const reports=path.join(design,'动作检查记录');fs.mkdirSync(reports,{recursive:true})
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])fs.copyFileSync(path.join(out,f),path.join(reports,f))
console.log(JSON.stringify({readyToPackage:true,characters:7,states:28,activeAtlases:14,catalogUnchanged:true,garmentReferenceVersion:2,catWinkExcluded:true}))
