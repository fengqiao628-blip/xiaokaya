import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..'),design=resolve(root,'docs/design/古典欧洲-七位伙伴'),evidence=resolve(root,'.runtime/classical-europe-v4')
mkdirSync(evidence,{recursive:true})
const m=JSON.parse(readFileSync(resolve(design,'manifest.json'),'utf8'))
const entry=resolve(evidence,'inspect.cjs')
writeFileSync(entry,`const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(evidence,'inspect-profile'))});app.whenReady().then(()=>{new BrowserWindow({width:1792,height:590,show:false,webPreferences:{offscreen:true,backgroundThrottling:false}}).loadURL('about:blank')})`)
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>k!=='ELECTRON_RUN_AS_NODE'))
const app=await electron.launch({executablePath:electronPath,args:[entry,'--mute-audio'],env})
try{
 const page=await app.firstWindow();await page.setViewportSize({width:1792,height:590})
 for(const c of m.characters){
  const panels=Object.entries(c.states).map(([state,sheet])=>{
    const p=sheet.frames[0],u='data:image/png;base64,'+readFileSync(resolve(design,sheet.path)).toString('base64')
    return `<div><h3>${c.name} / ${state}</h3><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512"><defs><clipPath id="${state}"><rect x="${p.sourceClip[0]}" y="${p.sourceClip[1]}" width="${p.sourceClip[2]}" height="${p.sourceClip[3]}"/></clipPath></defs><image href="${u}" width="${sheet.width}" height="${sheet.height}" clip-path="url(#${state})"/>${Array.from({length:12},(_,i)=>`<line x1="${i*40}" y1="0" x2="${i*40}" y2="512" stroke="#30a0e0" stroke-opacity=".35"/><text x="${i*40+2}" y="14" font-size="12" fill="#036">${i*40}</text>`).join('')}${Array.from({length:13},(_,i)=>`<line x1="0" y1="${i*40}" x2="448" y2="${i*40}" stroke="#30a0e0" stroke-opacity=".35"/><text x="2" y="${i*40-2}" font-size="12" fill="#036">${i*40}</text>`).join('')}</svg></div>`
  }).join('')
  await page.setContent(`<style>body{margin:0;background:#faf6ef;display:flex}div{width:448px}h3{margin:5px;font:18px sans-serif}svg{width:448px;height:512px}</style>${panels}`)
  await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));await new Promise(requestAnimationFrame)})
  await page.screenshot({path:resolve(evidence,c.id+'-landmarks.png'),fullPage:true})
 }
}finally{await app.close()}
console.log('7 read-only source-coordinate boards saved')
