import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/中世纪小王国-七位伙伴'),runtime=path.join(root,'.runtime/medieval-kingdom-v1'),checks=path.join(design,'检查记录')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const manifest=read(path.join(design,'manifest.json')),structure=read(path.join(runtime,'structure.json')),playback=read(path.join(runtime,'playback-check.json')),atlas=read(path.join(runtime,'atlas-inspection.json')),sources=read(path.join(design,'生成动作文件记录-V1.json'))
assert.equal(playback.passed,true);assert.equal(atlas.passed,true);assert.equal(structure.states,28);assert.equal(structure.drawnSourcePoses,308);assert.equal(structure.loopPositions,280);assert.equal(structure.entryPositions,56)
assert.equal(manifest.sourceDesignVersion,3);assert.equal(manifest.published,false);assert.equal(manifest.price,null);assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
for(const c of manifest.characters)for(const s of Object.values(c.stateAtlases))assert.equal(hash(path.join(design,s.path)),s.sha256)
fs.mkdirSync(checks,{recursive:true})
for(const name of ['structure.json','playback-check.json','atlas-inspection.json','registration.json'])fs.copyFileSync(path.join(runtime,name),path.join(checks,name))
const screenshots=['rest-eyes.png',...manifest.characters.map(c=>c.id+'-study-hands.png'),'duck-study-intro-film.png','cat-study-intro-film.png','rabbit-study-intro-film.png','dog-study-intro-film.png','pig-study-intro-film.png','panda-study-intro-film.png','panda-idle-film.png','panda-celebrate-film.png','rabbit-four-dark.png','panda-four-dark.png','rabbit-mobile.png']
for(const file of screenshots)fs.copyFileSync(path.join(runtime,'screenshots',file),path.join(checks,file))
const review={date:'2026-12-11',timezone:'Asia/Shanghai',reviewer:'main agent visual inspection',independent:false,passed:true,approvedCostumeVersion:3,characters:7,states:28,selectedSourcePoses:308,selectedSourceAtlases:14,loopPositions:280,entryPositions:56,checks:{allRestEyesPairedClosed:true,pandaDarkPatchesInAll44SelectedSourcePoses:true,catSingleOrangeTail:true,approvedCatPurpleGreenAndRabbitVeilPreserved:true,pawsAttachedDuringPropPlacementAndPageTurn:true,pagePinchLiftCrossSpineLowerSmoothRetractReviewed:true,singleWorkingBookInAllLearningFrames:true,propsSupportedBeforeRelease:true,sheathedSwordRemainsSheathed:true,lutePlayedOnFrontStrings:true,dayAndDarkReviewed:true,mobile390pxReviewed:true,completeFigureBoundsAndTransparentGutters:true,noFaceOverlays:true},repairs:['奶糖基础图清除透明底色残留，结束两处单眼闭合改为双眼一致笑眼','竹竹结束一处单眼闭合改为双眼一致笑眼，保留完整黑眼圈','栗子学习收手一处单眼闭合改为双眼睁开看书','竹竹学习图清除残留alpha7半透明底色','奶糖和糯糯开书后删除膝上多余的闭合书，只保留正在翻阅的同一本工作书'],frameExclusions:[],sourcePixelsModified:false,sourceHashesMatch:true,formalCatalogUnchanged:true,published:false,price:null,animationApprovalPending:true,previewSha256:hash(path.join(design,'动态预览.html')),screenshots,unusedEarlierVariants:sources.unusedEarlierVariants.map(v=>v.path)}
fs.writeFileSync(path.join(checks,'视觉检查记录.json'),JSON.stringify(review,null,2)+'\n')
const conceptFile=path.join(design,'设计配置与完整提示词-V3.json'),concept=read(conceptFile)
Object.assign(concept,{artApproved:true,fourStatePreview:'动态预览.html',animationApprovalPending:true,published:false,price:null});fs.writeFileSync(conceptFile,JSON.stringify(concept,null,2)+'\n')
const motions=read(path.join(design,'动作配置与提示词.json'))
const note=`中世纪小王国 · 七位伙伴四态动态预览V1（沿用确认服装V3）

本轮完成主页、学习、休息、结束共28个动作状态，动作预览待确认。
双击“动态预览.html”即可离线查看，图片已嵌入单个文件，无需本地服务器。首次打开请稍等图片载入。
支持切换伙伴、四态对照、单独学习入场、慢放、暂停、重播、逐帧查看和浅色/深色背景。

主页动作：
${motions.characters.map(c=>`${c.fullName} · ${c.title}：${c.stateDescriptions.idle}`).join('\n')}

学习先将道具放稳，再收回双爪，打开膝上始终保留的同一本书；按捏页角、抬页、竖页、越过书脊、落页、抚平、沿书边收手的顺序翻书，另一爪持续扶书。
权杖、鲁特琴、圆盾和钥匙有支架支撑，花束插瓶，地图与指南针、樱桃挞托盘依次放稳；栗子的练习剑始终入鞘。
休息状态双眼始终一致闭合，结束状态轻轻鼓掌；竹竹睁眼、眨眼、闭眼和笑眼均保留两块完整黑眼圈，奶糖仅一条尾巴。

14张入选图集共308个原始姿态、280个循环位置和56个学习入场位置。最终28态实际播放、暂停、慢放、重播、逐帧查看、浅深背景、390px手机宽度及离线无网络请求检查通过。
总览图：七位伙伴-四态总览.png
原始动作完整提示词：imagegen-动作完整提示词.json。
实际入选文件、修正提示词、原始路径及SHA256：生成动作文件记录-V1.json。
检查截图与播放、结构、视觉检查记录：检查记录文件夹。
使用内置imagegen生成，生成目录原件保留；入选PNG完整复制进assets，未做程序化像素修改。先前版本保留，实际入选文件见manifest.json。
本轮为动作设计预览，正式程序与商城沿用现有版本。
`
fs.writeFileSync(path.join(design,'README.txt'),note)
console.log(JSON.stringify({passed:true,preview:path.join(design,'动态预览.html'),states:28,sourceDesignVersion:3,published:false,savedEvidence:screenshots.length,previewSha256:review.previewSha256},null,2))
