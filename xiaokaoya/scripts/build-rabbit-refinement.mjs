import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {readRgbaPng,box} from './companion-png.mjs'
import {registerAnatomicalLandmark} from './classical-europe-landmarks.mjs'
const root=path.resolve(import.meta.dirname,'..'),reports={}
const states={}
const specs={
 idle:{columns:4,rows:2,scale:1.05,face:0.41,order:[0,1,2,3,4,5,6,7,0],timings:[220,180,180,180,200,220,200,200,420]},
 study:{columns:3,rows:4,scale:1.18,face:0.43,order:[0,1,2,3,4,5,6,7,8,9,10,11,0],timings:[1400,140,180,180,180,180,180,180,180,160,160,480,600]},
 rest:{columns:4,rows:2,scale:1.05,face:0.50,order:[0,1,2,3,4,5,6,7,0],timings:[600,600,600,600,600,600,600,600,600]},
 celebrate:{columns:4,rows:2,scale:1.05,face:0.40,order:[0,1,2,3,2,1,0,0],timings:[300,300,300,500,300,300,300,500]},
}
for(const [state,spec]of Object.entries(specs)){
 const relative=`rewards/midautumn/rabbit-refined-v1/${state}.png`,image=readRgbaPng(path.join(root,'public',relative))
 const cells=Array.from({length:spec.columns*spec.rows},(_,index)=>{
  const col=index%spec.columns,row=Math.floor(index/spec.columns),x=Math.round(col*image.width/spec.columns),y=Math.round(row*image.height/spec.rows)
  const width=Math.round((col+1)*image.width/spec.columns)-x,height=Math.round((row+1)*image.height/spec.rows)-y
  const bounds=box(image,x,y,width,height)
  return{sourceFrame:index,sourceClip:[x,y,width,height],bounds,bodyMedian:x+(bounds.left+bounds.right)/2,baseline:y+bounds.bottom}
 })
 const first=cells[0],b=first.bounds
 const point=[Math.round(first.bodyMedian),Math.round(b.top+(b.bottom-b.top)*spec.face)]
 const registered=registerAnatomicalLandmark(image,cells,{point,half:[26,20],part:'固定面部与耳根'})
 const extents=registered.map(f=>{const[x,y]=f.sourceClip,[cx,cy]=f.landmark.point;return{left:cx-x-f.bounds.left,right:x+f.bounds.right+1-cx,top:cy-y-f.bounds.top,bottom:y+f.bounds.bottom+1-cy}})
 const scale=Math.min(spec.scale,230/Math.max(...extents.flatMap(e=>[e.left,e.right])),442/(Math.max(...extents.map(e=>e.top))+Math.max(...extents.map(e=>e.bottom))))
 const faceY=472-Math.max(...extents.map(e=>e.bottom))*scale
 const raw=registered.map(f=>({sourceClip:f.sourceClip,x:256-f.landmark.point[0]*scale,y:faceY-f.landmark.point[1]*scale,scale}))
 const frames=spec.order.map(index=>({...raw[index]}))
 assert.equal(frames.length,spec.timings.length)
 for(const [index,f]of frames.entries()){
  const original=cells[spec.order[index]],bb=original.bounds,[cx,cy]=original.sourceClip
  assert.ok((cx+bb.left)*scale+f.x>=12&&(cx+bb.right+1)*scale+f.x<=500)
  assert.ok((cy+bb.top)*scale+f.y>=20&&(cy+bb.bottom+1)*scale+f.y<=473)
 }
 states[state]={path:relative,width:image.width,height:image.height,columns:spec.columns,rows:spec.rows,framesPerState:frames.length,duration:spec.timings.reduce((a,b)=>a+b,0)/1000,frameDurationsMs:spec.timings,alphaFloor:8/255,frames}
 reports[state]={sha256:image.sha256,sourceFrames:cells.length,playbackFrames:frames.length,order:spec.order,scale,faceY,registered:registered.map(f=>({sourceFrame:f.sourceFrame,landmark:f.landmark,bounds:f.bounds})),sourcePixelsModified:false,loopEndpointsIdentical:JSON.stringify(frames[0])===JSON.stringify(frames.at(-1))}
}
fs.writeFileSync(path.join(root,'src/rewards/midautumn-rabbit-refined.manifest.json'),JSON.stringify({revision:'rabbit-refined-v1',itemId:'midautumn-rabbit-v2',states},null,2)+'\n')
fs.writeFileSync(path.join(root,'.runtime/rabbit-refinement/registration.json'),JSON.stringify(reports,null,2)+'\n')
console.log(JSON.stringify(Object.fromEntries(Object.entries(reports).map(([s,r])=>[s,{source:r.sourceFrames,playback:r.playbackFrames,scale:r.scale,landmarkMaxRms:Math.max(...r.registered.map(f=>f.landmark.rms)),loopJoin:r.loopEndpointsIdentical}]))))
