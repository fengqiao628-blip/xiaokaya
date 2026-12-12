import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import { safetyContext } from './safety-helpers'
import { RewardService, walletBalance } from '../../src/rewards/service'
import { readPayload, makeBackup } from '../../src/data/backup/payload'
import { inspectBackup } from '../../src/shared/backup'
import { syncCoupons } from '../../src/rewards/milestones'
import { rewardStamp } from '../../src/rewards/models'
import { todayKey } from '../../src/domain/dates'
let ctx: Awaited<ReturnType<typeof safetyContext>>, service: RewardService
beforeEach(async () => {
  ctx = await safetyContext()
  service = new RewardService(ctx.database)
})
afterEach(async () => {
  vi.restoreAllMocks()
  ctx.database.close()
  await ctx.database.delete()
})
const input = () => ({
  sourceId: 'personal-memory:' + crypto.randomUUID(),
  date: todayKey(),
  title: '今天终于弄懂了合并报表',
  cycleId: ctx.cycle.id,
  pet: 'panda',
  outfitId: 'free:panda:summer',
  backgroundId: 'free-bg:summer',
  text: '慢慢学，也在往前走。\n保留这一刻。',
})
it('personal memory stores the real event and owned look in a complete V9 backup without learning or coin effects', async () => {
  const d = ctx.database,
    before = await readPayload(d),
    draft = input(),
    id = await service.savePersonalMemory(draft),
    m = (await d.rewardMemories.get(id))!
  expect(m).toMatchObject({
    title: draft.title,
    date: draft.date,
    system: 'cpa',
    year: 2027,
    subject: '会计',
    outfitId: draft.outfitId,
    text: draft.text,
  })
  const after = await readPayload(d)
  for (const key of Object.keys(before))
    if (!['rewardMemories', 'rewardMilestones'].includes(key))
      expect(after[key as keyof typeof after]).toEqual(before[key as keyof typeof before])
  expect(await walletBalance(d)).toBe(0)
  expect(
    (await inspectBackup(await makeBackup(after, '0.10.38', 'export'))).data.rewardMemories,
  ).toHaveLength(1)
})
it('creation retries do not duplicate; edits preserve identity and reject a stale revision', async () => {
  const draft = input(),
    id = await service.savePersonalMemory(draft)
  expect(await service.savePersonalMemory(draft)).toBe(id)
  expect(await ctx.database.rewardMemories.count()).toBe(1)
  await service.savePersonalMemory({
    ...draft,
    revision: 1,
    title: '留给自己的小鼓励',
    cycleId: null,
    text: '修改感想',
  })
  expect((await ctx.database.rewardMemories.get(id))?.revision).toBe(2)
  await expect(service.savePersonalMemory({ ...draft, revision: 1 })).rejects.toThrow('已更新')
  expect((await ctx.database.rewardMemories.get(id))?.title).toBe('留给自己的小鼓励')
})
it('failed final card write rolls back its source and a retry saves exactly one card', async () => {
  const d = ctx.database,
    draft = input(),
    put = vi.spyOn(d.rewardMemories, 'put').mockRejectedValueOnce(Error('simulated full disk'))
  await expect(service.savePersonalMemory(draft)).rejects.toThrow('full disk')
  expect(await d.rewardMemories.count()).toBe(0)
  expect(await d.rewardMilestones.count()).toBe(0)
  put.mockRestore()
  await service.savePersonalMemory(draft)
  expect(await d.rewardMemories.count()).toBe(1)
  expect(await d.rewardMilestones.count()).toBe(1)
})
it('a personal sticker never activates a coupon or gift and invalid qualification is rejected on backup', async () => {
  const d = ctx.database
  await d.rewardCoupons.add({
    ...rewardStamp('personal-test-coupon'),
    title: '小奖励',
    condition: '终于弄懂后',
    matchKind: 'sticker',
    subjectId: null,
    status: 'waiting',
    matchedId: null,
    redeemedAt: null,
  })
  const draft = input()
  await service.savePersonalMemory(draft)
  await d.transaction('rw', d.tables, () => syncCoupons(d))
  expect((await d.rewardCoupons.get('personal-test-coupon'))?.status).toBe('waiting')
  await expect(service.claim(draft.sourceId, 'moon-bedroom-v1')).rejects.toThrow()
  const data = await readPayload(d)
  data.rewardMilestones[0].pool = 'pass'
  await expect(inspectBackup(await makeBackup(data, '0.10.38', 'export'))).rejects.toThrow(
    '手动纪念',
  )
})
it('rejects future dates, unowned costumes and missing subjects without creating any card', async () => {
  const draft = input()
  await expect(service.savePersonalMemory({ ...draft, date: '2099-01-01' })).rejects.toThrow(
    '过去的日期',
  )
  await expect(
    service.savePersonalMemory({ ...draft, outfitId: 'cozy-pajamas-panda-v1' }),
  ).rejects.toThrow('已')
  await expect(service.savePersonalMemory({ ...draft, cycleId: 'missing' })).rejects.toThrow(
    '不存在',
  )
  expect(await ctx.database.rewardMemories.count()).toBe(0)
})
