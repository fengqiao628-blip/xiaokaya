import {test,expect,_electron as electron,type ElectronApplication,type Page} from '@playwright/test'
import electronPath from 'electron'
import {resolve} from 'node:path'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {inspectBackup,parseBackup} from '../../src/shared/backup'
import {seedLegacyRewardFixture,rewardRows} from './reward-legacy-fixtures'
let app:ElectronApplication,page:Page
const dir='.runtime/star-pajamas-removal',old='pajamas-duck-v1',current='cozy-pajamas-duck-v1'
async function launch(profile:string){
 const env=Object.fromEntries(Object.entries(process.env).filter(([k,v])=>v!==undefined&&!['ELECTRON_RUN_AS_NODE','ELECTRON_RENDERER_URL','XIAOKAOYA_REWARD_TRYON'].includes(k))) as Record<string,string>
 app=await electron.launch({executablePath:electronPath as unknown as string,args:[resolve('.'),'--mute-audio'],env:{...env,XIAOKAOYA_E2E_PROFILE:profile}})
 page=await app.firstWindow();await expect(page.getByRole('heading',{name:'今天，也向前一小步。'})).toBeVisible()
 const info=await page.evaluate(()=>window.desktop.getInfo());expect(info.environment).toBe('test');expect(info.userData).toBe(resolve('.runtime/e2e',profile));expect(await app.evaluate(({app})=>app.getVersion())).toBe(JSON.parse(await readFile('package.json','utf8')).version)
 await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.setContentSize(1440,1000);w.setPosition(-20000,0);w.showInactive()})
}
async function shop(){
 await page.getByRole('button',{name:'奖励与纪念',exact:true}).click();await page.getByRole('tab',{name:'奖励商店',exact:true}).click()
}
async function hidden(){
 await expect(page.getByRole('button',{name:'预览阿鸭 · 星星睡衣',exact:true})).toHaveCount(0)
 await expect(page.getByLabel('试穿服装',{exact:true}).locator('option[value="'+old+'"]')).toHaveCount(0)
 await expect(page.locator('.reward-detail h3,.reward-detail h2')).not.toContainText('阿鸭 · 星星睡衣')
}
test.afterEach(async()=>{await app?.close().catch(()=>{})})
test('removed legacy outfit is absent from default, all, wishlist and try-on lists; current pajamas and Ming items remain purchasable',async()=>{
 await mkdir(dir,{recursive:true});await launch('retired-stars-store-'+Date.now());await seedLegacyRewardFixture(page,false);await shop();await hidden()
 await expect(page.locator('.reward-detail .companion-art')).toHaveAttribute('data-wardrobe',current)
 await page.getByLabel('商品上架状态',{exact:true}).selectOption('all');await hidden()
 await page.getByRole('checkbox',{name:'只看心愿单',exact:true}).check();await hidden();await page.getByRole('checkbox',{name:'只看心愿单',exact:true}).uncheck()
 await page.getByLabel('查看奖励伙伴',{exact:true}).selectOption('cat');await page.getByLabel('查看奖励伙伴',{exact:true}).selectOption('duck');await hidden()
 await expect(page.getByRole('button',{name:/预览阿鸭 · 锦绣明风 · 晴蓝锦扇/})).toHaveCount(1)
 await expect(page.getByRole('button',{name:'预览晴锦书院',exact:true})).toHaveCount(1)
 await page.getByLabel('试穿服装',{exact:true}).selectOption(current)
 await page.getByRole('button',{name:'查看试穿服装商品',exact:true}).click()
 await page.getByRole('button',{name:'兑换这套服装',exact:true}).click();await page.getByRole('button',{name:'确认兑换',exact:true}).click()
 expect((await rewardRows(page,'rewardOwnership')).map(r=>r.itemId)).toEqual([current])
 await page.screenshot({path:dir+'/storefront.png',fullPage:true})
 await writeFile(dir+'/storefront-verification.json',JSON.stringify({passed:true,removedId:old,replacementId:current,defaultChanged:true,hiddenFromReady:true,hiddenFromAll:true,hiddenFromWishlist:true,hiddenFromTryon:true,currentPajamasPurchased:true,mingItemsPresent:true,formalDataUsed:false},null,2))
})
test('old ownership, equipped art and original backup remain usable while the shop never reoffers the old outfit',async()=>{
 await mkdir(dir,{recursive:true});const profile='retired-stars-owned-'+Date.now();await launch(profile);await seedLegacyRewardFixture(page,true)
 await expect(page.locator('.hero-pet>.companion-art')).toHaveAttribute('data-wardrobe',old)
 const owned=await rewardRows(page,'rewardOwnership'),ledger=await rewardRows(page,'rewardLedger'),timers=await rewardRows(page,'focusTimers'),sessions=await rewardRows(page,'studySessions')
 await shop();await hidden()
 await page.getByLabel('查看奖励伙伴',{exact:true}).selectOption('cat');await page.getByLabel('查看奖励伙伴',{exact:true}).selectOption('duck');await hidden()
 await expect(page.locator('.reward-detail .companion-art')).toHaveAttribute('data-wardrobe',current)
 await page.getByRole('tab',{name:'搭配衣橱',exact:true}).click()
 await page.getByLabel('查看奖励伙伴',{exact:true}).selectOption('duck')
 await page.getByLabel('试穿服装',{exact:true}).selectOption('free:duck:spring')
 await page.getByRole('button',{name:'应用这套搭配',exact:true}).click()
 await page.getByRole('button',{name:'奖励与纪念',exact:true}).click();await page.getByRole('tab',{name:'搭配衣橱',exact:true}).click()
 await page.getByLabel('查看奖励伙伴',{exact:true}).selectOption('duck')
 await page.getByRole('button',{name:'预览阿鸭 · 星星睡衣',exact:true}).click()
 await expect(page.locator('.reward-detail .companion-art')).toHaveAttribute('data-wardrobe',old)
 await page.getByRole('button',{name:'应用这套搭配',exact:true}).click()
 expect(await rewardRows(page,'rewardOwnership')).toEqual(owned);expect(await rewardRows(page,'rewardLedger')).toEqual(ledger);expect(await rewardRows(page,'focusTimers')).toEqual(timers);expect(await rewardRows(page,'studySessions')).toEqual(sessions)
 await app.close();await launch(profile);await expect(page.locator('.hero-pet>.companion-art')).toHaveAttribute('data-wardrobe',old)
 const file=resolve(dir,'legacy-backup.json');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file})},file)
 await page.getByRole('button',{name:'数据与备份',exact:true}).click();await page.getByRole('button',{name:'导出完整 JSON',exact:true}).click();await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
 const backup=await inspectBackup(await parseBackup(await readFile(file,'utf8')));expect(backup.data.rewardOwnership).toEqual(owned);expect(backup.data.rewardLedger).toEqual(ledger)
 await shop();await hidden()
 await writeFile(dir+'/legacy-verification.json',JSON.stringify({passed:true,oldOutfitStillWearable:true,shopStillHiddenAfterOwned:true,petSwitchCannotReintroduce:true,ownershipUnchanged:true,ledgerUnchanged:true,timersUnchanged:true,sessionsUnchanged:true,reopened:true,backupValidated:true,formalDataUsed:false},null,2))
})

