import type { StudyDatabase } from '../data/database'
import type { Season } from '../appearance/seasons'
import { todayKey } from '../domain/dates'
import { rewardItem } from './catalog'
import { rewardStamp, type RewardMilestone } from './models'
import { grant } from './service'
import { isPersonalMemory } from './memory-kind'
export const STAGES = {
  professional: 'CPA 专业阶段',
  comprehensive: 'CPA 综合阶段',
  tax: '税务师全部适用科目',
} as const
export type RewardStage = keyof typeof STAGES
export function currentRewardSeason(): Season {
  const s = typeof document === 'undefined' ? 'spring' : document.documentElement.dataset.season
  return ['spring', 'summer', 'autumn', 'winter'].includes(s ?? '') ? (s as Season) : 'spring'
}
export async function putMilestone(
  d: StudyDatabase,
  input: Omit<RewardMilestone, 'createdAt' | 'updatedAt' | 'revision' | 'claimedItemId'>,
) {
  const old = await d.rewardMilestones.get(input.id)
  const next = {
    ...(old ?? rewardStamp(input.id)),
    ...input,
    claimedItemId: old?.claimedItemId ?? null,
  }
  if (!old || Object.entries(input).some(([k, v]) => old[k as keyof RewardMilestone] !== v))
    await d.rewardMilestones.put({
      ...next,
      updatedAt: new Date().toISOString(),
      revision: old ? old.revision + 1 : 1,
    })
  const memory = await d.rewardMemories.get('memory:' + input.id)
  if (!memory) {
    const pet = (await d.preferences.get('preferences'))?.companionId ?? 'duck',
      w = await d.rewardWardrobe.get('wardrobe'),
      outfit = w?.outfits[pet] ?? `free:${pet}:${currentRewardSeason()}`
    const subject = input.subjectId
      ? ((await d.subjects.get(input.subjectId))?.name ?? '')
      : '本周学习'
    const backgroundId = w?.backgroundId ?? `free-bg:${currentRewardSeason()}`
    await d.rewardMemories.add({
      ...rewardStamp('memory:' + input.id),
      sourceId: input.id,
      date: input.date,
      system: input.system,
      year: input.year,
      subject,
      title: input.title,
      companionId: pet,
      outfitId: outfit,
      backgroundId,
      outfitName: rewardItem(outfit)?.name ?? '',
      backgroundName: rewardItem(backgroundId)?.name ?? '创建时的四季场景',
      text: '',
    })
  } else if (
    memory.date !== input.date ||
    memory.title !== input.title ||
    memory.year !== input.year
  )
    await d.rewardMemories.put({
      ...memory,
      date: input.date,
      title: input.title,
      year: input.year,
      updatedAt: new Date().toISOString(),
      revision: memory.revision + 1,
    })
}
export async function syncCoupons(d: StudyDatabase) {
  const milestones = (await d.rewardMilestones.toArray()).filter(m => !isPersonalMemory(m.id))
  for (const c of await d.rewardCoupons.toArray()) {
    if (c.status === 'redeemed' || c.matchKind === 'manual') continue
    const match = milestones.find(
        (m) => m.active && m.kind === c.matchKind && (!c.subjectId || c.subjectId === m.subjectId),
      ),
      status = match ? 'ready' : 'waiting',
      matchedId = match?.id ?? null
    if (c.status !== status || c.matchedId !== matchedId)
      await d.rewardCoupons.put({
        ...c,
        status,
        matchedId,
        updatedAt: new Date().toISOString(),
        revision: c.revision + 1,
      })
  }
}
/** Runs only with a canonical result/chapter/mock write or explicit user confirmation. */
export async function settleMilestones(d: StudyDatabase, confirmSubjectId?: string) {
  const policy = (await d.rewardPolicy.get('policy'))!,
    cycles = await d.cycles.toArray(),
    statuses = await d.cycleStatuses.toArray(),
    plans = await d.annualPlans.toArray(),
    chapters = await d.chapters.toArray(),
    notes = await d.rewardNotes.toArray(),
    exams = await d.mockExams.toArray()
  for (const subject of await d.subjects.toArray()) {
    const ownCycles = cycles.filter((c) => c.subjectId === subject.id),
      passed = ownCycles
        .map((c) => ({ c, s: statuses.find((s) => s.id === c.id) }))
        .filter((x) => x.s?.examResult === 'passed')
        .sort((a, b) => a.s!.updatedAt.localeCompare(b.s!.updatedAt))
    const id = 'pass:' + subject.id,
      old = await d.rewardMilestones.get(id),
      winner = passed[0]
    if (
      winner &&
      (old || winner.s!.updatedAt >= policy.activatedAt || confirmSubjectId === subject.id) &&
      subject.stage !== 'comprehensive'
    ) {
      const date = winner.s!.examDate ?? todayKey(new Date(winner.s!.updatedAt))
      await putMilestone(d, {
        id,
        kind: 'pass',
        subjectId: subject.id,
        cycleId: winner.c.id,
        date,
        system: subject.system,
        year: plans.find((p) => p.id === winner.c.annualPlanId)!.year,
        title: `正式通过 · ${subject.name}`,
        active: true,
        pool: 'pass',
      })
      await grant(
        d,
        'pass:' + subject.id,
        'pass',
        date,
        policy.passCoins,
        `正式通过「${subject.name}」`,
        id,
        policy,
      )
    } else if (!winner && old?.active)
      await d.rewardMilestones.put({
        ...old,
        active: false,
        updatedAt: new Date().toISOString(),
        revision: old.revision + 1,
      })
    for (const c of ownCycles) {
      const s = statuses.find((s) => s.id === c.id),
        year = plans.find((p) => p.id === c.annualPlanId)!.year
      if (s?.registrationStatus === 'attended' && s.updatedAt >= policy.activatedAt)
        await putMilestone(d, {
          id: 'attended:' + c.id,
          kind: 'attended',
          subjectId: subject.id,
          cycleId: c.id,
          date: s.examDate ?? todayKey(new Date(s.updatedAt)),
          system: subject.system,
          year,
          title: `参加正式考试 · ${subject.name}`,
          active: true,
          pool: null,
        })
      const list = chapters.filter((x) => x.cycleId === c.id && !x.archivedAt)
      if (
        list.length &&
        list.every((x) => x.completionStatus === 'completed') &&
        list.some((x) => x.updatedAt >= policy.activatedAt) &&
        !(await d.rewardMilestones.get('first-round:' + subject.id))
      )
        await putMilestone(d, {
          id: 'first-round:' + subject.id,
          kind: 'first-round',
          subjectId: subject.id,
          cycleId: c.id,
          date: todayKey(),
          system: subject.system,
          year,
          title: `完成首轮学习 · ${subject.name}`,
          active: true,
          pool: null,
        })
    }
    const completed = exams
        .filter(
          (e) =>
            ownCycles.some((c) => c.id === e.cycleId) &&
            e.status === 'completed' &&
            notes.some((n) => n.kind === 'mock' && n.sourceId === e.id && n.text.trim()),
        )
        .sort((a, b) => a.date.localeCompare(b.date))[0],
      mockId = 'mock:' + subject.id
    if (completed) {
      const c = cycles.find((c) => c.id === completed.cycleId)!
      await putMilestone(d, {
        id: mockId,
        kind: 'mock',
        subjectId: subject.id,
        cycleId: c.id,
        date: completed.date,
        system: subject.system,
        year: plans.find((p) => p.id === c.annualPlanId)!.year,
        title: `首次整套模考并复盘 · ${subject.name}`,
        active: true,
        pool: null,
      })
    } else {
      const m = await d.rewardMilestones.get(mockId)
      if (m?.active)
        await d.rewardMilestones.put({
          ...m,
          active: false,
          updatedAt: new Date().toISOString(),
          revision: m.revision + 1,
        })
    }
  }
  const allPassed = new Set(
    cycles
      .filter((c) => statuses.some((s) => s.id === c.id && s.examResult === 'passed'))
      .map((c) => c.subjectId),
  )
  for (const n of notes.filter((n) => n.kind === 'stage')) {
    const stage = n.sourceId as RewardStage,
      active = n.subjects.length > 0 && n.subjects.every((s) => allPassed.has(s))
    const id = 'stage:' + stage,
      old = await d.rewardMilestones.get(id)
    if (active || old)
      await putMilestone(d, {
        id,
        kind: 'stage',
        subjectId: null,
        cycleId: null,
        date: n.date,
        system: stage === 'tax' ? 'tax' : 'cpa',
        year: Number(n.date.slice(0, 4)),
        title: `完成${STAGES[stage]}`,
        active,
        pool:
          stage === 'professional'
            ? 'scholar'
            : stage === 'comprehensive'
              ? 'graduation'
              : 'laurel',
      })
  }
  await syncCoupons(d)
}
