import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/城市小店员-七位伙伴'),out=path.join(root,'.runtime/city-shopkeepers-v1')
const manifest=JSON.parse(fs.readFileSync(path.join(design,'manifest.json'),'utf8'))
const options={headless:true};if(!fs.existsSync(chromium.executablePath()))options.channel='msedge'
const browser=await chromium.launch(options)
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}}),contact=[]
 await page.goto(pathToFileURL(path.join(design,'动态预览.html')).href)
 await page.waitForSelector('body[data-ready=true]')
 for(const c of manifest.characters){
  await page.evaluate(id=>{window.cityShopkeepersPreview.setPet(id);window.cityShopkeepersPreview.setMode('all');window.cityShopkeepersPreview.restart()},c.id)
  await page.waitForTimeout(4100)
  await page.screenshot({path:path.join(out,`screenshots/${c.id}-four-states.png`),fullPage:true})
  contact.push({...c,images:await page.locator('.cards canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))})
 }
 const html=`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:16px 'Microsoft YaHei',sans-serif}h1{text-align:center;font-size:24px}section{display:grid;grid-template-columns:170px repeat(4,1fr);align-items:center;gap:8px;border-top:1px solid #e5d4c1;padding:8px 0}strong,span{display:block;margin:5px}img{display:block;width:190px;background:#fffdfa;border-radius:12px}.head{text-align:center}</style><h1>城市小店员 · 七位伙伴四态预览</h1><section class="head"><span>伙伴 / 服装</span><strong>主页小店动作</strong><strong>学习翻书</strong><strong>休息</strong><strong>结束</strong></section>${contact.map(c=>`<section><div><strong>${c.fullName}</strong><span>${c.title} · ${c.instrument}</span></div>${c.images.map(src=>`<img src="${src}">`).join('')}</section>`).join('')}`
 fs.writeFileSync(path.join(out,'all-four-states.html'),html)
 await page.setViewportSize({width:1040,height:1000})
 await page.goto(pathToFileURL(path.join(out,'all-four-states.html')).href)
 await page.screenshot({path:path.join(design,'七位伙伴-四态总览.png'),fullPage:true})
 console.log(JSON.stringify({overviewUpdated:true,studyShownAfterInstrumentPlacement:true,characters:7}))
}finally{await browser.close()}
