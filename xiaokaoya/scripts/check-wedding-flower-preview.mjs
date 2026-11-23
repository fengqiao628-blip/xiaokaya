import { chromium } from '@playwright/test'
import { readFileSync,writeFileSync,mkdirSync,existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
const root=resolve(import.meta.dirname,'..'),design=resolve(root,'docs/design/婚礼花童-七位伙伴')
const manifest=JSON.parse(readFileSync(resolve(design,'manifest.json'),'utf8'))
const out=resolve(root,'.runtime/wedding-flower-v'+manifest.version)
const assert=(value,message)=>{if(!value)throw Error(message)}
mkdirSync(resolve(out,'companions'),{recursive:true})
const options={headless:true}
if(!existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options)
const page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],network=[]
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
const url=pathToFileURL(resolve(design,'动态预览.html')).href
const rows=[],checks=[]
try {
 await page.goto(url);await page.waitForSelector('body[data-ready="true"]')
 assert(manifest.published===false&&manifest.characters.every(c=>c.price===300&&c.ready===false),'Preview must remain unpublished at300')
 for(const c of manifest.characters){
  await page.locator(`[data-pet="${c.id}"]`).click()
  assert(await page.locator('.cards .card').count()===4,`${c.id}: four states missing`)
  await page.waitForTimeout(550)
  const animated=await page.locator('.cards canvas').evaluateAll(items=>items.map(c=>Number(c.dataset.frame)))
  assert(animated.some(f=>f>0),`${c.id}: animation did not progress`)
  if((await page.locator('#play').getAttribute('aria-pressed'))==='true')await page.locator('#play').click()
  const hashes=await page.locator('.cards canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
  await page.waitForTimeout(150)
  assert(JSON.stringify(hashes)===JSON.stringify(await page.locator('.cards canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))),`${c.id}: pause changed frames`)
  await page.screenshot({path:resolve(out,`companions/${c.id}.png`)})
  const pictures=await page.locator('.cards canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
  rows.push({name:c.fullName,title:c.title,pictures})
  await page.locator('#inspect').click();await page.locator('#inspect-state').selectOption('study')
  assert(await page.locator('.frame-row button').count()===12,`${c.id}: study filmstrip missing`)
  const frameImages=await page.locator('.frame-row canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
  writeFileSync(resolve(out,`${c.id}-study-frames.json`),JSON.stringify(frameImages))
  assert(new Set(frameImages).size>=4,`${c.id}: source drawings lack distinct page movement`)
  await page.getByRole('button',{name:'停在第4帧',exact:true}).click();await page.waitForTimeout(100)
  assert(await page.locator('.cards canvas').getAttribute('data-frame')==='3',`${c.id}: fixed frame selection failed`)
  await page.locator('#inspect').click();await page.locator('[data-mode="all"]').click()
  await page.locator('#play').click()
  checks.push({id:c.id,fourStates:true,animationProgress:true,pauseStable:true,studyDistinctFrames:new Set(frameImages).size,fixedFrame:true})
 }
 await page.locator('[data-pet="rabbit"]').click();await page.locator('#theme').click()
 await page.screenshot({path:resolve(out,'rabbit-dark.png')})
 await page.setViewportSize({width:390,height:844});await page.locator('#inspect').click();await page.locator('#inspect-state').selectOption('celebrate')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Mobile overflow')
 await page.screenshot({path:resolve(out,'mobile-inspector.png'),fullPage:true})
 await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await page.waitForSelector('body[data-ready="true"]')
 assert(await page.locator('#play').innerText()==='播放动画','Reduced motion must start static')
 const contact=`<!doctype html><meta charset="utf-8"><title>婚礼花童四态总览</title><style>*{box-sizing:border-box}body{margin:0;padding:22px;background:#fbf5ec;color:#53392f;font:16px 'Microsoft YaHei',sans-serif}h1{text-align:center;font-size:25px;margin:0 0 8px}p{text-align:center;margin:0 0 18px}section{display:grid;grid-template-columns:190px repeat(4,1fr);align-items:center;gap:8px;border-top:1px solid #e5d4c1;padding:8px 0}.head{text-align:center}.label strong,.label span{display:block;margin:6px}img{width:190px;height:190px;object-fit:contain;background:#fffaf4;border-radius:12px}</style><h1>婚礼花童 · 七位伙伴四态预览</h1><p>每套300小鸭币 · 待确认，未上架</p><section class="head"><span>伙伴 / 服装</span><strong>主页</strong><strong>学习中</strong><strong>休息</strong><strong>结束</strong></section>${rows.map(r=>`<section><div class="label"><strong>${r.name}</strong><span>${r.title}</span></div>${r.pictures.map(img=>`<img src="${img}" alt="${r.name}">`).join('')}</section>`).join('')}`
 writeFileSync(resolve(out,'四态总览.html'),contact)
 await page.setViewportSize({width:1070,height:900});await page.goto(pathToFileURL(resolve(out,'四态总览.html')).href);await page.screenshot({path:resolve(design,'七位伙伴-四态总览.png'),fullPage:true})
 const originalHash=createHash('sha256').update(readFileSync(resolve(root,'src/rewards/catalog.ts'))).digest('hex')
 assert(originalHash===manifest.formalCatalogSha256,'Formal catalog changed')
 assert(errors.length===0,'Page errors: '+errors.join(';'))
 assert(network.length===0,'Preview must work fully offline')
 const result={passed:true,version:manifest.version,characters:7,states:28,studyFrames:12,price:300,allDraft:true,formalCatalogUnchanged:true,offline:true,errors,checks,reducedMotion:true,mobileOverflow:false}
 writeFileSync(resolve(out,'playback-check.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2))
}finally{await browser.close()}
