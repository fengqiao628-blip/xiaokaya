import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/乐器主题-七位伙伴'),out=path.join(root,'.runtime/music-v1')
const manifest=JSON.parse(fs.readFileSync(path.join(design,'manifest.json'),'utf8'))
const options={headless:true};if(!fs.existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options)
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 const overview=path.join(out,'all-four-states.html')
 let all=fs.readFileSync(overview,'utf8')
 for(const c of manifest.characters){
  assert.ok(c.instrument)
  all=all.replace(`${c.title} · undefined`,`${c.title} · ${c.instrument}`)
  const film=path.join(out,`${c.id}-performance-film.html`)
  const html=fs.readFileSync(film,'utf8').replace(`${c.fullName} · undefined`,`${c.fullName} · ${c.instrument}`)
  fs.writeFileSync(film,html)
  await page.goto(pathToFileURL(film).href)
  assert.ok(!(await page.locator('body').innerText()).includes('undefined'))
  await page.screenshot({path:path.join(design,`${c.name}-主页演奏8帧检查.png`),fullPage:true})
 }
 fs.writeFileSync(overview,all)
 await page.setViewportSize({width:1040,height:1000})
 await page.goto(pathToFileURL(overview).href)
 assert.ok(!(await page.locator('body').innerText()).includes('undefined'))
 await page.screenshot({path:path.join(design,'七位伙伴-四态总览.png'),fullPage:true})
 const perf=JSON.parse(fs.readFileSync(path.join(out,'performance-check.json'),'utf8'))
 for(const c of perf.checks)c.instrument=manifest.characters.find(m=>m.id===c.id).instrument
 perf.instrumentLabelsVerified=true
 fs.writeFileSync(path.join(out,'performance-check.json'),JSON.stringify(perf,null,2)+'\n')
 await page.goto('http://127.0.0.1:65413/')
 await page.waitForSelector('body[data-ready=true]')
 await page.locator('[data-pet=panda]').click()
 await page.locator('[data-mode=study]').click()
 await page.waitForTimeout(3450)
 assert.equal(await page.locator('.cards canvas').getAttribute('data-phase'),'loop')
 assert.equal(await page.locator('.cards canvas').getAttribute('data-frame'),'0')
 await page.screenshot({path:path.join(out,'screenshots/final-localhost-panda-study.png'),fullPage:true})
 console.log(JSON.stringify({labelsCorrect:true,overviewCorrect:true,localhostPreviewReady:true}))
}finally{await browser.close()}
