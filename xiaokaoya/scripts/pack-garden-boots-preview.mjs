import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v6'),stage=path.join(out,'package/花间小园丁-阿鸭园艺靴V6')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
for(const file of ['preview-check.json','visual-review.json'])assert.equal(read(path.join(out,file)).passed,true)
const manifest=read(path.join(design,'manifest-V6.json')),prior=read(path.join(design,'manifest-V5.json')),provenance=read(path.join(design,'生成动作文件记录-V6.json'))
assert.equal(manifest.revision,'阿鸭园艺靴 V6');assert.equal(manifest.published,false);assert.equal(manifest.price,null)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),prior.formalCatalogSha256)
const used=new Set()
for(const c of manifest.characters){
 if(c.id!=='duck')assert.deepEqual(c,prior.characters.find(p=>p.id===c.id))
 for(const s of Object.values(c.stateAtlases))used.add(s.path)
}
assert.equal(provenance.complete,true);assert.equal(provenance.records.length,14);assert.equal(used.size,14)
for(const r of provenance.records){assert.ok(used.has(r.target));assert.equal(hash(path.join(design,r.target)),r.sha256);assert.equal(hash(r.path),r.sha256);assert.ok(r.cornerAlpha<=1)}
for(const r of provenance.keyPoses){assert.equal(hash(path.join(design,r.target)),r.sha256);assert.equal(hash(r.path),r.sha256)}
save(path.join(out,'asset-check.json'),{passed:true,changedIds:['duck'],preservedOtherSix:true,activeAtlases:14,updatedAtlases:2,updatedKeyPoses:1,sourcePixelsModifiedByCode:false,catalogUnchanged:true,sourceValidation:'源PNG哈希、透明角像素、24/20个完整姿势分隔已在保存时核对；鞋子一致性由主代理查看。'})
const reports=path.join(design,'动作检查记录-V6');fs.mkdirSync(reports,{recursive:true})
for(const f of ['structure.json','preview-check.json','asset-check.json','visual-review.json'])fs.copyFileSync(path.join(out,f),path.join(reports,f))
for(const [source,target]of [['manifest-V6.json','manifest.json'],['动作配置与提示词-V6.json','动作配置与提示词.json'],['动态预览-V6.html','动态预览.html']])fs.copyFileSync(path.join(design,source),path.join(design,target))
const note=`花间小园丁 · 阿鸭园艺靴 V6\n\n阿鸭增加奶油黄色园艺短靴，嫩绿色鞋底和包边，点缀小绿叶。主页、学习、休息、结束及学习入场均穿同一双鞋；原有头身模型和手部/翻书动作以V5为基础保留。其余六位完整沿用V5。原始服装参考图保留历史版本，阿鸭的鞋子以V6动画与姿势参考图为准。\n\n双击动态预览.html可离线查看，支持暂停、慢放、重播、逐帧和深色背景。本次素材变化核对包含阿鸭44张源姿势及4张参考姿势、四态页面、主页/学习入场/翻书逐帧图和手机布局；没有重复运行V5的全部播放功能检查。\n\n使用内置imagegen添加鞋子并清理透明背景，PNG按原字节保存。代码只负责整帧取景、定位和时序，没有代码改绘人物或鞋子。完整提示词见阿鸭园艺靴修正提示词-V6.json，源文件记录与哈希见生成动作文件记录-V6.json，检查范围见动作检查记录-V6。\n\n当前是预览稿，尚未定价或上架。构建：node scripts/build-garden-boots-preview.mjs；显示核对：node scripts/render-garden-boots-preview.mjs；打包：scripts/pack-garden-boots-preview.ps1。\n`
for(const f of ['README.txt','动态预览说明.txt','阿鸭园艺靴说明-V6.txt'])fs.writeFileSync(path.join(design,f),note)
const files=['动态预览.html','manifest.json','动作配置与提示词.json','阿鸭园艺靴修正提示词-V6.json','生成动作文件记录-V6.json','阿鸭园艺靴说明-V6.txt','README.txt','花间小园丁-七位伙伴-服装设计V2.png','七位伙伴-四态总览.png',...used,...provenance.keyPoses.map(r=>r.target)]
for(const c of manifest.characters)for(const suffix of ['主页园艺8帧检查.png','学习入场8帧检查.png','学习12帧检查.png'])files.push(c.name+'-'+suffix)
for(const f of ['structure.json','preview-check.json','asset-check.json','visual-review.json'])files.push('动作检查记录-V6/'+f)
fs.mkdirSync(stage,{recursive:true})
for(const rel of files){const target=path.join(stage,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(design,rel),target)}
save(path.join(out,'package-files.json'),{stage,files:files.map(relativePath=>({relativePath,sha256:hash(path.join(stage,relativePath))}))})
console.log(JSON.stringify({readyToPackage:true,revision:6,changedIds:['duck'],otherSixExactlyPreserved:true,files:files.length}))
