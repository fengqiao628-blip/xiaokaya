import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
const root=resolve(import.meta.dirname,'..'), design=resolve(root,'docs/design/古典欧洲-七位伙伴'), evidence=resolve(root,'.runtime/classical-europe-v4')
const manifest=JSON.parse(readFileSync(resolve(design,'manifest.json'),'utf8'))
const entry=resolve(evidence,'delivery-main.cjs')
writeFileSync(entry,`const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(evidence,'delivery-profile'))});app.whenReady().then(()=>new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false}}).loadFile(${JSON.stringify(resolve(design,'奶糖与竹竹-V4播放对照.html'))}))`)
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!['ELECTRON_RUN_AS_NODE','ELECTRON_RENDERER_URL','XIAOKAOYA_E2E_PROFILE','XIAOKAOYA_REWARD_TRYON'].includes(k)))
const app=await electron.launch({executablePath:electronPath,args:[entry,'--mute-audio'],env})
const checks={redirects:[],video:null}
try{
  const page=await app.firstWindow()
  await page.setViewportSize({width:1160,height:900})
  await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
  checks.video=await page.locator('video').evaluate(async v=>{
    v.pause();v.currentTime=1.65
    await new Promise(resolve=>v.addEventListener('seeked',resolve,{once:true}))
    return {width:v.videoWidth,height:v.videoHeight,currentTime:v.currentTime,readyState:v.readyState}
  })
  assert.equal(checks.video.width,1120);assert.equal(checks.video.height,660)
  await page.screenshot({path:resolve(design,'奶糖与竹竹-V4实际播放.png'),fullPage:true})
  for(const file of ['动态预览-V3.html', ...manifest.characters.filter(c=>['cat','panda'].includes(c.id)).map(c=>`${c.name}-${c.title}-动作预览-V3.html`)]){
    await page.goto('file:///'+resolve(design,file).replaceAll('\\','/'))
    await page.getByText('修正版V4 · 完整角色帧',{exact:true}).waitFor()
    assert.ok(decodeURI(page.url()).endsWith('V4.html'))
    checks.redirects.push({from:file,to:decodeURI(page.url())})
  }
  checks.passed=true
}finally{await app.close();writeFileSync(resolve(evidence,'delivery-verification.json'),JSON.stringify(checks,null,2)+'\n')}
console.log(JSON.stringify(checks,null,2))
