import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/乐器主题-七位伙伴'),out=path.join(root,'.runtime/music-cat-rest-v3'),general=path.join(root,'.runtime/music-v1')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const before=read(path.join(out,'baseline-manifest.json')),after=read(path.join(design,'manifest.json'))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const unchanged=[]
for(const c of before.characters)for(const [state,sheet]of Object.entries(c.stateAtlases)){
 if(c.id==='cat'&&state==='rest')continue
 assert.deepEqual(after.characters.find(x=>x.id===c.id).stateAtlases[state],sheet,`${c.id}/${state} changed unexpectedly`)
 assert.equal(hash(path.join(design,sheet.path)),sheet.sha256)
 unchanged.push(`${c.id}/${state}`)
}
assert.equal(unchanged.length,27)
const sheet=after.characters.find(c=>c.id==='cat').stateAtlases.rest,pose=sheet.frames[0]
for(const f of sheet.frames){
 assert.equal(f.sourceFrame,0)
 assert.deepEqual(f.clip,pose.clip)
 assert.equal(f.x,pose.x)
 assert.equal(f.scale,pose.scale)
 assert.ok(Math.abs(f.y-pose.y)<=0.350001)
}
assert.deepEqual(sheet.frames[0],sheet.frames.at(-1))
assert.equal(sheet.duration,8)
assert.equal(hash(path.join(design,sheet.path)),before.characters.find(c=>c.id==='cat').stateAtlases.rest.sha256)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),before.formalCatalogSha256)
const options={headless:true};if(!fs.existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options),errors=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 page.on('pageerror',e=>errors.push(e.message))
 const url=read(path.join(general,'server.json')).url+'?pet=cat&revision=rest-v3'
 await page.goto(url);await page.waitForSelector('body[data-ready=true]')
 assert.ok((await page.locator('body').innerText()).includes('修正 V3'))
 await page.evaluate(()=>{window.musicPreview.setMode('rest');window.musicPreview.restart()})
 const seen=await page.locator('.cards canvas').evaluate(canvas=>new Promise(resolve=>{
  const seen=[],start=performance.now(),timer=setInterval(()=>{
   const f=Number(canvas.dataset.frame);if(seen.at(-1)!==f)seen.push(f)
   if(performance.now()-start>16500){clearInterval(timer);resolve(seen)}
  },30)
 }))
 assert.deepEqual([...new Set(seen)].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7])
 for(let i=1;i<seen.length;i++)assert.equal(seen[i],(seen[i-1]+1)%8)
 assert.ok(seen.filter((v,i)=>i>0&&v===0&&seen[i-1]===7).length>=2)
 const frames=[]
 for(let i=0;i<8;i++){
  await page.evaluate(i=>window.musicPreview.seek('rest',i),i)
  frames.push(await page.locator('.cards canvas').evaluate(c=>c.toDataURL()))
 }
 await page.screenshot({path:path.join(out,'rest-light.png'),fullPage:true})
 await page.locator('#theme').click()
 await page.screenshot({path:path.join(out,'rest-dark.png'),fullPage:true})
 await page.setViewportSize({width:390,height:900})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.screenshot({path:path.join(out,'rest-mobile.png'),fullPage:true})
 await page.locator('#theme').click()
 await page.setViewportSize({width:1440,height:960})
 await page.evaluate(()=>window.musicPreview.setMode('all'))
 await page.locator('#play').click()
 await page.evaluate(()=>window.musicPreview.restart())
 await page.waitForTimeout(4100)
 await page.locator('#play').click()
 const images=await page.locator('.cards canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
 await page.screenshot({path:path.join(out,'cat-four-states.png'),fullPage:true})
 const film=`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:18px 'Microsoft YaHei',sans-serif}h1{font-size:25px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;background:#fffdfa;text-align:center;border:1px solid #e5d4c1;border-radius:12px}img{width:100%;display:block}figcaption{padding:8px}</style><h1>奶糖 · 闭眼安静休息V3 · 全程同一闭眼与头部姿势</h1><main>${frames.map((image,i)=>`<figure><img src="${image}"><figcaption>第${i+1}秒 · 双眼闭合，头部端正</figcaption></figure>`).join('')}</main>`
 fs.writeFileSync(path.join(out,'rest-film.html'),film)
 await page.setContent(film)
 await page.screenshot({path:path.join(design,'奶糖-闭眼休息8帧检查V3.png'),fullPage:true})
 const overview=path.join(general,'all-four-states.html')
 await page.setContent(fs.readFileSync(overview,'utf8'))
 await page.evaluate(images=>{
  const row=[...document.querySelectorAll('section')].find(s=>s.querySelector('strong')?.textContent==='小猫奶糖')
  if(!row)throw Error('Cat overview row missing')
  row.querySelectorAll('img').forEach((img,i)=>img.src=images[i])
 },images)
 fs.writeFileSync(overview,await page.content())
 await page.setViewportSize({width:1040,height:1000})
 await page.screenshot({path:path.join(design,'七位伙伴-四态总览.png'),fullPage:true})
 assert.deepEqual(errors,[])
 const result={passed:true,state:'cat/rest',eyePose:'同一完整闭眼姿势',singleReviewedSourcePose:true,sourcePixelsUnchanged:true,headRotation:false,horizontalMovement:0,maxVerticalBreathingOn512Stage:0.35,durationSeconds:8,loopsObserved:2,sequences:seen,unchangedStates:unchanged,lightAndDark:true,mobileNoOverflow:true,catalogUnchanged:true,errors}
 fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(result,null,2)+'\n')
 fs.writeFileSync(path.join(general,'cat-rest-v3-check.json'),JSON.stringify(result,null,2)+'\n')
 const perf=read(path.join(general,'performance-check.json'))
 perf.checks.find(c=>c.id==='cat').observed.rest=seen.map(i=>'loop:'+i)
 perf.catRestCorrection={verified:true,pose:'同一闭眼正头姿势',noHeadRotation:true,breathingAmplitudeStagePx:0.35,unchangedOtherStates:27}
 fs.writeFileSync(path.join(general,'performance-check.json'),JSON.stringify(perf,null,2)+'\n')
 const playback=read(path.join(general,'playback-check.json'));playback.restCorrectionRetest='cat-rest-v3-check.json'
 fs.writeFileSync(path.join(general,'playback-check.json'),JSON.stringify(playback,null,2)+'\n')
 console.log(JSON.stringify({passed:true,updatedStates:1,unchangedStates:27,fixedClosedEyes:true,noHeadRotation:true,errors}))
}finally{await browser.close()}
