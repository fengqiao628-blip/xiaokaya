import{chromium}from'@playwright/test'
import{readFileSync,writeFileSync,existsSync}from'node:fs'
import{resolve}from'node:path'
import{pathToFileURL}from'node:url'
import assert from'node:assert/strict'
const root=resolve(import.meta.dirname,'..'),design=resolve(root,'docs/design/婚礼花童-七位伙伴'),out=resolve(root,'.runtime/wedding-flower-v5')
const m=JSON.parse(readFileSync(resolve(design,'manifest.json'))),old=JSON.parse(readFileSync(resolve(out,'V4-manifest.json')))
assert.equal(m.version,5);assert.equal(m.published,false)
let unchanged=0
for(const c of m.characters){const before=old.characters.find(p=>p.id===c.id);assert.equal(c.price,300);assert.equal(c.ready,false);for(const[state,sheet]of Object.entries(c.stateAtlases)){if(c.id==='rabbit'&&state==='study')continue;assert.deepEqual(sheet,before.stateAtlases[state]);unchanged++}}
assert.equal(unchanged,27)
const study=m.characters.find(c=>c.id==='rabbit').stateAtlases.study,previous=old.characters.find(c=>c.id==='rabbit').stateAtlases.study
assert.equal(study.frames.length,12);assert.equal(study.duration,previous.duration);assert.deepEqual(study.frameDurationsMs,previous.frameDurationsMs);assert.deepEqual(study.frames.map(f=>f.sourceFrame),previous.frames.map(f=>f.sourceFrame))
for(const f of study.frames){const b=f.bounds;assert.ok(b.left*f.scale+f.x>=0&&b.right*f.scale+f.x<=512&&b.top*f.scale+f.y>=0&&b.bottom*f.scale+f.y<=512)}
const options={headless:true};if(!existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options),page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],network=[]
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
const makeHtml=(title,frames,close=false)=>'<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:20px Microsoft YaHei,sans-serif}h1{font-size:23px;margin:0 0 12px}main{display:grid;grid-template-columns:repeat('+ (close?3:4)+',1fr);gap:8px}figure{margin:0;background:#fffaf4;border:1px solid #e5d4c1;border-radius:10px;text-align:center;overflow:hidden}.crop{'+(close?'height:310px;overflow:hidden':'')+'}img{display:block;width:100%;'+(close?'margin-top:-90px;':'')+'}figcaption{padding:7px}</style><h1>'+title+'</h1><main>'+frames.map(f=>'<figure><div class="crop"><img src="'+f.src+'"></div><figcaption>第'+(f.i+1)+'帧</figcaption></figure>').join('')+'</main>'
try{
 await page.goto(pathToFileURL(resolve(design,'动态预览.html')).href+'?pet=rabbit');await page.waitForSelector('body[data-ready=true]')
 await page.locator('[data-mode=study]').click();const seen=new Set()
 for(let i=0;i<45;i++){seen.add(await page.locator('.cards canvas').getAttribute('data-frame'));await page.waitForTimeout(100)}
 assert.ok(seen.size>=11)
 await page.locator('#play').click();const frozen=await page.locator('.cards canvas').evaluate(c=>c.toDataURL());await page.waitForTimeout(180);assert.equal(await page.locator('.cards canvas').evaluate(c=>c.toDataURL()),frozen)
 await page.locator('#inspect').click();await page.locator('#inspect-state').selectOption('study')
 const frames=await page.locator('.frame-row canvas').evaluateAll(items=>items.map((c,i)=>({i,src:c.toDataURL()})))
 assert.equal(frames.length,12);assert.equal(frames[0].src,frames[11].src)
 await page.getByRole('button',{name:'停在第6帧',exact:true}).click();await page.screenshot({path:resolve(out,'study-page.png'),fullPage:true})
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 const full=resolve(out,'study-film.html');writeFileSync(full,makeHtml('糯糯 · 学习上半身修正 V5 · 12帧',frames));await page.setViewportSize({width:1440,height:1000});await page.goto(pathToFileURL(full).href);await page.screenshot({path:resolve(design,'糯糯-学习12帧检查-V5.png'),fullPage:true})
 const close=resolve(out,'upper-body.html');writeFileSync(close,makeHtml('糯糯 · 肩部、袖口与前臂连接 · V5',[0,3,5,6,8,10].map(i=>frames[i]),true));await page.setViewportSize({width:1560,height:900});await page.goto(pathToFileURL(close).href);await page.screenshot({path:resolve(design,'糯糯-学习上半身放大-V5.png'),fullPage:true})
 assert.equal(errors.length,0);assert.equal(network.length,0)
 const result={passed:true,version:5,changedStates:1,unchangedStates:27,studyFrames:12,normalSpeedPositions:seen.size,approvedOrderAndTimingPreserved:true,pauseStable:true,loopSameCompleteDrawing:true,noCanvasOverflow:true,mobileNoOverflow:true,offline:true,errors}
 writeFileSync(resolve(out,'study-connection-check.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result))
}finally{await browser.close()}
