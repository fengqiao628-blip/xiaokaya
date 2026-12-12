import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..')
const configFile=path.join(root,'docs/design/花间小园丁-七位伙伴/动作配置与提示词.json')
const config=JSON.parse(fs.readFileSync(configFile,'utf8'))
config.characters.find(c=>c.id==='cat').frameSelection.celebrate=[1,2,3,4,5,6,7,1]
config.characters.find(c=>c.id==='cat').eyeSelectionNote='结束剔除第1个单眼眨眼源姿势，仅使用其余双眼一致的连贯鼓掌姿势。休息复用第1个双眼闭合源姿势。'
config.characters.find(c=>c.id==='bear').home='一爪扶稳育苗盒，另一爪用小铲松土、轻轻整理栽培土。'
fs.writeFileSync(configFile,JSON.stringify(config,null,2)+'\n')
const file=path.join(root,'scripts/build-garden-preview.mjs')
let builder=fs.readFileSync(file,'utf8')
builder=builder.replace(/const homeDescriptions = \{[\s\S]*?\n\}/,'const homeDescriptions = '+JSON.stringify(Object.fromEntries(config.characters.map(c=>[c.id,c.home])),null,2))
builder=builder.replace('园艺工具安放在身侧，合上书本，双爪放松，全程闭眼小憩。','园艺工具安放在身侧，双爪轻扶书本，全程闭眼小憩。')
fs.writeFileSync(file,builder)
console.log(JSON.stringify({catWinkPoseExcluded:true,quietRestForAll:true}))
