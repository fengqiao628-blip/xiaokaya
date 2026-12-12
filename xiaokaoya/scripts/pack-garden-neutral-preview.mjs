import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v3'),stage=path.join(out,'package/花间小园丁-自然头姿V3')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
for(const file of ['playback-check.json','performance-check.json','visual-review.json'])assert.equal(read(path.join(out,file)).passed,true,file)
assert.equal(read(path.join(out,'visual-review.json')).independent,false)
const manifest=read(path.join(design,'manifest-V3.json')),config=read(path.join(design,'动作配置与提示词-V3.json')),provenance=read(path.join(design,'生成动作文件记录-V3.json'))
assert.equal(manifest.revision,'自然头姿 V3');assert.equal(manifest.characters.length,7);assert.equal(manifest.price,null);assert.equal(manifest.published,false)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
assert.equal(provenance.records.length,14);assert.equal(provenance.complete,true)
const used=new Set(),atlases=[]
for(const c of manifest.characters){
 const settings=config.characters.find(p=>p.id===c.id)
 assert.ok(!settings.preserveBaseFile&&!settings.restEndFile)
 assert.equal(settings.quietRest,true)
 assert.deepEqual(settings.frameSelection.rest,Array(8).fill(0))
 for(const [state,s]of Object.entries(c.stateAtlases)){
  assert.match(s.path,/-neutral-v3\.png$/);used.add(s.path)
  assert.equal(s.frames.length,state==='study'?12:8);assert.deepEqual(s.frames.at(-1),s.frames[0])
  if(state==='rest'){
   const f=s.frames[0];assert.deepEqual(s.frameDurationsMs,Array(8).fill(1000))
   for(const p of s.frames){assert.deepEqual(p.clip,f.clip);assert.equal(p.scale,f.scale);assert.equal(p.x,f.x);assert.ok(Math.abs(p.y-f.y)<=0.350001)}
  }
 }
}
assert.equal(used.size,14)
for(const r of provenance.records){
 const f=path.join(design,r.target),im=readRgbaPng(f),cells=findAtlasCells(im,4,r.kind==='study'?5:6)
 assert.ok(used.has(r.target));assert.equal(hash(f),r.sha256);assert.equal(hash(r.path),r.sha256);assert.ok(im.rgba[3]<=1)
 atlases.push({id:r.id,kind:r.kind,path:r.target,sha256:r.sha256,poses:cells.length,cornerAlpha:im.rgba[3],originalGeneratedPixelsPreserved:true})
}
save(path.join(out,'atlas-inspection.json'),{passed:true,mode:'内置 imagegen',revision:'自然头姿 V3',garmentReferenceVersion:2,sourcePixelsModifiedByCode:false,atlases,loopPositions:252,studyEntryPositions:56,quietRest:true,orientationReview:'头部角度和眼神由主代理根据总览与逐帧图检查，自动检查不识别头部角度。'})
const reports=path.join(design,'动作检查记录-V3');fs.mkdirSync(reports,{recursive:true})
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])fs.copyFileSync(path.join(out,f),path.join(reports,f))
for(const [source,target]of [['manifest-V3.json','manifest.json'],['动作配置与提示词-V3.json','动作配置与提示词.json'],['动态预览-V3.html','动态预览.html']])fs.copyFileSync(path.join(design,source),path.join(design,target))
const note=`花间小园丁 · 自然头姿 V3\n\n双击动态预览.html可离线播放七位伙伴四态动画，支持暂停、慢放、重播、逐帧和深色背景。\n\n主页：接近正面，仅用很小的转头与眼神变化注意手边操作点。\n学习：头部保持正面、端正平稳，仅轻轻下移眼神；保留8步收好工具、打开书本和12步从右向左翻页。\n休息：头部正面平稳，双眼一致闭合；使用同一整帧，仅有极轻整体纵向变化。\n结束：正面鼓掌，双眼一致睁开；没有主动侧转、低头或摇头。\n竹竹四态均保留完整黑眼圈，奶糖始终只有一条尾巴。\n\n14张完整图集通过内置imagegen修正，原始PNG逐字节保存在assets中。服装保持已确认的园丁服装设计V2。代码只处理整帧取景、定位及播放，不拼接头部、眼睛或手部。完整提示词见自然头姿修正提示词-V3.json，源文件及哈希见生成动作文件记录-V3.json。\n检查图及动作检查记录-V3说明了自动播放检查和主代理目视核对的范围。\n\n当前为预览修正版，尚未定价或上架。生成入口：node scripts/build-garden-neutral-preview.mjs；检查：scripts/check-garden-neutral-preview.mjs、scripts/check-garden-neutral-performance.mjs；打包：scripts/pack-garden-neutral-preview.ps1。\n`
for(const f of ['README.txt','动态预览说明.txt','自然头姿修正说明-V3.txt'])fs.writeFileSync(path.join(design,f),note)
const files=['动态预览.html','manifest.json','动作配置与提示词.json','自然头姿修正提示词-V3.json','生成动作文件记录-V3.json','自然头姿修正说明-V3.txt','README.txt','花间小园丁-七位伙伴-服装设计V2.png','七位伙伴-四态总览.png',...used]
for(const c of manifest.characters)for(const suffix of ['主页园艺8帧检查.png','学习入场8帧检查.png','学习12帧检查.png'])files.push(c.name+'-'+suffix)
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])files.push('动作检查记录-V3/'+f)
fs.mkdirSync(stage,{recursive:true})
for(const rel of files){const target=path.join(stage,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(design,rel),target)}
save(path.join(out,'package-files.json'),{stage,files:files.map(relativePath=>({relativePath,sha256:hash(path.join(stage,relativePath))}))})
console.log(JSON.stringify({readyToPackage:true,revision:3,characters:7,states:28,atlases:14,files:files.length}))
