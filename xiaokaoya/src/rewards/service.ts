import { db, type StudyDatabase } from '../data/database'
import { exclusive } from '../data/operation-gate'
import { todayKey, weekStart, validDate } from '../domain/dates'
import { rewardItem, itemPrice, ownsItem } from './catalog'
import {
  rewardStamp,
  initialPolicy,
  type RewardPolicy,
  type RewardLedger,
  type RewardNote,
  type RewardCoupon,
  type RewardItem,
} from './models'
import { policySchema } from './integrity'
import { settleMilestones, putMilestone, syncCoupons, type RewardStage, STAGES } from './milestones'
import {
  taxGraduationProgress,
  TAX_GRADUATION_ITEMS,
  TAX_GRADUATION_TITLE,
  graduationReceiptId,
  isGraduationReceipt,
} from './graduation'
import {
  cpaHonorProgress,
  CPA_HONOR_ITEMS,
  CPA_HONOR_TITLE,
  cpaHonorReceiptId,
  isCpaHonorReceipt,
} from './cpa-honor'

export async function walletBalance(d: StudyDatabase) {
  return (await d.rewardLedger.toArray()).reduce((n, x) => n + x.amount, 0)
}
/** Called inside the same transaction as canonical learning writes. Never run on restore. */
export async function settleDailyRewards(d: StudyDatabase) {
  const config = await d.rewardPolicy.get('policy')
  if (!config) throw Error('奖励配置未初始化，请先完成数据升级')
  const entries = await d.rewardLedger.toArray(),
    sessions = (await d.studySessions.toArray()).filter(
      (s) => s.status === 'confirmed' && s.createdAt >= config.activatedAt,
    )
  const segments = await d.timeSegments.toArray(),
    notes = await d.rewardNotes.toArray(),
    reviews = await d.mistakeReviews.toArray(),
    mistakes = await d.mistakeItems.toArray()
  const dates = new Set([
    ...sessions.map((s) => s.studyDate),
    ...notes.filter((n) => n.kind === 'summary').map((n) => n.date),
    ...reviews.filter((r) => r.createdAt >= config.activatedAt).map((r) => r.date),
  ])
  for (const date of dates) {
    const policy =
      entries.find((e) => e.date === date && ['study', 'summary', 'mistake'].includes(e.kind))
        ?.policy ?? config
    let seconds = 0,
      end = -Infinity
    const ids = new Set(
      sessions.filter((s) => s.studyDate === date && s.timeMode === 'segments').map((s) => s.id),
    )
    const intervals = segments
      .filter((x) => ids.has(x.sessionId) && x.endedAt)
      .map((x) => [Date.parse(x.startedAt), Date.parse(x.endedAt!)])
      .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > a)
      .sort((a, b) => a[0] - b[0])
    for (const [a, b] of intervals) {
      seconds += Math.max(0, b - Math.max(a, end)) / 1000
      end = Math.max(end, b)
    }
    seconds += sessions
      .filter((s) => s.studyDate === date && s.timeMode === 'duration_only')
      .reduce((n, s) => n + (s.durationOnlySeconds ?? 0), 0)
    const slots = Math.min(
      Math.floor(seconds / (policy.studyMinutes * 60)),
      Math.floor(policy.dailyMinutes / policy.studyMinutes),
    )
    for (let i = 1; i <= slots; i++)
      await grant(
        d,
        `study:${date}:${i}`,
        'study',
        date,
        policy.studyCoins,
        `学习累计满${i * policy.studyMinutes}分钟`,
        `day:${date}`,
        policy,
      )
    if (
      sessions.some((s) => s.studyDate === date && s.notes?.trim()) ||
      notes.some((n) => n.kind === 'summary' && n.date === date)
    )
      await grant(
        d,
        `summary:${date}`,
        'summary',
        date,
        policy.summaryCoins,
        '完成学习小结',
        `day:${date}`,
        policy,
      )
    if (
      reviews.some(
        (r) =>
          r.date === date &&
          r.createdAt >= config.activatedAt &&
          (r.notes.trim() || mistakes.find((m) => m.id === r.mistakeId)?.reason.trim()),
      )
    )
      await grant(
        d,
        `mistake:${date}`,
        'mistake',
        date,
        policy.mistakeCoins,
        '复习错题并记录错因',
        `day:${date}`,
        policy,
      )
  }
  for (const note of notes.filter((n) => n.kind === 'week' && n.text.trim() && n.adjustment.trim()))
    await grant(
      d,
      `week:${weekStart(note.date)}`,
      'week',
      weekStart(note.date),
      config.weeklyCoins,
      '完成周复盘与下周调整',
      note.id,
      config,
    )
}
export async function grant(
  d: StudyDatabase,
  id: string,
  kind: RewardLedger['kind'],
  date: string,
  amount: number,
  description: string,
  sourceId: string,
  policy: RewardPolicy,
) {
  if (await d.rewardLedger.get(id)) return
  await d.rewardLedger.add({
    ...rewardStamp(id),
    kind,
    date,
    amount,
    description,
    sourceId,
    policy,
  })
}
export class RewardService {
  constructor(readonly database: StudyDatabase = db) {}
  transaction<T>(fn: () => Promise<T>) {
    return exclusive(() => this.database.transaction('rw', this.database.tables, fn))
  }
  buy(id: string, quote?: number) {
    return this.transaction(async () => {
      const d = this.database,
        item = rewardItem(id),
        policy = await d.rewardPolicy.get('policy')
      if (!item || !item.ready || !policy) throw Error('商品素材尚未就绪，暂不能兑换')
      if (item.free || (await d.rewardOwnership.get(id))) return id
      if (item.unlockGate === 'cpa-all-passed')
        throw Error('这是CPA全科通关礼，请在专业六科及综合阶段正式通过后一次免费领取七套')
      if (item.unlockGate) throw Error('这是税务师全科通关礼，请在五科正式通过后一次免费领取七套')
      if (item.pool?.some((p) => p !== 'pass') && !item.pool.includes('pass'))
        throw Error('这是阶段专属礼，请从通关礼领取')
      const price = itemPrice(item, policy)
      if (quote !== undefined && price !== quote) throw Error('价格已调整，请重新确认本次兑换')
      if ((await walletBalance(d)) < price) throw Error('小鸭币不足，尚未扣币')
      const ledgerId = `purchase:${id}`
      await d.rewardLedger.add({
        ...rewardStamp(ledgerId),
        kind: 'purchase',
        date: todayKey(),
        amount: -price,
        description: `兑换「${item.name}」`,
        sourceId: id,
        policy,
      })
      await d.rewardOwnership.add({
        ...rewardStamp(id),
        itemId: id,
        origin: 'purchase',
        sourceId: ledgerId,
      })
      return id
    })
  }
  wear(id: string) {
    return this.transaction(async () => {
      const d = this.database,
        item = rewardItem(id)
      if (!item?.ready || !ownsItem(id, await d.rewardOwnership.toArray()))
        throw Error('请先解锁这件装扮')
      await this.saveLook(
        item.kind === 'outfit' ? item : undefined,
        item.kind === 'background' ? item : undefined,
      )
    })
  }
  wearLook(outfitId: string, backgroundId: string) {
    return this.transaction(async () => {
      const outfit = rewardItem(outfitId),
        background = rewardItem(backgroundId),
        owned = await this.database.rewardOwnership.toArray()
      if (
        outfit?.kind !== 'outfit' ||
        !outfit.ready ||
        !outfit.companionId ||
        background?.kind !== 'background' ||
        !background.ready
      )
        throw Error('这套搭配的素材尚未就绪，请重新选择')
      if (!ownsItem(outfitId, owned) || !ownsItem(backgroundId, owned))
        throw Error('请先分别兑换试穿中的服装与背景')
      await this.saveLook(outfit, background)
    })
  }
  private async saveLook(outfit?: RewardItem, background?: RewardItem) {
    const d = this.database,
      current = (await d.rewardWardrobe.get('wardrobe')) ?? {
        ...rewardStamp('wardrobe'),
        outfits: {},
        backgroundId: null,
      }
    const pref = await d.preferences.get('preferences')
    const outfitChanged = outfit && current.outfits[outfit.companionId!] !== outfit.id
    const backgroundChanged = background && current.backgroundId !== background.id
    if (outfit && pref && pref.companionId !== outfit.companionId)
      await d.preferences.put({
        ...pref,
        companionId: outfit.companionId!,
        updatedAt: new Date().toISOString(),
        revision: pref.revision + 1,
      })
    if (!outfitChanged && !backgroundChanged) return
    await d.rewardWardrobe.put({
      ...current,
      outfits: outfit ? { ...current.outfits, [outfit.companionId!]: outfit.id } : current.outfits,
      backgroundId: background?.id ?? current.backgroundId,
      updatedAt: new Date().toISOString(),
      revision: current.revision + 1,
    })
  }
  followSeason(pet?: string) {
    return this.transaction(async () => {
      const d = this.database,
        w = await d.rewardWardrobe.get('wardrobe')
      if (!w) return
      const outfits = { ...w.outfits }
      if (pet) delete outfits[pet]
      await d.rewardWardrobe.put({
        ...w,
        outfits,
        backgroundId: pet ? w.backgroundId : null,
        updatedAt: new Date().toISOString(),
        revision: w.revision + 1,
      })
    })
  }
  savePolicy(changes: Partial<RewardPolicy>, revision: number) {
    return this.transaction(async () => {
      const d = this.database,
        current = (await d.rewardPolicy.get('policy')) ?? initialPolicy(new Date().toISOString())
      if (current.revision !== revision) throw Error('奖励规则已变化，请重新打开')
      const parsed = policySchema.parse({
        ...current,
        ...changes,
        id: 'policy',
        activatedAt: current.activatedAt,
        createdAt: current.createdAt,
        updatedAt: new Date().toISOString(),
        revision: current.revision + 1,
      })
      await d.rewardPolicy.put(parsed)
    })
  }
  summary(diaryId: string) {
    return this.transaction(async () => {
      const d = this.database,
        diary = await d.diaryEntries.get(diaryId)
      if (!diary || diary.deletedAt || !diary.content.trim())
        throw Error('请先写下并保存学习小结正文')
      const policy = (await d.rewardPolicy.get('policy'))!
      if (diary.createdAt < policy.activatedAt)
        throw Error('历史日记会保留；奖励从启用后新建的学习小结开始计算')
      if (diary.entryDate > todayKey()) throw Error('未来日期的小结暂不能计奖')
      const id = `summary:${diary.entryDate}`
      if (!(await d.rewardNotes.get(id)))
        await d.rewardNotes.add({
          ...rewardStamp(id),
          kind: 'summary',
          date: diary.entryDate,
          cycleId: null,
          sourceId: diaryId,
          text: diary.content,
          adjustment: '',
          subjects: [],
        })
      await settleDailyRewards(d)
    })
  }
  weekly(date: string, text: string, adjustment: string, cycleId: string | null = null) {
    return this.transaction(async () => {
      if (
        !validDate(date) ||
        date > todayKey() ||
        !text.trim() ||
        !adjustment.trim() ||
        text.length > 30000 ||
        adjustment.length > 2000
      )
        throw Error('请填写有效日期、本周复盘与下周调整')
      const d = this.database,
        id = `week:${weekStart(date)}`,
        old = await d.rewardNotes.get(id)
      if (cycleId && !(await d.cycles.get(cycleId))) throw Error('年度科目不存在')
      const row: RewardNote = {
        ...(old ?? rewardStamp(id)),
        kind: 'week',
        date: weekStart(date),
        cycleId,
        sourceId: null,
        text: text.trim(),
        adjustment: adjustment.trim(),
        subjects: [],
        updatedAt: new Date().toISOString(),
        revision: (old?.revision ?? 0) + 1,
      }
      await d.rewardNotes.put(row)
      await settleDailyRewards(d)
      return id
    })
  }
  confirmPass(cycleId: string) {
    return this.transaction(async () => {
      const d = this.database,
        c = await d.cycles.get(cycleId),
        s = await d.cycleStatuses.get(cycleId)
      if (!c || s?.examResult !== 'passed') throw Error('请先在我的科目录入并确认正式通过结果')
      await settleMilestones(d, c.subjectId)
    })
  }
  mockReview(examId: string, text: string, whole: boolean) {
    return this.transaction(async () => {
      const d = this.database,
        exam = await d.mockExams.get(examId)
      if (!exam || exam.status !== 'completed') throw Error('请先将本次模拟考试记录为已完成')
      if (!whole || !text.trim() || text.length > 30000)
        throw Error('请确认已完成整套试卷并写下复盘')
      const id = 'mock-review:' + examId,
        old = await d.rewardNotes.get(id)
      await d.rewardNotes.put({
        ...(old ?? rewardStamp(id)),
        kind: 'mock',
        date: exam.date,
        cycleId: exam.cycleId,
        sourceId: examId,
        text: text.trim(),
        adjustment: '',
        subjects: [],
        updatedAt: new Date().toISOString(),
        revision: (old?.revision ?? 0) + 1,
      })
      await settleMilestones(d)
    })
  }
  confirmStage(stage: RewardStage, applicable: string[], exemption: string, date = todayKey()) {
    return this.transaction(async () => {
      if (!STAGES[stage] || !validDate(date) || date > todayKey()) throw Error('阶段或完成日期无效')
      const d = this.database,
        all = (await d.subjects.toArray()).filter(
          (s) => s.stage === (stage === 'tax' ? 'tax' : stage),
        ),
        ids = [...new Set(applicable)]
      if (!ids.length || ids.some((id) => !all.some((s) => s.id === id)))
        throw Error('请选择本阶段适用科目')
      if (stage !== 'tax' && ids.length !== all.length)
        throw Error('CPA 阶段须核对全部科目；综合阶段按整体确认')
      if (ids.length < all.length && !exemption.trim())
        throw Error('请说明不适用或免试科目，以保留确认依据')
      if (exemption.length > 2000) throw Error('阶段说明最多2000字')
      const cycles = await d.cycles.toArray(),
        statuses = await d.cycleStatuses.toArray()
      if (
        ids.some(
          (id) =>
            !cycles.some(
              (c) =>
                c.subjectId === id &&
                statuses.some((s) => s.id === c.id && s.examResult === 'passed'),
            ),
        )
      )
        throw Error('尚有适用科目未录入正式通过；支持跨年度累计')
      const id = 'stage-confirm:' + stage,
        old = await d.rewardNotes.get(id)
      await d.rewardNotes.put({
        ...(old ?? rewardStamp(id)),
        kind: 'stage',
        date,
        cycleId: null,
        sourceId: stage,
        text: STAGES[stage],
        adjustment: exemption.trim(),
        subjects: ids,
        updatedAt: new Date().toISOString(),
        revision: (old?.revision ?? 0) + 1,
      })
      await settleMilestones(d)
    })
  }
  claimTaxGraduation() {
    return this.transaction(async () => {
      const d = this.database
      const owned = await d.rewardOwnership.toArray()
      const missing = TAX_GRADUATION_ITEMS.filter((id) => !ownsItem(id, owned))
      if (!missing.length) return TAX_GRADUATION_ITEMS
      const progress = taxGraduationProgress(
        await d.cycles.toArray(),
        await d.cycleStatuses.toArray(),
      )
      if (!progress.eligible)
        throw Error(`税务师五科尚未全部正式通过（${progress.count}/5），请先在我的科目录入正式成绩`)
      const items = missing.map((id) => rewardItem(id))
      if (items.some((item) => !item?.ready || item.unlockGate !== 'tax-all-passed'))
        throw Error('学士服素材尚未全部就绪，领取资格会保留')
      const date = todayKey()
      // Seven ordinary gift receipts keep V9 exports compatible; all writes commit together.
      for (const item of items) {
        const id = graduationReceiptId(item!.id)
        await d.rewardMilestones.add({
          ...rewardStamp(id),
          kind: 'stage',
          subjectId: null,
          cycleId: null,
          date,
          system: 'tax',
          year: Number(date.slice(0, 4)),
          title: TAX_GRADUATION_TITLE,
          active: true,
          pool: 'laurel',
          claimedItemId: item!.id,
        })
        await d.rewardOwnership.add({
          ...rewardStamp(item!.id),
          itemId: item!.id,
          origin: 'gift',
          sourceId: id,
        })
      }
      return TAX_GRADUATION_ITEMS
    })
  }
  claimCpaHonor() {
    return this.transaction(async () => {
      const d = this.database
      const owned = await d.rewardOwnership.toArray()
      const missing = CPA_HONOR_ITEMS.filter((id) => !ownsItem(id, owned))
      if (!missing.length) return CPA_HONOR_ITEMS
      const progress = cpaHonorProgress(await d.cycles.toArray(), await d.cycleStatuses.toArray())
      if (!progress.eligible)
        throw Error(
          `CPA尚未全部正式通过（专业阶段${progress.professionalCount}/6科，综合阶段${progress.comprehensivePassed ? '已通过' : '待通过'}），请先在我的科目录入正式成绩`,
        )
      const items = missing.map((id) => rewardItem(id))
      if (items.some((item) => !item?.ready || item.unlockGate !== 'cpa-all-passed'))
        throw Error('荣誉礼服素材尚未全部就绪，领取资格会保留')
      const date = todayKey()
      for (const item of items) {
        const id = cpaHonorReceiptId(item!.id)
        await d.rewardMilestones.add({
          ...rewardStamp(id),
          kind: 'stage',
          subjectId: null,
          cycleId: null,
          date,
          system: 'cpa',
          year: Number(date.slice(0, 4)),
          title: CPA_HONOR_TITLE,
          active: true,
          pool: 'graduation',
          claimedItemId: item!.id,
        })
        await d.rewardOwnership.add({
          ...rewardStamp(item!.id),
          itemId: item!.id,
          origin: 'gift',
          sourceId: id,
        })
      }
      return CPA_HONOR_ITEMS
    })
  }
  claimThemeBackground(itemId: string) {
    return this.transaction(async () => {
      const d = this.database, item = rewardItem(itemId)
      if (!item?.ready || item.kind !== 'background' || !item.unlockGate)
        throw Error('这张背景不属于全科通关礼')
      if (await d.rewardOwnership.get(itemId)) return itemId
      const cpa = item.unlockGate === 'cpa-all-passed'
      const cycles = await d.cycles.toArray(), statuses = await d.cycleStatuses.toArray()
      const eligible = cpa ? cpaHonorProgress(cycles, statuses).eligible : taxGraduationProgress(cycles, statuses).eligible
      if (!eligible) throw Error(cpa ? 'CPA专业六科及综合阶段尚未全部正式通过' : '税务师五科尚未全部正式通过')
      const receipt = cpa ? cpaHonorReceiptId(itemId) : graduationReceiptId(itemId)
      const date = todayKey()
      await d.rewardMilestones.add({
        ...rewardStamp(receipt), kind: 'stage', subjectId: null, cycleId: null, date,
        system: cpa ? 'cpa' : 'tax', year: Number(date.slice(0, 4)),
        title: `${cpa ? CPA_HONOR_TITLE : TAX_GRADUATION_TITLE} · 配套背景`, active: true,
        pool: cpa ? 'graduation' : 'laurel', claimedItemId: itemId,
      })
      await d.rewardOwnership.add({ ...rewardStamp(itemId), itemId, origin: 'gift', sourceId: receipt })
      return itemId
    })
  }
  claim(milestoneId: string, itemId: string) {
    return this.transaction(async () => {
      const d = this.database,
        m = await d.rewardMilestones.get(milestoneId),
        item = rewardItem(itemId)
      if (item?.unlockGate === 'cpa-all-passed' || isCpaHonorReceipt(milestoneId))
        throw Error('荣誉礼服须从CPA全科通关礼一次领取全部七套')
      if (item?.unlockGate || isGraduationReceipt(milestoneId))
        throw Error('学士服须从税务师全科通关礼一次领取全部七套')
      if (!m?.active || !m.pool) throw Error('此通关资格尚未生效或成绩已更正')
      if (m.claimedItemId) {
        if (m.claimedItemId === itemId) return
        throw Error('这次自选礼已领取，后续通关仍可选择其他款式')
      }
      if (!item?.ready || !item.pool?.includes(m.pool))
        throw Error('商品素材尚未就绪或不属于本次奖池，领取资格会保留')
      if (ownsItem(itemId, await d.rewardOwnership.toArray()))
        throw Error('已经拥有这件物品，请保留资格或选择其他款式')
      await d.rewardOwnership.add({
        ...rewardStamp(itemId),
        itemId,
        origin: 'gift',
        sourceId: m.id,
      })
      await d.rewardMilestones.put({
        ...m,
        claimedItemId: itemId,
        updatedAt: new Date().toISOString(),
        revision: m.revision + 1,
      })
    })
  }
  saveMemory(
    sourceId: string,
    pet: string,
    outfitId: string,
    backgroundId: string | null,
    text: string,
  ) {
    return this.transaction(async () => {
      const d = this.database,
        m = await d.rewardMilestones.get(sourceId),
        owned = await d.rewardOwnership.toArray(),
        outfit = rewardItem(outfitId),
        bg = rewardItem(backgroundId)
      if (
        !m ||
        text.length > 2000 ||
        !outfit?.ready ||
        outfit.companionId !== pet ||
        !ownsItem(outfitId, owned) ||
        (backgroundId && (!bg?.ready || bg.kind !== 'background' || !ownsItem(backgroundId, owned)))
      )
        throw Error('请选择已拥有的伙伴服装和背景，感想最多2000字')
      const id = 'memory:' + sourceId,
        old = await d.rewardMemories.get(id)
      await d.rewardMemories.put({
        ...(old ?? rewardStamp(id)),
        sourceId,
        date: m.date,
        system: m.system,
        year: m.year,
        subject: m.subjectId ? ((await d.subjects.get(m.subjectId))?.name ?? '') : '本周学习',
        title: m.title,
        companionId: pet,
        outfitId,
        backgroundId,
        outfitName: outfit.name,
        backgroundName: bg?.name ?? '四季场景',
        text: text.trim(),
        updatedAt: new Date().toISOString(),
        revision: (old?.revision ?? 0) + 1,
      })
    })
  }
  savePersonalMemory(input: {
    sourceId: string; revision?: number; date: string; title: string; cycleId: string | null;
    pet: string; outfitId: string; backgroundId: string | null; text: string
  }) {
    return this.transaction(async () => {
      const d = this.database, old = await d.rewardMemories.get('memory:' + input.sourceId)
      if (!/^personal-memory:[a-f0-9-]{36}$/.test(input.sourceId)) throw Error('纪念卡标识无效')
      if (!validDate(input.date) || input.date > todayKey() || !input.title.trim() || input.title.trim().length > 120 || input.text.length > 2000)
        throw Error('请填写今天或过去的日期、120字以内的标题和2000字以内的感想')
      if (old && input.revision === undefined) return old.id // Retry of the same creation token.
      if (input.revision !== undefined && old?.revision !== input.revision) throw Error('这张纪念卡已更新，请重新打开后编辑')
      const owned = await d.rewardOwnership.toArray(), outfit = rewardItem(input.outfitId), bg = rewardItem(input.backgroundId)
      if (!outfit?.ready || outfit.companionId !== input.pet || !ownsItem(outfit.id, owned) ||
        (input.backgroundId && (!bg?.ready || bg.kind !== 'background' || !ownsItem(bg.id, owned))))
        throw Error('请选择已经拥有的伙伴服装和背景')
      const cycle = input.cycleId ? await d.cycles.get(input.cycleId) : null
      if (input.cycleId && !cycle) throw Error('关联科目不存在，请重新选择')
      const subject = cycle ? await d.subjects.get(cycle.subjectId) : null,
        plan = cycle ? await d.annualPlans.get(cycle.annualPlanId) : null
      await putMilestone(d, {
        id: input.sourceId, kind: 'sticker', subjectId: subject?.id ?? null, cycleId: cycle?.id ?? null,
        date: input.date, system: subject?.system ?? null, year: plan?.year ?? Number(input.date.slice(0, 4)),
        title: input.title.trim(), active: true, pool: null,
      })
      const id = 'memory:' + input.sourceId
      await d.rewardMemories.put({
        ...(old ?? rewardStamp(id)), sourceId: input.sourceId, date: input.date,
        system: subject?.system ?? null, year: plan?.year ?? Number(input.date.slice(0, 4)),
        subject: subject?.name ?? '我的珍藏', title: input.title.trim(), companionId: input.pet,
        outfitId: outfit.id, backgroundId: bg?.id ?? null, outfitName: outfit.name,
        backgroundName: bg?.name ?? '四季场景', text: input.text.trim(),
        updatedAt: new Date().toISOString(), revision: (old?.revision ?? 0) + 1,
      })
      return id
    })
  }
  weekMemory(noteId: string) {
    return this.transaction(async () => {
      const d = this.database,
        n = await d.rewardNotes.get(noteId)
      if (n?.kind !== 'week' || !n.text.trim() || !n.adjustment.trim())
        throw Error('请先完成本周复盘与下周调整')
      await putMilestone(d, {
        id: 'memory-week:' + n.date,
        kind: 'week',
        subjectId: null,
        cycleId: null,
        date: n.date,
        system: null,
        year: Number(n.date.slice(0, 4)),
        title: '本周小记',
        active: true,
        pool: null,
      })
      await syncCoupons(d)
    })
  }
  wishlist(itemId: string) {
    return this.transaction(async () => {
      const d = this.database,
        item = rewardItem(itemId)
      if (!item || item.free) throw Error('请选择商店商品')
      if (await d.rewardWishlist.get(itemId)) await d.rewardWishlist.delete(itemId)
      else await d.rewardWishlist.add({ ...rewardStamp(itemId), itemId })
    })
  }
  understood(kind: 'chapter' | 'mistake', sourceId: string, text: string) {
    return this.transaction(async () => {
      const d = this.database,
        row =
          kind === 'chapter' ? await d.chapters.get(sourceId) : await d.mistakeItems.get(sourceId)
      if (!row || row.archivedAt || !text.trim() || text.length > 2000)
        throw Error('请写下自己现在的理解或原来的错因，最多2000字')
      const id = `understood:${kind}:${sourceId}`
      if (await d.rewardNotes.get(id)) return
      const date = todayKey(),
        c = (await d.cycles.get(row.cycleId))!,
        subject = (await d.subjects.get(c.subjectId))!,
        plan = (await d.annualPlans.get(c.annualPlanId))!
      await d.rewardNotes.add({
        ...rewardStamp(id),
        kind: 'understood',
        date,
        cycleId: c.id,
        sourceId: `${kind}:${sourceId}`,
        text: text.trim(),
        adjustment: '',
        subjects: [],
      })
      const sticker = 'sticker:' + weekStart(date)
      if (!(await d.rewardMilestones.get(sticker)))
        await putMilestone(d, {
          id: sticker,
          kind: 'sticker',
          subjectId: subject.id,
          cycleId: c.id,
          date,
          system: subject.system,
          year: plan.year,
          title: '终于弄懂了 · ' + subject.name,
          active: true,
          pool: null,
        })
      await syncCoupons(d)
    })
  }
  createCoupon(
    input: Pick<RewardCoupon, 'title' | 'condition' | 'matchKind' | 'subjectId'>,
    operationId: string,
  ) {
    return this.transaction(async () => {
      const d = this.database,
        { title, condition, matchKind, subjectId } = input
      if (
        !operationId ||
        operationId.length > 200 ||
        !title.trim() ||
        title.length > 160 ||
        !condition.trim() ||
        condition.length > 2000 ||
        !['manual', 'first-round', 'mock', 'attended', 'pass', 'stage', 'sticker', 'week'].includes(
          matchKind,
        )
      )
        throw Error('请填写奖励内容与达成条件')
      if (subjectId && !(await d.subjects.get(subjectId))) throw Error('关联科目不存在')
      const existing = await d.rewardCoupons.get(operationId)
      if (existing) {
        if (
          existing.title !== title.trim() ||
          existing.condition !== condition.trim() ||
          existing.matchKind !== matchKind ||
          existing.subjectId !== subjectId
        )
          throw Error('此保存标识已使用，请新建奖励券')
        return operationId
      }
      await d.rewardCoupons.add({
        ...rewardStamp(operationId),
        title: title.trim(),
        condition: condition.trim(),
        matchKind,
        subjectId,
        status: 'waiting',
        matchedId: null,
        redeemedAt: null,
      })
      await syncCoupons(d)
      return operationId
    })
  }
  readyCoupon(id: string) {
    return this.transaction(async () => {
      const d = this.database,
        c = await d.rewardCoupons.get(id)
      if (!c || c.matchKind !== 'manual') throw Error('自动匹配奖励券请先完成对应里程碑')
      if (c.status !== 'waiting') return
      await d.rewardCoupons.put({
        ...c,
        status: 'ready',
        updatedAt: new Date().toISOString(),
        revision: c.revision + 1,
      })
    })
  }
  redeemCoupon(id: string) {
    return this.transaction(async () => {
      const d = this.database
      await syncCoupons(d)
      const c = await d.rewardCoupons.get(id)
      if (c?.status === 'redeemed') return
      if (!c || c.status !== 'ready') throw Error('奖励券尚不可兑现，请先完成条件')
      const at = new Date().toISOString()
      await d.rewardCoupons.put({
        ...c,
        status: 'redeemed',
        redeemedAt: at,
        updatedAt: at,
        revision: c.revision + 1,
      })
    })
  }
}
export const rewards = new RewardService()
