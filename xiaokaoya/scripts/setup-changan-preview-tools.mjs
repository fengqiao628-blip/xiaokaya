import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..')
const revise=s=>s.replaceAll('复古侦探社','长安游园会').replaceAll('vintage-detectives','changan-garden').replaceAll('vintageDetectives','changanGarden').replaceAll('VINTAGE_DETECTIVES','CHANGAN_GARDEN').replaceAll('detectiveAlpha','changanAlpha').replaceAll('侦探四态预览V1','长安游园四态预览V1').replaceAll('侦探动作','游园动作')
let build=revise(fs.readFileSync(path.join(root,'scripts/build-vintage-detectives-preview.mjs'),'utf8'))
build=build.replace(/const labels=c\.id==='cat'\?[^\n]*/,"const labels=['拿稳随身道具','移向身侧小桌','道具接触支撑','放稳后仍保持接触','空爪沿原路收回','双爪扶住同一本书','打开书本','进入阅读']")
build=build.replace('sourceDesignVersion:2','sourceDesignVersion:1')
fs.writeFileSync(path.join(root,'scripts/build-changan-garden-preview.mjs'),build)
fs.writeFileSync(path.join(root,'scripts/check-changan-garden-preview.mjs'),revise(fs.readFileSync(path.join(root,'scripts/check-vintage-detectives-preview.mjs'),'utf8')))
const file=path.join(root,'docs/design/长安游园会-七位伙伴/动作配置与提示词.json'),config=JSON.parse(fs.readFileSync(file,'utf8'))
config.characters.find(c=>c.id==='cat').baseFile='assets/cat-base-v2.png'
config.characters.find(c=>c.id==='panda').baseFile='assets/panda-base-v2.png'
config.characters.find(c=>c.id==='cat').restFrameSelection=[0,1,2,4,5,6,7]
config.characters.find(c=>c.id==='bear').restFrameSelection=[0,2,3,4,5,6,7]
config.characters.find(c=>c.id==='rabbit').restFrameSelection=[0,1,2,4,5,6,7]
fs.writeFileSync(file,JSON.stringify(config,null,2)+'\n')
console.log('Prepared native registration, offline viewer and motion checks; inconsistent rest eye poses excluded')
