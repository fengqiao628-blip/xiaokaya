import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v6')
fs.mkdirSync(out,{recursive:true})
const get=f=>fs.readFileSync(path.join(root,f),'utf8')
const save=(f,s)=>{const file=path.join(root,f);if(!fs.existsSync(file))fs.writeFileSync(file,s)}
for(const f of ['manifest.json','动作配置与提示词.json','动态预览.html']){const target=path.join(out,'before-'+f);if(!fs.existsSync(target))fs.copyFileSync(path.join(design,f),target)}
const config=JSON.parse(get('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V5.json'))
config.revision='阿鸭园艺靴 V6';config.gazeRevision=6
const duck=config.characters.find(c=>c.id==='duck')
duck.baseFile='assets/duck-base-boots-v6.png';duck.studyFile='assets/duck-study-boots-v6.png'
duck.identity=duck.identity.replace('TWO orange webfeet','TWO feet fully covered by cream-yellow ankle gardening boots with leaf-green soles/trim and tiny green leaf detail')
duck.footwear='奶油黄园艺短靴，嫩绿色鞋底和包边，小绿叶点缀；四态和入场全部统一。'
save('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V6.json',JSON.stringify(config,null,2)+'\n')
let builder=get('scripts/build-garden-coherent-preview.mjs').replaceAll('.runtime/garden-v5','.runtime/garden-v6').replaceAll('动作配置与提示词-V5.json','动作配置与提示词-V6.json').replaceAll('manifest-V5.json','manifest-V6.json').replaceAll('动态预览-V5.html','动态预览-V6.html').replaceAll('scripts/art-preview/garden-coherent.html','scripts/art-preview/garden-boots.html')
save('scripts/build-garden-boots-preview.mjs',builder)
save('scripts/art-preview/garden-boots.html',get('scripts/art-preview/garden-coherent.html').replaceAll('头身重绘 V5','阿鸭园艺靴 V6').replace('阿鸭、糯糯、布丁采用整身重绘姿势，头颈、肩膀和身体朝向协调；其余四位沿用已确认的V3。','阿鸭四态统一穿上奶油黄园艺短靴，嫩绿色鞋底与小绿叶点缀；其余伙伴沿用V5。'))
console.log(JSON.stringify({prepared:true,revision:6,changed:['duck'],preservedCompanions:6}))
