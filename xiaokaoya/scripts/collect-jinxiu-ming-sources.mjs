import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/锦绣明风-七位伙伴'),runtime=path.join(root,'.runtime/jinxiu-ming-v1'),recordsDir=path.join(runtime,'generated-records')
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const records=fs.readdirSync(recordsDir).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(recordsDir,f),'utf8')))
const selected=[]
for(const r of records){
 const target=path.resolve(design,r.target);assert.ok(target.startsWith(path.join(design,'assets')+path.sep));assert.ok(fs.existsSync(r.path))
 if(fs.existsSync(target))assert.equal(hash(target),hash(r.path),'Existing asset differs: '+target)
 else fs.copyFileSync(r.path,target)
 const png=readRgbaPng(target),cells=findAtlasCells(png,r.columns,r.rows);assert.equal(cells.length,r.columns*r.rows)
 const corners=[3,(png.width-1)*4+3,((png.height-1)*png.width)*4+3,(png.height*png.width-1)*4+3].map(i=>png.rgba[i])
 assert.ok(corners.every(a=>a<=8),r.id+'/'+r.kind+' corners must be transparent at the established display alpha floor8; raw='+corners.join(','))
 selected.push(r)
 console.log(r.id+'/'+r.kind+': '+png.width+'x'+png.height+', '+cells.length+' cells, raw corner alpha='+corners.join(',')+', original bytes')
}
const newest=new Map()
for(const r of selected){const key=r.id+'/'+r.kind,version=Number(r.target.match(/-v(\d+)\.png$/)?.[1]??1),prior=newest.get(key);if(!prior||version>Number(prior.target.match(/-v(\d+)\.png$/)?.[1]??1))newest.set(key,r)}
const chosen=[...newest.values()]
fs.writeFileSync(path.join(runtime,'selected-paths.json'),JSON.stringify(chosen,null,2)+'\n')
const configFile=path.join(design,'动作配置与提示词.json'),config=JSON.parse(fs.readFileSync(configFile,'utf8'))
for(const r of chosen)config.characters.find(c=>c.id===r.id)[r.kind==='base'?'baseFile':'studyFile']=r.target
const bear=config.characters.find(c=>c.id==='bear');bear.stateDescriptions.rest='双爪轻放在原有红色书册上，双眼一致闭合，坐着安静小憩。'
config.characters.find(c=>c.id==='panda').stateDescriptions.celebrate='竹笛放稳在身侧，书本留在膝上，双爪轻轻鼓掌，笑眼内始终保留完整黑眼圈。'
fs.writeFileSync(configFile,JSON.stringify(config,null,2)+'\n')
console.log('Collected '+chosen.length+'/14 selected animation sources')

