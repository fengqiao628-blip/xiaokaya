import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
import {readRgbaPng,box} from './companion-png.mjs'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/雨天散步日-七位伙伴'),out=path.join(root,'.runtime/rainy-walk-v2')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const before=read(path.join(out,'before-manifest.json')),after=read(path.join(design,'manifest.json')),fix=read(path.join(design,'糯糯收手修正-V2.json'))
let unchanged=0
for(const c of after.characters)for(const [state,sheet]of Object.entries(c.stateAtlases)){
 if(c.id==='rabbit'&&state==='idle')continue
 assert.deepEqual(sheet,before.characters.find(x=>x.id===c.id).stateAtlases[state]);unchanged++
}
assert.equal(unchanged,27)
const rabbit=after.characters.find(c=>c.id==='rabbit'),sheet=rabbit.stateAtlases.idle,old=before.characters.find(c=>c.id==='rabbit').stateAtlases.idle
assert.equal(sheet.path,fix.target);assert.equal(sheet.frames.length,8)
assert.deepEqual(sheet.frameDurationsMs,old.frameDurationsMs)
assert.deepEqual(sheet.frames.at(-1),sheet.frames[0])
assert.equal(new Set(sheet.frames.map(f=>f.scale)).size,1)
const file=path.join(design,sheet.path),image=readRgbaPng(file)
assert.equal(image.sha256,fix.sha256);assert.equal(image.rgba[3],0)
for(const f of sheet.frames){const [x,y,w,h]=f.clip,b=box(image,x,y,w,h);assert.ok(b.opaque>0);assert.ok(f.x+b.left*f.scale>=0&&f.x+(b.right+1)*f.scale<=512);assert.ok(f.y+b.top*f.scale>=0&&f.y+(b.bottom+1)*f.scale<=512)}
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'src/rewards/catalog.ts'))).digest('hex'),after.formalCatalogSha256)
const options={headless:true};if(!fs.existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options),errors=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(path.join(design,'动态预览.html')).href+'?pet=rabbit&revision=rainy-walk-v2')
 await page.waitForSelector('body[data-ready=true]')
 assert.equal(await page.evaluate(()=>window.rainyWalkPreview.getState().selected),'rabbit')
 await page.locator('#inspect').click();await page.locator('#inspect-state').selectOption('idle')
 const frames=await page.locator('.frame-row canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
 assert.equal(frames.length,8)
 await page.evaluate(()=>window.rainyWalkPreview.seek('idle',3))
 await page.screenshot({path:path.join(out,'rabbit-fourth-frame.png'),fullPage:true})
 await page.locator('#play').click()
 const seen=await page.locator('.cards canvas').evaluate(el=>new Promise(resolve=>{
  const frames=[],start=performance.now(),timer=setInterval(()=>{const i=Number(el.dataset.frame);if(i!==frames.at(-1))frames.push(i);if(performance.now()-start>9000){clearInterval(timer);resolve(frames)}},30)
 }))
 assert.deepEqual([...new Set(seen)].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7])
 for(let i=1;i<seen.length;i++)assert.equal(seen[i],(seen[i-1]+1)%8)
 assert.ok(seen.filter((v,i)=>i>0&&v===0&&seen[i-1]===7).length>=2)
 await page.locator('#speed').selectOption('0.5')
 const elapsed=await page.evaluate(()=>window.rainyWalkPreview.getState().elapsed)
 await page.waitForTimeout(1100)
 const delta=await page.evaluate(()=>window.rainyWalkPreview.getState().elapsed)-elapsed
 assert.ok(delta>400&&delta<800)
 await page.locator('#play').click()
 const paused=await page.locator('.cards canvas').getAttribute('data-frame')
 await page.waitForTimeout(650);assert.equal(await page.locator('.cards canvas').getAttribute('data-frame'),paused)
 await page.evaluate(()=>window.rainyWalkPreview.seek('idle',3))
 await page.locator('#theme').click();await page.screenshot({path:path.join(out,'rabbit-fourth-frame-dark.png'),fullPage:true})
 await page.setViewportSize({width:390,height:900})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.screenshot({path:path.join(out,'rabbit-fourth-frame-mobile.png'),fullPage:true})
 const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:18px 'Microsoft YaHei',sans-serif}h1{font-size:24px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;border-radius:12px;background:#fffdfa;text-align:center}img{width:100%;display:block}figcaption{padding:8px}</style><h1>糯糯 · 主页收手修正 V2 · 全部八帧</h1><main>${frames.map((src,i)=>`<figure><img src="${src}"><figcaption>第${i+1}帧${i===3?' · 已补回收手姿势':''}</figcaption></figure>`).join('')}</main>`
 const film=path.join(out,'rabbit-home-film-v2.html');fs.writeFileSync(film,html)
 await page.setViewportSize({width:1440,height:1000});await page.goto(pathToFileURL(film).href)
 await page.screenshot({path:path.join(design,'糯糯-主页雨天动作8帧检查.png'),fullPage:true})
 assert.deepEqual(errors,[])
 const result={passed:true,revision:after.revision,changedState:'rabbit/idle',unchangedStates:unchanged,sourceSha256:fix.sha256,sourcePixelsModified:false,orderedLoops:true,observedFrames:seen,halfSpeed:true,pauseStable:true,darkBackground:true,mobileNoOverflow:true,errors}
 fs.writeFileSync(path.join(out,'rabbit-hand-check-v2.json'),JSON.stringify(result,null,2)+'\n')
 console.log(JSON.stringify(result))
}finally{await browser.close()}
