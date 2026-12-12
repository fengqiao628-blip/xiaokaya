import {chromium} from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/花间小园丁-七位伙伴'),out=path.join(root,'.runtime/garden-v6')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),manifest=read(path.join(design,'manifest-V6.json')),before=read(path.join(design,'manifest-V5.json'))
for(const c of manifest.characters)if(c.id!=='duck')assert.deepEqual(c,before.characters.find(p=>p.id===c.id))
const duck=manifest.characters.find(c=>c.id==='duck'),prior=before.characters.find(c=>c.id==='duck')
for(const state of Object.keys(duck.stateAtlases)){assert.deepEqual(duck.stateAtlases[state].frameDurationsMs,prior.stateAtlases[state].frameDurationsMs);assert.equal(duck.stateAtlases[state].frames.length,prior.stateAtlases[state].frames.length)}
const options={headless:true};if(!fs.existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options),errors=[],network=[],contact=[]
fs.mkdirSync(path.join(out,'screenshots'),{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:980}})
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
 await page.goto(pathToFileURL(path.join(design,'动态预览-V6.html')).href);await page.waitForSelector('body[data-ready=true]')
 for(const c of manifest.characters){
  await page.evaluate(id=>{window.gardenPreview.setPet(id);window.gardenPreview.setMode('all');window.gardenPreview.restart()},c.id)
  await page.waitForTimeout(4100)
  if(c.id==='duck')await page.screenshot({path:path.join(out,'screenshots/duck-four-states.png'),fullPage:true})
  contact.push({...c,images:await page.locator('.cards canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))})
 }
 await page.evaluate(()=>{window.gardenPreview.setPet('duck');window.gardenPreview.setMode('all');window.gardenPreview.restart()})
 await page.locator('#inspect').click()
 const films=[]
 for(const [state,name,count]of [['idle','主页园艺8帧检查',8],['study-intro','学习入场8帧检查',8],['study','学习12帧检查',12]]){
  await page.locator('#inspect-state').selectOption(state)
  const frames=await page.locator('.frame-row canvas').evaluateAll(items=>items.map(c=>c.toDataURL()));assert.equal(frames.length,count)
  if(state!=='study-intro')assert.equal(frames[0],frames.at(-1))
  const html=`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:18px 'Microsoft YaHei',sans-serif}h1{font-size:24px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;background:#fffdfa;border-radius:12px;text-align:center}img{width:100%;display:block}figcaption{padding:8px}</style><h1>小鸭阿鸭 · ${name}</h1><main>${frames.map((src,i)=>`<figure><img src="${src}"><figcaption>第${i+1}帧</figcaption></figure>`).join('')}</main>`
  const file=path.join(out,state+'-film.html');fs.writeFileSync(file,html);films.push({file,name})
 }
 await page.locator('#inspect').click();await page.getByRole('button',{name:'深色背景',exact:true}).click();await page.waitForTimeout(4100)
 await page.setViewportSize({width:390,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.screenshot({path:path.join(out,'screenshots/duck-mobile.png'),fullPage:true})
 await page.setViewportSize({width:1440,height:1000})
 for(const f of films){await page.goto(pathToFileURL(f.file).href);await page.screenshot({path:path.join(design,'阿鸭-'+f.name+'.png'),fullPage:true})}
 const html=`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:16px 'Microsoft YaHei',sans-serif}h1{text-align:center;font-size:24px}section{display:grid;grid-template-columns:170px repeat(4,1fr);align-items:center;gap:8px;border-top:1px solid #e5d4c1;padding:8px 0}strong,span{display:block;margin:5px}img{display:block;width:190px;background:#fffdfa;border-radius:12px}.head{text-align:center}</style><h1>花间小园丁 · 七位伙伴四态预览</h1><section class="head"><span>伙伴 / 服装</span><strong>主页</strong><strong>学习</strong><strong>休息</strong><strong>结束</strong></section>${contact.map(c=>`<section><div><strong>${c.fullName}</strong><span>${c.title}</span></div>${c.images.map(src=>`<img src="${src}">`).join('')}</section>`).join('')}`
 const file=path.join(out,'four-state-contact.html');fs.writeFileSync(file,html);await page.setViewportSize({width:1040,height:1000});await page.goto(pathToFileURL(file).href);await page.screenshot({path:path.join(design,'七位伙伴-四态总览.png'),fullPage:true})
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
 fs.writeFileSync(path.join(out,'preview-check.json'),JSON.stringify({passed:true,scope:'鞋子素材与页面显示核对，未重复V5完整播放功能检查。',otherSixExactlyPreserved:true,duckPlaybackTimingsPreserved:true,duckFourStatesRendered:true,homeFrames:8,entryFrames:8,studyFrames:12,loopEndsMatch:true,mobileNoOverflow:true,offline:true,errors},null,2)+'\n')
 console.log(JSON.stringify({passed:true,otherSixExactlyPreserved:true,duckFourStatesRendered:true,mobileNoOverflow:true,errors}))
}finally{await browser.close()}
