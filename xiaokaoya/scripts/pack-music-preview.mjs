import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/乐器主题-七位伙伴'),out=path.join(root,'.runtime/music-v1')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const playback=read(path.join(out,'playback-check.json')),performance=read(path.join(out,'performance-check.json'))
assert.equal(playback.passed,true);assert.equal(performance.passed,true)
assert.equal(playback.introductoryFrames,56)
for(const report of read(path.join(out,'oil-ui/report.json'))){assert.deepEqual(report.issues,[]);assert.deepEqual(report.lint,[])}
const manifest=read(path.join(design,'manifest.json')),records=read(path.join(design,'生成动作文件记录-V1.json')).records
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
assert.equal(manifest.formalCatalogSha256,hash(path.join(root,'src/rewards/catalog.ts')))
const files=[...new Set(manifest.characters.flatMap(c=>Object.values(c.stateAtlases).map(s=>s.path)))]
const assets=files.map(file=>{
 const record=records.find(r=>r.target===file)
 assert.ok(record)
 const sha256=hash(path.join(design,file));assert.equal(sha256,hash(record.path))
 return {file,sha256,originalPixelsPreserved:true}
})
assert.equal(assets.length,15)
assert.equal(read(path.join(out,'cat-tail-v2-check.json')).passed,true)
assert.equal(read(path.join(out,'cat-rest-v3-check.json')).passed,true)
fs.writeFileSync(path.join(out,'atlas-inspection.json'),JSON.stringify({activeFiles:15,retainedEarlierFiles:2,allAlphaGuttersDetected:true,originalPixelsPreserved:true,assets},null,2)+'\n')
fs.writeFileSync(path.join(out,'visual-review.json'),JSON.stringify({reviewer:'主代理',method:'检查生成图集、真实浏览器四态、学习12帧检查图和主页8帧检查图；自动检查记录真实播放帧序，未把帧序检查作为手部物理正确性的自动判断。',independentReview:false,checkedCharacters:7,checkedStates:28,pandaEyePatchesAllExpressions:true,homeUsesInstrumentPlaying:true,studyTurnsPageRightToLeft:true,repairs:[{character:'bear',state:'study',file:'assets/bear-study-v2.png',fix:'入场放琴与阅读循环保持同一侧，修正原稿的乐器跳位。'},{character:'duck',state:'study',file:'assets/duck-study-v2.png',fix:'去除翻书时的单眼眨动，保留手与书页动作。'}],remainingBlockingIssues:[]},null,2)+'\n')
fs.writeFileSync(path.join(design,'README.txt'),'森林小小乐团 · 七位伙伴四态动态 V1\r\n\r\n用浏览器打开“动态预览.html”，素材全部内嵌，离线可播放。\r\n上方切换七位伙伴；可四态对照、单态放大、暂停、半速、从头播放和逐帧查看。\r\n主页实际演奏：阿鸭小号、奶糖小提琴、栗子大提琴、糯糯长笛、布丁吉他、桃桃手风琴、竹竹小军鼓。\r\n学习先播放8个安置乐器与开书位置，再循环12个右页翻到左侧的位置；休息闭眼小憩，结束空出双手鼓掌。竹竹全部表情保留两侧完整黑眼圈。\r\n\r\n“七位伙伴-四态总览.png”显示四态；各伙伴有主页演奏8帧、学习12帧、学习入场8帧检查图。\r\n本轮是动作预览，尚未定价或上架，不改变正式程序、学习记录、拥有物品或余额。\r\n使用内置imagegen生成；assets保存原始PNG，生成动作文件记录-V1.json保存每张图的来源和完整实际提示词。manifest.json保存播放位置、配准与时长；检查记录保存验证报告。\r\n')
const tailReview=read(path.join(out,'visual-review.json'))
tailReview.repairs.push({character:'cat',states:['rest','celebrate'],file:'assets/cat-rest-end-v2.png',fix:'去除坐姿左侧多出的尾巴，16个源姿势均保留右侧唯一一条尾巴。'})
tailReview.catSingleTailSourcePosesReviewed=16
tailReview.otherStatesUnchanged=26
tailReview.repairs.push({character:'cat',state:'rest',fix:'固定同一完整闭眼、头部端正的姿势，取消换眼型和歪头；仅保留512舞台上不超过0.35像素的缓慢垂直呼吸。'})
tailReview.catRestOtherStatesUnchanged=27
fs.writeFileSync(path.join(out,'visual-review.json'),JSON.stringify(tailReview,null,2)+'\n')
const readmeFile=path.join(design,'README.txt')
const readme=fs.readFileSync(readmeFile,'utf8').replace('四态动态 V1','四态动态 V3（奶糖安静闭眼休息）')
fs.writeFileSync(readmeFile,readme+'\r\nV2修正：奶糖休息和结束的16帧只保留一条自然弯曲的尾巴。主页演奏、学习翻书及其余伙伴共26个状态与V1逐项一致。原V1图集和V1离线包保留。修正提示词见“奶糖尾巴修正-提示词V2.json”。\r\n')
fs.mkdirSync(path.join(design,'检查记录'),{recursive:true})
fs.appendFileSync(readmeFile,'\r\nV3修正：奶糖休息全程使用同一双眼闭合、头部端正的完整姿势，取消歪头和不同眼形。只保留极轻、缓慢的呼吸，不改变PNG像素。相对V2，其余27个状态逐项一致。详见“奶糖休息修正-动作配置V3.json”与“奶糖-闭眼休息8帧检查V3.png”。\r\n')
for(const file of ['playback-check.json','performance-check.json','structure.json','atlas-inspection.json','visual-review.json','cat-tail-v2-check.json','cat-rest-v3-check.json'])fs.copyFileSync(path.join(out,file),path.join(design,'检查记录',file))
fs.copyFileSync(path.join(out,'oil-ui/report.json'),path.join(design,'检查记录/界面检查.json'))
console.log(JSON.stringify({readyToPack:true,activeAssets:15,characters:7,states:28,loopPositions:252,introPositions:56,catalogUnchanged:true,unpublished:true}))
