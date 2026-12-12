import {chromium} from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/复古侦探社-七位伙伴'),runtime=path.join(root,'.runtime/vintage-detectives-v1')
const manifest=JSON.parse(fs.readFileSync(path.join(design,'manifest.json'),'utf8'))
assert.equal(manifest.characters.length,7);assert.equal(manifest.published,false);assert.equal(manifest.price,null)
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),manifest.formalCatalogSha256)
for(const c of manifest.characters)for(const[state,s]of Object.entries(c.stateAtlases)){
 assert.equal(hash(path.join(design,s.path)),s.sha256)
 assert.equal(new Set(s.frames.map(f=>f.scale)).size,1)
 assert.deepEqual(s.frames[0],s.frames.at(-1));assert.equal(s.frames.length,s.frameDurationsMs.length)
 if(state==='study'){assert.equal(s.frames.length,13);assert.ok(s.intro.frames.length>=7);assert.equal(s.intro.frames.length,s.intro.frameDurationsMs.length)}
}
fs.mkdirSync(path.join(runtime,'screenshots'),{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'})
 const errors=[],network=[],checks=[],overview=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()+': '+r.failure()?.errorText));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
 await page.goto(pathToFileURL(path.join(design,manifest.previewFile??'动态预览.html')).href)
 await page.waitForSelector('body[data-ready=true]')
 await page.screenshot({path:path.join(runtime,'screenshots/first-light.png')})
 for(const c of manifest.characters){
  await page.evaluate(id=>{const a=window.vintageDetectivesPreview;a.setPet(id);a.setMode('all');a.restart();if(!a.getState().playing)document.querySelector('#play').click()},c.id)
  const seen=await page.evaluate(async()=>{
   const result={idle:[],study:[],rest:[],celebrate:[]},start=performance.now()
   await new Promise(done=>{function scan(){for(const canvas of document.querySelectorAll('.cards canvas')){const s=canvas.closest('.card').dataset.state,value=canvas.dataset.phase+':'+canvas.dataset.frame;if(result[s].at(-1)!==value)result[s].push(value)}performance.now()-start<9300?requestAnimationFrame(scan):done()}scan()})
   return result
  })
  for(const[state,sheet]of Object.entries(c.stateAtlases)){
   const loop=seen[state].filter(x=>x.startsWith('loop:')).map(x=>Number(x.split(':')[1]))
   assert.deepEqual([...new Set(loop)].sort((a,b)=>a-b),Array.from({length:sheet.frames.length},(_,i)=>i),c.id+'/'+state+' missing frame')
   for(let i=1;i<loop.length;i++)assert.equal(loop[i],(loop[i-1]+1)%sheet.frames.length,c.id+'/'+state+' skipped pose')
   if(state==='study')assert.deepEqual(seen[state].filter(x=>x.startsWith('intro:')).map(x=>Number(x.split(':')[1])),Array.from({length:sheet.intro.frames.length},(_,i)=>i))
  }
  await page.locator('#play').click()
  const frozen=await page.evaluate(()=>window.vintageDetectivesPreview.getState().elapsed)
  await page.waitForTimeout(130);assert.equal(await page.evaluate(()=>window.vintageDetectivesPreview.getState().elapsed),frozen)
  if(c.id==='duck'){
   await page.locator('#speed').selectOption('0.5')
   await page.locator('#play').click();const start=await page.evaluate(()=>window.vintageDetectivesPreview.getState().elapsed)
   await page.waitForTimeout(500);const end=await page.evaluate(()=>window.vintageDetectivesPreview.getState().elapsed)
   assert.ok(end-start>150&&end-start<420,'half-speed timing');await page.locator('#play').click();await page.locator('#speed').selectOption('1')
  }
  await page.evaluate(()=>{
   const item=window.vintageDetectivesData.characters.find(c=>c.id===window.vintageDetectivesPreview.getState().selected)
   for(const card of document.querySelectorAll('.cards .card')){const state=card.dataset.state;window.draw(card.querySelector('canvas'),item,state,state==='study'?6:state==='celebrate'?2:state==='idle'?5:0,false)}
  })
  await page.screenshot({path:path.join(runtime,`screenshots/${c.id}-four-light.png`)})
  for(const state of ['idle','study','rest','celebrate']){
   const file=path.join(runtime,`screenshots/${c.id}-${state}-overview.png`)
   await page.locator(`.cards .card[data-state="${state}"] .stage`).screenshot({path:file})
  }
  overview.push(c)
  await page.locator('#theme').click();await page.screenshot({path:path.join(runtime,`screenshots/${c.id}-four-dark.png`)});await page.locator('#theme').click()
  for(const key of ['idle','study-intro','study','rest','celebrate']){
   await page.evaluate(({id,key})=>{
    const item=window.vintageDetectivesData.characters.find(c=>c.id===id),state=key==='study-intro'?'study':key,intro=key==='study-intro',sheet=item.stateAtlases[state],seq=intro?sheet.intro:sheet
    const film=document.createElement('section');film.id='qa-film';film.style.cssText='position:absolute;left:0;top:0;width:1200px;padding:16px;background:var(--bg);z-index:999999'
    const h=document.createElement('h2');h.textContent=item.fullName+' · '+key;film.append(h)
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:8px';film.append(grid)
    seq.frames.forEach((f,i)=>{const figure=document.createElement('figure');figure.style.cssText='margin:0;background:#fffdfa;border:1px solid #ddcfbc;border-radius:10px';const canvas=document.createElement('canvas');canvas.width=canvas.height=512;canvas.style.cssText='display:block;width:100%';figure.append(canvas);window.draw(canvas,item,state,i,intro);const caption=document.createElement('figcaption');caption.textContent=(i+1)+' · '+(intro?seq.labels[i]:state==='study'?sheet.phaseLabels[i]:'姿势 '+(i+1));caption.style.cssText='text-align:center;padding:6px;font-size:13px';figure.append(caption);grid.append(figure)});document.body.append(film)
   },{id:c.id,key})
   await page.locator('#qa-film').screenshot({path:path.join(runtime,`screenshots/${c.id}-${key}-film.png`)})
   await page.locator('#qa-film').evaluate(e=>e.remove())
  }
  checks.push({id:c.id,states:4,intro:seen.study.filter(f=>f.startsWith('intro:')).length,observed:seen})
  console.log('Verified '+c.id+': four real-time loops, entry, pause, light/dark and five pose strips')
 }
 await page.setViewportSize({width:390,height:844})
 for(const c of manifest.characters){await page.evaluate(id=>window.vintageDetectivesPreview.setPet(id),c.id);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:path.join(runtime,`screenshots/${c.id}-mobile.png`),fullPage:true})}
 await page.locator('#inspect').click();await page.locator('#inspect-state').selectOption('study');assert.equal(await page.locator('.frame-row button').count(),13)
 await page.locator('.frame-row button').nth(6).click();assert.equal(await page.evaluate(()=>window.vintageDetectivesPreview.getState().fixed.index),6)
 await page.locator('#restart').click();assert.equal(await page.evaluate(()=>window.vintageDetectivesPreview.getState().playing),true)
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
 const sourceAtlases=new Set(manifest.characters.flatMap(c=>Object.values(c.stateAtlases).map(s=>s.path))).size
 const report={passed:true,characters:7,states:28,sourceAtlases,offline:true,externalNetwork:network,completeRealTimeLoops:true,learningEntry:true,pause:true,halfSpeed:true,restart:true,frameInspector:true,dayAndDark:true,mobileWidth:390,formalCatalogUnchanged:true,checks,errors}
 fs.writeFileSync(path.join(runtime,'playback-check.json'),JSON.stringify(report,null,2)+'\n')
 const rows=overview.map(c=>`<section><div><strong>${c.fullName}</strong><p>${c.title}</p></div>${['idle','study','rest','celebrate'].map(s=>`<img src="${pathToFileURL(path.join(runtime,`screenshots/${c.id}-${s}-overview.png`)).href}">`).join('')}</section>`).join('')
 const html=`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:18px;background:#fbf5ec;color:#53392f;font:16px 'Microsoft YaHei',sans-serif}h1{text-align:center;font-size:24px}section{display:grid;grid-template-columns:140px repeat(4,1fr);align-items:center;gap:8px;border-top:1px solid #dfcdbb;padding:8px 0}img{display:block;width:100%;border-radius:12px}.head{text-align:center}p{font-size:14px}</style><h1>复古侦探社 · 七位伙伴四态预览</h1><section class="head"><span>伙伴</span><strong>主页</strong><strong>学习翻书</strong><strong>休息</strong><strong>结束</strong></section>${rows}`
 fs.writeFileSync(path.join(runtime,'overview.html'),html)
 await page.setViewportSize({width:1100,height:1000});await page.goto(pathToFileURL(path.join(runtime,'overview.html')).href);await page.screenshot({path:path.join(design,'七位伙伴-四态总览.png'),fullPage:true})
 console.log('All seven companions passed; saved offline playback report and overview')
}finally{await browser.close()}
