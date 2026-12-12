import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/敦煌流彩-七位伙伴'),runtime=path.join(root,'.runtime/dunhuang-flow-v1'),checks=path.join(design,'检查记录')
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const manifest=read(path.join(design,'manifest.json')),structure=read(path.join(runtime,'structure.json')),playback=read(path.join(runtime,'playback-check.json')),atlas=read(path.join(runtime,'atlas-inspection.json')),sources=read(path.join(design,'生成动作文件记录-V1.json'))
assert.equal(playback.passed,true);assert.equal(atlas.passed,true);assert.equal(structure.states,28);assert.equal(structure.drawnSourcePoses,308);assert.equal(structure.entryPositions,56);assert.equal(structure.loopPositions,280)
assert.equal(manifest.published,false);assert.equal(manifest.price,null);assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
for(const c of manifest.characters)for(const s of Object.values(c.stateAtlases))assert.equal(hash(path.join(design,s.path)),s.sha256)
fs.mkdirSync(checks,{recursive:true})
for(const name of ['structure.json','playback-check.json','atlas-inspection.json','registration.json'])fs.copyFileSync(path.join(runtime,name),path.join(checks,name))
const screenshots=['rest-eyes.png',...manifest.characters.map(c=>c.id+'-study-hands.png'),'duck-study-intro-film.png','dog-study-intro-film.png','panda-idle-film.png','panda-celebrate-film.png','panda-four-dark.png','rabbit-mobile.png']
for(const file of screenshots)fs.copyFileSync(path.join(runtime,'screenshots',file),path.join(checks,file))
const review={date:'2026-12-10',timezone:'Asia/Shanghai',reviewer:'main agent visual inspection',independent:false,passed:true,characters:7,states:28,drawnSourcePoses:308,sourceAtlases:14,loopPositions:280,learningEntryPositions:56,checks:{allRestEyesPairedClosed:true,pandaDarkPatchesInAll44SourcePoses:true,catSingleOrangeTailAndDistinctAquaRibbons:true,pawsAttachedDuringPageTurn:true,pageLiftCrossSpineLowerSmoothRetractReviewed:true,propsSupportedBeforeRelease:true,frontStringsAndPaintTrayVisible:true,dayAndDarkBackgroundsReviewed:true,mobile390pxReviewed:true,fullFigureBoundsAndTransparentGutters:true,noFaceOverlays:true},repairs:['奶糖、栗子、布丁、桃桃基础图透明底色残留已用内置imagegen重新修正，保存V2原始输出','布丁结束状态的单眼眨眼改为双眼一致闭合微笑','阿鸭和布丁学习入场第5帧补回同一本合起的书，另26个状态数据保持一致'],frameExclusions:[],programmaticRasterEdits:false,sourceHashesMatch:true,formalCatalogUnchanged:true,published:false,price:null,animationApprovalPending:true,previewSha256:hash(path.join(design,'动态预览.html')),screenshots,unusedEarlierVariants:sources.unusedEarlierVariants.map(v=>v.path)}
fs.writeFileSync(path.join(checks,'视觉检查记录.json'),JSON.stringify(review,null,2)+'\n')
const conceptFile=path.join(design,'设计配置与完整提示词-V1.json'),concept=read(conceptFile)
concept.artApproved=true;concept.fourStatePreview='动态预览.html';concept.animationApprovalPending=true;concept.published=false;concept.price=null
fs.writeFileSync(conceptFile,JSON.stringify(concept,null,2)+'\n')
const note=`敦煌流彩 · 七位伙伴四态动态预览V1

服装概念已确认，本轮完成主页、学习、休息、结束共28个动画状态，动作预览待确认。
直接双击“动态预览.html”即可离线查看；图片已嵌入文件，无需启动本地服务器。文件约50MB，首次打开请稍等图片载入。
选择伙伴后，可看四态对照或单独学习状态；支持正常速度、慢放、暂停、从头播放、逐帧查看、浅色与深色背景。

主页动作：
阿鸭 · 赤霞鼓韵：左右交替轻击腰鼓。
奶糖 · 飞弦绮梦：一爪扶琴颈，一爪正面拨琵琶弦，仅一条橙色尾巴。
栗子 · 天籁箜篌：托稳箜篌底座，轻拨正面琴弦。
糯糯 · 月华莲舞：双爪扶莲花茎，轻转赏莲。
布丁 · 丝路驼铃：握稳同一皮环上的两只驼铃，轻摇后停稳。
桃桃 · 丹青流彩：绘盘朝上，画笔在正面的颜料格内轻调色。
竹竹 · 青莲守光：双爪托莲灯，轻提再放回；所有睁眼、眨眼、闭眼和笑眼均保留两块完整黑眼圈。

学习入场先把道具移到小桌、支架或花瓶，放稳后收回双爪，再打开膝上的同一本书。
翻书按捏页角、抬页、竖页、越过书脊、落页、抚平、沿书边收手的顺序设计，另一爪持续扶书。
休息状态双眼始终一致闭合；结束状态轻轻鼓掌，保留双眼一致的自然表情。

已核对14张入选图集、308个原始姿态、280个循环位置及56个学习入场位置；实际播放、暂停、慢放、重播、逐帧查看、浅深背景、390px手机宽度和离线无网络请求检查通过。
总览图：七位伙伴-四态总览.png
完整提示词：imagegen-动作完整提示词.json；实际入选文件、修正提示词、原始路径及SHA256：生成动作文件记录-V1.json。
使用内置imagegen生成；原始PNG完整复制进assets，生成目录原件保留。先前有问题的版本也保留，入选版本见manifest.json。
检查截图及结构、播放和人工视觉检查记录均在“检查记录”文件夹。
本轮为动作设计预览，未定价、未上架，正式商城配置与学习存档未改动。
`
fs.writeFileSync(path.join(design,'README.txt'),note)
console.log(JSON.stringify({passed:true,preview:path.join(design,'动态预览.html'),states:28,published:false,price:null,savedEvidence:screenshots.length,previewSha256:review.previewSha256},null,2))
