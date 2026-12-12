import { it, expect } from 'vitest'
import art from '../../src/rewards/cpa-honor.manifest.json'
import { rewardItem, itemPrice, ownsItem } from '../../src/rewards/catalog'
import { initialPolicy } from '../../src/rewards/models'
it('issues all seven approved CPA honor outfits as a free exclusive bundle with identical source PNGs and entry/loop registration', async () => {
  const { inspectCpaHonor } = await import(
    new URL('../../scripts/check-cpa-honor.mjs', import.meta.url).href
  )
  const r = inspectCpaHonor()
  expect(r).toMatchObject({
    artApproved: true,
    price: null,
    sourceVersion: 1,
    characters: 7,
    introductoryFrames: 56,
    uniqueFiles: 14,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
  })
  expect(r.sheets).toHaveLength(28)
  expect(r.frames).toHaveLength(252)
  for (const c of art.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      name: `${c.name} · 星曜荣誉殿堂 · ${c.title}`,
      ready: true,
      unlockGate: 'cpa-all-passed',
      pool: ['graduation'],
      companionId: c.id,
      stateAtlases: c.states,
    })
    expect(item.free).not.toBe(true)
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-12-02T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 999,
      }),
    ).toBe(0)
    expect(ownsItem(item.id, [])).toBe(false)
  }
})
it('preserves quiet complete closed-eye rest and the final pig entry source selection', () => {
  for (const c of art.characters) {
    const s = c.states.rest,
      f = s.frames[0]
    expect(s.duration).toBe(8)
    for (const p of s.frames) {
      expect(p.sourceClip).toEqual(f.sourceClip)
      expect(p.x).toBe(f.x)
      expect(p.scale).toBe(f.scale)
      expect(Math.abs(p.y - f.y)).toBeLessThanOrEqual(0.350001)
    }
  }
  const pig = art.characters.find((c) => c.id === 'pig')!
  expect(pig.states.study.path).toContain('pig-study-entry-v2.png')
  expect(pig.states.study.intro.frames[7].sourceClip).toEqual(pig.states.study.frames[0].sourceClip)
})
