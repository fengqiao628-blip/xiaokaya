import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const root=resolve(import.meta.dirname,'..'),design=resolve(root,'docs/design/古典欧洲-七位伙伴'),out=resolve(root,'.runtime/classical-europe-v6-inspect')
mkdirSync(out,{recursive:true})
const m=JSON.parse(readFileSync(resolve(design,'manifest.json'),'utf8')),entry=resolve(out,'main.cjs')
writeFileSync(entry,`const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(out,'profile'))});app.whenReady().then(()=>new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false}}).loadURL('about:blank'))`)
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>k!=='ELECTRON_RUN_AS_NODE'))
const app=await electron.launch({executablePath:electronPath,args:[entry],env})
try{const page=await app.firstWindow();await page.setViewportSize({width:1200,height:1000})
for(const c of m.characters.filter(c=>m.studyRedrawCompanions.includes(c.id))){
 await page.goto('file:///'+resolve(design,`${c.name}-${c.title}-动作预览-V5.html`).replaceAll('\\','/'))
 await page.getByRole('tab',{name:'学习',exact:true}).click()
 await page.addStyleTag({content:'.stage{max-height:none!important;height:720px!important}.reward-atlas{width:100%!important;height:720px!important;max-width:none!important} .reward-atlas>svg{height:720px!important;width:100%!important}'})
 for(const frame of [1,4,7,9,13,15]){
  await page.getByRole('button',{name:`第${frame+1}帧`,exact:true}).click()
  await page.locator(`.reward-atlas>svg[data-frame="${frame}"]`).waitFor()
  await page.locator('.reward-atlas>svg').evaluate(el=>el.setAttribute('viewBox','125 190 270 225'))
  await page.locator('.stage').screenshot({path:resolve(out,`${c.id}-frame-${frame+1}-book-detail.png`)})
 }
}
}finally{await app.close()}
console.log('30 enlarged actual-playback anatomy details saved; no source PNG modified')
