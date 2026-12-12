import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v5'),stage=path.join(out,'package/花间小园丁-头身协调V5')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
for(const file of ['playback-check.json','performance-check.json','visual-review.json'])assert.equal(read(path.join(out,file)).passed,true,file)
assert.equal(read(path.join(out,'visual-review.json')).independent,false)
const manifest=read(path.join(design,'manifest-V5.json')),config=read(path.join(design,'动作配置与提示词-V5.json')),provenance=read(path.join(design,'生成动作文件记录-V5.json')),before=read(path.join(design,'manifest-V3.json'))
assert.equal(manifest.revision,'头身协调重绘 V5');assert.equal(manifest.characters.length,7);assert.equal(manifest.price,null);assert.equal(manifest.published,false)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),before.formalCatalogSha256)
assert.equal(manifest.formalCatalogSha256,before.formalCatalogSha256)
assert.equal(provenance.records.length,14);assert.equal(provenance.complete,true)
const approvedIds=['cat','bear','pig','panda'],used=new Set(),atlases=[]
for(const c of manifest.characters){
 if(approvedIds.includes(c.id))assert.deepEqual(c,before.characters.find(p=>p.id===c.id),'Approved companion changed: '+c.id)
 const settings=config.characters.find(p=>p.id===c.id)
 assert.equal(settings.quietRest,true);assert.deepEqual(settings.frameSelection.rest,Array(8).fill(0))
 for(const [state,s]of Object.entries(c.stateAtlases)){
  if(!approvedIds.includes(c.id))assert.match(s.path,/-coherent-v5(?:-entry|-alpha)?\.png$/)
  used.add(s.path);assert.equal(s.frames.length,state==='study'?12:8);assert.deepEqual(s.frames.at(-1),s.frames[0])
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
 atlases.push({id:r.id,kind:r.kind,path:r.target,preserved:r.preserved,sha256:r.sha256,poses:cells.length,cornerAlpha:im.rgba[3],originalGeneratedPixelsPreserved:true})
}
for(const r of provenance.keyPoses){assert.equal(hash(path.join(design,r.target)),r.sha256);assert.equal(hash(r.path),r.sha256)}
save(path.join(out,'atlas-inspection.json'),{passed:true,mode:'内置 imagegen',revision:'头身协调重绘 V5',rejectedPreviousVersion:4,approvedIds,approvedCompanionsExactlyPreserved:true,completePoseRedrawIds:['duck','rabbit','dog'],sourcePixelsModifiedByCode:false,atlases,loopPositions:252,studyEntryPositions:56,artReview:'头颈肩胸协调由主代理根据源图和播放截图核对。自动检查只验证播放、结构、完整帧和文件保留，不判断美术质量。'})
const reports=path.join(design,'动作检查记录-V5');fs.mkdirSync(reports,{recursive:true})
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])fs.copyFileSync(path.join(out,f),path.join(reports,f))
for(const [source,target]of [['manifest-V5.json','manifest.json'],['动作配置与提示词-V5.json','动作配置与提示词.json'],['动态预览-V5.html','动态预览.html']])fs.copyFileSync(path.join(design,source),path.join(design,target))
const note=`花间小园丁 · 头身协调重绘 V5\n\nV4已被用户退回，不再作为当前方案。本版以已确认服装V2为参考，重新绘制阿鸭、糯糯、布丁的完整身体姿势：让头、颈、肩、胸口与身体保持自然连接和一致朝向。其余四位完整保留V3。\n双击动态预览.html离线查看，支持暂停、慢放、重播、逐帧和深色背景。\n主页：头与身体轻微同向完成园艺工作。学习：整个坐姿正面，身体支撑书本，连贯从右向左翻页。休息：正面闭眼平稳。结束：正面自然鼓掌。\n入场先放稳工具或花束再松手，蓝色书本从第一帧起由腿部支撑，然后由双手打开。\n\n3张整身关键姿势稿与6张动画图集使用内置imagegen生成、修正，并按原字节保存。代码只处理完整帧的取景、定位和时序，未拼接或扭转头部、眼睛或手臂。完整提示词见头身协调修正记录-V5.json，源文件和哈希见生成动作文件记录-V5.json。动作检查记录-V5说明播放检查与主代理目视核对范围，自动检查不判断美术质量。\n\n本版为预览修正版，尚未定价或上架。生成：node scripts/build-garden-coherent-preview.mjs；检查：scripts/check-garden-coherent-preview.mjs、scripts/check-garden-coherent-performance.mjs；打包：scripts/pack-garden-coherent-preview.ps1。\n`
for(const f of ['README.txt','动态预览说明.txt','头身协调修正说明-V5.txt'])fs.writeFileSync(path.join(design,f),note)
const files=['动态预览.html','manifest.json','动作配置与提示词.json','头身协调修正记录-V5.json','生成动作文件记录-V5.json','头身协调修正说明-V5.txt','README.txt','花间小园丁-七位伙伴-服装设计V2.png','七位伙伴-四态总览.png',...used,...provenance.keyPoses.map(r=>r.target)]
for(const c of manifest.characters)for(const suffix of ['主页园艺8帧检查.png','学习入场8帧检查.png','学习12帧检查.png'])files.push(c.name+'-'+suffix)
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])files.push('动作检查记录-V5/'+f)
fs.mkdirSync(stage,{recursive:true})
for(const rel of files){const target=path.join(stage,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(design,rel),target)}
save(path.join(out,'package-files.json'),{stage,files:files.map(relativePath=>({relativePath,sha256:hash(path.join(stage,relativePath))}))})
console.log(JSON.stringify({readyToPackage:true,revision:5,wholeBodyRedrawn:['duck','rabbit','dog'],approvedCompanionsExactlyPreserved:true,files:files.length}))
