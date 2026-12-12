import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..')
const design=path.join(root,'docs/design/厨师主题-七位伙伴')
const out=path.join(root,'.runtime/chef-v2')
fs.mkdirSync(out,{recursive:true})
const configFile=path.join(design,'动作配置与提示词.json')
for(const file of ['manifest.json','动作配置与提示词.json']){
 const target=path.join(out,'before-'+file)
 if(!fs.existsSync(target))fs.copyFileSync(path.join(design,file),target)
}
const config=JSON.parse(fs.readFileSync(configFile,'utf8'))
config.revision='竹竹主页双眼修正 V2'
const panda=config.characters.find(c=>c.id==='panda')
panda.frameSelection.idle=[0,1,2,3,6,3,1,0]
panda.homeEyePolicy='主页双眼始终睁开，保留两侧完整黑眼圈；跳过第5、6个单眼闭合源姿势。'
fs.writeFileSync(configFile,JSON.stringify(config,null,2)+'\n')
console.log(JSON.stringify({revision:config.revision,pandaHomeSourceFrames:panda.frameSelection.idle,sourcePixelsModified:false}))
