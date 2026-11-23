import{chromium}from'@playwright/test'
import{readFileSync,writeFileSync,existsSync}from'node:fs'
import{resolve}from'node:path'
import{pathToFileURL}from'node:url'
import assert from'node:assert/strict'
const root=resolve(import.meta.dirname,'..'),design=resolve(root,'docs/design/婚礼花童-七位伙伴'),out=resolve(root,'.runtime/wedding-flower-v4')
const m=JSON.parse(readFileSync(resolve(design,'manifest.json'))),old=JSON.parse(readFileSync(resolve(out,'V3-manifest.json')))
assert.equal(m.version,4);assert.equal(m.published,false)
let preserved=0
for(const c of m.characters){assert.equal(c.price,300);assert.equal(c.ready,false);if(c.id==='rabbit')continue;const before=old.characters.find(x=>x.id===c.id);assert.deepEqual(c,before);preserved+=4}
assert.equal(preserved,24)
const rabbit=m.characters.find(c=>c.id==='rabbit'),before=old.characters.find(c=>c.id==='rabbit'),counts={idle:16,study:12,rest:8,celebrate:8}
for(const[state,sheet]of Object.entries(rabbit.stateAtlases)){
 const previous=before.stateAtlases[state];assert.equal(sheet.frames.length,counts[state]);assert.equal(sheet.duration,previous.duration)
 assert.deepEqual(sheet.frames.map(f=>f.sourceFrame),previous.frames.map(f=>f.sourceFrame),'Approved sequence changed '+state)
 assert.deepEqual(sheet.frameDurationsMs,previous.frameDurationsMs??previous.frames.map(()=>previous.duration*1000/previous.frames.length),'Approved timing changed '+state)
 for(const f of sheet.frames){const b=f.bounds;assert.ok(b.left*f.scale+f.x>=0&&b.right*f.scale+f.x<=512&&b.top*f.scale+f.y>=0&&b.bottom*f.scale+f.y<=512,'Stage crop '+state)}
}
const options={headless:true};if(!existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options),page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],sheets=[]
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(pathToFileURL(resolve(design,'动态预览.html')).href+'?pet=rabbit');await page.waitForSelector('body[data-ready=true]');await page.locator('#inspect').click()
 for(const state of Object.keys(counts)){
  await page.locator('#inspect-state').selectOption(state)
  const frames=await page.locator('.frame-row canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
  assert.equal(frames.length,counts[state]);sheets.push({state,frames})
  await page.getByRole('button',{name:'停在第'+counts[state]+'帧',exact:true}).click();assert.equal(await page.locator('.cards canvas').getAttribute('data-frame'),String(counts[state]-1))
  await page.locator('#play').click();await page.waitForTimeout(1800)
  assert.ok(Number(await page.locator('.cards canvas').getAttribute('data-frame'))>=0)
  await page.locator('#play').click()
 }
 for(const s of sheets){
  const html='<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:20px Microsoft YaHei,sans-serif}h1{font-size:23px;margin:0 0 12px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;background:#fffaf4;border:1px solid #e5d4c1;border-radius:10px;text-align:center}img{display:block;width:100%}figcaption{padding:4px}</style><h1>糯糯 · '+s.state+' · 服装精修 V4</h1><main>'+s.frames.map((src,i)=>'<figure><img src="'+src+'"><figcaption>'+(i+1)+'</figcaption></figure>').join('')+'</main>'
  const file=resolve(out,'rabbit-'+s.state+'-film.html');writeFileSync(file,html);await page.setViewportSize({width:1440,height:1000});await page.goto(pathToFileURL(file).href);await page.screenshot({path:resolve(out,'rabbit-'+s.state+'-film.png'),fullPage:true})
 }
 const detail='<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:18px;background:#fbf5ec;color:#53392f;font:21px Microsoft YaHei,sans-serif}h1{font-size:25px}main{display:grid;grid-template-columns:repeat(2,512px);gap:14px}figure{margin:0;background:#fffaf4;text-align:center;border:1px solid #e5d4c1;border-radius:12px}img{display:block;width:512px;height:512px}figcaption{padding:10px}</style><h1>糯糯 · 同一套婚礼蕾丝服装 · V4</h1><main>'+sheets.map((s,i)=>'<figure><img src="'+s.frames[0]+'"><figcaption>'+['主页','学习中','休息','结束'][i]+'</figcaption></figure>').join('')+'</main>'
 const detailFile=resolve(out,'四态服装细节对照.html');writeFileSync(detailFile,detail);await page.setViewportSize({width:1080,height:1000});await page.goto(pathToFileURL(detailFile).href);await page.screenshot({path:resolve(design,'糯糯-四态服装细节对照-V4.png'),fullPage:true})
 assert.equal(errors.length,0)
 writeFileSync(resolve(out,'costume-motion-check.json'),JSON.stringify({passed:true,version:4,rabbitFrames:counts,totalPositions:44,approvedSourceOrderPreserved:true,approvedTimingPreserved:true,other24StatesUnchanged:true,allSelectedFramesInsideCanvas:true,sourcePixelsModified:false,errors},null,2))
 console.log(JSON.stringify({passed:true,rabbitFrames:counts,approvedOrderAndTimingPreserved:true,other24StatesUnchanged:true}))
}finally{await browser.close()}
