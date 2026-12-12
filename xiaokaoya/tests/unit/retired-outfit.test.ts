import {it,expect} from 'vitest'
import {safetyContext} from './safety-helpers'
import {rewardItem,rewardCatalog} from '../../src/rewards/catalog'
import {RewardService} from '../../src/rewards/service'
import {rewardStamp} from '../../src/rewards/models'
import {readPayload,makeBackup,replacePayload} from '../../src/data/backup/payload'
import {inspectBackup,parseBackup} from '../../src/shared/backup'
it('removes only the legacy duck pajamas from storefront choices while existing looks, purchases and backups remain valid',async()=>{
 const ctx=await safetyContext(),d=ctx.database,service=new RewardService(d),id='pajamas-duck-v1'
 try{
  expect(rewardItem(id)).toMatchObject({ready:true,hiddenFromShop:true,companionId:'duck'})
  expect(rewardCatalog.filter(i=>i.hiddenFromShop).map(i=>i.id)).toEqual([id])
  expect(rewardItem('cozy-pajamas-duck-v1')).toMatchObject({ready:true,price:100})
  const policy=(await d.rewardPolicy.get('policy'))!
  await d.rewardLedger.add({...rewardStamp('legacy-fixture-fund'),kind:'study',date:'2026-12-12',amount:200,description:'隔离旧存档测试',sourceId:'legacy-fixture-fund',policy})
  // Reconstruct a purchase made before storefront removal; the catalog ID stays readable.
  await service.buy(id,100);await service.buy('moon-bedroom-v1',80);await service.wearLook(id,'moon-bedroom-v1')
  const before=await readPayload(d)
  const backup=await inspectBackup(await parseBackup(JSON.stringify(await makeBackup(before,'0.10.35','export'))))
  await replacePayload(d,backup.data);d.close();await d.open()
  expect(await readPayload(d)).toEqual(before)
  await service.wear(id)
  expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.duck).toBe(id)
  expect(await d.rewardOwnership.toArray()).toEqual(before.rewardOwnership)
  expect(await d.rewardLedger.toArray()).toEqual(before.rewardLedger)
  expect(await d.studySessions.toArray()).toEqual(before.studySessions)
  expect(await d.focusTimers.toArray()).toEqual(before.focusTimers)
 }finally{d.close();await d.delete()}
})

