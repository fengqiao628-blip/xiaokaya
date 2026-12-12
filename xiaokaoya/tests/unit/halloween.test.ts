import { expect, it } from 'vitest'
import { safetyContext } from './safety-helpers'
import { RewardService, walletBalance } from '../../src/rewards/service'
import { rewardCatalog, rewardItem, itemPrice } from '../../src/rewards/catalog'
import { LearningService } from '../../src/services/learning'
import { shiftDate } from '../../src/domain/dates'
import { readPayload, makeBackup, replacePayload } from '../../src/data/backup/payload'
import { inspectBackup, parseBackup } from '../../src/shared/backup'

it('seven Halloween outfits preserve issued ownership, charge once at fixed 150, remember each look and survive V9 backup/reopen', async () => {
  const ctx = await safetyContext(),
    d = ctx.database,
    service = new RewardService(d)
  const ids = ['duck', 'cat', 'bear', 'rabbit', 'dog', 'pig', 'panda'].map((c) => `halloween-${c}-v1`)
  const catalog = structuredClone(rewardCatalog)
  try {
    const empty = await readPayload(d)
    for (const id of ids) {
      await expect(service.buy(id, 150)).rejects.toThrow('小鸭币不足')
      await expect(service.wear(id)).rejects.toThrow('请先解锁')
    }
    expect(await readPayload(d)).toEqual(empty)
    const learning = new LearningService(d, () => Date.parse('2027-06-20T08:00:00Z'))
    for (let i = 0; i < 163; i++)
      await learning.manual(
        {
          cycleId: ctx.cycle.id,
          taskId: null,
          chapterId: null,
          notes: '',
          mode: 'duration',
          date: shiftDate('2027-06-20', -i),
          seconds: 6000,
          startedAt: '',
          endedAt: '',
          overlapAcknowledged: true,
        },
        `halloween-fund-${i}`,
      )
    expect(await walletBalance(d)).toBe(3260)
    await service.buy('pajamas-duck-v1', 100)
    await service.buy('moon-bedroom-v1', 80)
    await service.buy('wedding-flower-duck-v1', 300)
    await service.buy('fairytale-duck-v1', 100)
    await service.buy('modern-newyear-duck-v1', 150)
    await service.buy('christmas-duck-v1', 150)
    await service.buy('dragonboat-duck-v1', 150)
    await service.buy('cozy-pajamas-duck-v1', 100)
    await service.buy('music-duck-v1', 150)
    await service.buy('chef-duck-v1', 150)
    await service.buy('birthday-garden-duck-v1', 150)
    await service.buy('garden-duck-v1', 100)
    await service.buy('sunny-sports-duck-v1', 100)
    await service.buy('rainy-walk-duck-v1', 100)
    await service.buy('campus-friends-duck-v1', 100)
    await service.buy('city-shopkeepers-duck-v1', 100)
    await service.buy('weekend-picnic-duck-v1', 100)
    await service.wearLook('pajamas-duck-v1', 'moon-bedroom-v1')
    const old = await readPayload(d),
      policy = (await d.rewardPolicy.get('policy'))!
    const oldPrices = rewardCatalog
      .filter((i) => !ids.includes(i.id))
      .map((i) => [i.id, itemPrice(i, policy)])
    await d.rewardPolicy.update('policy', { regularPrice: 999, specialPrice: 999 })
    for (const id of ids) {
      expect(itemPrice(rewardItem(id)!, { ...policy, regularPrice: 999, specialPrice: 999 })).toBe(
        150,
      )
      await expect(service.buy(id, 999)).rejects.toThrow('价格已调整')
      await Promise.all([service.buy(id, 150), service.buy(id, 150), service.buy(id, 150)])
      await service.wearLook(id, 'moon-bedroom-v1')
    }
    expect(await walletBalance(d)).toBe(30)
    expect(await d.rewardOwnership.count()).toBe(24)
    const look = (await d.rewardWardrobe.get('wardrobe'))!
    expect(look.outfits.duck).toBe('halloween-duck-v1')
    for (const pet of ['duck', 'cat', 'bear', 'rabbit', 'dog', 'pig', 'panda'])
      expect(look.outfits[pet]).toBe(`halloween-${pet}-v1`)
    for (const row of old.rewardOwnership)
      expect(await d.rewardOwnership.get(String(row.id))).toEqual(row)
    expect(await d.studySessions.toArray()).toEqual(old.studySessions)
    const paid = await readPayload(d)
    const backup = await inspectBackup(
      await parseBackup(JSON.stringify(await makeBackup(paid, '0.10.24', 'export'))),
    )
    const oldBackup = await inspectBackup(
      await parseBackup(JSON.stringify(await makeBackup(old, '0.10.23', 'export'))),
    )
    await replacePayload(d, oldBackup.data)
    expect(await d.rewardOwnership.count()).toBe(17)
    await replacePayload(d, backup.data)
    d.close()
    await d.open()
    for (const id of ids) await service.buy(id, 150)
    expect(await readPayload(d)).toEqual(paid)
    await service.followSeason('panda')
    expect((await d.rewardWardrobe.get('wardrobe'))?.outfits.panda).toBeUndefined()
    expect(await d.rewardOwnership.count()).toBe(24)
    expect(
      rewardCatalog.filter((i) => !ids.includes(i.id)).map((i) => [i.id, itemPrice(i, policy)]),
    ).toEqual(oldPrices)
    expect(rewardCatalog).toEqual(catalog)
  } finally {
    d.close()
    await d.delete()
  }
}, 15000)
