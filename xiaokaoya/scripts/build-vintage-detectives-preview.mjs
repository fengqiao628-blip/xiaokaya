import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng,box} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
import {registerAnatomicalLandmark} from './classical-europe-landmarks.mjs'

const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/复古侦探社-七位伙伴'),out=path.join(root,'.runtime/vintage-detectives-v1')
const config=JSON.parse(fs.readFileSync(path.join(design,'动作配置与提示词.json'),'utf8'))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const formalCatalogSha256=hash(path.join(root,'src/rewards/catalog.ts'))
assert.equal(formalCatalogSha256,fs.readFileSync(path.join(out,'formal-catalog.sha256'),'utf8'))
const median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)]
const timings={idle:[650,180,180,100,160,240,350,350],study:[1450,550,110,160,160,160,170,170,170,160,160,500],rest:Array(8).fill(550),celebrate:[500,200,240,240,200,240,240,440]}
const phaseLabels=['静静阅读','视线扫读','双眼眨眼','捏住页角','抬起书页','继续抬页','书页竖起','越过书脊','书页落下','抚平纸面','沿书边收手','阅读新页','循环衔接']
const registration={}
function register(image,cells,state,key){
 const raw=cells.map((cell,sourceFrame)=>{
  const b=box(image,cell.x,cell.y,cell.width,cell.height),xs=[]
  assert.ok(b.left>=2&&b.top>=2&&b.right<cell.width-2&&b.bottom<cell.height-2,`${key}/${sourceFrame}: clipped pose`)
  for(let y=Math.round(b.top+(b.bottom-b.top)*.13);y<Math.round(b.top+(b.bottom-b.top)*.36);y++)
   for(let x=0;x<cell.width;x++)if(image.rgba[((cell.y+y)*image.width+cell.x+x)*4+3]>=170)xs.push(x)
  const head=xs.length?median(xs):(b.left+b.right)/2,lower=[]
  for(let y=Math.round(b.top+(b.bottom-b.top)*.75);y<Math.round(b.top+(b.bottom-b.top)*.94);y++)
   for(let x=Math.max(0,Math.floor(head-cell.width*.24));x<Math.min(cell.width,Math.ceil(head+cell.width*.24));x++)
    if(image.rgba[((cell.y+y)*image.width+cell.x+x)*4+3]>=170)lower.push(x)
  return {sourceFrame,sourceClip:[cell.x,cell.y,cell.width,cell.height],bounds:b,bodyMedian:cell.x+(lower.length?median(lower):head),baseline:cell.y+b.bottom}
 })
 const first=raw[0],b=first.bounds,[cx,cy,cw,ch]=first.sourceClip
 const point=[Math.round(first.bodyMedian),Math.round(cy+b.top+(b.bottom-b.top)*.88)]
 const matched=registerAnatomicalLandmark(image,raw,{point,half:[Math.max(14,Math.round(cw*.075)),Math.max(9,Math.round(ch*.045))],part:'下身衣料/椅座与足部；保留表情'})
 const extents=matched.map(f=>{
  const[x,y]=f.sourceClip,[lx,ly]=f.landmark.point,b=f.bounds
  return {left:lx-x-b.left,right:x+b.right+1-lx,top:ly-y-b.top,bottom:y+b.bottom+1-ly}
 })
 const left=Math.max(...extents.map(e=>e.left)),right=Math.max(...extents.map(e=>e.right)),top=Math.max(...extents.map(e=>e.top)),bottom=Math.max(...extents.map(e=>e.bottom))
 const scale=Math.min((state==='rest'?400:420)/(top+bottom),470/(left+right))
 const anchorX=256+(left-right)*scale/2,anchorY=474-bottom*scale
 const frames=matched.map(f=>({sourceFrame:f.sourceFrame,clip:f.sourceClip,bounds:f.bounds,landmark:f.landmark,scale,x:anchorX-(f.landmark.point[0]-f.sourceClip[0])*scale,y:anchorY-(f.landmark.point[1]-f.sourceClip[1])*scale}))
 for(const f of frames){assert.ok(f.bounds.left*scale+f.x>=12&&(f.bounds.right+1)*scale+f.x<=500);assert.ok(f.bounds.top*scale+f.y>=20&&(f.bounds.bottom+1)*scale+f.y<=476)}
 registration[key]={scale,anchorX,anchorY,faceRegistration:false,sourcePixelsModified:false,frames:matched.map(f=>({sourceFrame:f.sourceFrame,bounds:f.bounds,landmark:f.landmark}))}
 return frames
}
const characters=config.characters.map(c=>{
 const base=readRgbaPng(path.join(design,c.baseFile)),study=readRgbaPng(path.join(design,c.studyFile))
 const idle=c.idleFile?readRgbaPng(path.join(design,c.idleFile)):null
 const baseCells=findAtlasCells(base,4,6),studyCells=findAtlasCells(study,4,5),idleCells=idle?findAtlasCells(idle,c.idleColumns??4,c.idleRows??2):null,stateAtlases={}
 for(const state of ['idle','study','rest','celebrate']){
  const separateIdle=state==='idle'&&idle
  const image=state==='study'?study:separateIdle?idle:base,index={idle:0,rest:8,celebrate:16}[state]
  const cells=state==='study'?studyCells:separateIdle?idleCells:baseCells.slice(index,index+8)
  const registered=register(image,cells,state,c.id+'/'+state)
  let frames=state==='study'?registered.slice(8):registered
  let sourceSelection=frames.map((_,i)=>i)
  if(state==='rest'&&c.restFrameSelection)sourceSelection=c.restFrameSelection
  if(state==='idle'&&c.idleFrameSelection)sourceSelection=c.idleFrameSelection
  frames=sourceSelection.map(i=>structuredClone(frames[i]))
  const ms=state==='idle'&&c.idleFrameDurationsMs?[...c.idleFrameDurationsMs]:sourceSelection.map(i=>timings[state][i])
  frames.push(structuredClone(frames[0]));ms.push(state==='study'?700:state==='rest'?800:state==='idle'?350:500)
  const sheet={path:state==='study'?c.studyFile:separateIdle?c.idleFile:c.baseFile,width:image.width,height:image.height,sha256:image.sha256,alphaFloor:8/255,frames,frameDurationsMs:ms,duration:ms.reduce((a,b)=>a+b,0)/1000}
  if(state==='study'){
   const introSelection=c.introFrameSelection??[0,1,2,3,4,5,6,7]
   const labels=c.id==='cat'?['拿稳原有线索本','将铅笔移向笔槽','铅笔接触支撑','确认放稳铅笔','空爪收回书边','双爪扶稳原书','开始看书','进入阅读']:['拿稳随身道具','移向身侧小桌','道具接触桌面','放稳后保持支撑','空爪沿原路收回','双爪扶住课本','翻开同一本书','进入阅读']
   sheet.intro={frames:introSelection.map(i=>registered[i]),frameDurationsMs:introSelection.map(()=>350),labels:introSelection.map(i=>labels[i])}
   sheet.phaseLabels=phaseLabels
  }
  assert.deepEqual(sheet.frames[0],sheet.frames.at(-1));stateAtlases[state]=sheet
 }
 return {id:c.id,name:c.name,fullName:c.fullName,title:c.title,instrument:c.role,itemId:c.itemId,displayName:`${c.name} · 复古侦探社 · ${c.title}`,ready:false,price:null,descriptions:c.stateDescriptions,stateAtlases}
})
const manifest={version:config.version??1,revision:config.revision??'侦探四态预览V1',series:'复古侦探社',sourceDesignVersion:2,defaultPet:config.defaultPet??'duck',previewFile:config.previewFile??'动态预览.html',draft:true,published:false,price:null,sourcePixelsModified:false,formalCatalogSha256,characters}
fs.writeFileSync(path.join(design,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
fs.writeFileSync(path.join(out,'registration.json'),JSON.stringify(registration,null,2)+'\n')
const paths=[...new Set(characters.flatMap(c=>Object.values(c.stateAtlases).map(s=>s.path)))]
const images=Object.fromEntries(paths.map(p=>[p,'data:image/png;base64,'+fs.readFileSync(path.join(design,p)).toString('base64')]))
const reference='data:image/png;base64,'+fs.readFileSync(path.join(design,config.reference)).toString('base64')
let html=fs.readFileSync(path.join(root,'scripts/art-preview/city-shopkeepers.html'),'utf8').replaceAll('城市小店员','复古侦探社').replaceAll('cityShopkeepers','vintageDetectives').replaceAll('CITY_SHOPKEEPERS','VINTAGE_DETECTIVES').replaceAll('小店动作','侦探动作').replaceAll('十二帧翻书','完整翻书过程')
html=html.replace('<body><main>','<body><svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="detectiveAlpha" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="1.0323886639676114" intercept="-0.032388663967611336"/></feComponentTransfer></filter></defs></svg><main>')
html=html.replace('</style>','canvas{filter:url(#detectiveAlpha)}</style>')
html=html.replace("if(!f)return;const ctx=canvas.getContext('2d');","if(!f)return;const key=item.id+'/'+state+'/'+intro+'/'+index;if(canvas.dataset.renderKey===key)return;canvas.dataset.renderKey=key;const ctx=canvas.getContext('2d');")
html=html.replace("canvas.dataset.phase=intro?'intro':'loop'","canvas.dataset.phase=intro?'intro':'loop';canvas.dataset.sourceFrame=String(f.sourceFrame)")
html=html.replace("get('pet')||'duck'","get('pet')||(data.defaultPet||'duck')")
html=html.replace('/*VINTAGE_DETECTIVES_DATA*/',`window.vintageDetectivesData=${JSON.stringify(manifest)};window.vintageDetectivesImages=${JSON.stringify(images)};window.vintageDetectivesReference=${JSON.stringify(reference)};`)
assert.ok(!html.includes('/*VINTAGE_DETECTIVES_DATA*/'))
fs.writeFileSync(path.join(design,manifest.previewFile),html)
const drawnSourcePoses=config.characters.reduce((n,c)=>n+(c.idleFile?(c.idleColumns??4)*(c.idleRows??2):0),308)
const structure={characters:7,states:28,sourceAtlases:paths.length,drawnSourcePoses,loopPositions:characters.reduce((sum,c)=>sum+Object.values(c.stateAtlases).reduce((n,s)=>n+s.frames.length,0),0),entryPositions:characters.reduce((sum,c)=>sum+c.stateAtlases.study.intro.frames.length,0),published:false,price:null,formalCatalogSha256,sourcePixelsModified:false,assets:paths.map(p=>({path:p,sha256:hash(path.join(design,p))}))}
fs.writeFileSync(path.join(out,'structure.json'),JSON.stringify(structure,null,2)+'\n')
console.log(JSON.stringify(structure,null,2))
