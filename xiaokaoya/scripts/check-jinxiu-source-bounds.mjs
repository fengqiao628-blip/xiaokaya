import fs from 'node:fs'
import path from 'node:path'
import {readRgbaPng,box} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/锦绣明风-七位伙伴'),runtime=path.join(root,'.runtime/jinxiu-ming-v1')
const selected=JSON.parse(fs.readFileSync(path.join(runtime,'selected-paths.json'),'utf8')),issues=[]
for(const r of selected){const image=readRgbaPng(path.join(design,r.target)),cells=findAtlasCells(image,r.columns,r.rows);for(const[cellIndex,cell]of cells.entries()){const b=box(image,cell.x,cell.y,cell.width,cell.height);const margin=Math.min(b.left,b.top,cell.width-1-b.right,cell.height-1-b.bottom);if(margin<2)issues.push({id:r.id,kind:r.kind,sourceFrame:cellIndex,margin,bounds:b,cell})}}
fs.writeFileSync(path.join(runtime,'source-boundary-check.json'),JSON.stringify({sources:selected.length,passed:issues.length===0,issues},null,2)+'\n')
console.log(JSON.stringify({sources:selected.length,issues:issues.map(i=>({id:i.id,kind:i.kind,frame:i.sourceFrame,margin:i.margin,edge:i.bounds.top<2?'top':i.bounds.left<2?'left':'right/bottom'}))},null,2))
