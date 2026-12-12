import { test,expect,_electron as electron,type ElectronApplication,type Page } from '@playwright/test'
import electronPath from 'electron'
import { resolve,sep } from 'node:path'
import { mkdir,writeFile,unlink,stat } from 'node:fs/promises'
let app:ElectronApplication,page:Page
const dir='.runtime/music-e2e'
async function launch(profile:string) {
  const env=Object.fromEntries(Object.entries(process.env).filter(([k,v])=>v!==undefined&&!['ELECTRON_RUN_AS_NODE','ELECTRON_RENDERER_URL'].includes(k))) as Record<string,string>
  app=await electron.launch({executablePath:electronPath as unknown as string,args:[resolve('.'),'--mute-audio'],env:{...env,XIAOKAOYA_E2E_PROFILE:profile}})
  page=await app.firstWindow()
  await expect(page.getByRole('heading',{name:'今天，也向前一小步。'})).toBeVisible()
  expect((await page.evaluate(()=>window.desktop.getInfo())).environment).toBe('test')
  await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.setContentSize(1440,1000);w.setPosition(-20000,0);w.showInactive()})
  await page.addInitScript(()=>{
    const OriginalAudio=window.Audio
    ;(window as any).__testAudio=[]
    window.Audio=class extends OriginalAudio {
      constructor(src?:string){super(src);(window as any).__testAudio.push(this)}
    }
  })
  await page.reload()
  await expect(page.getByRole('heading',{name:'今天，也向前一小步。'})).toBeVisible()
}
const music=()=>page.evaluate(()=>((window as any).__testAudio as HTMLAudioElement[]).filter(a=>a.src.includes('/local-music/')).map(a=>({src:a.src,paused:a.paused,volume:a.volume,time:a.currentTime,ready:a.readyState})))
async function settings(){await page.getByRole('button',{name:'学习伙伴',exact:true}).click()}
test.afterEach(async()=>{await app?.close().catch(()=>{})})
test('four local slots, quiet launch, narration ducking, seasonal switching, study pause/resume and persistent imports',async()=>{
  test.setTimeout(150000)
  await mkdir(dir,{recursive:true})
  // Original, quiet PCM tone for decoding checks only; never substitute it for the requested music.
  const seconds=10,rate=16000,samples=seconds*rate,bytes=Buffer.alloc(44+samples*2)
  bytes.write('RIFF',0);bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(rate,24);bytes.writeUInt32LE(rate*2,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(samples*2,40)
  for(let i=0;i<samples;i++)bytes.writeInt16LE(Math.round(120*Math.sin(i*220*Math.PI*2/rate)),44+i*2)
  const fixture=resolve(dir,'isolated-test-tone.wav');await writeFile(fixture,bytes)
  const profile=`music-${Date.now()}`,errors:string[]=[]
  await launch(profile)
  page.on('pageerror',e=>errors.push(e.message))
  expect(await music()).toHaveLength(0)
  await settings()
  const region=page.getByRole('region',{name:'四季学习背景音乐',exact:true})
  await expect(page.getByLabel('学习时播放背景音乐')).not.toBeChecked()
  await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]})},fixture)
  for(const season of ['春','夏','秋','冬']) {
    await page.getByRole('button',{name:`导入${season}季音乐`,exact:true}).click()
    await expect(region.getByText('已导入：isolated-test-tone.wav')).toHaveCount(['春','夏','秋','冬'].indexOf(season)+1)
  }
  // Remove this test's own source after all copies are imported; user audio is never removed.
  if(!fixture.startsWith(resolve(dir)+sep))throw Error('Test source outside intended directory')
  await unlink(fixture)
  await expect(stat(fixture)).rejects.toMatchObject({code:'ENOENT'})
  await page.getByLabel('声音总开关',{exact:true}).check()
  await page.getByLabel('学习时播放背景音乐',{exact:true}).check()
  expect(await music()).toHaveLength(0)
  await page.getByRole('button',{name:'试听当前季节音乐',exact:true}).click()
  await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(false)
  await expect.poll(async()=>(await music()).at(-1)?.time??0).toBeGreaterThan(.15)
  await expect.poll(async()=>Math.round(((await music()).at(-1)?.volume??0)*100)).toBe(18)
  await region.screenshot({path:`${dir}/settings-desktop.png`})
  await page.getByRole('button',{name:'学习总览',exact:true}).click()
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].focus())
  await page.getByRole('button',{name:'朗读每日一句',exact:true}).click()
  await expect.poll(async()=>(await music()).at(-1)?.volume??1).toBeLessThan(.06)
  await expect.poll(async()=>(await music()).at(-1)?.volume??0,{timeout:15000}).toBeGreaterThan(.17)
  await page.getByLabel('季节主题',{exact:true}).selectOption('summer')
  await expect.poll(async()=>(await music()).at(-1)?.src??'').toContain('/summer/')
  await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(false)
  await settings();await page.getByLabel('背景音乐选曲').selectOption('winter')
  await expect.poll(async()=>(await music()).at(-1)?.src??'').toContain('/winter/')
  await page.getByLabel('背景音乐音量').fill('12')
  await expect.poll(async()=>Math.round(((await music()).at(-1)?.volume??0)*100)).toBe(12)
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(390,900))
  await region.scrollIntoViewIfNeeded()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await region.screenshot({path:`${dir}/settings-mobile.png`})
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1440,1000))
  await page.getByRole('button',{name:'学习总览',exact:true}).click()
  await page.getByRole('button',{name:'选择我的科目',exact:true}).click()
  await page.getByRole('checkbox',{name:'CPA · 会计',exact:true}).check()
  await page.getByRole('button',{name:'保存科目选择',exact:true}).click()
  await page.getByRole('button',{name:'学习记录与计时',exact:true}).click()
  await page.getByRole('button',{name:'开启陪伴倒计时',exact:true}).click()
  await page.getByRole('button',{name:'开始学习',exact:true}).click()
  await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(false)
  await page.getByRole('button',{name:'暂停休息',exact:true}).click()
  await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(true)
  await page.getByRole('button',{name:'继续本次',exact:true}).click()
  await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(false)
  await page.getByRole('button',{name:'结束本段',exact:true}).click()
  await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(true)
  await page.getByRole('button',{name:'关闭窗口',exact:true}).click()
  await settings();await page.getByRole('button',{name:'试听当前季节音乐',exact:true}).click()
  await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(false)
  await page.getByLabel('声音总开关',{exact:true}).uncheck()
  await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(true)
  await page.getByLabel('声音总开关',{exact:true}).check()
  await app.close();await launch(profile)
  expect(await music()).toHaveLength(0)
  await settings()
  await expect(page.getByLabel('学习时播放背景音乐')).toBeChecked()
  await expect(page.getByLabel('背景音乐选曲')).toHaveValue('winter')
  await expect(page.getByLabel('背景音乐音量')).toHaveValue('12')
  await expect(page.getByRole('region',{name:'四季学习背景音乐',exact:true}).getByText('已导入：isolated-test-tone.wav')).toHaveCount(4)
  for(const season of ['spring','summer','autumn','winter']) {
    await page.getByLabel('背景音乐选曲').selectOption(season)
    await page.getByRole('button',{name:'试听当前季节音乐',exact:true}).click()
    await expect.poll(async()=>(await music()).at(-1)?.src??'').toContain(`/${season}/`)
    await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(false)
    await expect.poll(async()=>(await music()).at(-1)?.time??0).toBeGreaterThan(.1)
    await page.getByRole('button',{name:'暂停背景音乐',exact:true}).click()
    await expect.poll(async()=>(await music()).at(-1)?.paused).toBe(true)
  }
  expect(errors).toEqual([])
  await writeFile(`${dir}/verification.json`,JSON.stringify({passed:true,isolatedTestAudioOnly:true,requestedSongsBundled:false,fourLocalSlots:true,quietLaunch:true,masterMute:true,studyTransitions:true,seasonSwitch:true,narrationDucking:true,desktopAndMobile:true,reopenSilent:true,importsPersist:true,sourceDeletedAfterImport:true,allFourPlayableAfterSourceDeletionAndReopen:true,errors},null,2))
})
