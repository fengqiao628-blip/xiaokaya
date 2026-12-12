import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/敦煌流彩-七位伙伴')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const bgFile=path.join(design,'背景/背景设计与提示词-V1.json'),bg=read(bgFile)
if(!fs.existsSync(bg.savedPath))fs.copyFileSync(bg.sourcePath,bg.savedPath)
assert.equal(hash(bg.sourcePath),hash(bg.savedPath));const png=fs.readFileSync(bg.savedPath)
Object.assign(bg,{sha256:hash(bg.savedPath),width:png.readUInt32BE(16),height:png.readUInt32BE(20),sourceManifestSha256:hash(path.join(design,'manifest.json')),agentVisualReviewPassed:true})
fs.writeFileSync(bgFile,JSON.stringify(bg,null,2)+'\n')
const revise=s=>s.replaceAll('changan-garden','dunhuang-flow').replaceAll('changanGarden','dunhuangFlow').replaceAll('长安游园会','敦煌流彩').replaceAll('长安春游园','流彩月泉台').replaceAll('0.10.32','0.10.33')
let promoter=revise(fs.readFileSync(path.join(root,'scripts/promote-changan-garden.mjs'),'utf8')).replaceAll('outfitPriceEach:100','outfitPriceEach:150').replaceAll('price:100','price:150').replaceAll('outfitPrice:100','outfitPrice:150').replace("effect:'changan'","effect:'dunhuang'").replace("userApproval:'做一个合适的主题背景上架吧，100一套，背景80'","userApproval:'费用为150一套，再配一个搭配的背景上架程序商城'").replace("approvedAt:'2026-12-10'","approvedAt:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())")
fs.writeFileSync(path.join(root,'scripts/promote-dunhuang-flow.mjs'),promoter)
let unit=revise(fs.readFileSync(path.join(root,'tests/unit/changan-garden.test.ts'),'utf8')).replaceAll('price:100','price:150').replaceAll('.toBe(100)','.toBe(150)').replaceAll('[14,277,56]','[14,280,56]').replaceAll('780 coins','1130 coins').replaceAll('i<50','i<70').replaceAll('id===bg?80:100','id===bg?80:150').replaceAll('.toBe(40)','.toBe(90)').replace("sceneMotion:'changan'","sceneMotion:'dunhuang'").replaceAll('changan-fund','dunhuang-fund')
unit=unit.replace(" expect(cat.states.rest.frames.map(f=>f.sourceFrame)).toEqual([0,1,2,4,5,6,7,0])"," expect(cat.states.rest.frames.map(f=>f.sourceFrame)).toEqual([0,1,2,3,4,5,6,7,0])")
unit=unit.replace('service.buy(ids[0],100)','service.buy(ids[0],150)')
fs.writeFileSync(path.join(root,'tests/unit/dunhuang-flow.test.ts'),unit)
let e2e=revise(fs.readFileSync(path.join(root,'tests/e2e/changan-garden.spec.ts'),'utf8')).replaceAll('changan-art','dunhuang-art').replaceAll('changan-commerce','dunhuang-commerce').replaceAll('garden background','Dunhuang background').replaceAll("toContainText('100')","toContainText('150')").replaceAll('seven 100-coin','seven 150-coin').replaceAll("'data-effect','changan'","'data-effect','dunhuang'").replaceAll('.changan-kite','.dunhuang-ribbon').replaceAll('.changan-petal','.dunhuang-glint').replaceAll('i<40','i<60').replaceAll("toHaveText('720')","toHaveText('1,120')").replaceAll("toHaveText('20')","toHaveText('70')").replaceAll('r.amount===-100','r.amount===-150').replaceAll('outfitPrice:100','outfitPrice:150').replaceAll('totalCost:780,balance:20','totalCost:1130,balance:70')
fs.writeFileSync(path.join(root,'tests/e2e/dunhuang-flow.spec.ts'),e2e)
console.log(JSON.stringify({background:bg.title,width:bg.width,height:bg.height,release:'0.10.33'}))
