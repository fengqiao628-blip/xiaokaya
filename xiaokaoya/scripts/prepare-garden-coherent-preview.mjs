import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v5')
fs.mkdirSync(out,{recursive:true})
const get=f=>fs.readFileSync(path.join(root,f),'utf8')
const save=(f,s)=>{const file=path.join(root,f);if(fs.existsSync(file))return;fs.writeFileSync(file,s)}
const config=JSON.parse(get('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V3.json'))
config.revision='头身协调重绘 V5';config.gazeRevision=5
for(const c of config.characters)if(['duck','rabbit','dog'].includes(c.id)){
 delete c.preserveBaseFile;delete c.restEndFile
 c.baseFile='assets/'+c.id+'-base-coherent-v5.png'
 c.studyFile='assets/'+c.id+'-study-coherent-v5.png'
 c.gazePolicy={home:'头颈肩胸作为完整姿态，轻微同向完成任务。',study:'整个坐姿正面，头颈与肩胸同向，保持自然连接。',rest:'整身正面平稳，双眼闭合。',celebrate:'整身正面，双手自然鼓掌。'}
}
save('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V5.json',JSON.stringify(config,null,2)+'\n')
const version=s=>s.replaceAll('.runtime/garden-v3','.runtime/garden-v5').replaceAll('动作配置与提示词-V3.json','动作配置与提示词-V5.json').replaceAll('manifest-V3.json','manifest-V5.json').replaceAll('动态预览-V3.html','动态预览-V5.html')
save('scripts/build-garden-coherent-preview.mjs',version(get('scripts/build-garden-neutral-preview.mjs')).replaceAll('scripts/art-preview/garden-neutral.html','scripts/art-preview/garden-coherent.html'))
save('scripts/art-preview/garden-coherent.html',get('scripts/art-preview/garden-neutral.html').replaceAll('自然头姿 V3','头身重绘 V5').replace('主页仅轻微转头配合园艺动作；学习、休息和结束保持正面平稳，学习只轻调眼神看书页。','阿鸭、糯糯、布丁采用整身重绘姿势，头颈、肩膀和身体朝向协调；其余四位沿用已确认的V3。学习、休息和结束保持自然正面坐姿。'))
save('scripts/check-garden-coherent-preview.mjs',version(get('scripts/check-garden-neutral-preview.mjs')))
save('scripts/check-garden-coherent-performance.mjs',version(get('scripts/check-garden-neutral-performance.mjs')))
console.log(JSON.stringify({prepared:true,revision:5,wholeBodyRedrawn:['duck','rabbit','dog'],preserved:['cat','bear','pig','panda']}))
