import { afterEach, beforeEach, expect, it } from 'vitest'
import { safetyContext } from './safety-helpers'
import { RewardService, walletBalance } from '../../src/rewards/service'
import { rewardCatalog, rewardItem, itemPrice } from '../../src/rewards/catalog'
import { LearningService } from '../../src/services/learning'
import { readPayload, makeBackup, replacePayload } from '../../src/data/backup/payload'
import { parseBackup, inspectBackup } from '../../src/shared/backup'

const ID = 'midautumn-cat-naitang-v2',
  originalCatalog = structuredClone(rewardCatalog)
let ctx: Awaited<ReturnType<typeof safetyContext>>, service: RewardService
beforeEach(async () => {
  ctx = await safetyContext()
  service = new RewardService(ctx.database)
})
afterEach(async () => {
  rewardItem(ID)!.ready = originalCatalog.find((i) => i.id === ID)!.ready
  expect(rewardCatalog).toEqual(originalCatalog)
  ctx.database.close()
  await ctx.database.delete()
})
async function fund() {
  const learning = new LearningService(ctx.database, () => Date.parse('2027-02-20T08:00:00Z'))
  for (let i = 1; i <= 20; i++)
    await learning.manual(
      {
        cycleId: ctx.cycle.id,
        taskId: null,
        chapterId: null,
        notes: '',
        mode: 'duration',
        date: `2027-02-${String(i).padStart(2, '0')}`,
        seconds: 6000,
        startedAt: '',
        endedAt: '',
        overlapAcknowledged: true,
      },
      `cat-fixture-${i}`,
    )
}
it('unavailable materials still reject repeated purchase and application without modifying data', async () => {
  rewardItem(ID)!.ready = false
  await fund()
  const before = await readPayload(ctx.database)
  expect(await walletBalance(ctx.database)).toBe(400)
  await expect(service.buy(ID, 150)).rejects.toThrow('尚未就绪')
  await expect(service.buy(ID, 150)).rejects.toThrow('尚未就绪')
  await expect(service.wear(ID)).rejects.toThrow('请先解锁')
  await expect(service.wearLook(ID, 'free-bg:autumn')).rejects.toThrow('尚未就绪')
  expect(await readPayload(ctx.database)).toEqual(before)
})
it('published cat: fixed 150, duplicate transaction, equip/unequip, reopen and backup restoration', async () => {
  expect(rewardItem(ID)!.ready).toBe(true)
  const d = ctx.database
  await fund()
  await service.buy('pajamas-duck-v1', 100)
  await service.buy('moon-bedroom-v1', 80)
  const oldData = await readPayload(d),
    oldPolicy = (await d.rewardPolicy.get('policy'))!
  await d.rewardPolicy.update('policy', { specialPrice: 777 })
  const prices = rewardCatalog
    .filter((x) => x.id !== ID)
    .map((x) => [x.id, itemPrice(x, oldPolicy)])
  await expect(service.wear(ID)).rejects.toThrow('请先解锁')
  await expect(service.buy(ID, 777)).rejects.toThrow('价格已调整')
  await Promise.all([service.buy(ID, 150), service.buy(ID, 150)])
  expect(await walletBalance(d)).toBe(70)
  expect(await d.rewardOwnership.count()).toBe(3)
  expect(await d.rewardLedger.where('kind').equals('purchase').count()).toBe(3)
  for (const old of oldData.rewardOwnership)
    expect(await d.rewardOwnership.get(String(old.id))).toEqual(old)
  for (const old of oldData.rewardLedger)
    expect(await d.rewardLedger.get(String(old.id))).toEqual(old)
  await service.wearLook(ID, 'free-bg:autumn')
  expect((await d.preferences.get('preferences'))?.companionId).toBe('cat')
  expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.cat).toBe(ID)
  const backup = await inspectBackup(
    await parseBackup(JSON.stringify(await makeBackup(await readPayload(d), '0.10.4', 'export'))),
  )
  await service.followSeason('cat')
  expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.cat).toBeUndefined()
  expect(await d.rewardOwnership.count()).toBe(3)
  await replacePayload(d, backup.data)
  d.close()
  await d.open()
  expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.cat).toBe(ID)
  const beforeRetry = await readPayload(d)
  await service.buy(ID, 150)
  expect(await readPayload(d)).toEqual(beforeRetry)
  expect(await walletBalance(d)).toBe(70)
  expect(await d.studySessions.toArray()).toEqual(oldData.studySessions)
  expect(
    rewardCatalog.filter((x) => x.id !== ID).map((x) => [x.id, itemPrice(x, oldPolicy)]),
  ).toEqual(prices)
})
