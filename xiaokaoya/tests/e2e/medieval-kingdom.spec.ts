import {test,expect,_electron as electron,type ElectronApplication,type Page} from '@playwright/test'
import electronPath from 'electron'
import {resolve} from 'node:path'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {todayKey,shiftDate} from '../../src/domain/dates'
import {inspectBackup,parseBackup} from '../../src/shared/backup'
import art from '../../src/rewards/medieval-kingdom.manifest.json'

let app:ElectronApplication,page:Page
const dir='.runtime/medieval-kingdom-release',bg='theme-bg-medieval-kingdom-v1'
const scene=()=>page.locator('.reward-detail .reward-scene')
const hero=()=>page.locator('.hero-pet>.companion-art')
async function rows(table:string){return page.evaluate(table=>new Promise<Record<string,unknown>[]>((resolve,reject)=>{const q=indexedDB.open('XiaokaoyaStudy');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction(table,'readonly'),r=t.objectStore(table).getAll();r.onsuccess=()=>resolve(r.result);t.oncomplete=()=>d.close()} }),table)}
async function launch(profile:string){
 const env=Object.fromEntries(Object.entries(process.env).filter(([k,v])=>v!==undefined&&!['ELECTRON_RUN_AS_NODE','ELECTRON_RENDERER_URL','XIAOKAOYA_REWARD_TRYON'].includes(k))) as Record<string,string>
 app=await electron.launch({executablePath:electronPath as unknown as string,args:[resolve('.'),'--mute-audio'],env:{...env,XIAOKAOYA_E2E_PROFILE:profile}})
 page=await app.firstWindow();await expect(page.getByRole('heading',{name:'今天，也向前一小步。'})).toBeVisible()
 const info=await page.evaluate(()=>window.desktop.getInfo());expect(info.environment).toBe('test');expect(info.userData).toBe(resolve('.runtime/e2e',profile));expect(await app.evaluate(({app})=>app.getVersion())).toBe('0.10.34')
 await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.setContentSize(1440,1000);w.setPosition(-20000,0);w.showInactive()})
}
async function shop(pet:string,name?:string){
 await page.getByRole('button',{name:'奖励与纪念',exact:true}).click();await page.getByRole('tab',{name:'奖励商店',exact:true}).click()
 await page.getByLabel('查看奖励伙伴',{exact:true}).selectOption(pet)
 if(name)await page.getByRole('button',{name:'预览'+name,exact:true}).click()
}
const name=(c:typeof art.characters[number])=>`${c.name} · 中世纪小王国 · ${c.title}`
test.afterEach(async()=>{await app?.close().catch(()=>{})})

test('approved 28 states and medieval courtyard background play in the real app with motion controls and clean outlines',async()=>{
 test.setTimeout(300000);await mkdir(dir,{recursive:true});await launch(`kingdom-art-${Date.now()}`)
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 const checks=[]
 for(const c of art.characters){
  await shop(c.id,name(c));await expect(page.locator('.reward-detail .reward-price')).toContainText('150')
  await expect(scene()).toHaveAttribute('data-background',bg)
  for(const [state,label]of Object.entries({idle:'陪伴',study:'学习',rest:'休息',celebrate:'结束'})){
   await page.getByRole('button',{name:label,exact:true}).click();await scene().scrollIntoViewIfNeeded()
   const actor=scene().locator('.companion-art'),svg=scene().locator('.reward-atlas svg'),sheet=c.states[state as keyof typeof c.states]
   await expect(actor).toHaveAttribute('data-wardrobe',c.itemId);await expect(actor).toHaveAttribute('data-state',state)
   await expect(scene().locator('.pet-motion')).toHaveCSS('animation-name','none')
   await expect(svg).toHaveAttribute('data-alpha-floor',String(8/255));await expect(svg.locator('image')).toHaveAttribute('href','./'+sheet.path)
   const duration=sheet.duration*1000+(state==='study'?c.states.study.intro.frameDurationsMs.reduce((a,b)=>a+b,0):0)+400
   const observed=await svg.evaluate((el,time)=>new Promise<{phase:string;frame:number;clip:string|null}[]>(done=>{
    const result:{phase:string;frame:number;clip:string|null}[]=[],start=performance.now()
    const scan=()=>{const phase=el.getAttribute('data-phase')!,frame=Number(el.getAttribute('data-frame'));if(result.at(-1)?.phase!==phase||result.at(-1)?.frame!==frame)result.push({phase,frame,clip:el.getAttribute('data-source-clip')});performance.now()-start<time?requestAnimationFrame(scan):done(result)};scan()
   }),duration)
   const loop=observed.filter(p=>p.phase==='loop')
   expect([...new Set(loop.map(p=>p.frame))].sort((a,b)=>a-b)).toEqual(Array.from({length:sheet.framesPerState},(_,i)=>i))
   for(let i=1;i<loop.length;i++)expect(loop[i].frame).toBe((loop[i-1].frame+1)%sheet.framesPerState)
   for(const p of loop)expect(p.clip).toBe(sheet.frames[p.frame].sourceClip.join(' '))
   if(state==='study')expect(observed.filter(p=>p.phase==='intro').map(p=>p.frame)).toEqual(c.states.study.intro.frames.map((_,i)=>i))
   await scene().screenshot({path:`${dir}/${c.id}-${state}.png`});checks.push({pet:c.id,state,loopPositions:sheet.framesPerState,observed})
  }
 }
 const effects=scene().locator('.theme-effects');await expect(effects).toHaveAttribute('data-effect','kingdom')
 expect(await effects.locator('.theme-particle').count()).toBe(9)
 expect(await effects.locator('.kingdom-banner').count()).toBe(3)
 expect(await effects.locator('.kingdom-glint').count()).toBe(6)
 expect(await effects.evaluate(async e=>{const a=e.getAnimations({subtree:true})[0],t=Number(a.currentTime);await new Promise(r=>setTimeout(r,150));return Number(a.currentTime)>t})).toBe(true)
 await page.emulateMedia({reducedMotion:'reduce'});await expect(effects).toHaveCSS('display','none');await page.emulateMedia({reducedMotion:'no-preference'})
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].hide());await expect(effects).toHaveAttribute('data-animation-paused','true')
 expect(await effects.evaluate(e=>e.getAnimations({subtree:true}).every(a=>a.playState==='paused'))).toBe(true)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].showInactive())
 await page.getByRole('button',{name:'学习伙伴',exact:true}).click();await page.getByLabel('伙伴动画偏好',{exact:true}).selectOption('off');await page.getByRole('button',{name:'保存体验设置',exact:true}).click()
 const cat=art.characters.find(c=>c.id==='cat')!;await shop('cat',name(cat));await expect(scene().locator('.theme-effects')).toHaveCSS('display','none')
 for(const [state,label]of Object.entries({idle:'陪伴',study:'学习',rest:'休息',celebrate:'结束'})){
  await page.getByRole('button',{name:label,exact:true}).click();await expect(scene().locator('.reward-atlas svg')).toHaveAttribute('data-frame','0');await page.waitForTimeout(150);await expect(scene().locator('.reward-atlas svg')).toHaveAttribute('data-frame','0')
 }
 await page.getByRole('button',{name:'夜间',exact:true}).click();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(390,900));await scene().scrollIntoViewIfNeeded()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await scene().screenshot({path:`${dir}/mobile-night.png`})
 expect(await rows('rewardOwnership')).toHaveLength(0);expect(await rows('rewardLedger')).toHaveLength(0);expect(errors).toEqual([])
 await writeFile(`${dir}/art-verification.json`,JSON.stringify({passed:true,states:28,approvedPreviewExact:true,sourceAtlases:14,loops:checks,motionControls:true,reducedMotion:true,visibilityPause:true,mobileNight:true,errors},null,2))
})

test('seven 150-coin outfits and 80-coin background purchase once, compose, preserve timer, reopen and restore',async()=>{
 test.setTimeout(240000);await mkdir(dir,{recursive:true});const profile=`kingdom-commerce-${Date.now()}`;await launch(profile)
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.getByRole('button',{name:'选择我的科目',exact:true}).click();await page.getByRole('checkbox',{name:'CPA · 会计',exact:true}).check();await page.getByRole('button',{name:'保存科目选择',exact:true}).click()
 await page.getByRole('button',{name:'学习记录与计时',exact:true}).click()
 for(let i=0;i<60;i++){
  await page.getByRole('button',{name:'手动记录学习',exact:true}).click();await page.getByLabel('实际时间记录方式',{exact:true}).selectOption('duration');await page.getByLabel('实际学习日期',{exact:true}).fill(shiftDate(todayKey(),-i));await page.getByLabel('实际学习分钟',{exact:true}).fill('100');await page.getByRole('checkbox',{name:'仅时长无法检查重叠，我确认没有重复补录已记录的学习时间',exact:true}).check();await page.getByRole('button',{name:'保存实际学习记录',exact:true}).click();await expect(page.getByRole('form',{name:'手动记录实际学习',exact:true})).toHaveCount(0)
 }
 await page.getByRole('button',{name:'开启陪伴倒计时',exact:true}).click();await page.getByRole('button',{name:'开始学习',exact:true}).click();await page.getByRole('button',{name:'暂停休息',exact:true}).click();await page.getByRole('button',{name:'关闭窗口',exact:true}).click()
 const timer=await rows('focusTimers'),sessions=await rows('studySessions')
 await shop('cat');await page.getByLabel('试穿背景',{exact:true}).selectOption(bg);await expect(page.locator('.reward-detail .reward-price')).toContainText('80')
 await page.getByRole('button',{name:'兑换这张背景',exact:true}).click();await page.getByRole('button',{name:'确认兑换',exact:true}).evaluate((b:HTMLButtonElement)=>{b.click();b.click()})
 await expect(page.locator('.reward-balance strong')).toHaveText('1,120')
 for(const c of art.characters){await shop(c.id,name(c));await page.getByRole('button',{name:'兑换这套服装',exact:true}).click();await page.getByRole('button',{name:'确认兑换',exact:true}).evaluate((b:HTMLButtonElement)=>{b.click();b.click()});await expect(page.getByRole('button',{name:'去衣橱搭配',exact:true})).toBeVisible()}
 await expect(page.locator('.reward-balance strong')).toHaveText('70')
 const cat=art.characters.find(c=>c.id==='cat')!
 await shop('cat',name(cat));await page.getByRole('button',{name:'去衣橱搭配',exact:true}).click();await page.getByRole('button',{name:'应用这套搭配',exact:true}).click()
 await expect(hero()).toHaveAttribute('data-wardrobe',cat.itemId);await expect(hero()).toHaveAttribute('data-state','rest');await expect(page.locator('.hero-card .theme-background')).toHaveAttribute('data-scene',bg)
 expect(await rows('focusTimers')).toEqual(timer);expect(await rows('studySessions')).toEqual(sessions)
 await page.locator('.hero-card').screenshot({path:`${dir}/home-rest.png`})
 await page.getByRole('button',{name:'背景动态',exact:true}).click();await expect(page.locator('.hero-card .theme-effects')).toHaveCSS('display','none');await page.getByRole('button',{name:'背景动态',exact:true}).click()
 await page.getByRole('button',{name:'查看本次计时',exact:true}).click();await page.getByRole('button',{name:'继续本次',exact:true}).click();await page.getByRole('button',{name:'关闭窗口',exact:true}).click();await expect(hero()).toHaveAttribute('data-state','study');await page.locator('.hero-card').screenshot({path:`${dir}/home-study.png`})
 await page.getByRole('button',{name:'查看本次计时',exact:true}).click();await page.getByRole('button',{name:'结束本段',exact:true}).click();await page.getByRole('button',{name:'关闭窗口',exact:true}).click();await expect(hero()).toHaveAttribute('data-state','celebrate')
 await expect.poll(()=>hero().locator('svg').getAttribute('data-frame'),{intervals:[25],timeout:4000}).toBe('8');await expect(hero()).toHaveAttribute('data-state','idle')
 await page.locator('.hero-card').screenshot({path:`${dir}/home-idle.png`})
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(390,900));await page.locator('.hero-card').screenshot({path:`${dir}/home-mobile.png`});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 const wardrobe=await rows('rewardWardrobe'),ledger=await rows('rewardLedger'),owned=await rows('rewardOwnership');expect(owned).toHaveLength(8);expect(ledger.filter(r=>r.amount===-150)).toHaveLength(7);expect(ledger.filter(r=>r.amount===-80)).toHaveLength(1)
 await app.close();await launch(profile);await expect(hero()).toHaveAttribute('data-wardrobe',cat.itemId);await expect(page.locator('.hero-card .theme-background')).toHaveAttribute('data-scene',bg);expect(await rows('rewardWardrobe')).toEqual(wardrobe);expect(await rows('rewardLedger')).toEqual(ledger)
 const backupPath=resolve(dir,'commerce-backup.json');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file})},backupPath)
 await page.getByRole('button',{name:'数据与备份',exact:true}).click();await page.getByRole('button',{name:'导出完整 JSON',exact:true}).click();await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
 const backup=await inspectBackup(await parseBackup(await readFile(backupPath,'utf8')));expect(backup.data.rewardOwnership).toHaveLength(8)
 await shop('cat',name(cat));await page.getByRole('tab',{name:'搭配衣橱',exact:true}).click();await page.getByRole('button',{name:'背景跟随季节',exact:true}).click()
 await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]})},backupPath)
 await page.getByRole('button',{name:'数据与备份',exact:true}).click();await page.getByRole('button',{name:'选择 JSON 预检',exact:true}).click();await page.getByRole('checkbox',{name:'确认整体替换当前数据',exact:true}).check();await page.getByRole('button',{name:'先备份，再恢复',exact:true}).click();await expect(page.locator('.backup-result')).toContainText('完整恢复成功')
 expect(await rows('rewardWardrobe')).toEqual(wardrobe);expect(await rows('rewardLedger')).toEqual(ledger);expect(await rows('rewardOwnership')).toEqual(owned);expect(errors).toEqual([])
 await writeFile(`${dir}/commerce-verification.json`,JSON.stringify({passed:true,outfits:7,outfitPrice:150,backgroundPrice:80,totalCost:1130,balance:70,deduplicated:true,timerPreserved:true,completeEnding:true,reopened:true,backupRestored:true,formalDataUsed:false,errors},null,2))
})
