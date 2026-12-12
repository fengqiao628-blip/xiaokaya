import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/中世纪小王国-七位伙伴'),out=path.join(root,'.runtime/medieval-kingdom-v1/screenshots')
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 await page.goto(pathToFileURL(path.join(design,'动态预览.html')).href);await page.waitForSelector('body[data-ready=true]');await page.locator('#play').click()
 for(const c of JSON.parse(fs.readFileSync(path.join(design,'manifest.json'),'utf8')).characters){
  await page.evaluate(id=>{
   const item=window.medievalKingdomData.characters.find(c=>c.id===id),sheet=item.stateAtlases.study,section=document.createElement('section');section.id='qa-hands';section.style.cssText='position:absolute;left:0;top:0;width:1200px;padding:16px;background:#fbf5ec;color:#53392f;z-index:999999';section.innerHTML='<h2>'+item.fullName+' · 翻书与手部</h2>';const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:8px';section.append(grid)
   sheet.frames.forEach((f,i)=>{const full=document.createElement('canvas');full.width=full.height=512;window.draw(full,item,'study',i,false);const shown=document.createElement('canvas');shown.width=310;shown.height=220;const center=f.x+(f.landmark.point[0]-f.clip[0])*f.scale;shown.getContext('2d').drawImage(full,center-155,235,310,220,0,0,310,220);shown.style.cssText='display:block;width:100%;filter:url(#medievalAlpha)';const fig=document.createElement('figure');fig.style.cssText='margin:0;background:#fffdfa;border:1px solid #decbb7;border-radius:10px';fig.append(shown);const cap=document.createElement('figcaption');cap.textContent=(i+1)+' · '+sheet.phaseLabels[i];cap.style.cssText='padding:7px;text-align:center;font-size:13px';fig.append(cap);grid.append(fig)});document.body.append(section)
  },c.id)
  await page.locator('#qa-hands').screenshot({path:path.join(out,`${c.id}-study-hands.png`)});await page.locator('#qa-hands').evaluate(e=>e.remove())
 }
 await page.evaluate(()=>{
  const section=document.createElement('section');section.id='qa-eyes';section.style.cssText='position:absolute;left:0;top:0;width:1260px;padding:16px;background:#fbf5ec;color:#53392f;z-index:999999';section.innerHTML='<h2>七位伙伴 · 全部休息帧双眼检查</h2>'
  for(const item of window.medievalKingdomData.characters){const h=document.createElement('h3');h.textContent=item.fullName;section.append(h);const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(9,1fr);gap:5px';section.append(grid);const sheet=item.stateAtlases.rest;sheet.frames.forEach((f,i)=>{const full=document.createElement('canvas');full.width=full.height=512;window.draw(full,item,'rest',i,false);const shown=document.createElement('canvas');shown.width=230;shown.height=205;const center=f.x+(f.landmark.point[0]-f.clip[0])*f.scale,top=f.y+f.bounds.top*f.scale;shown.getContext('2d').drawImage(full,center-115,top+20,230,205,0,0,230,205);shown.style.cssText='display:block;width:100%;background:#fffdfa;filter:url(#medievalAlpha)';grid.append(shown)})}document.body.append(section)
 })
 await page.locator('#qa-eyes').screenshot({path:path.join(out,'rest-eyes.png')})
 console.log('Saved seven enlarged page-turn strips and all rest eyes')
}finally{await browser.close()}
