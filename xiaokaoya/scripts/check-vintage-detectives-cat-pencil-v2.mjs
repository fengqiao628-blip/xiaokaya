import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'

const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/复古侦探社-七位伙伴'),runtime=path.join(root,'.runtime/vintage-detectives-cat-pencil-v2')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const before=read(path.join(runtime,'before-manifest.json')),after=read(path.join(design,'manifest.json'))
let unchanged=0
for(const c of after.characters)for(const[state,sheet]of Object.entries(c.stateAtlases)){
 assert.equal(hash(path.join(design,sheet.path)),sheet.sha256)
 if(c.id==='cat'&&state==='idle')continue
 assert.deepEqual(sheet,before.characters.find(x=>x.id===c.id).stateAtlases[state],`Confirmed state changed: ${c.id}/${state}`);unchanged++
}
assert.equal(unchanged,27)
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),before.formalCatalogSha256)
const correction=read(path.join(design,'奶糖主页书写修正-V2.json')),sheet=after.characters.find(c=>c.id==='cat').stateAtlases.idle
const image=readRgbaPng(path.join(design,sheet.path))
assert.equal(image.sha256,hash(correction.path));assert.equal(image.rgba[3],0)
assert.equal(findAtlasCells(image,4,2).length,8)
assert.deepEqual(sheet.frames.map(f=>f.sourceFrame),[0,1,2,3,4,5,7,0,0])
assert.equal(sheet.duration,before.characters.find(c=>c.id==='cat').stateAtlases.idle.duration)
fs.mkdirSync(runtime,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'}),errors=[],external=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()+': '+r.failure()?.errorText));page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())})
 await page.goto(pathToFileURL(path.join(design,after.previewFile)).href);await page.waitForSelector('body[data-ready=true]')
 assert.equal(await page.evaluate(()=>window.vintageDetectivesPreview.getState().selected),'cat')
 await page.evaluate(()=>{const a=window.vintageDetectivesPreview;a.setMode('idle');a.restart()})
 const seen=await page.evaluate(async()=>{
  const frames=[],start=performance.now();await new Promise(done=>{function scan(){const n=Number(document.querySelector('.cards canvas').dataset.frame);if(frames.at(-1)!==n)frames.push(n);performance.now()-start<3500?requestAnimationFrame(scan):done()}scan()});return frames
 })
 assert.deepEqual([...new Set(seen)].sort((a,b)=>a-b),Array.from({length:9},(_,i)=>i));for(let i=1;i<seen.length;i++)assert.equal(seen[i],(seen[i-1]+1)%9)
 await page.locator('#play').click();const at=await page.evaluate(()=>window.vintageDetectivesPreview.getState().elapsed);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>window.vintageDetectivesPreview.getState().elapsed),at)
 await page.locator('#speed').selectOption('0.5');await page.locator('#play').click();const start=await page.evaluate(()=>window.vintageDetectivesPreview.getState().elapsed);await page.waitForTimeout(500);const end=await page.evaluate(()=>window.vintageDetectivesPreview.getState().elapsed);assert.ok(end-start>150&&end-start<420);await page.locator('#play').click()
 await page.evaluate(()=>window.vintageDetectivesPreview.seek('idle',0,false))
 await page.screenshot({path:path.join(runtime,'cat-home-light.png')})
 await page.locator('#theme').click();await page.screenshot({path:path.join(runtime,'cat-home-dark.png')});await page.locator('#theme').click()
 await page.locator('.cards .stage').screenshot({path:path.join(runtime,'cat-idle-overview.png')})
 for(const detail of [false,true]){
  await page.evaluate(detail=>{
   const item=window.vintageDetectivesData.characters.find(c=>c.id==='cat'),sheet=item.stateAtlases.idle,section=document.createElement('section');section.id='qa-writing';section.style.cssText='position:absolute;left:0;top:0;width:1200px;padding:16px;background:#fbf5ec;color:#53392f;z-index:999999';section.innerHTML='<h2>奶糖 · 笔尖与内页 · '+(detail?'放大检查':'完整动作')+'</h2>';const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:8px';section.append(grid)
   sheet.frames.forEach((_,i)=>{const full=document.createElement('canvas');full.width=full.height=512;window.draw(full,item,'idle',i,false);const shown=detail?document.createElement('canvas'):full;if(detail){shown.width=300;shown.height=190;shown.getContext('2d').drawImage(full,115,205,300,190,0,0,300,190)}shown.style.cssText='display:block;width:100%;height:auto;filter:url(#detectiveAlpha)';const fig=document.createElement('figure');fig.style.cssText='margin:0;background:#fffdfa;border:1px solid #ddcbb7;border-radius:10px';fig.append(shown);const caption=document.createElement('figcaption');caption.style.cssText='text-align:center;padding:8px';caption.textContent=(i+1)+' / '+sheet.frames.length;fig.append(caption);grid.append(fig)});document.body.append(section)
  },detail)
  await page.locator('#qa-writing').screenshot({path:path.join(runtime,detail?'pencil-page-closeups.png':'cat-home-film.png')});await page.locator('#qa-writing').evaluate(e=>e.remove())
 }
 await page.evaluate(()=>window.vintageDetectivesPreview.setMode('all'));await page.screenshot({path:path.join(runtime,'cat-four-states.png')})
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:path.join(runtime,'mobile.png'),fullPage:true})
 await page.locator('#inspect').click();await page.locator('#inspect-state').selectOption('idle');assert.equal(await page.locator('.frame-row button').count(),9);await page.locator('.frame-row button').nth(6).click();assert.equal(await page.evaluate(()=>window.vintageDetectivesPreview.getState().fixed.index),6)
 assert.deepEqual(errors,[]);assert.deepEqual(external,[])
 const report={passed:true,changedState:'cat/idle',unchangedConfirmedStates:27,rawSourcePoses:8,playbackPositions:9,sourceFrames:sheet.frames.map(f=>f.sourceFrame),originalTimingPreserved:true,sourcePngHashMatches:true,sourcePixelsModified:false,actualPlayback:seen,pause:true,halfSpeed:true,frameInspector:true,lightAndDark:true,mobileNoHorizontalOverflow:true,offline:true,errors}
 fs.writeFileSync(path.join(runtime,'verification.json'),JSON.stringify(report,null,2)+'\n')
 const oldOverview=fs.readFileSync(path.join(root,'.runtime/vintage-detectives-v1/overview.html'),'utf8')
 const previous=pathToFileURL(path.join(root,'.runtime/vintage-detectives-v1/screenshots/cat-idle-overview.png')).href
 const next=pathToFileURL(path.join(runtime,'cat-idle-overview.png')).href
 assert.ok(oldOverview.includes(previous))
 fs.writeFileSync(path.join(runtime,'overview-v2.html'),oldOverview.replace(previous,next))
 await page.setViewportSize({width:1100,height:1000});await page.goto(pathToFileURL(path.join(runtime,'overview-v2.html')).href);await page.screenshot({path:path.join(design,'七位伙伴-四态总览-V2.png'),fullPage:true})
 console.log(JSON.stringify(report,null,2))
}finally{await browser.close()}
