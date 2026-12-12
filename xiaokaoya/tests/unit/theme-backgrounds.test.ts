import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { safetyContext } from './safety-helpers'
import { RewardService, walletBalance } from '../../src/rewards/service'
import { rewardCatalog, rewardItem, itemPrice } from '../../src/rewards/catalog'
import art from '../../src/rewards/theme-backgrounds.manifest.json'
import { initialPolicy, rewardStamp } from '../../src/rewards/models'
import { CurriculumService } from '../../src/services/curriculum'
import { readPayload, makeBackup, replacePayload } from '../../src/data/backup/payload'
import { inspectBackup } from '../../src/shared/backup'

let ctx: Awaited<ReturnType<typeof safetyContext>>, service: RewardService
beforeEach(async () => { ctx = await safetyContext(); service = new RewardService(ctx.database) })
afterEach(async () => { vi.restoreAllMocks(); ctx.database.close(); await ctx.database.delete() })

it('covers every ready clothing series and every original season with a real independent animated scene', () => {
  expect(art.themes).toHaveLength(25)
  const series = [...new Set(rewardCatalog.filter(i => i.ready && i.kind === 'outfit' && i.series).map(i => i.series))]
  expect(art.themes.map(t => t.series).sort()).toEqual(series.sort())
  for (const t of [...art.themes, ...art.seasons]) {
    const item = rewardItem(t.itemId)!
    expect(item).toMatchObject({ kind: 'background', ready: true, sceneMotion: t.effect })
    const data = readFileSync(resolve('public', item.image!))
    expect(data.subarray(1, 4).toString()).toBe('PNG')
    expect(data.readUInt32BE(16)).toBeGreaterThanOrEqual(1000)
    expect(data.readUInt32BE(20)).toBeGreaterThanOrEqual(600)
    if ('gate' in t && t.gate) expect(itemPrice(item, initialPolicy('2026-12-08T00:00:00Z'))).toBe(0)
    else if (!item.free) expect(itemPrice(item, initialPolicy('2026-12-08T00:00:00Z'))).toBe(80)
    else expect(itemPrice(item, initialPolicy('2026-12-08T00:00:00Z'))).toBe(0)
  }
})

it('charges 80 only once, keeps an existing look and timer, and restores ownership with V9 backups', async () => {
  const d = ctx.database
  await d.rewardLedger.add({ ...rewardStamp('fund-background'), kind: 'study', date: '2026-12-08', amount: 200, description: '隔离测试额度', sourceId: 'fund-background', policy: (await d.rewardPolicy.get('policy'))! })
  await service.wear('free:cat:spring')
  const before = await readPayload(d)
  await Promise.all([service.buy('theme-bg-halloween-v1', 80), service.buy('theme-bg-halloween-v1', 80)])
  expect(await walletBalance(d)).toBe(120)
  expect(await d.rewardOwnership.count()).toBe(1)
  await service.wear('theme-bg-halloween-v1')
  expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.cat).toBe('free:cat:spring')
  expect((await d.rewardWardrobe.get('wardrobe'))?.backgroundId).toBe('theme-bg-halloween-v1')
  expect((await d.preferences.get('preferences'))?.companionId).toBe('cat')
  expect(await d.focusTimers.toArray()).toEqual(before.focusTimers)
  await expect(service.buy('theme-bg-chef-v1', 100)).rejects.toThrow('价格已调整')
  const payload = await readPayload(d)
  const inspected = await inspectBackup(await makeBackup(payload, '0.10.25', 'export'))
  await replacePayload(d, inspected.data)
  expect(await readPayload(d)).toEqual(payload)
})

async function pass(subjectId: string) {
  const d = ctx.database
  await ctx.study.selectSubjects(2026, [subjectId])
  const cycle = (await d.cycles.toArray()).find(c => c.subjectId === subjectId)!
  const status = (await d.cycleStatuses.get(cycle.id))!
  await new CurriculumService(d).saveCycle(cycle, status, { learningStatus: cycle.learningStatus, registrationStatus: 'attended', examResult: 'passed', examDate: '2026-10-15', notes: '正式通过' })
}

for (const [key, ids] of [['graduation', Array.from({length:5},(_,i)=>`tax-${i+1}`)], ['cpa-honor', [...Array.from({length:6},(_,i)=>`cpa-${i+1}`), 'cpa-comprehensive']]] as const) {
  it(`${key} background requires every exam, grants once without coins and survives backup`, async () => {
    const id = `theme-bg-${key}-v1`, d = ctx.database
    await expect(service.claimThemeBackground(id)).rejects.toThrow('尚未全部正式通过')
    await expect(service.buy(id, 0)).rejects.toThrow('全科通关礼')
    for (const s of ids.slice(0,-1)) await pass(s)
    await expect(service.claimThemeBackground(id)).rejects.toThrow('尚未全部正式通过')
    await pass(ids.at(-1)!)
    const old = await readPayload(d), oldBalance = await walletBalance(d)
    const add = vi.spyOn(d.rewardOwnership, 'add').mockRejectedValueOnce(Error('write failed'))
    await expect(service.claimThemeBackground(id)).rejects.toThrow('write failed')
    add.mockRestore()
    expect(await readPayload(d)).toEqual(old)
    await Promise.all([service.claimThemeBackground(id), service.claimThemeBackground(id)])
    expect(await d.rewardOwnership.count()).toBe(1)
    expect(await walletBalance(d)).toBe(oldBalance)
    expect(await d.rewardLedger.toArray()).toEqual(old.rewardLedger)
    expect(await d.rewardMilestones.filter(m=>m.claimedItemId===id).count()).toBe(1)
    await service.wear(id)
    expect((await d.rewardWardrobe.get('wardrobe'))?.backgroundId).toBe(id)
    const payload = await readPayload(d), inspected = await inspectBackup(await makeBackup(payload, '0.10.25', 'export'))
    await replacePayload(d, inspected.data)
    expect(await readPayload(d)).toEqual(payload)
  }, 15000)
}
