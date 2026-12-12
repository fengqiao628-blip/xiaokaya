import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import { safetyContext } from './safety-helpers'
import { RewardService, walletBalance } from '../../src/rewards/service'
import {
  taxGraduationProgress,
  TAX_GRADUATION_ITEMS,
  graduationReceiptId,
} from '../../src/rewards/graduation'
import { CurriculumService } from '../../src/services/curriculum'
import { readPayload, makeBackup, replacePayload } from '../../src/data/backup/payload'
import { inspectBackup } from '../../src/shared/backup'
import { rewardCatalog, rewardItem, itemPrice } from '../../src/rewards/catalog'
import { initialPolicy } from '../../src/rewards/models'
import { FocusService } from '../../src/services/focus'

let ctx: Awaited<ReturnType<typeof safetyContext>>, rewards: RewardService
beforeEach(async () => {
  ctx = await safetyContext()
  rewards = new RewardService(ctx.database)
})
afterEach(async () => {
  vi.restoreAllMocks()
  ctx.database.close()
  await ctx.database.delete()
})
async function setPass(subjectId: string, year = 2026, result: 'passed' | 'failed' = 'passed') {
  const d = ctx.database
  await ctx.study.selectSubjects(year, [subjectId])
  const plan = (await d.annualPlans.where('year').equals(year).first())!
  const c = (await d.cycles.where('annualPlanId').equals(plan.id).toArray()).find(
    (c) => c.subjectId === subjectId,
  )!
  const s = (await d.cycleStatuses.get(c.id))!
  await new CurriculumService(d).saveCycle(c, s, {
    learningStatus: c.learningStatus,
    registrationStatus: 'attended',
    examResult: result,
    examDate: `${year}-10-15`,
    notes: '正式成绩已核对',
  })
  return c.id
}
async function allPassed() {
  for (let i = 1; i <= 5; i++) await setPass(`tax-${i}`, i < 3 ? 2025 : 2026)
}
it('counts exactly five tax subjects once across years, including archived cycles, regardless of current selection', () => {
  const cycles = ['tax-1', 'tax-1', 'tax-2', 'tax-3', 'tax-4', 'tax-5', 'cpa-1'].map(
    (subjectId, i) => ({ id: String(i), subjectId }),
  )
  const statuses = cycles.map((c) => ({ id: c.id, examResult: 'passed' as const }))
  expect(taxGraduationProgress(cycles, statuses)).toMatchObject({
    count: 5,
    total: 5,
    eligible: true,
  })
  expect(
    taxGraduationProgress(
      cycles,
      statuses.filter((s) => s.id !== '5'),
    ),
  ).toMatchObject({ count: 4, eligible: false })
  expect(taxGraduationProgress(cycles, [])).toMatchObject({ count: 0, eligible: false })
})
it('blocks claiming, purchasing, generic gifts and wearing before all five passes, including partial tax exemptions', async () => {
  const d = ctx.database
  await expect(rewards.claimTaxGraduation()).rejects.toThrow('0/5')
  for (let i = 1; i <= 4; i++) await setPass(`tax-${i}`)
  await setPass('cpa-1')
  await rewards.confirmStage('tax', ['tax-1', 'tax-2', 'tax-3', 'tax-4'], '剩余科目免试说明')
  const before = await readPayload(d)
  await expect(rewards.claimTaxGraduation()).rejects.toThrow('4/5')
  await expect(rewards.buy(TAX_GRADUATION_ITEMS[0], 0)).rejects.toThrow('全科通关礼')
  await expect(rewards.claim('stage:tax', TAX_GRADUATION_ITEMS[0])).rejects.toThrow('全部七套')
  await expect(rewards.wear(TAX_GRADUATION_ITEMS[0])).rejects.toThrow('先解锁')
  await expect(rewards.wearLook(TAX_GRADUATION_ITEMS[0], 'free-bg:spring')).rejects.toThrow()
  expect(await readPayload(d)).toEqual(before)
})
it('grants all seven for free atomically across years and concurrent retries, preserving appearance and timer', async () => {
  await allPassed()
  const d = ctx.database
  const focus = new FocusService(d)
  const timer = await focus.start({
    cycleId: ctx.cycle.id,
    taskId: null,
    chapterId: null,
    targetSeconds: 1500,
  })
  await focus.pause(timer.id)
  const ledger = await d.rewardLedger.toArray(),
    wardrobe = await d.rewardWardrobe.toArray(),
    preferences = await d.preferences.toArray(),
    timers = await d.focusTimers.toArray()
  await Promise.all([rewards.claimTaxGraduation(), rewards.claimTaxGraduation()])
  const owned = await d.rewardOwnership.toArray()
  expect(owned.map((i) => i.itemId).sort()).toEqual([...TAX_GRADUATION_ITEMS].sort())
  for (const item of owned) {
    expect(item).toMatchObject({ origin: 'gift', sourceId: graduationReceiptId(item.itemId) })
    expect((await d.rewardMilestones.get(item.sourceId))?.claimedItemId).toBe(item.itemId)
  }
  expect(await d.rewardLedger.toArray()).toEqual(ledger)
  expect(await d.rewardWardrobe.toArray()).toEqual(wardrobe)
  expect(await d.preferences.toArray()).toEqual(preferences)
  expect(await d.focusTimers.toArray()).toEqual(timers)
  const before = await readPayload(d)
  await rewards.claimTaxGraduation()
  expect(await readPayload(d)).toEqual(before)
})
it('rolls back all receipts and ownership when any bundle write fails', async () => {
  await allPassed()
  const d = ctx.database,
    before = await readPayload(d)
  const original = d.rewardOwnership.add.bind(d.rewardOwnership)
  const add = vi
    .spyOn(d.rewardOwnership, 'add')
    .mockImplementationOnce(original)
    .mockRejectedValueOnce(Error('领取写入失败'))
  await expect(rewards.claimTaxGraduation()).rejects.toThrow('写入失败')
  add.mockRestore()
  expect(await readPayload(d)).toEqual(before)
})
it('rechecks live results at claim time, and permanently retains already received outfits after corrections and backup restore', async () => {
  await allPassed()
  await setPass('tax-5', 2026, 'failed')
  await expect(rewards.claimTaxGraduation()).rejects.toThrow('4/5')
  await setPass('tax-5')
  await rewards.claimTaxGraduation()
  await setPass('tax-5', 2026, 'failed')
  const d = ctx.database,
    balance = await walletBalance(d)
  const checked = await inspectBackup(await makeBackup(await readPayload(d), '0.10.14', 'export'))
  await replacePayload(d, checked.data)
  await rewards.claimTaxGraduation()
  expect(await d.rewardOwnership.count()).toBe(7)
  expect(await walletBalance(d)).toBe(balance)
  await rewards.wear(TAX_GRADUATION_ITEMS[6])
  expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.panda).toBe(TAX_GRADUATION_ITEMS[6])
})
it('rejects partial or purchased graduation sets when restoring a backup', async () => {
  await allPassed()
  await rewards.claimTaxGraduation()
  const payload = await readPayload(ctx.database)
  payload.rewardOwnership = payload.rewardOwnership.filter(
    (o) => o.itemId !== TAX_GRADUATION_ITEMS[0],
  )
  payload.rewardMilestones = payload.rewardMilestones.filter(
    (m) => m.claimedItemId !== TAX_GRADUATION_ITEMS[0],
  )
  await expect(inspectBackup(await makeBackup(payload, '0.10.14', 'export'))).rejects.toThrow(
    '七套',
  )
  const purchased = await readPayload(ctx.database)
  purchased.rewardOwnership[0].origin = 'purchase'
  await expect(inspectBackup(await makeBackup(purchased, '0.10.14', 'export'))).rejects.toThrow(
    '全科通关礼',
  )
})
it('keeps approved graduation art and every entry/loop frame identical to the confirmed preview', async () => {
  const { inspectGraduation } = await import(
    new URL('../../scripts/check-graduation.mjs', import.meta.url).href
  )
  const report = inspectGraduation()
  expect(report).toMatchObject({
    artApproved: true,
    price: null,
    characters: 7,
    introductoryFrames: 28,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
  })
  expect(report.frames).toHaveLength(252)
  expect(report.sheets).toHaveLength(28)
  for (const id of TAX_GRADUATION_ITEMS) {
    const item = rewardItem(id)!
    expect(item).toMatchObject({
      ready: true,
      unlockGate: 'tax-all-passed',
      pool: ['laurel'],
      series: '星光毕业季',
    })
    expect(item.free).not.toBe(true)
    expect(itemPrice(item, initialPolicy('2026-11-30T00:00:00Z'))).toBe(0)
  }
  expect(rewardCatalog.filter((i) => i.unlockGate === 'tax-all-passed' && i.kind === 'outfit')).toHaveLength(7)
})
