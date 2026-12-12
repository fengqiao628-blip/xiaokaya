import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v3')
fs.mkdirSync(out,{recursive:true})
const get=f=>fs.readFileSync(path.join(root,f),'utf8')
const save=(f,s)=>{const file=path.join(root,f);if(fs.existsSync(file))return;fs.writeFileSync(file,s)}
for(const file of ['manifest.json','动作配置与提示词.json','动态预览.html']){const target=path.join(out,'before-'+file);if(!fs.existsSync(target))fs.copyFileSync(path.join(design,file),target)}
const config=JSON.parse(get('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V2.json'))
config.revision='自然头姿 V3';config.gazeRevision=3
const prompts=JSON.parse(get('docs/design/花间小园丁-七位伙伴/自然头姿修正提示词-V3.json'))
for(const c of config.characters){
 delete c.preserveBaseFile;delete c.restEndFile
 c.baseFile='assets/'+c.id+'-base-neutral-v3.png'
 c.studyFile='assets/'+c.id+'-study-neutral-v3.png'
 c.gazePolicy=prompts.headPolicy
}
save('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V3.json',JSON.stringify(config,null,2)+'\n')
const version=s=>s.replaceAll('.runtime/garden-v2','.runtime/garden-v3').replaceAll('动作配置与提示词-V2.json','动作配置与提示词-V3.json').replaceAll('manifest-V2.json','manifest-V3.json').replaceAll('动态预览-V2.html','动态预览-V3.html')
save('scripts/build-garden-neutral-preview.mjs',version(get('scripts/build-garden-gaze-preview.mjs')).replaceAll('scripts/art-preview/garden-gaze.html','scripts/art-preview/garden-neutral.html'))
save('scripts/art-preview/garden-neutral.html',get('scripts/art-preview/garden-gaze.html').replaceAll('视线修正 V2','自然头姿 V3').replace('主页专注看向各自的操作目标完成园艺动作，学习先安置好园艺工具再亲手翻书，休息全程闭眼，结束空出双手鼓掌。','主页仅轻微转头配合园艺动作；学习、休息和结束保持正面平稳，学习只轻调眼神看书页。休息双眼闭合，结束空出双手鼓掌。'))
save('scripts/check-garden-neutral-preview.mjs',version(get('scripts/check-garden-gaze-preview.mjs')))
save('scripts/check-garden-neutral-performance.mjs',version(get('scripts/check-garden-gaze-performance.mjs')))
console.log(JSON.stringify({prepared:true,revision:3,allStatesUseNeutralHeadAtlases:true}))
