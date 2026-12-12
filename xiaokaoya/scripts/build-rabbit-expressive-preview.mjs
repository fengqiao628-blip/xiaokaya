import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {readRgbaPng, box} from './companion-png.mjs'
import {registerAnatomicalLandmark} from './classical-europe-landmarks.mjs'

// A review candidate only: never writes catalog, installed app, or the V1 manifest.
const root = path.resolve(import.meta.dirname, '..')
const directory = path.join(root, 'docs/design/糯糯玉兔捣药-灵动版V2')
const reportDirectory = path.join(root, '.runtime/rabbit-expressive-v2')
const states = {}, report = {}
const specs = {
  idle: {file:'idle.png', columns:4, rows:3, height:420, anchor:.88, half:[35,15], timings:[550,140,90,100,130,100,220,140,500,350,350,400], labels:['专注捣药','轻提药杵','轻合眼睑','双眼眨眼','睁眼下压','轻轻下落','轻触药臼 · 笑眼','放松回弹','抬眼回应','开心微笑','视线回到药臼','恢复专注']},
  study: {file:'study-page-v2.png', columns:4, rows:4, height:410, anchor:.88, half:[30,13], timings:[1450,550,110,900,160,130,140,140,160,140,140,160,160,170,550,850], labels:['看书','扫读','双眼眨眼','继续阅读','捏住页角','抬起书页','弧形抬页','越过书脊前','书页直立','越过书脊','引导落页','放平书页','抚平纸面','沿书边收手','满意笑眼','阅读新页']},
  rest: {file:'rest.png', columns:4, rows:3, height:370, anchor:.94, half:[42,12], timings:[600,400,400,400,350,400,400,400,400,400,400,450], labels:['放松入睡','缓缓吸气','舒缓呼吸','吸气','轻轻舒气','睡梦微笑','缓缓呼气','呼气','肩部放松','安静睡眠','放松睡脸','回到平稳呼吸']},
  celebrate: {file:'celebrate.png', columns:4, rows:3, height:420, anchor:.87, half:[30,14], timings:[650,110,150,150,100,110,150,150,100,250,300,600], labels:['开心回应','双手靠近','轻轻鼓掌 · 笑眼','双手分开','开心睁眼','再次靠近','第二次鼓掌','笑着松开','笑意收敛','温柔回应','双手放松','回到开心待机']},
}
for (const [state,spec] of Object.entries(specs)) {
  const relative = `rewards/midautumn/rabbit-expressive-v2/${spec.file}`
  const image = readRgbaPng(path.join(root,'public',relative))
  const cells = Array.from({length:spec.columns*spec.rows},(_,index)=>{
    const col=index%spec.columns, row=Math.floor(index/spec.columns)
    const x=Math.round(col*image.width/spec.columns), y=Math.round(row*image.height/spec.rows)
    const w=Math.round((col+1)*image.width/spec.columns)-x, h=Math.round((row+1)*image.height/spec.rows)-y
    const bounds=box(image,x,y,w,h)
    assert.ok(bounds.left>4 && bounds.top>4 && bounds.right<w-4 && bounds.bottom<h-4, `${state} ${index}: clipped art`)
    return {sourceFrame:index,sourceClip:[x,y,w,h],bounds,bodyMedian:x+(bounds.left+bounds.right)/2,baseline:y+bounds.bottom}
  })
  const first=cells[0], b=first.bounds
  // Match the skirt hem/cushion, allowing the face and ears to retain their acting.
  const point=[Math.round(first.bodyMedian), Math.round(b.top+(b.bottom-b.top)*spec.anchor)]
  const registered=registerAnatomicalLandmark(image,cells,{point,half:spec.half,part:state==='rest'?'软垫下沿':'裙摆下部'})
  const extents=registered.map(f=>{
    const [x,y]=f.sourceClip,[cx,cy]=f.landmark.point
    return {left:cx-x-f.bounds.left,right:x+f.bounds.right+1-cx,top:cy-y-f.bounds.top,bottom:y+f.bounds.bottom+1-cy}
  })
  const top=Math.max(...extents.map(e=>e.top)), bottom=Math.max(...extents.map(e=>e.bottom))
  const scale=Math.min(spec.height/(top+bottom),226/Math.max(...extents.flatMap(e=>[e.left,e.right])))
  const anchorY=472-bottom*scale
  const raw=registered.map(f=>({sourceClip:f.sourceClip,x:256-f.landmark.point[0]*scale,y:anchorY-f.landmark.point[1]*scale,scale}))
  const order=[...raw.keys(),0], timings=[...spec.timings,300]
  const frames=order.map(i=>raw[i])
  for (const [index,frame] of raw.entries()) {
    const {bounds:bb,sourceClip:[x,y]}=cells[index]
    assert.ok((x+bb.left)*scale+frame.x>=12 && (x+bb.right+1)*scale+frame.x<=500)
    assert.ok((y+bb.top)*scale+frame.y>=20 && (y+bb.bottom+1)*scale+frame.y<=473)
  }
  states[state]={path:relative,width:image.width,height:image.height,columns:spec.columns,rows:spec.rows,framesPerState:frames.length,duration:timings.reduce((a,b)=>a+b,0)/1000,frameDurationsMs:timings,alphaFloor:8/255,frames,poseLabels:[...spec.labels,'循环衔接']}
  report[state]={sha256:image.sha256,sourceFrames:cells.length,playbackFrames:frames.length,scale,anchorY,order,registration:registered.map(f=>({sourceFrame:f.sourceFrame,bounds:f.bounds,landmark:f.landmark})),sourcePixelsModified:false,faceRegistration:false,loopEndpointsIdentical:JSON.stringify(frames[0])===JSON.stringify(frames.at(-1))}
}
const manifest={revision:'rabbit-expressive-v2-preview',itemId:'midautumn-rabbit-v2',published:false,states}
fs.mkdirSync(directory,{recursive:true}); fs.mkdirSync(reportDirectory,{recursive:true})
fs.writeFileSync(path.join(directory,'四态预览.manifest.json'),JSON.stringify(manifest,null,2)+'\n')
fs.writeFileSync(path.join(reportDirectory,'registration.json'),JSON.stringify(report,null,2)+'\n')

const previewStates=Object.fromEntries(Object.entries(states).map(([state,sheet])=>[state,{...sheet,path:path.relative(directory,path.join(root,'public',sheet.path)).replaceAll('\\','/')}]))
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>糯糯 · 玉兔捣药 · 灵动版 V2</title><style>
*{box-sizing:border-box}body{margin:0;background:#faf7f1;color:#4b3d50;font:16px/1.6 system-ui,sans-serif}main{max-width:1320px;margin:auto;padding:28px}h1{font-size:25px;margin:0 0 8px}p{color:#786a7b;margin:0 0 16px}.controls{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:24px}button{font:inherit;border:1px solid #cbbdd1;color:inherit;background:#fff;border-radius:10px;padding:8px 16px;cursor:pointer}.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}article{background:#fff;border:1px solid #ded3e2;border-radius:16px;padding:14px}h2{font-size:18px;margin:0;text-align:center}svg{display:block;width:100%;aspect-ratio:1}.frame{display:block;text-align:center;font-size:13px;color:#786a7b;min-height:42px}.film{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:18px 0}.film figure{margin:0;border:1px solid #ded3e2;border-radius:10px;background:#fff;padding:6px}.film figcaption{text-align:center;font-size:12px}details{margin-top:18px}summary{cursor:pointer;font-weight:600;padding:10px}body.dark{background:#212a3d;color:#f4edf6}body.dark article,body.dark button,body.dark .film figure{background:#303b52;border-color:#59627a}body.dark p,body.dark .frame{color:#d8cfe2}@media(max-width:750px){main{padding:16px}.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.film{grid-template-columns:repeat(2,minmax(0,1fr))}h1{font-size:21px}}
</style><main><h1>糯糯 · 玉兔捣药 · 灵动版 V2</h1><p>眨眼、笑眼、专注视线和轻柔动作重新配合。四种状态可同时观看，也可以展开逐帧检查。</p><div class="controls"><button id="pause">暂停</button><button id="slow">半速播放</button><button id="theme">切换明暗</button><button id="restart">从头播放</button><button id="step">前进一帧</button></div><div class="cards"></div><div id="films"></div></main><script>
const sheets=${JSON.stringify(previewStates)},labels={idle:'主页 · 轻轻捣药',study:'学习 · 专注翻书',rest:'休息 · 安心入睡',celebrate:'结束 · 开心鼓掌'};let paused=false,rate=1,elapsed=0,last=performance.now();const cards={};
function svg(sheet,index,id){const f=sheet.frames[index],c=f.sourceClip;return '<svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" data-frame="'+index+'"><defs><clipPath id="c'+id+'"><rect x="'+c[0]+'" y="'+c[1]+'" width="'+c[2]+'" height="'+c[3]+'"/></clipPath><filter id="a'+id+'" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="'+1/(1-sheet.alphaFloor)+'" intercept="'+(-sheet.alphaFloor/(1-sheet.alphaFloor))+'"/></feComponentTransfer></filter></defs><g transform="translate('+f.x+' '+f.y+') scale('+f.scale+')" clip-path="url(#c'+id+')"><image href="'+sheet.path+'" width="'+sheet.width+'" height="'+sheet.height+'" filter="url(#a'+id+')"/></g></svg>'}
for(const[state,sheet]of Object.entries(sheets)){const card=document.createElement('article');card.dataset.state=state;card.innerHTML='<h2>'+labels[state]+'</h2><div class="stage"></div><small class="frame"></small>';document.querySelector('.cards').append(card);cards[state]={card,index:-1};const detail=document.createElement('details');detail.id='film-'+state;detail.innerHTML='<summary>'+labels[state]+'：逐帧查看</summary><div class="film">'+sheet.frames.map((_,i)=>'<figure>'+svg(sheet,i,state+'-'+i)+'<figcaption>'+(i+1)+' · '+sheet.poseLabels[i]+'</figcaption></figure>').join('')+'</div>';document.getElementById('films').append(detail)}
function frameAt(sheet,ms){let t=ms%(sheet.duration*1000);for(let i=0;i<sheet.frameDurationsMs.length;i++){if(t<sheet.frameDurationsMs[i])return i;t-=sheet.frameDurationsMs[i]}return 0}
function draw(){for(const[state,sheet]of Object.entries(sheets)){const index=frameAt(sheet,elapsed);if(cards[state].index!==index){cards[state].card.querySelector('.stage').innerHTML=svg(sheet,index,state);cards[state].card.querySelector('.frame').textContent=sheet.poseLabels[index];cards[state].index=index}}}
function tick(now){if(!paused)elapsed+=(now-last)*rate;last=now;draw();requestAnimationFrame(tick)}draw();requestAnimationFrame(tick);document.getElementById('pause').onclick=()=>{paused=!paused;document.getElementById('pause').textContent=paused?'继续':'暂停'};document.getElementById('slow').onclick=()=>{rate=rate===1?.5:1;document.getElementById('slow').textContent=rate===.5?'恢复原速':'半速播放'};document.getElementById('theme').onclick=()=>document.body.classList.toggle('dark');document.getElementById('restart').onclick=()=>{elapsed=0;paused=false;last=performance.now();document.getElementById('pause').textContent='暂停';draw()};document.getElementById('step').onclick=()=>{paused=true;document.getElementById('pause').textContent='继续';const next=Object.values(sheets).map(sheet=>{const frame=frameAt(sheet,elapsed),within=elapsed%(sheet.duration*1000);return sheet.frameDurationsMs.slice(0,frame+1).reduce((a,b)=>a+b,0)-within});elapsed+=Math.min(...next)+.1;draw()};window.rabbitExpressive={sheets,get elapsed(){return elapsed},get paused(){return paused},get rate(){return rate},seek(ms){paused=true;elapsed=ms;document.getElementById('pause').textContent='继续';draw()}};
</script></html>`
const preview=path.join(directory,'双击预览糯糯灵动四态V2.html')
fs.writeFileSync(preview,html)
console.log(JSON.stringify({preview,states:Object.fromEntries(Object.entries(report).map(([s,r])=>[s,{poses:r.sourceFrames,scale:r.scale,lowerBodyRms:Math.max(...r.registration.map(f=>f.landmark.rms))}]))},null,2))
