import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v4')
fs.mkdirSync(out,{recursive:true})
const get=f=>fs.readFileSync(path.join(root,f),'utf8')
const save=(f,s)=>{const file=path.join(root,f);if(fs.existsSync(file))return;fs.writeFileSync(file,s)}
for(const file of ['manifest.json','动作配置与提示词.json','动态预览.html']){const target=path.join(out,'before-'+file);if(!fs.existsSync(target))fs.copyFileSync(path.join(design,file),target)}
const config=JSON.parse(get('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V3.json'))
config.revision='三位伙伴细调 V4';config.gazeRevision=4
for(const c of config.characters)if(['duck','rabbit','dog'].includes(c.id)){
 c.preserveBaseFile=c.baseFile
 c.baseFile='assets/'+c.id+'-base-focus-v4.png'
 c.studyFile='assets/'+c.id+'-study-focus-v4.png'
 c.gazePolicy={home:'接近正面，眼神轻看手边任务。',study:'头部正面，双眼自然睁开轻看书页。',rest:'沿用V3。',celebrate:'沿用V3。'}
}
save('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V4.json',JSON.stringify(config,null,2)+'\n')
const version=s=>s.replaceAll('.runtime/garden-v3','.runtime/garden-v4').replaceAll('动作配置与提示词-V3.json','动作配置与提示词-V4.json').replaceAll('manifest-V3.json','manifest-V4.json').replaceAll('动态预览-V3.html','动态预览-V4.html')
save('scripts/build-garden-focus-preview.mjs',version(get('scripts/build-garden-neutral-preview.mjs')).replaceAll('scripts/art-preview/garden-neutral.html','scripts/art-preview/garden-focus.html'))
save('scripts/art-preview/garden-focus.html',get('scripts/art-preview/garden-neutral.html').replaceAll('自然头姿 V3','三位细调 V4'))
save('scripts/check-garden-focus-preview.mjs',version(get('scripts/check-garden-neutral-preview.mjs')))
save('scripts/check-garden-focus-performance.mjs',version(get('scripts/check-garden-neutral-performance.mjs')))
console.log(JSON.stringify({prepared:true,revision:4,updated:['duck','rabbit','dog'],preserved:['cat','bear','pig','panda']}))
