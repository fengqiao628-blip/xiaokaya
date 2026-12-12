import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),file=path.join(root,'docs/design/花间小园丁-七位伙伴/动作配置与提示词.json')
const config=JSON.parse(fs.readFileSync(file,'utf8'))
config.characters.find(c=>c.id==='dog').studyFile='assets/dog-study-v2.png'
fs.writeFileSync(file,JSON.stringify(config,null,2)+'\n')
