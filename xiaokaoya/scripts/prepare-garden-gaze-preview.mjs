import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v2')
fs.mkdirSync(out,{recursive:true})
const get=f=>fs.readFileSync(path.join(root,f),'utf8')
const save=(f,s)=>{const file=path.join(root,f);if(fs.existsSync(file))throw Error('Refuse overwrite '+f);fs.writeFileSync(file,s)}
for(const file of ['manifest.json','动作配置与提示词.json','动态预览.html']){const target=path.join(out,'before-'+file);if(!fs.existsSync(target))fs.copyFileSync(path.join(design,file),target)}
const config=JSON.parse(fs.readFileSync(path.join(design,'动作配置与提示词.json'),'utf8'))
const gaze=JSON.parse(fs.readFileSync(path.join(design,'视线修正提示词-V2.json'),'utf8'))
config.revision='视线修正 V2';config.gazeRevision=2
for(const c of config.characters){c.preserveBaseFile=c.baseFile;c.baseFile='assets/'+c.id+'-base-gaze-v2.png';c.studyFile='assets/'+c.id+'-study-gaze-v2.png';c.gazePolicy=gaze.policy}
save('docs/design/花间小园丁-七位伙伴/动作配置与提示词-V2.json',JSON.stringify(config,null,2)+'\n')
let builder=get('scripts/build-garden-preview.mjs').replaceAll('.runtime/garden-v1','.runtime/garden-v2').replaceAll('动作配置与提示词.json','动作配置与提示词-V2.json').replaceAll("'manifest.json'","'manifest-V2.json'").replaceAll("'动态预览.html'","'动态预览-V2.html'").replaceAll('scripts/art-preview/garden.html','scripts/art-preview/garden-gaze.html')
builder=builder.replace('const restEndPath = c.restEndFile','const restEndPath = c.restEndFile\n  const preservedPath = c.preserveBaseFile')
builder=builder.replace('restEnd = restEndPath ? readRgbaPng(resolve(design, restEndPath)) : null','restEnd = restEndPath ? readRgbaPng(resolve(design, restEndPath)) : null,\n    preserved = preservedPath ? readRgbaPng(resolve(design, preservedPath)) : null')
builder=builder.replace('const stateAtlases = {}','const preservedCells = preserved ? findAtlasCells(preserved, 4, 6) : null\n  const stateAtlases = {}')
builder=builder.replace("const separate = restEnd && (state === 'rest' || state === 'celebrate')","const separate = restEnd && (state === 'rest' || state === 'celebrate')\n    const stable = preserved && (state === 'rest' || state === 'celebrate')")
builder=builder.replace("const image = state === 'study' ? study : separate ? restEnd : base","const image = state === 'study' ? study : stable ? preserved : separate ? restEnd : base")
builder=builder.replace('(separate ? restEndCells : baseCells).slice(index, index + 8)','(stable ? preservedCells : separate ? restEndCells : baseCells).slice(index, index + 8)')
builder=builder.replace("path: state === 'study' ? studyPath : separate ? restEndPath : basePath","path: state === 'study' ? studyPath : stable ? preservedPath : separate ? restEndPath : basePath")
save('scripts/build-garden-gaze-preview.mjs',builder)
save('scripts/art-preview/garden-gaze.html',get('scripts/art-preview/garden.html').replaceAll('园丁四态初版 V1','视线修正 V2').replace('主页完成各自的园艺动作','主页专注看向各自的操作目标完成园艺动作'))
const checks=s=>s.replaceAll('.runtime/garden-v1','.runtime/garden-v2').replaceAll("'manifest.json'","'manifest-V2.json'").replaceAll("'动态预览.html'","'动态预览-V2.html'")
save('scripts/check-garden-gaze-preview.mjs',checks(get('scripts/check-garden-preview.mjs')))
save('scripts/check-garden-gaze-performance.mjs',checks(get('scripts/check-garden-performance.mjs')))
console.log(JSON.stringify({prepared:true,gazeRevision:2,restAndEndingUseOriginalAtlases:true}))
