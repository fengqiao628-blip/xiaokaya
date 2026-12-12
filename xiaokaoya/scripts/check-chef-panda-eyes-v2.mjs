import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
const root=path.resolve(import.meta.dirname,'..')
const design=path.join(root,'docs/design/厨师主题-七位伙伴'),out=path.join(root,'.runtime/chef-v2')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const before=read(path.join(out,'before-manifest.json')),manifest=read(path.join(design,'manifest.json'))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const oldPanda=before.characters.find(c=>c.id==='panda'),panda=manifest.characters.find(c=>c.id==='panda')
for(const c of manifest.characters){
 const old=before.characters.find(x=>x.id===c.id)
 if(c.id!=='panda')assert.deepEqual(c,old)
 else for(const state of ['study','rest','celebrate'])assert.deepEqual(c.stateAtlases[state],old.stateAtlases[state])
 for(const state of Object.values(c.stateAtlases))assert.equal(hash(path.join(design,state.path)),state.sha256)
}
const source=[0,1,2,3,6,3,1,0]
assert.deepEqual(panda.stateAtlases.idle.frames.map(f=>f.clip),source.map(i=>oldPanda.stateAtlases.idle.frames[i].clip))
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
const options={headless:true};if(!fs.existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options)
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const server=read(path.join(root,'.runtime/chef-v1/server.json'))
 await page.goto(server.url+'?revision=chef-panda-eyes-v2')
 await page.waitForSelector('body[data-ready=true]')
 assert.equal(await page.evaluate(()=>window.chefData.revision),'竹竹主页双眼修正 V2')
 await page.evaluate(()=>{window.chefPreview.setPet('panda');window.chefPreview.setMode('idle');window.chefPreview.restart()})
 const seen=await page.locator('.cards canvas').evaluate(c=>new Promise(resolve=>{
  const frames=[],start=performance.now(),timer=setInterval(()=>{
   const frame=Number(c.dataset.frame);if(frame!==frames.at(-1))frames.push(frame)
   if(performance.now()-start>5300){clearInterval(timer);resolve(frames)}
  },25)
 }))
 assert.deepEqual([...new Set(seen)].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7])
 for(let i=1;i<seen.length;i++)assert.equal(seen[i],(seen[i-1]+1)%8)
 assert.ok(seen.filter((v,i)=>i&&v===0&&seen[i-1]===7).length>=2)
 await page.locator('#speed').selectOption('0.5')
 await page.waitForTimeout(500)
 await page.locator('#play').click()
 const paused=await page.locator('.cards canvas').evaluate(c=>c.toDataURL())
 await page.waitForTimeout(200)
 assert.equal(await page.locator('.cards canvas').evaluate(c=>c.toDataURL()),paused)
 await page.locator('#inspect').click()
 await page.locator('#inspect-state').selectOption('idle')
 const frames=await page.locator('.frame-row canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
 assert.equal(frames.length,8);assert.equal(frames[0],frames[7])
 const film=`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:18px 'Microsoft YaHei',sans-serif}h1{font-size:24px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;border-radius:12px;background:#fffdfa;text-align:center}img{width:100%;display:block}figcaption{padding:8px}</style><h1>熊猫竹竹 · 主页双眼修正 V2</h1><main>${frames.map((f,i)=>`<figure><img src="${f}"><figcaption>第${i+1}帧</figcaption></figure>`).join('')}</main>`
 const filmFile=path.join(out,'panda-eyes-film.html');fs.writeFileSync(filmFile,film)
 await page.goto(pathToFileURL(filmFile).href)
 await page.screenshot({path:path.join(design,'竹竹-主页厨艺8帧检查.png'),fullPage:true})
 await page.goto(server.url+'?revision=chef-panda-eyes-v2')
 await page.waitForSelector('body[data-ready=true]')
 await page.evaluate(()=>{window.chefPreview.setPet('panda');window.chefPreview.setMode('all')})
 await page.waitForTimeout(4100)
 await page.locator('#play').click()
 await page.screenshot({path:path.join(out,'panda-four-states.png'),fullPage:true})
 await page.locator('#theme').click();await page.setViewportSize({width:390,height:844})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.screenshot({path:path.join(out,'panda-mobile.png'),fullPage:true})
 assert.deepEqual(errors,[])
 fs.writeFileSync(path.join(out,'panda-eyes-check.json'),JSON.stringify({passed:true,revision:manifest.revision,sourceFramesZeroBased:source,excludedWinkFramesZeroBased:[4,5],allFramesInOrder:true,loopsAtLeastTwice:true,pauseStable:true,mobileNoOverflow:true,otherSixCharactersUnchanged:true,pandaOtherStatesUnchanged:true,sourcePngsUnchanged:true,catalogUnchanged:true,visualEyeCheck:'pending',observedFrames:seen,errors},null,2)+'\n')
 console.log(JSON.stringify({passed:true,revision:manifest.revision,otherCharactersUnchanged:true,loopsAtLeastTwice:true,visualEyeCheck:'pending'}))
}finally{await browser.close()}
