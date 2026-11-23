import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import { safetyContext } from './safety-helpers'
import { RewardService, walletBalance, settleDailyRewards } from '../../src/rewards/service'
import { LearningService } from '../../src/services/learning'
import { FocusService } from '../../src/services/focus'
import { rewardStamp } from '../../src/rewards/models'
import { readPayload, makeBackup, replacePayload } from '../../src/data/backup/payload'
import { inspectBackup, parseBackup } from '../../src/shared/backup'
import { CurriculumService } from '../../src/services/curriculum'
import { PracticeService } from '../../src/services/practice'
import { StudyService } from '../../src/services/study'
import Dexie from 'dexie'
import { StudyDatabase } from '../../src/data/database'
import { V8_SCHEMA, V8_TABLES } from '../../src/data/schema'
import { initializeDatabase } from '../../src/data/backup/bootstrap'
import { readNativeDatabase } from '../../src/data/backup/native-reader'
import { DiaryService } from '../../src/services/diary'
import { initialPolicy } from '../../src/rewards/models'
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
const manual = (date: string, minutes: number, notes = '') => ({
  cycleId: ctx.cycle.id,
  taskId: null,
  chapterId: null,
  notes,
  mode: 'duration' as const,
  date,
  seconds: minutes * 60,
  startedAt: '',
  endedAt: '',
  overlapAcknowledged: true,
})
it('counts new short manual records cumulatively by date, caps coins, and excludes pre-activation history', async () => {
  const d = ctx.database,
    l = new LearningService(d, () => Date.parse('2027-02-10T08:00:00Z'))
  await d.studySessions.add({
    ...rewardStamp('old', '2020-01-01T00:00:00Z'),
    cycleId: ctx.cycle.id,
    taskId: null,
    studyDate: '2027-02-01',
    status: 'confirmed',
    timeMode: 'duration_only',
    durationOnlySeconds: 6000,
  })
  await l.manual(manual('2027-02-02', 13), 'a')
  expect(await walletBalance(d)).toBe(0)
  await l.manual(manual('2027-02-02', 12), 'b')
  expect(await walletBalance(d)).toBe(5)
  await l.manual(manual('2027-02-02', 100), 'c')
  expect(await walletBalance(d)).toBe(20)
  await l.manual(manual('2027-02-02', 100), 'c')
  expect(await walletBalance(d)).toBe(20)
  await l.manual(manual('2027-02-03', 25, '今天的学习小结'), 'd')
  expect(await walletBalance(d)).toBe(30)
  expect(await d.rewardLedger.where('date').equals('2027-02-01').count()).toBe(0)
})
it('uses canonical timer intervals excluding pauses and shares the same daily allowance with manual entries', async () => {
  const d = ctx.database
  let now = Date.parse('2027-02-04T00:00:00Z'),
    mono = 0
  const f = new FocusService(d, { wall: () => now, mono: () => mono })
  let t = await f.start({
    cycleId: ctx.cycle.id,
    taskId: null,
    chapterId: null,
    targetSeconds: 1500,
  })
  for (let i = 0; i < 75; i++) {
    now += 10000
    mono += 10000
    await f.pulse()
  }
  t = (await f.pause(t.id))!
  now += 3600000
  mono += 3600000
  t = await f.resume(t)
  for (let i = 0; i < 75; i++) {
    now += 10000
    mono += 10000
    await f.pulse()
  }
  t = (await d.focusTimers.get(t.id))!
  await f.save(t)
  expect(await walletBalance(d)).toBe(5)
  const l = new LearningService(d, () => now)
  await l.manual(manual('2027-02-04', 75), 'rest')
  expect(await walletBalance(d)).toBe(20)
  await f.save((await d.focusTimers.get(t.id))!)
  expect(await walletBalance(d)).toBe(20)
})
async function fund() {
  const l = new LearningService(ctx.database, () => Date.parse('2027-02-20T08:00:00Z'))
  for (let i = 1; i <= 10; i++)
    await l.manual(manual(`2027-02-${String(i).padStart(2, '0')}`, 100), 'fund-' + i)
}
it('double-click purchase debits once, independent background ownership works for all companions, and wearing preserves timers', async () => {
  await fund()
  const d = ctx.database
  await Promise.all([rewards.buy('pajamas-duck-v1', 100), rewards.buy('pajamas-duck-v1', 100)])
  expect(await walletBalance(d)).toBe(100)
  expect(await d.rewardOwnership.count()).toBe(1)
  await rewards.buy('moon-bedroom-v1', 80)
  await d.focusTimers.add({
    ...rewardStamp('timer'),
    cycleId: ctx.cycle.id,
    taskId: null,
    chapterId: null,
    targetSeconds: 1500,
    status: 'paused',
    reason: 'paused',
    checkpointAt: '2027-02-01T00:00:00Z',
    intervals: [],
    sessionIds: [],
  })
  const before = await d.focusTimers.toArray()
  await rewards.wear('pajamas-duck-v1')
  await rewards.wear('moon-bedroom-v1')
  await rewards.wear('free:panda:summer')
  expect((await d.rewardWardrobe.get('wardrobe'))?.backgroundId).toBe('moon-bedroom-v1')
  expect((await d.preferences.get('preferences'))?.companionId).toBe('panda')
  expect(await d.focusTimers.toArray()).toEqual(before)
  expect(await walletBalance(d)).toBe(20)
})
it('rolls back the entire exchange on ownership write failure, rejects insufficient coins and unavailable assets', async () => {
  await expect(rewards.buy('pajamas-duck-v1')).rejects.toThrow('不足')
  await fund()
  const add = vi
    .spyOn(ctx.database.rewardOwnership, 'add')
    .mockRejectedValueOnce(Error('write failed'))
  await expect(rewards.buy('pajamas-duck-v1')).rejects.toThrow('write failed')
  add.mockRestore()
  expect(await walletBalance(ctx.database)).toBe(200)
  expect(await ctx.database.rewardOwnership.count()).toBe(0)
  await expect(rewards.buy('dragon-river-v1')).rejects.toThrow('尚未就绪')
})
it('Mid-Autumn rabbit costs the existing special price once and preserves old ownership, prices and policy', async () => {
  await fund()
  const d = ctx.database,
    policy = await d.rewardPolicy.get('policy')
  await rewards.buy('moon-bedroom-v1', 80)
  const oldOwnership = await d.rewardOwnership.toArray()
  await expect(rewards.buy('midautumn-rabbit-v2', 150)).rejects.toThrow('不足')
  expect(await d.rewardOwnership.toArray()).toEqual(oldOwnership)
  const l = new LearningService(d, () => Date.parse('2027-02-20T08:00:00Z'))
  await l.manual(manual('2027-02-11', 100), 'rabbit-fund-11')
  await l.manual(manual('2027-02-12', 100), 'rabbit-fund-12')
  await Promise.all([
    rewards.buy('midautumn-rabbit-v2', 150),
    rewards.buy('midautumn-rabbit-v2', 150),
  ])
  expect(await walletBalance(d)).toBe(10)
  expect(
    (await d.rewardLedger.toArray()).filter((x) => x.sourceId === 'midautumn-rabbit-v2'),
  ).toHaveLength(1)
  for (const old of oldOwnership) expect(await d.rewardOwnership.get(old.id)).toEqual(old)
  expect(await d.rewardPolicy.get('policy')).toEqual(policy)
  const ledger = (await d.rewardLedger.toArray()).find((x) => x.sourceId === 'midautumn-rabbit-v2')!
  expect(ledger.amount).toBe(-150)
  expect(ledger.description).toContain('糯糯 · 中秋赏月 · 玉兔捣药')
})
it('applies an owned outfit and background atomically, rejects incomplete looks and rolls back preference changes on failure', async () => {
  await fund()
  const d = ctx.database
  const pref = (await d.preferences.get('preferences'))!
  await d.preferences.put({ ...pref, companionId: 'dog' })
  await rewards.buy('pajamas-duck-v1', 100)
  const before = await readPayload(d)
  await expect(rewards.wearLook('pajamas-duck-v1', 'moon-bedroom-v1')).rejects.toThrow('分别兑换')
  expect(await readPayload(d)).toEqual(before)
  await Promise.all([rewards.buy('moon-bedroom-v1', 80), rewards.buy('moon-bedroom-v1', 80)])
  const beforeFailure = await readPayload(d)
  const put = vi
    .spyOn(d.rewardWardrobe, 'put')
    .mockRejectedValueOnce(Error('wardrobe write failed'))
  await expect(rewards.wearLook('pajamas-duck-v1', 'moon-bedroom-v1')).rejects.toThrow(
    'write failed',
  )
  put.mockRestore()
  expect(await readPayload(d)).toEqual(beforeFailure)
  await expect(rewards.wearLook('moon-bedroom-v1', 'pajamas-duck-v1')).rejects.toThrow('尚未就绪')
  await rewards.wearLook('pajamas-duck-v1', 'moon-bedroom-v1')
  const applied = await readPayload(d)
  await rewards.wearLook('pajamas-duck-v1', 'moon-bedroom-v1')
  expect(await readPayload(d)).toEqual(applied)
  expect((await d.preferences.get('preferences'))?.companionId).toBe('duck')
  expect(await walletBalance(d)).toBe(20)
  expect(await d.rewardLedger.where('kind').equals('purchase').count()).toBe(2)
  expect((await d.rewardWardrobe.get('wardrobe'))?.backgroundId).toBe('moon-bedroom-v1')
})
it('a full look preserves a running timer and its clock ownership, as well as the paused state', async () => {
  await fund()
  const d = ctx.database
  await rewards.buy('pajamas-duck-v1', 100)
  await rewards.buy('moon-bedroom-v1', 80)
  let now = Date.parse('2027-02-20T09:00:00Z'),
    mono = 0
  const f = new FocusService(d, { wall: () => now, mono: () => mono })
  const t = await f.start({
    cycleId: ctx.cycle.id,
    taskId: null,
    chapterId: null,
    targetSeconds: 1500,
  })
  now += 6000
  mono += 6000
  await f.pulse()
  const before = await d.focusTimers.get(t.id)
  await rewards.wearLook('pajamas-duck-v1', 'moon-bedroom-v1')
  expect(await d.focusTimers.get(t.id)).toEqual(before)
  now += 6000
  mono += 6000
  await f.pulse()
  const running = (await d.focusTimers.get(t.id))!
  expect(running.status).toBe('running')
  expect(running.intervals).toEqual([
    { startedAt: t.createdAt, endedAt: new Date(now).toISOString() },
  ])
  await f.pause(t.id)
  const paused = await d.focusTimers.get(t.id)
  await rewards.wearLook('free:panda:summer', 'moon-bedroom-v1')
  expect(await d.focusTimers.get(t.id)).toEqual(paused)
  expect(await walletBalance(d)).toBe(20)
})
it('keeps booked amounts and purchase prices after policy changes, and restores complete ownership without new issuance', async () => {
  await fund()
  const d = ctx.database
  await rewards.buy('pajamas-duck-v1', 100)
  const old = await d.rewardLedger.toArray(),
    p = (await d.rewardPolicy.get('policy'))!
  await rewards.savePolicy({ studyCoins: 50, regularPrice: 200 }, p.revision)
  await d.transaction('rw', d.tables, () => settleDailyRewards(d))
  expect(await d.rewardLedger.toArray()).toEqual(old)
  const envelope = await makeBackup(await readPayload(d), '0.10.0', 'export'),
    checked = await inspectBackup(await parseBackup(JSON.stringify(envelope)))
  await replacePayload(d, checked.data)
  expect(await walletBalance(d)).toBe(100)
  await rewards.buy('pajamas-duck-v1')
  expect(await walletBalance(d)).toBe(100)
})
async function pass(cycleId = ctx.cycle.id, result: 'passed' | 'failed' = 'passed') {
  const d = ctx.database,
    c = (await d.cycles.get(cycleId))!,
    s = (await d.cycleStatuses.get(cycleId))!
  await new CurriculumService(d).saveCycle(c, s, {
    learningStatus: c.learningStatus,
    registrationStatus: 'attended',
    examResult: result,
    examDate: '2026-10-15',
    notes: '正式成绩已核对',
  })
}
it('formal pass grants coins, memory and one gift; retries and corrected/repassed results never grant twice', async () => {
  const d = ctx.database
  await pass()
  await pass()
  expect(await walletBalance(d)).toBe(100)
  await rewards.claim('pass:cpa-1', 'pajamas-duck-v1')
  await rewards.claim('pass:cpa-1', 'pajamas-duck-v1')
  expect(await d.rewardOwnership.count()).toBe(1)
  expect(await walletBalance(d)).toBe(100)
  await pass(ctx.cycle.id, 'failed')
  expect((await d.rewardMilestones.get('pass:cpa-1'))?.active).toBe(false)
  await expect(rewards.claim('pass:cpa-1', 'moon-bedroom-v1')).rejects.toThrow('更正')
  await pass()
  expect(await walletBalance(d)).toBe(100)
  expect((await d.rewardMilestones.get('pass:cpa-1'))?.claimedItemId).toBe('pajamas-duck-v1')
  const memory = (await d.rewardMemories.get('memory:pass:cpa-1'))!
  await rewards.saveMemory(
    'pass:cpa-1',
    'duck',
    'pajamas-duck-v1',
    'free-bg:summer',
    '终于过了这一科。',
  )
  const frozen = (await d.rewardMemories.get(memory.id))!
  await rewards.wear('free:panda:winter')
  expect(await d.rewardMemories.get(memory.id)).toEqual(frozen)
  const checked = await inspectBackup(await makeBackup(await readPayload(d), '0.10.0', 'export'))
  await replacePayload(d, checked.data)
  await pass()
  expect(await walletBalance(d)).toBe(100)
})
it('a completed whole mock plus review creates the first mock memory regardless of its score', async () => {
  const d = ctx.database,
    p = new PracticeService(d)
  const input = {
    cycleId: ctx.cycle.id,
    title: '完整模拟卷',
    date: '2026-11-01',
    targetSeconds: 7200,
    maximumScore: 100,
    score: 0,
    status: 'completed' as const,
    notes: '',
  }
  const id = await p.saveExam(input)
  await expect(rewards.mockReview(id, '分析错因', false)).rejects.toThrow('整套')
  await rewards.mockReview(id, '分析错因，调整下一次答题顺序。', true)
  await rewards.mockReview(id, '补充复盘', true)
  expect(await d.rewardMilestones.where('kind').equals('mock').count()).toBe(1)
  expect(await walletBalance(d)).toBe(0)
})
it('stage completion aggregates subjects across years, reserves unavailable gifts and comprehensive has one stage', async () => {
  const d = ctx.database,
    study = new StudyService(d)
  await study.selectSubjects(2028, [
    'cpa-2',
    'cpa-3',
    'cpa-4',
    'cpa-5',
    'cpa-6',
    'cpa-comprehensive',
  ])
  await pass()
  for (const c of (await d.cycles.toArray()).filter(
    (c) => c.subjectId.startsWith('cpa-') && c.subjectId !== 'cpa-1',
  ))
    await pass(c.id)
  await rewards.confirmStage(
    'professional',
    ['cpa-1', 'cpa-2', 'cpa-3', 'cpa-4', 'cpa-5', 'cpa-6'],
    '',
  )
  await rewards.confirmStage('comprehensive', ['cpa-comprehensive'], '')
  expect(await walletBalance(d)).toBe(600)
  expect((await d.rewardMilestones.get('stage:professional'))?.pool).toBe('scholar')
  expect((await d.rewardMilestones.get('stage:comprehensive'))?.pool).toBe('graduation')
  await expect(rewards.claim('stage:professional', 'coming-7-duck')).rejects.toThrow('尚未就绪')
  expect((await d.rewardMilestones.get('stage:professional'))?.claimedItemId).toBeNull()
  await pass(ctx.cycle.id, 'failed')
  expect((await d.rewardMilestones.get('stage:professional'))?.active).toBe(false)
  await pass()
  await rewards.confirmStage(
    'professional',
    ['cpa-1', 'cpa-2', 'cpa-3', 'cpa-4', 'cpa-5', 'cpa-6'],
    '',
  )
  expect(await walletBalance(d)).toBe(600)
})
it('tax applicable subjects require explicit exemption evidence and all applicable formal passes', async () => {
  const d = ctx.database,
    c = (await d.cycles.where('subjectId').equals('tax-1').first())!
  await pass(c.id)
  await expect(rewards.confirmStage('tax', ['tax-1'], '')).rejects.toThrow('不适用或免试')
  await expect(rewards.confirmStage('tax', ['tax-1', 'tax-2'], '其余免试')).rejects.toThrow(
    '未录入',
  )
  await rewards.confirmStage('tax', ['tax-1'], '已核对其余适用范围与免试记录')
  expect((await d.rewardMilestones.get('stage:tax'))?.pool).toBe('laurel')
})
it('summary and weekly reflection issue only once and voluntary weekly memory does not issue extra currency', async () => {
  const d = ctx.database,
    diary = new DiaryService(d),
    id = crypto.randomUUID()
  await diary.save(
    id,
    { entryDate: '2026-11-01', title: '小结', content: '今天理解了一道题。', mood: null },
    0,
  )
  await rewards.summary(id)
  await rewards.summary(id)
  expect(await walletBalance(d)).toBe(5)
  const note = await rewards.weekly('2026-11-01', '本周按计划完成学习', '下周提前复习薄弱章节')
  await rewards.weekly('2026-10-31', '补充本周的收获', '调整复习顺序')
  await rewards.weekMemory(note)
  await rewards.weekMemory(note)
  expect(await walletBalance(d)).toBe(25)
  expect(await d.rewardMemories.where('sourceId').equals('memory-week:2026-10-26').count()).toBe(1)
})
it('understood marks issue only the first weekly sticker across chapters and mistakes, with a new sticker next week', async () => {
  const d = ctx.database,
    curr = new CurriculumService(d),
    a = await curr.saveChapter(ctx.cycle.id, {
      title: '章节A',
      partId: null,
      completionStatus: 'learning',
      masteryStars: null,
      notes: '',
    }),
    b = await curr.saveChapter(ctx.cycle.id, {
      title: '章节B',
      partId: null,
      completionStatus: 'learning',
      masteryStars: null,
      notes: '',
    })
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-03-01T12:00:00+08:00'))
  await rewards.understood('chapter', a, '能够解释这章的逻辑了')
  await rewards.understood('chapter', a, '重复提交')
  await rewards.understood('chapter', b, '能够解释原来的错因')
  expect(await d.rewardMilestones.where('kind').equals('sticker').count()).toBe(1)
  vi.setSystemTime(new Date('2027-03-08T12:00:00+08:00'))
  const c = await curr.saveChapter(ctx.cycle.id, {
    title: '章节C',
    partId: null,
    completionStatus: 'learning',
    masteryStars: null,
    notes: '',
  })
  await rewards.understood('chapter', c, '新的理解')
  expect(await d.rewardMilestones.where('kind').equals('sticker').count()).toBe(2)
  expect(await walletBalance(d)).toBe(0)
  vi.useRealTimers()
})
it('coupons match milestones or manual confirmation, redeem without coins and preserve redemption history after result corrections', async () => {
  const d = ctx.database,
    input = {
      title: '甜品',
      condition: '通过会计后庆祝',
      matchKind: 'pass' as const,
      subjectId: 'cpa-1',
    },
    id = crypto.randomUUID()
  await rewards.createCoupon(input, id)
  await rewards.createCoupon(input, id)
  await expect(rewards.redeemCoupon(id)).rejects.toThrow('尚不可')
  await pass()
  expect((await d.rewardCoupons.get(id))?.status).toBe('ready')
  await pass(ctx.cycle.id, 'failed')
  expect((await d.rewardCoupons.get(id))?.status).toBe('waiting')
  await pass()
  await rewards.redeemCoupon(id)
  const redeemed = (await d.rewardCoupons.get(id))!
  await rewards.redeemCoupon(id)
  expect(await d.rewardCoupons.get(id)).toEqual(redeemed)
  await pass(ctx.cycle.id, 'failed')
  expect((await d.rewardCoupons.get(id))?.status).toBe('redeemed')
  const manualId = crypto.randomUUID()
  await rewards.createCoupon({ ...input, title: '散步', matchKind: 'manual' }, manualId)
  await rewards.readyCoupon(manualId)
  await rewards.redeemCoupon(manualId)
  expect(await walletBalance(d)).toBe(100)
  expect(await d.rewardCoupons.count()).toBe(2)
  await rewards.wishlist('moon-bedroom-v1')
  expect(await d.rewardWishlist.count()).toBe(1)
  await rewards.wishlist('moon-bedroom-v1')
  expect(await d.rewardWishlist.count()).toBe(0)
})
it('V8 migration preserves every old row, protects with a verified snapshot and never pays historical learning', async () => {
  const raw = await readPayload(ctx.database),
    data = Object.fromEntries(V8_TABLES.map((t) => [t, structuredClone(raw[t])])),
    name = 'Test-Rewards-V8-' + crypto.randomUUID(),
    old = new Dexie(name)
  data.migrationHistory = data.migrationHistory.map((r) => ({ ...r, toVersion: 8 }))
  old.version(8).stores(V8_SCHEMA)
  await old.open()
  await old.transaction('rw', old.tables, async () => {
    for (const t of V8_TABLES) if (data[t].length) await old.table(t).bulkAdd(data[t])
  })
  old.close()
  const next = new StudyDatabase(name)
  try {
    await initializeDatabase(next, ctx.desktop)
    const current = await readPayload(next)
    for (const t of V8_TABLES) if (t !== 'migrationHistory') expect(current[t]).toEqual(data[t])
    expect(current.rewardPolicy).toHaveLength(1)
    expect(current.rewardLedger).toEqual([])
    expect(
      (await ctx.store.listSnapshots()).snapshots.some(
        (s) => s.purpose === 'pre-migration' && s.schemaVersion === 8,
      ),
    ).toBe(true)
  } finally {
    next.close()
    await next.delete()
  }
})
it('rolls back a partially written V9 migration without changing V8 rows', async () => {
  const raw = await readPayload(ctx.database),
    data = Object.fromEntries(V8_TABLES.map((t) => [t, structuredClone(raw[t])])),
    name = 'Test-Rewards-Rollback-' + crypto.randomUUID(),
    old = new Dexie(name)
  data.migrationHistory = data.migrationHistory.map((r) => ({ ...r, toVersion: 8 }))
  old.version(8).stores(V8_SCHEMA)
  await old.open()
  await old.transaction('rw', old.tables, async () => {
    for (const t of V8_TABLES) if (data[t].length) await old.table(t).bulkAdd(data[t])
  })
  old.close()
  const broken = new StudyDatabase(
    name,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    async (tx, p) => {
      await tx.table('rewardPolicy').add(initialPolicy(p.record.appliedAt))
      throw Error('injected V9 failure')
    },
  )
  try {
    await expect(initializeDatabase(broken, ctx.desktop)).rejects.toThrow('injected V9 failure')
    const current = (await readNativeDatabase(name))!
    expect(current.schemaVersion).toBe(8)
    expect(current.data).toEqual(data)
  } finally {
    broken.close()
    await broken.delete()
  }
})
