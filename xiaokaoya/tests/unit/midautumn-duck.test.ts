import { afterEach, beforeEach, expect, it } from 'vitest'
import { safetyContext } from './safety-helpers'
import { RewardService, walletBalance } from '../../src/rewards/service'
import { rewardItem } from '../../src/rewards/catalog'
import { LearningService } from '../../src/services/learning'
import { readPayload, makeBackup, replacePayload } from '../../src/data/backup/payload'
import { parseBackup, inspectBackup } from '../../src/shared/backup'

const ID = 'midautumn-duck-v2'
const publishedReady = rewardItem(ID)!.ready
let ctx: Awaited<ReturnType<typeof safetyContext>>, service: RewardService
beforeEach(async () => {
  ctx = await safetyContext()
  service = new RewardService(ctx.database)
})
afterEach(async () => {
  rewardItem(ID)!.ready = publishedReady
  ctx.database.close()
  await ctx.database.delete()
})
async function fund() {
  const learning = new LearningService(ctx.database, () => Date.parse('2027-02-20T08:00:00Z'))
  for (let i = 1; i <= 10; i++)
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
      `duck-fixture-${i}`,
    )
}
it('unavailable materials still reject purchase and wear without debiting or changing wardrobe', async () => {
  rewardItem(ID)!.ready = false
  await fund()
  const d = ctx.database,
    before = await readPayload(d)
  await expect(service.buy(ID, 150)).rejects.toThrow('尚未就绪')
  await expect(service.wear(ID)).rejects.toThrow('请先解锁')
  await expect(service.wearLook(ID, 'free-bg:autumn')).rejects.toThrow('尚未就绪')
  expect(await readPayload(d)).toEqual(before)
})
it('published duck buys once at 150, requires ownership, unequips, reopens and restores without new transactions', async () => {
  expect(rewardItem(ID)!.ready).toBe(true)
  const d = ctx.database
  await expect(service.wear(ID)).rejects.toThrow('请先解锁')
  await fund()
  const policy = await d.rewardPolicy.get('policy')
  await d.rewardPolicy.update('policy', { specialPrice: 777 })
  await expect(service.buy(ID, 777)).rejects.toThrow('价格已调整')
  await Promise.all([service.buy(ID, 150), service.buy(ID, 150)])
  expect(await walletBalance(d)).toBe(50)
  expect(await d.rewardOwnership.count()).toBe(1)
  await service.wearLook(ID, 'free-bg:autumn')
  expect((await d.preferences.get('preferences'))?.companionId).toBe('duck')
  const backup = await inspectBackup(
    await parseBackup(JSON.stringify(await makeBackup(await readPayload(d), '0.10.3', 'export'))),
  )
  await service.followSeason('duck')
  expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.duck).toBeUndefined()
  expect(await d.rewardOwnership.count()).toBe(1)
  await replacePayload(d, backup.data)
  d.close()
  await d.open()
  expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.duck).toBe(ID)
  const before = await readPayload(d)
  await service.buy(ID, 150)
  expect(await readPayload(d)).toEqual(before)
  expect(await walletBalance(d)).toBe(50)
  expect((await d.rewardPolicy.get('policy'))?.studyCoins).toBe(policy?.studyCoins)
})
