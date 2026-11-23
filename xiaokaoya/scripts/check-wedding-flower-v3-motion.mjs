import{chromium}from'@playwright/test'
import{readFileSync,writeFileSync,existsSync}from'node:fs'
import{resolve}from'node:path'
import{pathToFileURL}from'node:url'
import assert from'node:assert/strict'
import{readRgbaPng}from'./companion-png.mjs'
const root=resolve(import.meta.dirname,'..'),design=resolve(root,'docs/design/婚礼花童-七位伙伴'),out=resolve(root,'.runtime/wedding-flower-v3')
const m=JSON.parse(readFileSync(resolve(design,'manifest.json'))),old=JSON.parse(readFileSync(resolve(out,'V2-manifest.json')))
assert.equal(m.version,3);assert.equal(m.published,false)
let unchanged=0
for(const c of m.characters){assert.equal(c.price,300);assert.equal(c.ready,false);for(const[state,sheet]of Object.entries(c.stateAtlases)){if(c.id==='rabbit'&&state==='idle'||c.id==='panda'&&state!=='study')continue;assert.deepEqual(sheet,old.characters.find(o=>o.id===c.id).stateAtlases[state]);unchanged++}}
assert.equal(unchanged,24)
const p=readRgbaPng(resolve(design,'assets/panda-v4.png')),patches=[]
for(const row of[0,2,3])for(let col=0;col<8;col++){
 const x0=Math.round(col*p.width/8),y0=Math.round(row*p.height/4),w=Math.round((col+1)*p.width/8)-x0,h=Math.round((row+1)*p.height/4)-y0,counts=[]
 for(const[a,b]of[[.28,.48],[.53,.74]]){let dark=0;for(let y=Math.round(h*.23);y<h*.42;y++)for(let x=Math.round(w*a);x<w*b;x++){const i=((y0+y)*p.width+x0+x)*4;if(p.rgba[i+3]>190&&p.rgba[i]<180&&p.rgba[i+1]<145&&p.rgba[i+2]<130)dark++}counts.push(dark)}
 assert.ok(counts.every(n=>n>300),'Permanent eye patch missing '+row+':'+col);patches.push({row,col,counts})
}
const options={headless:true};if(!existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options),page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],sheets=[]
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(pathToFileURL(resolve(design,'动态预览.html')).href);await page.waitForSelector('body[data-ready=true]')
 await page.locator('#inspect').click()
 for(const[id,states]of[['rabbit',['idle']],['panda',['idle','rest','celebrate']]]){
  await page.locator('[data-pet="'+id+'"]').click()
  for(const state of states){
   await page.locator('#inspect-state').selectOption(state)
   const frames=await page.locator('.frame-row canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
   assert.equal(frames.length,id==='rabbit'?16:8)
   if(id==='rabbit'){
    assert.equal(frames[0],frames.at(-1));assert.ok(new Set(frames).size>=14)
    await page.getByRole('button',{name:'停在第16帧',exact:true}).click()
    assert.equal(await page.locator('.cards canvas').getAttribute('data-frame'),'15')
    await page.locator('#play').click()
    const seen=new Set();for(let i=0;i<75;i++){seen.add(await page.locator('.cards canvas').getAttribute('data-frame'));await page.waitForTimeout(100)}
    assert.ok(seen.size>=14,'Bridal loop did not play enough poses')
    console.log(JSON.stringify({rabbitFrames:frames.length,normalSpeedPoses:seen.size}))
   }
   sheets.push({id,state,frames})
  }
  await page.locator('[data-mode=all]').click();await page.screenshot({path:resolve(out,id+'-four-states.png')})
 }
 for(const s of sheets){
  const html='<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:20px Microsoft YaHei,sans-serif}h1{font-size:23px;margin:0 0 12px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;background:#fffaf4;border:1px solid #e5d4c1;border-radius:10px;text-align:center}img{display:block;width:100%}figcaption{padding:4px}</style><h1>'+s.id+' · '+s.state+' · V3</h1><main>'+s.frames.map((src,i)=>'<figure><img src="'+src+'"><figcaption>'+(i+1)+'</figcaption></figure>').join('')+'</main>'
  const file=resolve(out,s.id+'-'+s.state+'-film.html');writeFileSync(file,html)
  await page.setViewportSize({width:1240,height:900});await page.goto(pathToFileURL(file).href);await page.screenshot({path:resolve(out,s.id+'-'+s.state+'-film.png'),fullPage:true})
 }
 assert.equal(errors.length,0)
 const result={passed:true,version:3,unchangedStates:unchanged,rabbitIdleFrames:16,rabbitLoopSeamIdentical:true,pandaEyePatchFrames:24,minimumDarkEyePatchPixels:Math.min(...patches.flatMap(p=>p.counts)),patches,errors}
 writeFileSync(resolve(out,'repair-motion-check.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({passed:true,unchangedStates:unchanged,pandaEyePatchFrames:24}))
}finally{await browser.close()}
