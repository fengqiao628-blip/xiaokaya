import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/theme-backgrounds/gallery')
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],network=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()))
 page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
 await page.goto(pathToFileURL(path.join(root,'docs/design/全主题动态背景/双击预览全部动态背景.html')).href)
 await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())))
 assert.equal(await page.locator('article').count(),24)
 await page.screenshot({path:path.join(dir,'desktop.png')})
 await page.getByRole('button',{name:'暂停动态',exact:true}).click()
 assert.equal(await page.locator('.theme-particle').first().evaluate(el=>getComputedStyle(el).animationPlayState),'paused')
 await page.getByRole('button',{name:'继续动态',exact:true}).click()
 await page.getByRole('button',{name:'查看夜间',exact:true}).click()
 await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())))
 await page.screenshot({path:path.join(dir,'night.png')})
 await page.setViewportSize({width:390,height:900})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.screenshot({path:path.join(dir,'mobile-night.png')})
 await page.emulateMedia({reducedMotion:'reduce'})
 assert.equal(await page.locator('.theme-effects').first().evaluate(el=>getComputedStyle(el).display),'none')
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.getByRole('button',{name:'查看白天',exact:true}).click()
 await page.setViewportSize({width:1600,height:1000})
 await page.addStyleTag({content:'main{grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;padding:20px;max-width:none}.caption{padding:10px}.caption h2{font-size:14px}.caption small{font-size:11px}header{position:relative}'})
 await page.screenshot({path:path.join(dir,'24-scenes-overview.png'),fullPage:true,animations:'disabled'})
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
 fs.writeFileSync(path.join(dir,'verification.json'),JSON.stringify({passed:true,scenes:24,offline:true,networkRequests:network,errors,desktopAndMobile:true,night:true,pauseResume:true,reducedMotion:true},null,2))
 console.log(JSON.stringify({passed:true,scenes:24,offline:true,errors}))
} finally {await browser.close()}
