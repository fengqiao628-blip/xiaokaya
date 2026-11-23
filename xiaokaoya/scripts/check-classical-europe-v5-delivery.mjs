import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
const root=resolve(import.meta.dirname,'..'),design=resolve(root,'docs/design/古典欧洲-七位伙伴'),evidence=resolve(root,'.runtime/classical-europe-v5')
const m=JSON.parse(readFileSync(resolve(design,'manifest.json'),'utf8')),entry=resolve(evidence,'delivery.cjs')
writeFileSync(entry,`const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(evidence,'delivery-profile'))});app.whenReady().then(()=>new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false}}).loadFile(${JSON.stringify(resolve(design,'动态预览-V4.html'))}))`)
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>k!=='ELECTRON_RUN_AS_NODE'))
const app=await electron.launch({executablePath:electronPath,args:[entry,'--mute-audio'],env}),checks=[]
try{
 const page=await app.firstWindow()
 for(const file of ['动态预览-V4.html',...m.characters.map(c=>`${c.name}-${c.title}-动作预览-V4.html`)]){
  await page.goto('file:///'+resolve(design,file).replaceAll('\\','/'))
  await page.getByText('修正版V5 · 完整角色帧',{exact:true}).waitFor()
  assert.ok(decodeURI(page.url()).endsWith('V5.html'));checks.push({from:file,to:decodeURI(page.url())})
 }
 await page.goto('file:///'+resolve(design,'动态预览-V5-翻书对照.html').replaceAll('\\','/'))
 await page.getByRole('button',{name:'第17帧',exact:true}).click()
 assert.equal(await page.locator('.reward-atlas>svg[data-source-frame="0"]').count(),5)
 for(const width of [1440,390]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 writeFileSync(resolve(evidence,'delivery-verification.json'),JSON.stringify({passed:true,redirects:checks,loopReturnSource:0,comparisonWidths:[1440,390]},null,2)+'\n')
 console.log(JSON.stringify({passed:true,redirects:checks.length,returnPose:true,widths:[1440,390]}))
}finally{await app.close()}
