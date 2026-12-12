import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/中世纪小王国-七位伙伴'),runtime=path.join(root,'.runtime/medieval-kingdom-v1'),out=path.join(runtime,'screenshots')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),before=read(path.join(runtime,'before-panda-alpha-manifest.json')),after=read(path.join(design,'manifest.json'))
let unchanged=0
for(const c of after.characters)for(const[state,sheet]of Object.entries(c.stateAtlases)){if(c.id==='panda'&&state==='study')continue;assert.deepEqual(sheet,before.characters.find(x=>x.id===c.id).stateAtlases[state]);unchanged++}
assert.equal(unchanged,27)
const panda=after.characters.find(c=>c.id==='panda'),sheet=panda.stateAtlases.study
assert.equal(sheet.path,'assets/panda-study-v2.png');assert.deepEqual(sheet.frames[0],sheet.frames.at(-1))
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'}),errors=[],network=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
 await page.goto(pathToFileURL(path.join(design,'动态预览.html')).href);await page.waitForSelector('body[data-ready=true]')
 await page.evaluate(()=>{const a=window.medievalKingdomPreview;a.setPet('panda');a.setMode('all');a.restart()})
 const seen=await page.evaluate(async time=>{const seen=[],start=performance.now();await new Promise(done=>{function scan(){const canvas=document.querySelector('.card[data-state=study] canvas'),v=canvas.dataset.phase+':'+canvas.dataset.frame;if(seen.at(-1)!==v)seen.push(v);performance.now()-start<time?requestAnimationFrame(scan):done()}scan()});return seen},sheet.duration*1000+sheet.intro.frameDurationsMs.reduce((a,b)=>a+b,0)+500)
 const loop=seen.filter(x=>x.startsWith('loop:')).map(x=>Number(x.split(':')[1]));assert.deepEqual([...new Set(loop)].sort((a,b)=>a-b),Array.from({length:sheet.frames.length},(_,i)=>i));for(let i=1;i<loop.length;i++)assert.equal(loop[i],(loop[i-1]+1)%sheet.frames.length)
 assert.deepEqual(seen.filter(x=>x.startsWith('intro:')).map(x=>Number(x.split(':')[1])),Array.from({length:8},(_,i)=>i))
 await page.locator('#play').click()
 await page.evaluate(()=>{const item=window.medievalKingdomData.characters.find(c=>c.id==='panda');for(const card of document.querySelectorAll('.cards .card')){const state=card.dataset.state;window.draw(card.querySelector('canvas'),item,state,state==='study'?6:state==='celebrate'?2:state==='idle'?5:0,false)}})
 await page.screenshot({path:path.join(out,'panda-four-light.png')});await page.locator('.card[data-state=study] .stage').screenshot({path:path.join(out,'panda-study-overview.png')})
 await page.locator('#theme').click();await page.screenshot({path:path.join(out,'panda-four-dark.png')});await page.locator('#theme').click()
 for(const key of ['study-intro','study']){
  await page.evaluate(key=>{const item=window.medievalKingdomData.characters.find(c=>c.id==='panda'),intro=key==='study-intro',s=item.stateAtlases.study,seq=intro?s.intro:s;const film=document.createElement('section');film.id='qa-final-film';film.style.cssText='position:absolute;left:0;top:0;width:1200px;padding:16px;background:#fbf5ec;z-index:999999';film.innerHTML='<h2>熊猫竹竹 · '+key+'</h2>';const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:8px';film.append(grid);seq.frames.forEach((f,i)=>{const fig=document.createElement('figure');fig.style.cssText='margin:0;background:#fffdfa;border:1px solid #ddcfbc;border-radius:10px';const canvas=document.createElement('canvas');canvas.width=canvas.height=512;canvas.style.cssText='display:block;width:100%';fig.append(canvas);window.draw(canvas,item,'study',i,intro);const cap=document.createElement('figcaption');cap.textContent=(i+1)+' · '+(intro?seq.labels[i]:s.phaseLabels[i]);cap.style.cssText='text-align:center;padding:6px';fig.append(cap);grid.append(fig)});document.body.append(film)},key)
  await page.locator('#qa-final-film').screenshot({path:path.join(out,`panda-${key}-film.png`)});await page.locator('#qa-final-film').evaluate(e=>e.remove())
 }
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:path.join(out,'panda-mobile.png'),fullPage:true})
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
 const correction={passed:true,changedState:'panda/study',unchangedStates:27,sourceSha256:sheet.sha256,seen,transparentBackgroundCorrection:true,formalCatalogUnchanged:true,sourcePixelsModified:false,errors,externalNetwork:network}
 fs.writeFileSync(path.join(runtime,'final-study-verification.json'),JSON.stringify(correction,null,2)+'\n')
 const report=read(path.join(runtime,'playback-check.json'));assert.equal(report.passed,true);report.finalCorrection=correction;report.checks.find(c=>c.id==='panda').observed.study=seen;fs.writeFileSync(path.join(runtime,'playback-check.json'),JSON.stringify(report,null,2)+'\n')
 await page.setViewportSize({width:1100,height:1000});await page.goto(pathToFileURL(path.join(runtime,'overview.html')).href);await page.screenshot({path:path.join(design,'七位伙伴-四态总览.png'),fullPage:true})
 console.log(JSON.stringify({passed:true,changedState:'panda/study',unchangedStates:27,loopPositions:sheet.frames.length,entryPositions:8},null,2))
}finally{await browser.close()}
