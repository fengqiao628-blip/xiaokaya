import {chromium} from '@playwright/test'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve}from'node:path'
import{pathToFileURL}from'node:url'
const root=resolve(import.meta.dirname,'..'),out=resolve(root,'.runtime/wedding-flower-v2'),design=resolve(root,'docs/design/婚礼花童-七位伙伴')
const manifest=JSON.parse(readFileSync(resolve(design,'manifest.json'),'utf8'))
const assert=(ok,m)=>{if(!ok)throw Error(m)}
const options={headless:true};if(!existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options),page=await browser.newPage({viewport:{width:1440,height:960}})
const errors=[];page.on('pageerror',e=>errors.push(e.message))
const sheets=[]
try{
 await page.goto(pathToFileURL(resolve(design,'动态预览.html')).href);await page.waitForSelector('body[data-ready=true]')
 await page.locator('#inspect').click()
 for(const c of manifest.characters){
  await page.locator('[data-pet="'+c.id+'"]').click()
  for(const state of ['study',...(c.id==='cat'?['celebrate']:[]),...(c.id==='rabbit'?['idle']:[])]){
   await page.locator('#inspect-state').selectOption(state)
   const frames=await page.locator('.frame-row canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
   const sheet=c.stateAtlases[state]
   assert(frames.length===sheet.frames.length,'Frame count')
   assert(frames[0]===frames.at(-1),'Loop seam drawing differs: '+c.id+state)
   if(state==='celebrate')assert(!sheet.frames.some(f=>f.sourceFrame===5),'Asymmetric cat eye frame remains')
   sheets.push({id:c.id,name:c.fullName,state,frames})
   await page.getByRole('button',{name:'停在第12帧',exact:true}).count().then(async count=>{if(count&&state!=='celebrate'){await page.getByRole('button',{name:'停在第12帧',exact:true}).click();assert(await page.locator('.cards canvas').getAttribute('data-frame')==='11','Frame12 not reachable')}})
  }
  await page.locator('[data-mode="study"]').click()
  if(await page.locator('#play').innerText()==='播放动画')await page.locator('#play').click()
  const samples=new Set()
  for(let i=0;i<23;i++){samples.add(await page.locator('.cards canvas').getAttribute('data-frame'));await page.waitForTimeout(180)}
  assert(samples.size>=9,'Normal-speed animation skipped too many keyframes '+c.id)
  console.log(JSON.stringify({id:c.id,normalSpeedFramesObserved:samples.size}))
 }
 for(const s of sheets){
  const file=resolve(out,s.id+'-'+s.state+'-film.html')
  const html='<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:20px Microsoft YaHei,sans-serif}h1{font-size:23px;margin:0 0 12px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;background:#fffaf4;border:1px solid #e5d4c1;border-radius:10px;text-align:center}img{display:block;width:100%}figcaption{padding:4px}</style><h1>'+s.name+' · '+s.state+' · V2</h1><main>'+s.frames.map((src,i)=>'<figure><img src="'+src+'"><figcaption>'+(i+1)+'</figcaption></figure>').join('')+'</main>'
  writeFileSync(file,html);await page.setViewportSize({width:1240,height:900});await page.goto(pathToFileURL(file).href);await page.screenshot({path:resolve(out,s.id+'-'+s.state+'-film.png'),fullPage:true})
 }
 assert(errors.length===0,errors.join(';'));writeFileSync(resolve(out,'repair-motion-check.json'),JSON.stringify({passed:true,normalSpeed:true,seamIdentical:true,catAsymmetricEyeExcluded:true,sheets:sheets.map(s=>({id:s.id,state:s.state,frames:s.frames.length})),errors},null,2))
}finally{await browser.close()}
