import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'

const root=path.resolve(import.meta.dirname,'..')
const directory=path.join(root,'docs/design/糯糯玉兔捣药-灵动版V2')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const approved=read(path.join(directory,'四态预览.manifest.json'))
const registration=read(path.join(directory,'动作对位记录.json'))
const preview=read(path.join(directory,'预览检查.json'))
assert.equal(approved.revision,'rabbit-expressive-v2-preview')
assert.deepEqual(preview.errors,[])
assert.deepEqual(Object.keys(approved.states).sort(),['celebrate','idle','rest','study'])
for(const[state,sheet]of Object.entries(approved.states)){
 const file=path.join(root,'public',sheet.path)
 const sha256=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
 assert.equal(sha256,registration[state].sha256,`Approved ${state} image changed`)
 assert.equal(preview.coverage[state].poses,sheet.framesPerState)
 assert.equal(sheet.frames.length,sheet.frameDurationsMs.length)
 assert.equal(sheet.frameDurationsMs.reduce((a,b)=>a+b,0),Math.round(sheet.duration*1000))
 assert.deepEqual(sheet.frames[0],sheet.frames.at(-1))
 assert.equal(registration[state].faceRegistration,false)
}
const manifest={...approved,revision:'rabbit-expressive-v2',published:true}
fs.writeFileSync(path.join(root,'src/rewards/midautumn-rabbit-expressive.manifest.json'),JSON.stringify(manifest,null,2)+'\n')
fs.writeFileSync(path.join(root,'.runtime/rabbit-expressive-v2/promotion.json'),JSON.stringify({
 approvedByUser:true,approvedDate:'2026-12-10',itemId:approved.itemId,source:'docs/design/糯糯玉兔捣药-灵动版V2/四态预览.manifest.json',
 sourcePoses:52,playbackPositions:56,states:Object.fromEntries(Object.entries(registration).map(([s,r])=>[s,{sha256:r.sha256,sourcePixelsModified:false,lowerBodyAnchor:true,faceRegistration:false}])),
},null,2)+'\n')
console.log('Promoted the approved four-state preview unchanged: 52 drawn poses, 56 playback positions')
