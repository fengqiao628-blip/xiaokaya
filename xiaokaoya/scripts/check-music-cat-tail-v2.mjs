import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/乐器主题-七位伙伴'),out=path.join(root,'.runtime/music-cat-tail-v2'),general=path.join(root,'.runtime/music-v1')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const before=read(path.join(out,'baseline-manifest.json')),after=read(path.join(design,'manifest.json'))
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const unchanged=[]
for(const c of before.characters)for(const [state,sheet]of Object.entries(c.stateAtlases)){
 if(c.id==='cat'&&['rest','celebrate'].includes(state))continue
 assert.deepEqual(after.characters.find(x=>x.id===c.id).stateAtlases[state],sheet,`${c.id}/${state} changed unexpectedly`)
 assert.equal(hash(path.join(design,sheet.path)),sheet.sha256)
 unchanged.push(`${c.id}/${state}`)
}
assert.equal(unchanged.length,26)
const cat=after.characters.find(c=>c.id==='cat')
for(const state of ['rest','celebrate']){
 const sheet=cat.stateAtlases[state]
 assert.equal(sheet.path,'assets/cat-rest-end-v2.png')
 assert.equal(sheet.frames.length,8)
 assert.deepEqual(sheet.frames[0],sheet.frames.at(-1))
 assert.equal(new Set(sheet.frames.map(f=>f.scale)).size,1)
}
const original=read(path.join(out,'generation.json'))
assert.equal(hash(path.join(design,original.target)),hash(original.path))
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),before.formalCatalogSha256)
const options={headless:true};if(!fs.existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options)
const errors=[],sequences={},poses=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 page.on('pageerror',e=>errors.push(e.message))
 const url=read(path.join(general,'server.json')).url+'?pet=cat&revision=tail-v2'
 await page.goto(url);await page.waitForSelector('body[data-ready=true]')
 assert.ok((await page.locator('body').innerText()).includes('修正 V2'))
 for(const state of ['rest','celebrate']){
  await page.evaluate(state=>{window.musicPreview.setMode(state);window.musicPreview.restart()},state)
  const seen=await page.locator('.cards canvas').evaluate((canvas,duration)=>new Promise(resolve=>{
   const seen=[],start=performance.now(),timer=setInterval(()=>{
    const frame=Number(canvas.dataset.frame);if(seen.at(-1)!==frame)seen.push(frame)
    if(performance.now()-start>duration){clearInterval(timer);resolve(seen)}
   },30)
  }),cat.stateAtlases[state].duration*2000+500)
  assert.deepEqual([...new Set(seen)].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7])
  for(let i=1;i<seen.length;i++)assert.equal(seen[i],(seen[i-1]+1)%8)
  sequences[state]=seen
  for(let i=0;i<8;i++){
   await page.evaluate(({state,index})=>window.musicPreview.seek(state,index),{state,index:i})
   poses.push({state,index:i,image:await page.locator('.cards canvas').evaluate(c=>c.toDataURL())})
  }
  if((await page.locator('#play').innerText())==='播放动画')await page.locator('#play').click()
 }
 await page.evaluate(()=>{window.musicPreview.setMode('all');window.musicPreview.restart()})
 await page.waitForTimeout(4100)
 await page.locator('#play').click()
 const images=await page.locator('.cards canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
 await page.screenshot({path:path.join(out,'cat-four-states-light.png'),fullPage:true})
 await page.locator('#theme').click()
 await page.screenshot({path:path.join(out,'cat-four-states-dark.png'),fullPage:true})
 await page.setViewportSize({width:390,height:900})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.screenshot({path:path.join(out,'cat-mobile.png'),fullPage:true})
 const film=`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:18px 'Microsoft YaHei',sans-serif}h1{font-size:25px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;background:#fffdfa;text-align:center;border:1px solid #e5d4c1;border-radius:12px}img{width:100%;display:block}figcaption{padding:8px}</style><h1>奶糖 · 单尾巴修正V2 · 休息与结束16帧</h1><main>${poses.map(p=>`<figure><img src="${p.image}"><figcaption>${p.state==='rest'?'休息':'结束'} · 第${p.index+1}帧</figcaption></figure>`).join('')}</main>`
 fs.writeFileSync(path.join(out,'tail-film.html'),film)
 await page.setViewportSize({width:1440,height:1000})
 await page.setContent(film)
 await page.screenshot({path:path.join(design,'奶糖-单尾巴修正16帧检查V2.png'),fullPage:true})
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
 const result={passed:true,states:['rest','celebrate'],tailCountManuallyReviewed:1,reviewedSourcePoses:16,unchangedStates:unchanged,originalPixelsPreserved:true,source:'assets/cat-rest-end-v2.png',sha256:hash(path.join(design,original.target)),sequences,lightAndDark:true,mobileNoOverflow:true,catalogUnchanged:true,errors}
 fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(result,null,2)+'\n')
 fs.writeFileSync(path.join(general,'cat-tail-v2-check.json'),JSON.stringify(result,null,2)+'\n')
 console.log(JSON.stringify({passed:true,updatedStates:2,unchangedStates:unchanged.length,sourcePoses:16,errors}))
}finally{await browser.close()}
