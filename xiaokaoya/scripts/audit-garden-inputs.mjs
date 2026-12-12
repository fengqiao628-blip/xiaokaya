import fs from 'node:fs'
import path from 'node:path'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴')
const records=JSON.parse(fs.readFileSync(path.join(design,'生成动作文件记录-V1.json'),'utf8')).records
const errors=[]
for(const r of records){
 const target=path.join(design,r.target)
 if(!fs.existsSync(target))throw Error('Missing active garden atlas: '+r.target)
 const im=readRgbaPng(target)
 try{const cells=findAtlasCells(im,4,r.kind==='study'?5:6);console.log(r.id+'/'+r.kind+': '+cells.length+' poses, corner alpha '+im.rgba[3])}
 catch(e){errors.push({id:r.id,kind:r.kind,path:target,cornerAlpha:im.rgba[3],error:e.message})}
}
console.log(JSON.stringify({errors}))
