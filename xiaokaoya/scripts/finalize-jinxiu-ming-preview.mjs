import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/锦绣明风-七位伙伴'),runtime=path.join(root,'.runtime/jinxiu-ming-v1'),checks=path.join(design,'检查记录')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
const manifest=read(path.join(design,'manifest.json')),structure=read(path.join(runtime,'structure.json')),playback=read(path.join(runtime,'playback-check.json')),atlas=read(path.join(runtime,'atlas-inspection.json')),boundary=read(path.join(runtime,'source-boundary-check.json')),visual=read(path.join(runtime,'manual-visual-check.json'))
assert.equal(playback.passed,true);assert.equal(atlas.passed,true);assert.equal(boundary.passed,true);assert.equal(visual.passed,true)
assert.equal(structure.states,28);assert.equal(structure.drawnSourcePoses,308);assert.equal(structure.loopPositions,280);assert.equal(structure.entryPositions,56);assert.equal(manifest.sourceDesignVersion,1);assert.equal(manifest.published,false);assert.equal(manifest.price,null)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
for(const c of manifest.characters)for(const s of Object.values(c.stateAtlases))assert.equal(hash(path.join(design,s.path)),s.sha256)
fs.mkdirSync(checks,{recursive:true})
for(const file of ['structure.json','playback-check.json','atlas-inspection.json','registration.json','source-boundary-check.json','manual-visual-check.json'])fs.copyFileSync(path.join(runtime,file),path.join(checks,file))
const screenshots=['rest-eyes.png',...manifest.characters.flatMap(c=>[c.id+'-study-hands.png',c.id+'-study-intro-film.png']), 'panda-idle-film.png','panda-celebrate-film.png','cat-celebrate-film.png','rabbit-four-dark.png','panda-four-dark.png','rabbit-mobile.png']
for(const file of screenshots)fs.copyFileSync(path.join(runtime,'screenshots',file),path.join(checks,file))
const sources=read(path.join(design,'生成动作文件记录-V1.json'))
const review={...visual,timezone:'Asia/Shanghai',sourceDesignVersion:1,characters:7,states:28,selectedSourcePoses:308,selectedSourceAtlases:14,loopPositions:280,entryPositions:56,sourcePixelsModified:false,sourceHashesMatch:true,displayAlphaFloor:8/255,maxRawCornerAlpha:atlas.maxRawCornerAlpha,formalCatalogUnchanged:true,published:false,price:null,animationApprovalPending:true,previewSha256:hash(path.join(design,'动态预览.html')),screenshots,unusedEarlierVariants:sources.unusedEarlierVariants.map(v=>v.path)}
save(path.join(checks,'视觉检查记录.json'),review)
const conceptPath=path.join(design,'设计配置与完整提示词-V1.json'),concept=read(conceptPath)
Object.assign(concept,{artApproved:true,fourStatePreview:'动态预览.html',animationApprovalPending:true,published:false,price:null});save(conceptPath,concept)
const motions=read(path.join(design,'动作配置与提示词.json'))
const note='锦绣明风 · 七位伙伴四态动态预览 V1\n\n2026-12-12，沿用用户确认的服装设计V1。\n本轮完成主页、学习、休息、结束共28种动作，动作预览待确认。\n双击“动态预览.html”离线查看。所有图片已嵌入单文件，不需要本地服务器或网络。\n支持切换伙伴、四态对照、学习入场、半速慢放、暂停、重播、逐帧查看、浅色和深色背景。\n\n主页动作：\n'+motions.characters.map(c=>c.fullName+' · '+c.title+'：'+c.stateDescriptions.idle).join('\n')+'\n\n学习：六位伙伴先让道具接触并放稳在小架/托盘上，双爪保持可见地收回，打开膝上原有的同一本书；栗子继续使用原有红色书册，不另放一本书在桌边。翻书按捏页角、抬页、竖页、越过书脊、落页、抚平、沿书边收手的顺序，另一爪持续扶住书缘。桃桃的针线留在绣面上，学习时不在书上使用。\n休息双眼始终一致闭合，有轻微呼吸；结束空出双爪轻轻鼓掌。竹竹在全部睁眼、眨眼、闭眼、笑眼中均保留两块完整黑眼圈；奶糖仅一条橘色尾巴。头身整体一致，不做分层固定脸部或局部蒙版。\n\n14张入选图集，共308个原始姿态、280个循环播放位置、56个学习入场位置。28态实际播放、入场、暂停、慢放、重播、逐帧检查、浅深背景及390px手机宽度检查通过；预览无外部网络请求。\n七位伙伴-四态总览.png：静态总览。\n动作分镜设计-V1.json：角色动作分镜。\nimagegen-动作完整提示词.json：初始完整提示词。\n生成动作文件记录-V1.json：实际入选素材、修改提示词、原始来源与SHA256，包含未选版本记录。\n检查记录：结构、来源、播放和视觉检查证据。\n\n全部图集使用内置imagegen生成，原始生成文件保留，PNG原始字节完整复制进assets，没有程序修图、补脸、抠眼或替换像素。沿用预览渲染器对极低透明度底色的处理，源文件像素不变。\n正式程序、商城和个人存档未在本轮更改；本轮未定价或上架。\n'
fs.writeFileSync(path.join(design,'README.txt'),note)
console.log(JSON.stringify({passed:true,preview:path.join(design,'动态预览.html'),states:28,selectedAtlases:14,sourceDesignVersion:1,published:false,previewSha256:review.previewSha256},null,2))

