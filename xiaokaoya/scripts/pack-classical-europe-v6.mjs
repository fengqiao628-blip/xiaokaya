import assert from'node:assert/strict'
import{mkdirSync,readFileSync,copyFileSync,writeFileSync}from'node:fs'
import{resolve,dirname}from'node:path'
import{createHash}from'node:crypto'
const root=resolve(import.meta.dirname,'..'),design=resolve(root,'docs/design/古典欧洲-七位伙伴'),evidence=resolve(root,'.runtime/classical-europe-rig-v6'),target=resolve(evidence,'portable'),m=JSON.parse(readFileSync(resolve(design,'manifest.json'),'utf8')),checks=JSON.parse(readFileSync(resolve(evidence,'v6-verification.json'),'utf8'))
assert.equal(m.version,6);assert.equal(checks.passed,true);assert.equal(checks.companions.length,5)
function copy(file,from=design,destination=file){const out=resolve(target,destination);mkdirSync(dirname(out),{recursive:true});copyFileSync(resolve(from,file),out)}
let assets=0
for(const c of m.characters){assert.equal(c.price,300);assert.equal(c.ready,false)
 const resources=Object.values(c.states).map(s=>[s.path,s.sha256]);if(c.readingRig)resources.push([c.readingRig.bodyPath,c.readingRig.bodySha256],[c.readingRig.armPath,c.readingRig.armSha256])
 for(const[path,hash]of resources){copy(path);assert.equal(createHash('sha256').update(readFileSync(resolve(target,path))).digest('hex'),hash);assets++}
}
for(const f of['SourceHanSansSC-VF.otf.woff2','LICENSE-SourceHanSans.txt'])copy(f,resolve(root,'public/fonts'),`fonts/${f}`)
const pages=['动态预览.html','动态预览-V6.html','动态预览-V6-翻书对照.html',...m.characters.map(c=>`${c.name}-${c.title}-动作预览-V6.html`)]
for(const file of pages)writeFileSync(resolve(target,file),readFileSync(resolve(design,file),'utf8').replaceAll('../../../public/fonts/','fonts/'))
for(const file of['manifest.json','manifest-v5.json','修正V6-同手连续翻书与检查说明.md','rig-v6/五位伙伴-素材提示词与来源.json','rig-v6/结构与连续性检查.json','五位伙伴-V6翻书短片.html','五位伙伴-V6同手连续翻书.webm'])copy(file)
for(const file of['v6-verification.json','recording.json'])copy(file,evidence,`检查记录/${file}`)
writeFileSync(resolve(target,'README.txt'),'古典欧洲 V6 同手连续翻书\r\n\r\n先打开「五位伙伴-V6翻书短片.html」，或「动态预览-V6-翻书对照.html」。当前五位学习动作固定托书手，由同一只右手带页并连续收回；不是整张角色图片切换。17个按钮是时间检查点。\r\n\r\n保留assets、rig-v6、fonts目录。每套300小鸭币，仍未正式上架，不修改学习资料、钱包、拥有记录。完整素材来源与提示词在rig-v6内，检查证据在检查记录内。本包不包含已弃用的光流试验。\r\n')
console.log(JSON.stringify({target,pages:pages.length,assets,rigCompanions:5,otherStates:23,price:300,previewOnly:true}))
