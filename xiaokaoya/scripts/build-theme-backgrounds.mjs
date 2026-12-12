import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..')
const plan=JSON.parse(fs.readFileSync(path.join(root,'docs/design/全主题动态背景/制作清单与提示词-V1.json'),'utf8'))
const themes=plan.themes.map(({key,series,name,itemId,effect,image,existing})=>({key,series,name,itemId,effect,image,existing:!!existing,gate:key==='graduation'?'tax-all-passed':key==='cpa-honor'?'cpa-all-passed':null}))
fs.writeFileSync(path.join(root,'src/rewards/theme-backgrounds.manifest.json'),JSON.stringify({version:1,themes,seasons:plan.seasons},null,2)+'\n')
console.log(JSON.stringify({themes:themes.length,seasons:plan.seasons.length}))
