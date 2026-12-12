import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/长安游园会-七位伙伴')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const bgFile=path.join(design,'背景/背景设计与提示词-V1.json'),background=read(bgFile),png=fs.readFileSync(background.savedPath)
Object.assign(background,{sha256:hash(background.savedPath),width:png.readUInt32BE(16),height:png.readUInt32BE(20),sourceManifestSha256:hash(path.join(design,'manifest.json'))})
fs.writeFileSync(bgFile,JSON.stringify(background,null,2)+'\n')
const revise=s=>s.replaceAll('vintage-detectives','changan-garden').replaceAll('复古侦探社','长安游园会').replaceAll('暖灯侦探事务所','长安春游园').replaceAll('0.10.31','0.10.32')
let promoter=revise(fs.readFileSync(path.join(root,'scripts/promote-vintage-detectives.mjs'),'utf8'))
promoter=promoter.replaceAll('背景设计与提示词-V2.json','背景设计与提示词-V1.json').replaceAll('商城上架确认-V2.json','商城上架确认-V1.json').replace('source.version,2','source.version,1').replace('sourceVersion:2','sourceVersion:1').replace(/const titles=\{[^\n]*\}/,'const titles=Object.fromEntries(source.characters.map(c=>[c.id,c.title]))').replace("userApproval:'现在没问题了，可以一起上架了'","userApproval:'做一个合适的主题背景上架吧，100一套，背景80'").replace('backgroundApproved:true','backgroundCreationAndPublicationAuthorized:true,userPreviewApproval:false').replace("rows:state==='study'?5:s.path.includes('cat-home-pencil')?2:6","rows:state==='study'?5:6").replace("effect:'detective'","effect:'changan'")
fs.writeFileSync(path.join(root,'scripts/promote-changan-garden.mjs'),promoter)
let unit=revise(fs.readFileSync(path.join(root,'tests/unit/vintage-detectives.test.ts'),'utf8'))
unit=unit.replace('approved V2 source art','approved V1 source art').replace('including the corrected cat pencil and quiet rest selections','including quiet rest selections and full learning entry').replace('sourceVersion:2','sourceVersion:1').replace('[15,276,53]','[14,277,56]').replace(" expect(cat.states.idle.path).toContain('cat-home-pencil-v2.png')\n",'').replace(' expect(cat.states.idle.frames.map(f=>f.sourceFrame)).toEqual([0,1,2,3,4,5,7,0,0])\n','').replace('toEqual([0,4,5,6,7,0])','toEqual([0,1,2,4,5,6,7,0])').replace("sceneMotion:'detective'","sceneMotion:'changan'").replace('背景设计与提示词-V2.json','背景设计与提示词-V1.json').replaceAll('detective-fund','changan-fund')
fs.writeFileSync(path.join(root,'tests/unit/changan-garden.test.ts'),unit)
let e2e=revise(fs.readFileSync(path.join(root,'tests/e2e/vintage-detectives.spec.ts'),'utf8'))
e2e=e2e.replaceAll('vintage-art','changan-art').replaceAll('vintage-commerce','changan-commerce').replace('detective background','garden background').replace("'data-effect','detective'","'data-effect','changan'").replace("expect(await effects.locator('.detective-effect').count()).toBe(13)","expect(await effects.locator('.theme-particle').count()).toBe(8)\n expect(await effects.locator('.changan-kite').count()).toBe(2)\n expect(await effects.locator('.changan-petal').count()).toBe(6)").replace('sourceAtlases:15','sourceAtlases:14')
assert.ok(e2e.includes("toBe(2)"));assert.ok(!e2e.includes('.detective-effect'))
fs.writeFileSync(path.join(root,'tests/e2e/changan-garden.spec.ts'),e2e)
console.log(JSON.stringify({backgroundWidth:background.width,backgroundHeight:background.height,backgroundSha256:background.sha256,release:'0.10.32'}))
