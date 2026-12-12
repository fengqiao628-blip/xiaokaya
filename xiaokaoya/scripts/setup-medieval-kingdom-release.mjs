import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/中世纪小王国-七位伙伴')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const bgFile=path.join(design,'背景/背景设计与提示词-V1.json'),bg=read(bgFile)
if(!fs.existsSync(bg.savedPath))fs.copyFileSync(bg.sourcePath,bg.savedPath)
assert.equal(hash(bg.sourcePath),hash(bg.savedPath));const png=fs.readFileSync(bg.savedPath)
Object.assign(bg,{sha256:hash(bg.savedPath),width:png.readUInt32BE(16),height:png.readUInt32BE(20),sourceManifestSha256:hash(path.join(design,'manifest.json')),agentVisualReviewPassed:true})
fs.writeFileSync(bgFile,JSON.stringify(bg,null,2)+'\n')
const revise=s=>s.replaceAll('dunhuang-flow','medieval-kingdom').replaceAll('dunhuangFlow','medievalKingdom').replaceAll('敦煌流彩','中世纪小王国').replaceAll('流彩月泉台','晴光王国庭院').replaceAll('0.10.33','0.10.34')
let promoter=revise(fs.readFileSync(path.join(root,'scripts/promote-dunhuang-flow.mjs'),'utf8')).replace("effect:'dunhuang'","effect:'kingdom'").replace('sourceVersion:1','sourceVersion:3').replace('assert.equal(source.version,1);','assert.equal(source.version,1);assert.equal(source.sourceDesignVersion,3);').replace("userApproval:'费用为150一套，再配一个搭配的背景上架程序商城'","userApproval:'直接上架商城吧，150一套，顺便做一个适配此套装的背景，80一个背景'")
fs.writeFileSync(path.join(root,'scripts/promote-medieval-kingdom.mjs'),promoter)
let unit=revise(fs.readFileSync(path.join(root,'tests/unit/dunhuang-flow.test.ts'),'utf8')).replace('approved V1 source art','approved V3 costumes and final source art').replace('sourceVersion:1','sourceVersion:3').replace("sceneMotion:'dunhuang'","sceneMotion:'kingdom'").replaceAll('dunhuang-fund','kingdom-fund')
fs.writeFileSync(path.join(root,'tests/unit/medieval-kingdom.test.ts'),unit)
let e2e=revise(fs.readFileSync(path.join(root,'tests/e2e/dunhuang-flow.spec.ts'),'utf8')).replaceAll('dunhuang-art','kingdom-art').replaceAll('dunhuang-commerce','kingdom-commerce').replaceAll('Dunhuang background','medieval courtyard background').replaceAll("'data-effect','dunhuang'","'data-effect','kingdom'").replace("effects.locator('.theme-particle').count()).toBe(8)","effects.locator('.theme-particle').count()).toBe(9)").replace("effects.locator('.dunhuang-ribbon').count()).toBe(2)","effects.locator('.kingdom-banner').count()).toBe(3)").replaceAll('.dunhuang-glint','.kingdom-glint')
fs.writeFileSync(path.join(root,'tests/e2e/medieval-kingdom.spec.ts'),e2e)
console.log(JSON.stringify({background:bg.title,width:bg.width,height:bg.height,release:'0.10.34'}))
