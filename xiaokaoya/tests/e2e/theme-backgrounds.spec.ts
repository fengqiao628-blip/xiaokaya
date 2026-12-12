import { test, expect, _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import art from '../../src/rewards/theme-backgrounds.manifest.json'
import { rewardCatalog } from '../../src/rewards/catalog'
import { shiftDate, todayKey } from '../../src/domain/dates'
import { inspectBackup, parseBackup } from '../../src/shared/backup'
let app: ElectronApplication, page: Page
const dir = '.runtime/theme-backgrounds/e2e'
async function launch(profile: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k,v])=>v!==undefined&&!['ELECTRON_RUN_AS_NODE','ELECTRON_RENDERER_URL'].includes(k))) as Record<string,string>
  app = await electron.launch({ executablePath: electronPath as unknown as string, args:[resolve('.'),'--mute-audio'],env:{...env,XIAOKAOYA_E2E_PROFILE:profile} })
  page = await app.firstWindow()
  await expect(page.getByRole('heading',{name:'今天，也向前一小步。'})).toBeVisible()
  expect((await page.evaluate(()=>window.desktop.getInfo())).environment).toBe('test')
  await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.setContentSize(1440,1000);w.setPosition(-20000,0);w.showInactive()})
}
async function rows(table: string) {
  return page.evaluate(table=>new Promise<Record<string,unknown>[]>((resolve,reject)=>{
    const q=indexedDB.open('XiaokaoyaStudy');q.onerror=()=>reject(q.error);q.onsuccess=()=>{
      const d=q.result,t=d.transaction(table,'readonly'),r=t.objectStore(table).getAll();r.onsuccess=()=>resolve(r.result);t.oncomplete=()=>d.close()
    }
  }),table)
}
async function shop() {
  await page.getByRole('button',{name:'奖励与纪念',exact:true}).click()
  await page.getByRole('tab',{name:'奖励商店',exact:true}).click()
}
test.afterEach(async()=>{await app?.close().catch(()=>{})})
test('24 scenes render, animate, stop safely; 80-coin purchase, timer, reopen and backup restore',async()=>{
  test.setTimeout(300000)
  await mkdir(dir,{recursive:true})
  const profile=`theme-backgrounds-${Date.now()}`,errors:string[]=[]
  await launch(profile)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>{if(r.failure()?.errorText==='net::ERR_ABORTED')return;errors.push(r.url())})
  await shop()
  const scene=page.locator('.reward-detail .reward-scene')
  const checks=[]
  for (const t of [...art.themes,...art.seasons]) {
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1440,1000))
    await page.getByRole('button',{name:'白天',exact:true}).click()
    const outfit=rewardCatalog.find(i=>i.kind==='outfit'&&i.ready&&i.series===t.series&&i.companionId==='duck')
    if(outfit) await page.getByLabel('试穿服装',{exact:true}).selectOption(outfit.id)
    await page.getByLabel('试穿背景',{exact:true}).selectOption(t.itemId)
    await scene.scrollIntoViewIfNeeded()
    await expect(scene).toHaveAttribute('data-background',t.itemId)
    const effects=scene.locator('.theme-effects')
    await expect(effects).toHaveAttribute('data-effect',t.effect)
    await expect(effects).toHaveAttribute('data-animation-paused','false')
    await expect.poll(()=>scene.locator('.theme-background-image').evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true)
    const moving=await effects.evaluate(async el=>{
      const a=el.getAnimations({subtree:true})[0];if(!a)return false
      const before=Number(a.currentTime);await new Promise(r=>setTimeout(r,120));return Number(a.currentTime)>before&&a.playState==='running'
    })
    expect(moving).toBe(true)
    await scene.screenshot({path:`${dir}/${t.key}-desktop.png`})
    if('gate' in t&&t.gate) await expect(page.getByRole('button',{name:'全科通过后免费领取背景',exact:true})).toBeDisabled()
    else if(!t.itemId.startsWith('free-bg:')) await expect(page.locator('.reward-detail .reward-price')).toContainText('80')
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(390,900))
    await page.getByRole('button',{name:'夜间',exact:true}).click()
    await scene.scrollIntoViewIfNeeded()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    expect(await page.locator('.sidebar nav').evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true)
    await scene.screenshot({path:`${dir}/${t.key}-mobile-night.png`})
    checks.push({key:t.key,animated:true,desktop:true,mobileNight:true})
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(scene.locator('.theme-effects')).toHaveCSS('display','none')
  await expect(scene.locator('.theme-background-image')).toBeVisible()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].hide())
  await expect(scene.locator('.theme-effects')).toHaveAttribute('data-animation-paused','true')
  await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.showInactive();w.setContentSize(1440,1000)})
  await page.getByRole('button',{name:'白天',exact:true}).click()
  await page.getByRole('button',{name:'学习总览',exact:true}).click()
  await page.getByRole('button',{name:'选择我的科目',exact:true}).click()
  await page.getByRole('checkbox',{name:'CPA · 会计',exact:true}).check()
  await page.getByRole('button',{name:'保存科目选择',exact:true}).click()
  await page.getByRole('button',{name:'学习记录与计时',exact:true}).click()
  for(let i=0;i<4;i++) {
    await page.getByRole('button',{name:'手动记录学习',exact:true}).click()
    await page.getByLabel('实际时间记录方式',{exact:true}).selectOption('duration')
    await page.getByLabel('实际学习日期',{exact:true}).fill(shiftDate(todayKey(),-i))
    await page.getByLabel('实际学习分钟',{exact:true}).fill('100')
    await page.getByRole('checkbox',{name:'仅时长无法检查重叠，我确认没有重复补录已记录的学习时间',exact:true}).check()
    await page.getByRole('button',{name:'保存实际学习记录',exact:true}).click()
    await expect(page.getByRole('form',{name:'手动记录实际学习',exact:true})).toHaveCount(0)
  }
  await page.getByRole('button',{name:'开启陪伴倒计时',exact:true}).click()
  await page.getByRole('button',{name:'开始学习',exact:true}).click()
  await page.getByRole('button',{name:'暂停休息',exact:true}).click()
  await page.getByRole('button',{name:'关闭窗口',exact:true}).click()
  const timer=await rows('focusTimers'),preferences=await rows('preferences')
  await shop()
  await page.getByLabel('试穿背景',{exact:true}).selectOption('theme-bg-halloween-v1')
  await page.getByRole('button',{name:'兑换这张背景',exact:true}).click()
  await page.getByRole('button',{name:'确认兑换',exact:true}).evaluate((b:HTMLButtonElement)=>{b.click();b.click()})
  await expect(page.locator('.reward-balance strong')).toHaveText('0')
  await page.getByRole('button',{name:'去衣橱搭配',exact:true}).click()
  await page.getByRole('button',{name:'应用这套搭配',exact:true}).click()
  const home=page.locator('.hero-card'), layer=home.locator('.theme-background')
  await expect(layer).toHaveAttribute('data-scene','theme-bg-halloween-v1')
  expect(await rows('focusTimers')).toEqual(timer)
  expect((await rows('preferences'))[0].companionId).toBe(preferences[0].companionId)
  await home.screenshot({path:`${dir}/home-desktop.png`})
  await page.getByRole('button',{name:'背景动态',exact:true}).click()
  await expect(home.locator('.theme-effects')).toHaveCSS('display','none')
  await page.getByRole('button',{name:'背景动态',exact:true}).click()
  await expect(home.locator('.theme-effects')).not.toHaveCSS('display','none')
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(390,900))
  await home.screenshot({path:`${dir}/home-mobile.png`})
  await page.screenshot({path:`${dir}/home-mobile-full.png`})
  const look=await rows('rewardWardrobe'),ledger=await rows('rewardLedger')
  expect((await rows('rewardOwnership')).length).toBe(1)
  await app.close();await launch(profile)
  await expect(page.locator('.hero-card .theme-background')).toHaveAttribute('data-scene','theme-bg-halloween-v1')
  expect(await rows('rewardWardrobe')).toEqual(look)
  const reopenedTimer=(await rows('focusTimers'))[0]
  expect(reopenedTimer).toMatchObject({id:timer[0].id,targetSeconds:timer[0].targetSeconds,intervals:timer[0].intervals,status:'review',reason:'interrupted'})
  const backupPath=resolve(dir,'background-backup.json')
  await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file})},backupPath)
  await page.getByRole('button',{name:'数据与备份',exact:true}).click()
  await page.getByRole('button',{name:'导出完整 JSON',exact:true}).click()
  await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
  const backup=await inspectBackup(await parseBackup(await readFile(backupPath,'utf8')))
  expect(backup.data.rewardOwnership).toHaveLength(1)
  await shop();await page.getByRole('tab',{name:'搭配衣橱',exact:true}).click()
  await page.getByRole('button',{name:'背景跟随季节',exact:true}).click()
  await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]})},backupPath)
  await page.getByRole('button',{name:'数据与备份',exact:true}).click()
  await page.getByRole('button',{name:'选择 JSON 预检',exact:true}).click()
  await page.getByRole('checkbox',{name:'确认整体替换当前数据',exact:true}).check()
  await page.getByRole('button',{name:'先备份，再恢复',exact:true}).click()
  await expect(page.locator('.backup-result')).toContainText('完整恢复成功')
  expect(await rows('rewardWardrobe')).toEqual(look);expect(await rows('rewardLedger')).toEqual(ledger)
  expect(errors).toEqual([])
  await writeFile(`${dir}/verification.json`,JSON.stringify({passed:true,scenes:checks,price:80,formalDataUsed:false,motionAndVisibility:true,reducedMotion:true,deduplicated:true,timerPreserved:true,reopened:true,backupRestored:true,errors},null,2))
})

for(const gift of [
  {key:'graduation',system:'税务师',region:'税务师全科通关礼 · 星光毕业季',claim:'免费领取全部7套学士服',names:['税法（一）','税法（二）','涉税服务实务','涉税服务相关法律','财务与会计']},
  {key:'cpa-honor',system:'CPA',region:'CPA全科通关礼 · 星曜荣誉殿堂',claim:'免费领取全部7套荣誉礼服',names:['会计','审计','财务成本管理','公司战略与风险管理','经济法','税法','职业能力综合测试']},
]) test(`exam background ${gift.key}: real official passes, existing seven-outfit gift and free background`,async()=>{
  test.setTimeout(120000)
  await mkdir(dir,{recursive:true})
  await launch(`theme-background-gift-${gift.key}-${Date.now()}`)
  const gifts=async()=>{await page.getByRole('button',{name:'奖励与纪念',exact:true}).click();await page.getByRole('tab',{name:'通关礼',exact:true}).click()}
  const card=page.getByRole('region',{name:gift.region,exact:true}),button=card.getByRole('button',{name:'免费领取配套背景',exact:true})
  await gifts();await expect(button).toBeDisabled()
  await page.getByRole('button',{name:'学习总览',exact:true}).click()
  await page.getByRole('button',{name:'选择我的科目',exact:true}).click()
  for(const name of gift.names)await page.getByRole('checkbox',{name:`${gift.system} · ${name}`,exact:true}).check()
  await page.getByRole('button',{name:'保存科目选择',exact:true}).click()
  for(const [i,name] of gift.names.entries()) {
    await page.locator('.nav-item[data-workspace="curriculum"]').click()
    await page.locator(`[aria-label^="查看${gift.system} · ${name} ·"]`).click()
    await page.getByLabel('考试结果',{exact:true}).selectOption('passed')
    await page.getByRole('button',{name:'保存独立状态',exact:true}).click()
    await expect(page.getByRole('button',{name:'保存独立状态',exact:true})).toBeEnabled()
    await gifts()
    if(i<gift.names.length-1)await expect(button).toBeDisabled()
  }
  await expect(button).toBeEnabled()
  const ledger=await rows('rewardLedger')
  await card.getByRole('button',{name:gift.claim,exact:true}).click()
  await expect.poll(async()=>(await rows('rewardOwnership')).length).toBe(7)
  await button.evaluate((b:HTMLButtonElement)=>{b.click();b.click()})
  await expect(card.getByRole('button',{name:'配套背景已领取',exact:true})).toBeDisabled()
  expect((await rows('rewardOwnership')).length).toBe(8)
  expect(await rows('rewardLedger')).toEqual(ledger)
  const id=`theme-bg-${gift.key}-v1`
  expect((await rows('rewardOwnership')).filter(o=>o.itemId===id)).toHaveLength(1)
  await card.screenshot({path:`${dir}/${gift.key}-gift-received.png`})
  const file=resolve(dir,`${gift.key}-gift-backup.json`)
  await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file})},file)
  await page.getByRole('button',{name:'数据与备份',exact:true}).click()
  await page.getByRole('button',{name:'导出完整 JSON',exact:true}).click()
  await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
  const backup=await inspectBackup(await parseBackup(await readFile(file,'utf8')))
  expect(backup.data.rewardOwnership).toHaveLength(8)
  await writeFile(`${dir}/${gift.key}-gift-verification.json`,JSON.stringify({passed:true,id,formalDataUsed:false,allOfficialPassesRequired:true,originalSevenGiftPreserved:true,freeClaimedOnce:true,coinsUnchanged:true,backupValidated:true},null,2))
})
