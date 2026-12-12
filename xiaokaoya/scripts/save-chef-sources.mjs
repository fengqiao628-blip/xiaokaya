import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/厨师主题-七位伙伴'),out=path.join(root,'.runtime/chef-v1')
const records=fs.readdirSync(out).filter(f=>/^generation-batch-\d+\.json$/.test(f)).flatMap(f=>JSON.parse(fs.readFileSync(path.join(out,f),'utf8')).records)
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
for(const r of records){
 const file=path.join(design,r.target)
 if(fs.existsSync(file)){if(hash(file)!==hash(r.path))throw Error('Existing generated asset differs: '+r.target)}else fs.copyFileSync(r.path,file)
 const image=readRgbaPng(file),cells=findAtlasCells(image,4,r.kind==='study'?5:6)
 r.sha256=hash(file);r.width=image.width;r.height=image.height
 console.log(r.target+' '+cells.length+' poses; original pixels preserved')
}
if(new Set(records.map(r=>r.id+'/'+r.kind)).size===14)fs.writeFileSync(path.join(design,'生成动作文件记录-V1.json'),JSON.stringify({mode:'内置 imagegen',complete:true,records},null,2)+'\n')
