import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v4'),stage=path.join(out,'package/花间小园丁-三位细调V4')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
for(const file of ['playback-check.json','performance-check.json','visual-review.json'])assert.equal(read(path.join(out,file)).passed,true,file)
assert.equal(read(path.join(out,'visual-review.json')).independent,false)
const manifest=read(path.join(design,'manifest-V4.json')),config=read(path.join(design,'动作配置与提示词-V4.json')),provenance=read(path.join(design,'生成动作文件记录-V4.json')),before=read(path.join(out,'before-manifest.json'))
assert.equal(manifest.revision,'三位伙伴细调 V4');assert.equal(manifest.characters.length,7);assert.equal(manifest.price,null);assert.equal(manifest.published,false)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
assert.equal(provenance.records.length,17);assert.equal(provenance.complete,true)
const updatedIds=['duck','rabbit','dog'],approvedIds=['cat','bear','pig','panda'],used=new Set(),atlases=[]
for(const c of manifest.characters){
 const settings=config.characters.find(p=>p.id===c.id),prior=before.characters.find(p=>p.id===c.id)
 if(approvedIds.includes(c.id))assert.deepEqual(c,prior,'Approved companion changed: '+c.id)
 else {
  for(const state of ['rest','celebrate'])assert.deepEqual(c.stateAtlases[state],prior.stateAtlases[state],c.id+'/'+state)
  for(const state of ['idle','study'])assert.match(c.stateAtlases[state].path,/-focus-v4(?:-alpha)?\.png$/)
 }
 assert.equal(settings.quietRest,true);assert.deepEqual(settings.frameSelection.rest,Array(8).fill(0))
 for(const [state,s]of Object.entries(c.stateAtlases)){
  used.add(s.path);assert.equal(s.frames.length,state==='study'?12:8);assert.deepEqual(s.frames.at(-1),s.frames[0])
  if(state==='rest'){
   const f=s.frames[0];assert.deepEqual(s.frameDurationsMs,Array(8).fill(1000))
   for(const p of s.frames){assert.deepEqual(p.clip,f.clip);assert.equal(p.scale,f.scale);assert.equal(p.x,f.x);assert.ok(Math.abs(p.y-f.y)<=0.350001)}
  }
 }
}
assert.equal(used.size,17)
for(const r of provenance.records){
 const f=path.join(design,r.target),im=readRgbaPng(f),cells=findAtlasCells(im,4,r.kind==='study'?5:6)
 assert.ok(used.has(r.target));assert.equal(hash(f),r.sha256);assert.equal(hash(r.path),r.sha256);assert.ok(im.rgba[3]<=1)
 atlases.push({id:r.id,kind:r.kind,path:r.target,preserved:r.preserved,usage:r.usage,sha256:r.sha256,poses:cells.length,cornerAlpha:im.rgba[3],originalGeneratedPixelsPreserved:true})
}
save(path.join(out,'atlas-inspection.json'),{passed:true,mode:'内置 imagegen',revision:'三位伙伴细调 V4',updatedIds,approvedIds,approvedCompanionsExactlyPreserved:true,allRestAndCelebrateExactlyPreserved:true,sourcePixelsModifiedByCode:false,atlases,loopPositions:252,studyEntryPositions:56,orientationReview:'眼神和表情由主代理根据源图与逐帧图查看，自动检查不识别目光方向。'})
const reports=path.join(design,'动作检查记录-V4');fs.mkdirSync(reports,{recursive:true})
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])fs.copyFileSync(path.join(out,f),path.join(reports,f))
for(const [source,target]of [['manifest-V4.json','manifest.json'],['动作配置与提示词-V4.json','动作配置与提示词.json'],['动态预览-V4.html','动态预览.html']])fs.copyFileSync(path.join(design,source),path.join(design,target))
const note=`花间小园丁 · 三位伙伴细调 V4\n\n双击动态预览.html可离线播放七位伙伴四态，支持暂停、慢放、重播、逐帧和深色背景。\n本版只修改阿鸭、糯糯、布丁的主页与学习图。其他四位完整保留V3，全部休息与结束也保留V3。\n主页眼神轻看操作目标，头部接近正面；学习头部端正，双眼自然睁开、轻看书页，避免眯眼或大幅低头。保留原工具握持和从右向左翻页动作。\n\n6张完整图集通过内置imagegen修正并逐字节保存，11张原图继续使用。代码只处理整帧取景、定位和播放时序，没有拼接头部、眼睛或手臂。提示词见三位伙伴优化提示词-V4.json，17张使用中源图的文件记录和哈希见生成动作文件记录-V4.json。动作检查记录-V4包含播放、源图及主代理目视核对范围，自动检查不判断眼神。\n\n当前为预览修正版，尚未定价或上架。生成：node scripts/build-garden-focus-preview.mjs；检查：scripts/check-garden-focus-preview.mjs、scripts/check-garden-focus-performance.mjs；打包：scripts/pack-garden-focus-preview.ps1。\n`
for(const f of ['README.txt','动态预览说明.txt','三位伙伴优化说明-V4.txt'])fs.writeFileSync(path.join(design,f),note)
const files=['动态预览.html','manifest.json','动作配置与提示词.json','三位伙伴优化提示词-V4.json','生成动作文件记录-V4.json','三位伙伴优化说明-V4.txt','README.txt','花间小园丁-七位伙伴-服装设计V2.png','七位伙伴-四态总览.png',...used]
for(const c of manifest.characters)for(const suffix of ['主页园艺8帧检查.png','学习入场8帧检查.png','学习12帧检查.png'])files.push(c.name+'-'+suffix)
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])files.push('动作检查记录-V4/'+f)
fs.mkdirSync(stage,{recursive:true})
for(const rel of files){const target=path.join(stage,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(design,rel),target)}
save(path.join(out,'package-files.json'),{stage,files:files.map(relativePath=>({relativePath,sha256:hash(path.join(stage,relativePath))}))})
console.log(JSON.stringify({readyToPackage:true,revision:4,updatedIds,approvedCompanionsExactlyPreserved:true,allRestAndCelebrateExactlyPreserved:true,files:files.length}))
