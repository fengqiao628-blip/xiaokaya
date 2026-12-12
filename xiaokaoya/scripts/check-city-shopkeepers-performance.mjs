import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..')
const design=path.join(root,'docs/design/城市小店员-七位伙伴')
const out=path.join(root,'.runtime/city-shopkeepers-v1')
const manifest=JSON.parse(fs.readFileSync(path.join(design,'manifest.json'),'utf8'))
const options={headless:true}
if(!fs.existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options)
const page=await browser.newPage({viewport:{width:1440,height:960}})
const errors=[],checks=[]
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(pathToFileURL(path.join(design,'动态预览.html')).href)
 await page.waitForSelector('body[data-ready=true]')
 for(const c of manifest.characters){
  await page.evaluate(id=>{window.cityShopkeepersPreview.setPet(id);window.cityShopkeepersPreview.setMode('all');window.cityShopkeepersPreview.restart()},c.id)
  const observationMs=Math.max(...Object.values(c.stateAtlases).map(s=>s.duration*2000+(s.intro?.frameDurationsMs.reduce((a,b)=>a+b,0)??0)))+500
  const observed=await page.locator('.cards').evaluate((el,observationMs)=>new Promise(resolve=>{
   const seen={idle:[],study:[],rest:[],celebrate:[]},start=performance.now()
   const timer=setInterval(()=>{
    for(const card of el.querySelectorAll('.card')){
     const canvas=card.querySelector('canvas'),a=seen[card.dataset.state],value=canvas.dataset.phase+':'+canvas.dataset.frame
     if(a.at(-1)!==value)a.push(value)
    }
    if(performance.now()-start>observationMs){clearInterval(timer);resolve(seen)}
   },30)
  }),observationMs)
  for(const [state,sequence]of Object.entries(observed)){
   const frames=sequence.filter(s=>s.startsWith('loop:')).map(s=>Number(s.split(':')[1]))
   const count=c.stateAtlases[state].frames.length
   assert.deepEqual([...new Set(frames)].sort((a,b)=>a-b),Array.from({length:count},(_,i)=>i))
   for(let i=1;i<frames.length;i++)assert.equal(frames[i],(frames[i-1]+1)%count,`${c.id}/${state} skipped or reversed a pose`)
   if(state==='study')assert.deepEqual(sequence.filter(s=>s.startsWith('intro:')),Array.from({length:8},(_,i)=>'intro:'+i))
   else assert.ok(frames.filter((f,i)=>i>0&&f===0&&frames[i-1]===count-1).length>=2)
  }
  await page.locator('#inspect').click()
  await page.locator('#inspect-state').selectOption('idle')
  const frames=await page.locator('.frame-row canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
  const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:18px 'Microsoft YaHei',sans-serif}h1{font-size:24px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;border-radius:12px;background:#fffdfa;text-align:center}img{width:100%;display:block}figcaption{padding:8px}</style><h1>${c.fullName} · ${c.instrument}主页连续动作8帧</h1><main>${frames.map((f,i)=>`<figure><img src="${f}"><figcaption>第${i+1}帧</figcaption></figure>`).join('')}</main>`
  const film=path.join(out,`${c.id}-performance-film.html`)
  fs.writeFileSync(film,html)
  await page.locator('#inspect').click()
  checks.push({id:c.id,instrument:c.instrument,allStatesInOrder:true,performanceLoopedAtLeastTwice:true,studyIntroOnce:true,observed})
 }
 await page.getByRole('button',{name:'深色背景',exact:true}).click()
 await page.screenshot({path:path.join(out,'screenshots/city-shopkeepers-dark-desktop.png'),fullPage:true})
 await page.setViewportSize({width:390,height:900})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.screenshot({path:path.join(out,'screenshots/city-shopkeepers-dark-mobile.png'),fullPage:true})
 for(const c of manifest.characters){
  await page.setViewportSize({width:1440,height:1000})
  await page.goto(pathToFileURL(path.join(out,`${c.id}-performance-film.html`)).href)
  await page.screenshot({path:path.join(design,`${c.name}-主页小店动作8帧检查.png`),fullPage:true})
 }
 assert.deepEqual(errors,[])
 fs.writeFileSync(path.join(out,'performance-check.json'),JSON.stringify({passed:true,characters:7,states:28,checks,darkDesktop:true,darkMobile:true,errors},null,2)+'\n')
 console.log(JSON.stringify({passed:true,characters:7,states:28,continuousPerformanceLoops:true,darkDesktop:true,darkMobile:true,errors}))
}finally{await browser.close()}
