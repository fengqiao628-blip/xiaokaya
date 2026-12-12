import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'

const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/中世纪小王国-七位伙伴')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const sourceFile=path.join(design,'manifest.json'),source=read(sourceFile)
const backgroundRecord=read(path.join(design,'背景/背景设计与提示词-V1.json'))
assert.equal(source.version,1);assert.equal(source.sourceDesignVersion,3);assert.equal(source.characters.length,7)
assert.equal(hash(sourceFile),backgroundRecord.sourceManifestSha256)
const titles=Object.fromEntries(source.characters.map(c=>[c.id,c.title]))
const approval={approvedAt:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date()),userApproval:'直接上架商城吧，150一套，顺便做一个适配此套装的背景，80一个背景',seriesName:source.series,artApproved:true,backgroundCreationAndPublicationAuthorized:true,userPreviewApproval:false,sourceManifestSha256:hash(sourceFile),outfitPriceEach:150,backgroundPrice:80,titles,backgroundName:'晴光王国庭院',backgroundSha256:backgroundRecord.sha256,sourcePixelsModified:false}
fs.writeFileSync(path.join(design,'商城上架确认-V1.json'),JSON.stringify(approval,null,2)+'\n')
function copy(original,relative){const target=path.join(root,'public',relative);fs.mkdirSync(path.dirname(target),{recursive:true});if(fs.existsSync(target))assert.equal(hash(target),hash(original),'Issued asset differs');else fs.copyFileSync(original,target);return hash(target)}
const convert=f=>({sourceFrame:f.sourceFrame,sourceClip:f.clip,x:f.x-f.clip[0]*f.scale,y:f.y-f.clip[1]*f.scale,scale:f.scale})
const characters=source.characters.map(c=>{
 assert.equal(c.itemId,`medieval-kingdom-${c.id}-v1`)
 const states=Object.fromEntries(Object.entries(c.stateAtlases).map(([state,s])=>{
  const relative=`rewards/medieval-kingdom/v1/${c.id}/${path.basename(s.path)}`,sha256=copy(path.join(design,s.path),relative)
  assert.equal(sha256,s.sha256)
  return[state,{path:relative,sha256,width:s.width,height:s.height,columns:4,rows:state==='study'?5:6,framesPerState:s.frames.length,duration:s.duration,alphaFloor:s.alphaFloor,frameDurationsMs:s.frameDurationsMs,frames:s.frames.map(convert),...(s.intro?{intro:{frameDurationsMs:s.intro.frameDurationsMs,frames:s.intro.frames.map(convert)}}:{})}]
 }))
 return{id:c.id,itemId:c.itemId,name:c.name,title:titles[c.id],descriptions:c.descriptions,states}
})
const manifest={version:1,sourceVersion:3,series:source.series,price:150,approvedAt:approval.approvedAt,artApproved:true,sourceManifestSha256:approval.sourceManifestSha256,sourcePixelsModified:false,characters}
fs.writeFileSync(path.join(root,'src/rewards/medieval-kingdom.manifest.json'),JSON.stringify(manifest,null,2)+'\n')
const bgPath='rewards/backgrounds/v1/medieval-kingdom.png'
assert.equal(copy(backgroundRecord.savedPath,bgPath),backgroundRecord.sha256)
const themesFile=path.join(root,'src/rewards/theme-backgrounds.manifest.json'),themes=read(themesFile)
const entry={key:'medieval-kingdom',series:source.series,name:approval.backgroundName,itemId:'theme-bg-medieval-kingdom-v1',effect:'kingdom',image:bgPath,existing:false,gate:null}
const existing=themes.themes.find(t=>t.key===entry.key)
if(existing)assert.deepEqual(existing,entry);else themes.themes.push(entry)
fs.writeFileSync(themesFile,JSON.stringify(themes,null,2)+'\n')
console.log(JSON.stringify({characters:7,states:28,loopPositions:characters.flatMap(c=>Object.values(c.states)).reduce((n,s)=>n+s.frames.length,0),entryPositions:characters.reduce((n,c)=>n+c.states.study.intro.frames.length,0),sourceFiles:new Set(characters.flatMap(c=>Object.values(c.states).map(s=>s.path))).size,outfitPrice:150,backgroundPrice:80,sourcePixelsModified:false},null,2))
