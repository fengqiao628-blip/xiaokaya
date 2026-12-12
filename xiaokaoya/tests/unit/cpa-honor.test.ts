import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import { safetyContext } from './safety-helpers'
import { RewardService, walletBalance } from '../../src/rewards/service'
import { cpaHonorProgress, CPA_HONOR_ITEMS, cpaHonorReceiptId } from '../../src/rewards/cpa-honor'
import { TAX_GRADUATION_ITEMS } from '../../src/rewards/graduation'
import { CurriculumService } from '../../src/services/curriculum'
import { FocusService } from '../../src/services/focus'
import { readPayload, makeBackup, replacePayload } from '../../src/data/backup/payload'
import { inspectBackup } from '../../src/shared/backup'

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
  for (let i = 1; i <= 6; i++) await setPass(`cpa-${i}`, i < 4 ? 2025 : 2026)
  await setPass('cpa-comprehensive')
}
it('counts professional subjects once across stored years and requires the comprehensive stage as a whole', () => {
  const ids = [
    'cpa-1',
    'cpa-1',
    'cpa-2',
    'cpa-3',
    'cpa-4',
    'cpa-5',
    'cpa-6',
    'cpa-comprehensive',
    'tax-1',
  ]
  const cycles = ids.map((subjectId, i) => ({ id: String(i), subjectId }))
  const statuses = cycles.map((c) => ({ id: c.id, examResult: 'passed' as const }))
  expect(cpaHonorProgress(cycles, statuses)).toMatchObject({
    professionalCount: 6,
    comprehensivePassed: true,
    count: 7,
    total: 7,
    eligible: true,
  })
  expect(
    cpaHonorProgress(
      cycles,
      statuses.filter((s) => s.id !== '7'),
    ),
  ).toMatchObject({ professionalCount: 6, comprehensivePassed: false, eligible: false })
  expect(
    cpaHonorProgress(
      cycles,
      statuses.filter((s) => s.id === '7'),
    ),
  ).toMatchObject({ professionalCount: 0, comprehensivePassed: true, eligible: false })
  expect(cpaHonorProgress(cycles, []).eligible).toBe(false)
})
it('blocks buying, generic gifts, wearing and six-subject-only claims without side effects', async () => {
  await expect(rewards.claimCpaHonor()).rejects.toThrow('0/6')
  for (let i = 1; i <= 6; i++) await setPass(`cpa-${i}`)
  await rewards.confirmStage(
    'professional',
    Array.from({ length: 6 }, (_, i) => `cpa-${i + 1}`),
    '',
  )
  await setPass('cpa-comprehensive', 2026, 'failed')
  for (let i = 1; i <= 5; i++) await setPass(`tax-${i}`)
  const before = await readPayload(ctx.database)
  await expect(rewards.claimCpaHonor()).rejects.toThrow('综合阶段待通过')
  await expect(rewards.buy(CPA_HONOR_ITEMS[0], 0)).rejects.toThrow('CPA全科通关礼')
  await expect(rewards.claim('stage:professional', CPA_HONOR_ITEMS[0])).rejects.toThrow('全部七套')
  await expect(rewards.wear(CPA_HONOR_ITEMS[0])).rejects.toThrow('先解锁')
  await expect(rewards.wearLook(CPA_HONOR_ITEMS[0], 'free-bg:spring')).rejects.toThrow()
  expect(await readPayload(ctx.database)).toEqual(before)
})
it('blocks a comprehensive pass alone without six professional passes', async () => {
  await setPass('cpa-comprehensive')
  const before = await readPayload(ctx.database)
  await expect(rewards.claimCpaHonor()).rejects.toThrow('0/6')
  expect(await readPayload(ctx.database)).toEqual(before)
})
it('grants all seven atomically across years and archived cycles with concurrent retries, preserving coins, timer and appearance', async () => {
  await allPassed()
  const d = ctx.database
  const oldCycle = (await d.cycles.toArray()).find((c) => c.subjectId === 'cpa-2')!
  await d.cycles.update(oldCycle.id, { archivedAt: '2026-11-01T00:00:00Z' })
  const focus = new FocusService(d),
    timer = await focus.start({
      cycleId: ctx.cycle.id,
      taskId: null,
      chapterId: null,
      targetSeconds: 1500,
    })
  await focus.pause(timer.id)
  const before = await readPayload(d)
  await Promise.all([rewards.claimCpaHonor(), rewards.claimCpaHonor(), rewards.claimCpaHonor()])
  expect((await d.rewardOwnership.toArray()).map((o) => o.itemId).sort()).toEqual(
    [...CPA_HONOR_ITEMS].sort(),
  )
  for (const id of CPA_HONOR_ITEMS) {
    expect(await d.rewardOwnership.get(id)).toMatchObject({
      origin: 'gift',
      sourceId: cpaHonorReceiptId(id),
    })
    expect(await d.rewardMilestones.get(cpaHonorReceiptId(id))).toMatchObject({
      kind: 'stage',
      system: 'cpa',
      pool: 'graduation',
      claimedItemId: id,
    })
  }
  expect(await d.rewardLedger.toArray()).toEqual(before.rewardLedger)
  expect(await d.focusTimers.toArray()).toEqual(before.focusTimers)
  expect(await d.rewardWardrobe.toArray()).toEqual(before.rewardWardrobe)
  expect(await d.preferences.toArray()).toEqual(before.preferences)
  const received = await readPayload(d)
  await rewards.claimCpaHonor()
  expect(await readPayload(d)).toEqual(received)
})
it('rolls back every CPA receipt and outfit when a bundle write fails', async () => {
  await allPassed()
  const d = ctx.database,
    before = await readPayload(d),
    original = d.rewardOwnership.add.bind(d.rewardOwnership)
  const add = vi
    .spyOn(d.rewardOwnership, 'add')
    .mockImplementationOnce(original)
    .mockRejectedValueOnce(Error('领取写入失败'))
  await expect(rewards.claimCpaHonor()).rejects.toThrow('写入失败')
  add.mockRestore()
  expect(await readPayload(d)).toEqual(before)
})
it('rechecks live results before claiming and permanently keeps received outfits after corrections, reopen and V9 restore', async () => {
  await allPassed()
  await setPass('cpa-comprehensive', 2026, 'failed')
  await expect(rewards.claimCpaHonor()).rejects.toThrow('综合阶段待通过')
  await setPass('cpa-comprehensive')
  await rewards.claimCpaHonor()
  await setPass('cpa-comprehensive', 2026, 'failed')
  const d = ctx.database,
    balance = await walletBalance(d)
  const checked = await inspectBackup(await makeBackup(await readPayload(d), '0.10.18', 'export'))
  await replacePayload(d, checked.data)
  d.close()
  await d.open()
  await rewards.claimCpaHonor()
  expect(await d.rewardOwnership.count()).toBe(7)
  expect(await walletBalance(d)).toBe(balance)
  for (const id of CPA_HONOR_ITEMS) await rewards.wear(id)
  for (const pet of ['duck', 'cat', 'bear', 'rabbit', 'dog', 'pig', 'panda'])
    expect((await d.rewardWardrobe.get('wardrobe'))?.outfits[pet]).toBe(`cpa-honor-${pet}-v1`)
})
it('rejects partial, purchased, wrong-namespace and wrong-system CPA gift backups', async () => {
  await allPassed()
  await rewards.claimCpaHonor()
  const payload = await readPayload(ctx.database)
  const partial = structuredClone(payload)
  partial.rewardOwnership = partial.rewardOwnership.filter((o) => o.itemId !== CPA_HONOR_ITEMS[0])
  partial.rewardMilestones = partial.rewardMilestones.filter(
    (m) => m.claimedItemId !== CPA_HONOR_ITEMS[0],
  )
  await expect(inspectBackup(await makeBackup(partial, '0.10.18', 'export'))).rejects.toThrow(
    '七套',
  )
  const bought = structuredClone(payload)
  bought.rewardOwnership[0].origin = 'purchase'
  await expect(inspectBackup(await makeBackup(bought, '0.10.18', 'export'))).rejects.toThrow(
    'CPA全科通关礼',
  )
  const wrongReceipt = structuredClone(payload)
  wrongReceipt.rewardOwnership[0].sourceId =
    'tax-graduation:' + wrongReceipt.rewardOwnership[0].itemId
  await expect(inspectBackup(await makeBackup(wrongReceipt, '0.10.18', 'export'))).rejects.toThrow(
    'CPA全科通关礼',
  )
  const wrongSystem = structuredClone(payload)
  wrongSystem.rewardMilestones.find((m) => m.id === cpaHonorReceiptId(CPA_HONOR_ITEMS[0]))!.system =
    'tax'
  await expect(inspectBackup(await makeBackup(wrongSystem, '0.10.18', 'export'))).rejects.toThrow(
    'CPA全科通关礼',
  )
})
it('keeps the CPA and tax bundles independent and restores both together without replacing old ownership', async () => {
  for (let i = 1; i <= 5; i++) await setPass(`tax-${i}`)
  await rewards.claimTaxGraduation()
  const d = ctx.database,
    old = await d.rewardOwnership.toArray()
  await allPassed()
  await rewards.claimCpaHonor()
  for (const row of old) expect(await d.rewardOwnership.get(row.id)).toEqual(row)
  expect(await d.rewardOwnership.count()).toBe(14)
  const checked = await inspectBackup(await makeBackup(await readPayload(d), '0.10.18', 'export'))
  await replacePayload(d, checked.data)
  for (const id of [...CPA_HONOR_ITEMS, ...TAX_GRADUATION_ITEMS])
    expect(await d.rewardOwnership.get(id)).toBeDefined()
})
