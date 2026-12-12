import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/锦绣明风-七位伙伴')
const specs=JSON.parse(fs.readFileSync(path.join(design,'动作分镜设计-V1.json'),'utf8'))
const revise=s=>s.replaceAll('中世纪小王国','锦绣明风').replaceAll('medieval-kingdom','jinxiu-ming').replaceAll('medievalKingdom','jinxiuMing').replaceAll('MEDIEVAL_KINGDOM','JINXIU_MING').replaceAll('medievalAlpha','jinxiuAlpha').replaceAll('王国动作','明风动作').replaceAll('sourceDesignVersion:3','sourceDesignVersion:1').replaceAll('设计配置与完整提示词-V3.json','设计配置与完整提示词-V1.json').replaceAll('2026-12-11','2026-12-12')
let recipe=fs.readFileSync(path.join(root,'scripts/prepare-medieval-kingdom-preview.mjs'),'utf8');recipe=recipe.slice(recipe.indexOf('const book='))
recipe=revise(recipe).replaceAll('USER-APPROVED MEDIEVAL KINGDOM V3','USER-APPROVED JINXIU MING V1').replaceAll('exact approved V3 MEDIEVAL costumes','exact approved V1 MING-INSPIRED costumes').replaceAll('HOME MEDIEVAL ROLE ACTION','HOME MING ROLE ACTION').replaceAll('gold CROWN cover motif','gold PLUM-BLOSSOM cover motif').replaceAll('${book}','${s.book??book}').replace("const s=specs[c.id]","const s=specs[c.id]\n const entryLabels=s.entryLabels").replace("identity:s.identity,parking:s.parking,","identity:s.identity,parking:s.parking,entryLabels,").replace("study:'先将随身道具放稳在身侧小桌，再扶住同一本书，捏页、抬页、越过书脊、抚平并沿书边收手。'","study:s.studyDescription??'先将随身道具放稳在身侧小桌，再扶住同一本书，捏页、抬页、越过书脊、抚平并沿书边收手。'")
const prefix="import fs from 'node:fs'\nimport path from 'node:path'\nimport crypto from 'node:crypto'\nconst root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/锦绣明风-七位伙伴'),runtime=path.join(root,'.runtime/jinxiu-ming-v1')\nconst original=JSON.parse(fs.readFileSync(path.join(design,'设计配置与完整提示词-V1.json'),'utf8'))\nconst reference='锦绣明风-七位伙伴-服装设计V1.png'\nconst specs="+JSON.stringify(specs,null,2)+"\n"
fs.writeFileSync(path.join(root,'scripts/prepare-jinxiu-ming-preview.mjs'),prefix+recipe)
for(const name of ['build','check']){
 let script=revise(fs.readFileSync(path.join(root,'scripts/'+name+'-medieval-kingdom-preview.mjs'),'utf8'))
 if(name==='build')script=script.replace("const labels=['拿稳随身道具'","const labels=c.entryLabels??['拿稳随身道具'")
 fs.writeFileSync(path.join(root,'scripts/'+name+'-jinxiu-ming-preview.mjs'),script)
}
for(const [source,target]of [['save-medieval-kingdom-sources.mjs','save-jinxiu-ming-sources.mjs'],['inspect-medieval-kingdom-motion.mjs','inspect-jinxiu-ming-motion.mjs']])
 fs.writeFileSync(path.join(root,'scripts',target),revise(fs.readFileSync(path.join(root,'scripts',source),'utf8')))
console.log('Prepared Jinxiu Ming seven roles, same-book exception, 14 prompts and offline preview tools')

