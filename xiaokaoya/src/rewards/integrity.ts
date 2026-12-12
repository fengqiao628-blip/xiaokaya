import { z } from 'zod'
import { validDate } from '../domain/dates'
import { rewardItem, ownsItem, itemPrice } from './catalog'
import type { RewardPolicy } from './models'
import { TAX_GRADUATION_ITEMS, graduationReceiptId } from './graduation'
import { CPA_HONOR_ITEMS, cpaHonorReceiptId } from './cpa-honor'
import { isPersonalMemory } from './memory-kind'
const id = z.string().min(1).max(250),
  date = z.string().refine(validDate),
  at = z.iso.datetime({ offset: true })
const entity = { id, createdAt: at, updatedAt: at, revision: z.number().int().min(1) }
const money = z.number().int().min(0).max(100000),
  system = z.enum(['cpa', 'tax']).nullable(),
  kind = z.enum(['first-round', 'mock', 'attended', 'pass', 'stage', 'sticker', 'week'])
const companion = z.enum(['duck', 'cat', 'bear', 'rabbit', 'dog', 'pig', 'panda'])
export const policySchema = z
  .object({
    ...entity,
    id: z.literal('policy'),
    activatedAt: at,
    studyMinutes: z.number().int().min(1).max(1440),
    studyCoins: money,
    dailyMinutes: z.number().int().min(1).max(1440),
    summaryCoins: money,
    mistakeCoins: money,
    weeklyCoins: money,
    passCoins: money,
    regularPrice: money,
    specialPrice: money,
    backgroundPrice: money,
  })
  .strict()
export const rewardRows = {
  rewardPolicy: policySchema,
  rewardLedger: z
    .object({
      ...entity,
      kind: z.enum(['study', 'summary', 'mistake', 'week', 'pass', 'purchase']),
      date,
      amount: z.number().int().min(-100000).max(100000),
      description: z.string().max(500),
      sourceId: id,
      policy: policySchema,
    })
    .strict(),
  rewardOwnership: z
    .object({ ...entity, itemId: id, origin: z.enum(['purchase', 'gift']), sourceId: id })
    .strict(),
  rewardWardrobe: z
    .object({
      ...entity,
      id: z.literal('wardrobe'),
      outfits: z.partialRecord(companion, id),
      backgroundId: id.nullable(),
    })
    .strict(),
  rewardWishlist: z.object({ ...entity, itemId: id }).strict(),
  rewardNotes: z
    .object({
      ...entity,
      kind: z.enum(['summary', 'week', 'mock', 'understood', 'stage']),
      date,
      cycleId: id.nullable(),
      sourceId: id.nullable(),
      text: z.string().max(30000),
      adjustment: z.string().max(2000),
      subjects: z.array(id).max(20),
    })
    .strict(),
  rewardMilestones: z
    .object({
      ...entity,
      kind,
      subjectId: id.nullable(),
      cycleId: id.nullable(),
      date,
      system,
      year: z.number().int().min(1900).max(9999),
      title: z.string().max(500),
      active: z.boolean(),
      pool: z.enum(['pass', 'scholar', 'graduation', 'laurel']).nullable(),
      claimedItemId: id.nullable(),
    })
    .strict(),
  rewardMemories: z
    .object({
      ...entity,
      sourceId: id,
      date,
      system,
      year: z.number().int().min(1900).max(9999),
      subject: z.string().max(160),
      title: z.string().max(500),
      companionId: companion,
      outfitId: id,
      backgroundId: id.nullable(),
      outfitName: z.string().max(200),
      backgroundName: z.string().max(200),
      text: z.string().max(2000),
    })
    .strict(),
  rewardCoupons: z
    .object({
      ...entity,
      title: z.string().trim().min(1).max(160),
      condition: z.string().trim().min(1).max(2000),
      matchKind: z.enum([
        'manual',
        'first-round',
        'mock',
        'attended',
        'pass',
        'stage',
        'sticker',
        'week',
      ]),
      subjectId: id.nullable(),
      status: z.enum(['waiting', 'ready', 'redeemed']),
      matchedId: id.nullable(),
      redeemedAt: at.nullable(),
    })
    .strict(),
}
export function validateRewards(data: Record<string, Record<string, unknown>[]>) {
  const ledger = data.rewardLedger,
    owned = data.rewardOwnership as unknown as {
      itemId: string
      sourceId: string
      origin: string
    }[]
  if (data.rewardPolicy.length !== 1) throw Error('奖励规则配置缺失或重复')
  if (ledger.reduce((n, x) => n + Number(x.amount), 0) < 0) throw Error('小鸭币余额不能为负')
  const graduationOwned = owned.filter((o) => TAX_GRADUATION_ITEMS.includes(o.itemId))
  if (graduationOwned.length !== 0 && graduationOwned.length !== TAX_GRADUATION_ITEMS.length)
    throw Error('毕业通关礼必须完整包含七套学士服')
  const cpaOwned = owned.filter((o) => CPA_HONOR_ITEMS.includes(o.itemId))
  if (cpaOwned.length !== 0 && cpaOwned.length !== CPA_HONOR_ITEMS.length)
    throw Error('CPA通关礼必须完整包含七套荣誉礼服')
  const ownedIds = new Set<string>()
  for (const o of owned) {
    const item = rewardItem(o.itemId)
    if (!item || !item.ready || item.free || ownedIds.has(o.itemId))
      throw Error('兑换所有权无效或重复')
    ownedIds.add(o.itemId)
    if (
      item.unlockGate === 'cpa-all-passed' &&
      (o.origin !== 'gift' ||
        o.sourceId !== cpaHonorReceiptId(o.itemId) ||
        !data.rewardMilestones.some(
          (m) =>
            m.id === o.sourceId &&
            m.kind === 'stage' &&
            m.system === 'cpa' &&
            m.pool === 'graduation' &&
            m.claimedItemId === o.itemId,
        ))
    )
      throw Error('CPA荣誉礼服须来自CPA全科通关礼')
    if (
      item.unlockGate === 'tax-all-passed' &&
      (o.origin !== 'gift' || o.sourceId !== graduationReceiptId(o.itemId))
    )
      throw Error('毕业学士服须来自全科通关礼')
    if (
      o.origin === 'purchase' &&
      !ledger.some(
        (x) =>
          x.id === o.sourceId &&
          x.kind === 'purchase' &&
          x.sourceId === o.itemId &&
          Number(x.amount) === -itemPrice(item, x.policy as unknown as RewardPolicy),
      )
    )
      throw Error('兑换扣币与所有权不一致')
    if (
      o.origin === 'gift' &&
      !data.rewardMilestones.some((x) => x.id === o.sourceId && x.claimedItemId === o.itemId)
    )
      throw Error('礼物与领取资格不一致')
  }
  for (const l of ledger) {
    if (l.kind === 'purchase' && !owned.some((o) => o.sourceId === l.id && o.itemId === l.sourceId))
      throw Error('扣币记录缺少兑换物品')
    if (l.kind !== 'purchase' && Number(l.amount) < 0) throw Error('学习奖励不能为负')
  }
  const check = (outfit: string, pet: string, bg: string | null) => {
    const item = rewardItem(outfit)
    if (!item || item.companionId !== pet || !item.ready || !ownsItem(outfit, owned))
      throw Error('服装快照或所有权无效')
    if (
      bg &&
      (!rewardItem(bg)?.ready || rewardItem(bg)?.kind !== 'background' || !ownsItem(bg, owned))
    )
      throw Error('背景快照或所有权无效')
  }
  for (const w of data.rewardWardrobe) {
    for (const [pet, outfit] of Object.entries(w.outfits as Record<string, string>))
      check(outfit, pet, w.backgroundId as string | null)
    if (
      w.backgroundId &&
      (!rewardItem(String(w.backgroundId))?.ready || !ownsItem(String(w.backgroundId), owned))
    )
      throw Error('当前背景未解锁')
  }
  for (const m of data.rewardMemories) {
    check(String(m.outfitId), String(m.companionId), m.backgroundId as string | null)
    if (!data.rewardMilestones.some((x) => x.id === m.sourceId)) throw Error('纪念卡来源缺失')
  }
  for (const m of data.rewardMilestones)
    if (isPersonalMemory(String(m.id)) && (m.kind !== 'sticker' || m.pool !== null || m.claimedItemId !== null))
      throw Error('手动纪念不能作为奖励或通关资格')
  if (data.rewardCoupons.some(c => typeof c.matchedId === 'string' && isPersonalMemory(c.matchedId)))
    throw Error('手动纪念不能解锁现实奖励券')
  for (const m of data.rewardMilestones)
    if (m.claimedItemId && !owned.some((x) => x.itemId === m.claimedItemId))
      throw Error('领取记录缺少衣橱物品')
  for (const n of data.rewardNotes)
    if (n.cycleId && !data.cycles.some((x) => x.id === n.cycleId))
      throw Error('奖励记录的年度科目不存在')
  for (const c of data.rewardCoupons)
    if (c.matchedId && !data.rewardMilestones.some((x) => x.id === c.matchedId))
      throw Error('奖励券里程碑不存在')
}
