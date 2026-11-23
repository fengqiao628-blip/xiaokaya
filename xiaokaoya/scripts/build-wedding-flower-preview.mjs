import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { readRgbaPng, box } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'
import { registerAnatomicalLandmark } from './classical-europe-landmarks.mjs'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/婚礼花童-七位伙伴')
const out = resolve(root, '.runtime/wedding-flower-v5')
mkdirSync(out, { recursive: true })
const config = JSON.parse(readFileSync(resolve(design, '设计配置与提示词.json'), 'utf8'))
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const median = items => [...items].sort((a,b) => a-b)[Math.floor(items.length/2)]
const states = ['idle','study','rest','celebrate']
const sourceFiles = { duck:'duck-v1.png',cat:'cat-v1.png',bear:'bear-v1.png',rabbit:'rabbit-v3.png',dog:'dog-v1.png',pig:'pig-v2.png',panda:'panda-v4.png' }
const studySpecs = {
  duck: { file:'duck-study-v2.png', point:[200,132] },
  cat: { file:'cat-study-v2.png', point:[185,115] },
  bear: { file:'bear-study-v2.png', point:[222,111] },
  rabbit: { file:'rabbit-study-v5.png', point:[187,126] },
  dog: { file:'dog-study-v2.png', point:[187,130] },
  pig: { file:'pig-study-v2.png', point:[186,124] },
  panda: { file:'panda-study-v3.png', point:[186,115] },
}
function oldAnchor(image, clip, bounds) {
  const xs=[],[x0,y0,w]=clip
  for(let y=Math.ceil(bounds.top+(bounds.bottom-bounds.top)*.72);y<=Math.floor(bounds.top+(bounds.bottom-bounds.top)*.86);y++)
    for(let x=Math.ceil(w*.22);x<Math.floor(w*.82);x++)
      if(image.rgba[((y+y0)*image.width+x+x0)*4+3]>=190) xs.push(x)
  return xs.length?median(xs):(bounds.left+bounds.right)/2
}
function repairedState(spec, state) {
  const path='assets/'+spec.file, image=readRgbaPng(resolve(design,path))
  const columns=spec.columns??4,rows=spec.rows??3,cells=findAtlasCells(image,columns,rows)
  const raw=cells.map(cell=>{
    const bounds=box(image,cell.x,cell.y,cell.width,cell.height)
    return {sourceClip:[cell.x,cell.y,cell.width,cell.height],bounds,bodyMedian:cell.x+(bounds.left+bounds.right)/2,baseline:cell.y+bounds.bottom}
  })
  if(spec.registration==='floor'){
    const scale=Math.min(420/median(raw.map(f=>f.bounds.bottom-f.bounds.top+1)),464/Math.max(...raw.map(f=>f.bounds.right-f.bounds.left+1)))
    const frames=raw.map((f,sourceFrame)=>{
      const [cx,cy,w]=f.sourceClip,b=f.bounds,xs=[]
      // The dress hem stays on the floor while the head and shoulders curtsy.
      // Align whole drawings by the lower skirt, preserving intentional bows.
      for(let y=Math.round(b.top+(b.bottom-b.top)*.8);y<=Math.round(b.top+(b.bottom-b.top)*.93);y++)
        for(let x=0;x<w;x++)if(image.rgba[((cy+y)*image.width+cx+x)*4+3]>=190)xs.push(x)
      const anchor=median(xs)
      return {sourceFrame,clip:f.sourceClip,bounds:b,scale,x:256-anchor*scale,y:468-(b.bottom+1)*scale}
    })
    // After the bashful head tilt, settle gently without reopening the mouth
    // for one isolated frame immediately before the neutral loop pose.
    frames[frames.length-2]={...frames[0],sourceFrame:0}
    frames[frames.length-1]={...frames[0],sourceFrame:0}
    const frameDurationsMs=spec.frameDurationsMs
    return {path,width:image.width,height:image.height,columns,rows,sourceFrames:frames.length,registration:'dress-hem-whole-frame',sha256:image.sha256,frames,frameDurationsMs,duration:frameDurationsMs.reduce((a,b)=>a+b,0)/1000}
  }
  const aligned=registerAnatomicalLandmark(image,raw,{point:spec.point,half:[35,19],part:'固定面部中心'})
  const extents=aligned.map(f=>{
    const [cx,cy]=f.sourceClip,[lx,ly]=f.landmark.point,b=f.bounds
    return {left:lx-(cx+b.left),right:cx+b.right-lx,top:ly-(cy+b.top),bottom:cy+b.bottom-ly}
  })
  const scale=Math.min(420/median(extents.map(e=>e.top+e.bottom)),232/Math.max(...extents.flatMap(e=>[e.left,e.right])))
  const faceY=468-Math.max(...extents.map(e=>e.bottom))*scale
  const frames=aligned.map((f,sourceFrame)=>{
    const [cx,cy]=f.sourceClip
    return {sourceFrame,clip:f.sourceClip,bounds:f.bounds,landmark:f.landmark,scale,x:256-(f.landmark.point[0]-cx)*scale,y:faceY-(f.landmark.point[1]-cy)*scale}
  })
  // Reuse the identical complete first drawing for the final settled pose.
  // No character parts or source pixels are spliced, erased or repainted in code.
  if(spec.closeLoop!==false)frames[frames.length-1]={...frames[0],sourceFrame:0}
  const frameDurationsMs=spec.frameDurationsMs??(state==='study'
    ?[1400,140,180,180,180,180,180,180,180,160,160,480]
    :[600,250,250,250,250,300,600,250,250,250,250,400])
  return {path,width:image.width,height:image.height,columns,rows,sourceFrames:frames.length,registration:'anatomical-whole-frame',sha256:image.sha256,frames,frameDurationsMs,duration:frameDurationsMs.reduce((a,b)=>a+b,0)/1000}
}
const characters=config.characters.map(character=>{
  const path='assets/'+sourceFiles[character.id], image=readRgbaPng(resolve(design,path)),stateAtlases={}
  for(let row=0;row<4;row++){
    const frames=Array.from({length:8},(_,col)=>{
      const x=Math.round(col*image.width/8),y=Math.round(row*image.height/4)
      const w=Math.round((col+1)*image.width/8)-x,h=Math.round((row+1)*image.height/4)-y,bounds=box(image,x,y,w,h)
      return {sourceFrame:col,clip:[x,y,w,h],bounds,anchor:oldAnchor(image,[x,y,w,h],bounds)}
    })
    const scale=Math.min(420/median(frames.map(f=>f.bounds.bottom-f.bounds.top+1)),464/Math.max(...frames.map(f=>f.bounds.right-f.bounds.left+1)))
    for(const f of frames){f.scale=scale;f.x=256-f.anchor*scale;f.y=468-(f.bounds.bottom+1)*scale}
    let order=[0,1,2,3,4,5,6,7]
    if(character.id==='bear'&&row===2)order=[1,2,3,4,5,6,7,1]
    // Cat's source frame6 has asymmetric eyes. Replace it with the same
    // complete palms-together pose whose eyes are a matching smiling pair.
    if(character.id==='cat'&&row===3)order=[0,1,2,3,4,2,6,0]
    stateAtlases[states[row]]={path,width:image.width,height:image.height,duration:row===2?4.8:row===3?2.8:3.6,frames:order.map(i=>frames[i])}
  }
  stateAtlases.study=repairedState(studySpecs[character.id],'study')
  if(character.id==='rabbit'){
    stateAtlases.idle=repairedState({file:'rabbit-idle-v7.png',columns:4,rows:4,registration:'floor',frameDurationsMs:[700,240,240,280,280,600,280,380,260,280,400,650,300,500,300,700]},'idle')
    stateAtlases.rest=repairedState({file:'rabbit-rest-v4.png',columns:4,rows:2,point:[243,165],closeLoop:false,frameDurationsMs:Array(8).fill(600)},'rest')
    stateAtlases.celebrate=repairedState({file:'rabbit-celebrate-v5.png',columns:4,rows:2,point:[229,164],closeLoop:false,frameDurationsMs:Array(8).fill(350)},'celebrate')
  }
  const mainPath=character.id==='rabbit'?stateAtlases.idle.path:path
  return {id:character.id,name:character.name,fullName:character.fullName,title:character.title,displayName:character.displayName,itemId:character.itemId,price:300,currency:'小鸭币',ready:false,path:mainPath,sha256:character.id==='rabbit'?stateAtlases.idle.sha256:image.sha256,stateAtlases,descriptions:{
    idle:character.id==='rabbit'?'轻提裙摆，害羞地屈膝致意；起身闻一闻花香，再带着甜甜的笑容看向你。':character.homeZh,
    study:'一爪扶稳书本，另一爪抓住页角，带过书脊、压平，再收手。',
    rest:'放下书本与道具，闭眼小憩，轻轻呼吸。',
    celebrate:'道具放在身侧，空出双手，开心地鼓掌庆祝。'
  }}
})
const catalogPath=resolve(root,'src/rewards/catalog.ts'), baselinePath=resolve(out,'formalCatalogBaseline.sha256')
if(!existsSync(baselinePath))writeFileSync(baselinePath,hash(catalogPath))
const baseline=readFileSync(baselinePath,'utf8').trim()
if(hash(catalogPath)!==baseline)throw Error('Formal catalog changed during preview repair')
const manifest={version:5,revision:'学习动作修正 V5',series:'婚礼花童',draft:true,published:false,price:300,currency:'小鸭币',engine:'whole-painted-frames',sourcePixelsModified:false,characters,formalCatalogSha256:baseline,repairScope:{study:7,catCelebrateSymmetricEyes:true,rabbitBridalGreeting:true,pandaPermanentEyePatches:true,rabbitCostumeAllFourStates:true,rabbitActionsApprovedByUser:true,rabbitStudySingleTorsoConnectedArms:true}}
writeFileSync(resolve(design,'manifest.json'),JSON.stringify(manifest,null,2))
const paths=[...new Set(characters.flatMap(c=>Object.values(c.stateAtlases).map(s=>s.path)))]
const images=Object.fromEntries(paths.map(path=>[path,'data:image/png;base64,'+readFileSync(resolve(design,path)).toString('base64')]))
const template=readFileSync(resolve(root,'scripts/art-preview/wedding-flower.html'),'utf8')
writeFileSync(resolve(design,'动态预览.html'),template.replace('/*WEDDING_DATA*/',`window.weddingData=${JSON.stringify(manifest)};window.weddingImages=${JSON.stringify(images)};`))
writeFileSync(resolve(design,'商品名称与价格.csv'),'\uFEFF伙伴,系列,服装名称,完整商城名称,单价,币种,状态\r\n'+characters.map(c=>`${c.fullName},婚礼花童,${c.title},${c.displayName},300,小鸭币,待预览确认`).join('\r\n'))
writeFileSync(resolve(design,'README.txt'),'婚礼花童｜糯糯学习动作修正 V5\r\n\r\n用浏览器打开“动态预览.html”。HTML内嵌全部当前素材，可单独复制；无需联网或运行小考鸭。\r\n本轮只修正糯糯学习中的上半身结构：单一领口与上身、两只连续连接的手臂；翻页顺序和时长保留通过版。主页、休息、结束及其他六位伙伴共27组状态保持V4。\r\n\r\n每套仍为300小鸭币；未上架、未接入购买、不修改学习存档或余额。\r\n使用内置imagegen；本轮提示词见V5-糯糯学习上半身连接修正提示词.json。脚本只裁切和定位完整原画，不拼接或重绘角色部位。\r\n')
const structure={characters:7,states:28,studyFrames:12,rabbitIdleFrames:16,price:300,published:false,formalCatalogSha256:baseline,sourcePixelsModified:false,assets:paths.map(path=>({path,sha256:hash(resolve(design,path))})),registration:characters.map(c=>({id:c.id,study:c.stateAtlases.study.frames.map(f=>f.landmark),idle:c.id==='rabbit'?c.stateAtlases.idle.registration:undefined}))}
writeFileSync(resolve(out,'structure.json'),JSON.stringify(structure,null,2))
console.log(JSON.stringify({file:resolve(design,'动态预览.html'),revision:5,characters:7,states:28,assets:paths.length,published:false}))
