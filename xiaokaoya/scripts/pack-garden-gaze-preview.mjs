import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'

const root=path.resolve(import.meta.dirname,'..')
const design=path.join(root,'docs/design/花间小园丁-七位伙伴')
const out=path.join(root,'.runtime/garden-v2')
const stage=path.join(out,'package/花间小园丁-视线修正V2')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
const manifest=read(path.join(design,'manifest-V2.json'))
const config=read(path.join(design,'动作配置与提示词-V2.json'))
const before=read(path.join(out,'before-manifest.json'))
for(const file of ['playback-check.json','performance-check.json','visual-review.json'])assert.equal(read(path.join(out,file)).passed,true,file)
assert.equal(read(path.join(out,'visual-review.json')).independent,false)
assert.equal(manifest.revision,'视线修正 V2')
assert.equal(manifest.characters.length,7)
assert.equal(manifest.published,false)
assert.equal(manifest.price,null)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
const provenance=read(path.join(design,'生成动作文件记录-V2.json'))
assert.equal(provenance.complete,true)
assert.equal(provenance.records.length,21)
assert.equal(provenance.gazeEdits,14)
const used=new Set(),atlases=[]
for(const c of manifest.characters){
 const old=before.characters.find(p=>p.id===c.id)
 for(const state of ['rest','celebrate'])assert.deepEqual(c.stateAtlases[state],old.stateAtlases[state],c.id+'/'+state)
 for(const state of ['idle','study'])assert.match(c.stateAtlases[state].path,/gaze-v[23]\.png$/)
 for(const sheet of Object.values(c.stateAtlases))used.add(sheet.path)
 const settings=config.characters.find(p=>p.id===c.id)
 assert.equal(settings.quietRest,true)
 assert.deepEqual(settings.frameSelection.rest,Array(8).fill(0))
}
assert.equal(used.size,21)
for(const r of provenance.records){
 assert.ok(used.has(r.target),'Unused active source: '+r.target)
 const file=path.join(design,r.target),image=readRgbaPng(file)
 assert.equal(hash(file),r.sha256)
 assert.equal(hash(r.path),r.sha256)
 assert.ok(image.rgba[3]<=1,'Opaque background: '+r.target)
 const cells=findAtlasCells(image,4,r.kind==='study'?5:6)
 assert.equal(cells.length,r.kind==='study'?20:24)
 atlases.push({id:r.id,kind:r.kind,path:r.target,sha256:r.sha256,width:image.width,height:image.height,sourcePoses:cells.length,originalGeneratedPixelsPreserved:true,cornerAlpha:image.rgba[3]})
}
save(path.join(out,'atlas-inspection.json'),{passed:true,mode:'内置 imagegen',revision:'视线修正 V2',garmentReferenceVersion:2,sourcePixelsModifiedByCode:false,atlases,sourcePoses:atlases.reduce((s,a)=>s+a.sourcePoses,0),loopPositions:252,studyEntryPositions:56,restAndCelebrateIdenticalToApprovedV1:true,gazeArtReview:'见visual-review.json，视线由主代理逐帧查看，自动检查不判断目光方向。'})
const reports=path.join(design,'动作检查记录-V2')
fs.mkdirSync(reports,{recursive:true})
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])fs.copyFileSync(path.join(out,f),path.join(reports,f))
for(const [source,target]of [['manifest-V2.json','manifest.json'],['动作配置与提示词-V2.json','动作配置与提示词.json'],['动态预览-V2.html','动态预览.html']])fs.copyFileSync(path.join(design,source),path.join(design,target))
const readme=`花间小园丁 · 视线修正版 V2\n\n双击“动态预览.html”即可离线播放，也可在浏览器预览中选择伙伴和动作。支持暂停、慢放、重播、逐帧和深色背景。\n\n本版修正\n主页：阿鸭看浇水落点，奶糖看喷雾的叶片，栗子看小铲和育苗土，糯糯看花束包装，布丁看车前，桃桃看草莓和篮子，竹竹看擦拭的竹叶。\n学习：入场先注意道具落点，放稳后低头看书；12帧翻页期间目光保持在书页区域。\n休息与结束：逐帧画面、时序和位置与此前确认的V1完全一致；休息双眼闭合、头部稳定，结束鼓掌看向你。\n竹竹始终保留完整黑眼圈，奶糖保持一条尾巴。\n\n服装使用已确认的园丁服装设计V2。14张主页/学习图集通过内置imagegen生成修正，7张原始图集继续用于休息与结束，PNG按原字节保存。代码只处理整帧取景、定位与播放时序。\n完整生成和修正提示词：视线修正提示词-V2.json、生成动作文件记录-V2.json、动作配置与提示词.json。\n逐帧检查图和“动作检查记录-V2”记录了检查范围。自动检查覆盖帧序、循环、暂停、慢放、离线和手机布局；视线及表情由主代理检查，不属于自动判断。\n\n本次是预览修正，尚未定价或上架商城。项目当前生成入口：node scripts/build-garden-gaze-preview.mjs；检查与打包入口：scripts/check-garden-gaze-preview.mjs、scripts/check-garden-gaze-performance.mjs、scripts/pack-garden-gaze-preview.ps1。\n`
fs.writeFileSync(path.join(design,'动态预览说明.txt'),readme)
fs.writeFileSync(path.join(design,'视线修正说明-V2.txt'),readme)
fs.writeFileSync(path.join(design,'README.txt'),readme)
const files=['动态预览.html','manifest.json','动作配置与提示词.json','视线修正提示词-V2.json','生成动作文件记录-V2.json','视线修正说明-V2.txt','README.txt','花间小园丁-七位伙伴-服装设计V2.png','七位伙伴-四态总览.png',...used]
for(const c of manifest.characters)for(const suffix of ['主页园艺8帧检查.png','学习入场8帧检查.png','学习12帧检查.png'])files.push(c.name+'-'+suffix)
for(const f of ['structure.json','playback-check.json','performance-check.json','atlas-inspection.json','visual-review.json'])files.push('动作检查记录-V2/'+f)
fs.mkdirSync(stage,{recursive:true})
for(const rel of files){const target=path.join(stage,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(design,rel),target)}
save(path.join(out,'package-files.json'),{stage,files:files.map(relativePath=>({relativePath,sha256:hash(path.join(stage,relativePath))}))})
console.log(JSON.stringify({readyToPackage:true,characters:7,states:28,activeAtlases:21,catalogUnchanged:true,restAndCelebratePreserved:true,stage,files:files.length}))
