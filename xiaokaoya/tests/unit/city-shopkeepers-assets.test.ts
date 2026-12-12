import { it, expect } from 'vitest'
import garden from '../../src/rewards/city-shopkeepers.manifest.json'
import { rewardItem, itemPrice, ownsItem } from '../../src/rewards/catalog'
import { initialPolicy } from '../../src/rewards/models'

it('publishes seven approved V1 city-shopkeeper outfits at fixed 100 coins with original PNGs, timings, registration and 56 intro poses', async () => {
  const { inspectCityShopkeepers } = await import(
    new URL('../../scripts/check-city-shopkeepers.mjs', import.meta.url).href
  )
  const r = inspectCityShopkeepers()
  expect(r).toMatchObject({
    artApproved: true,
    sourceVersion: 1,
    price: 100,
    characters: 7,
    introductoryFrames: 56,
    uniqueFiles: 14,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    approvedCostumeVersion: 1,
  })
  expect(r.sheets).toHaveLength(28)
  expect(r.frames).toHaveLength(252)
  for (const c of garden.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      kind: 'outfit',
      companionId: c.id,
      ready: true,
      price: 100,
      series: '城市小店员',
      stateAtlases: c.states,
    })
    expect(item.name).toBe(`${c.name} · 城市小店员 · ${c.title}`)
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-12-01T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 888,
      }),
    ).toBe(100)
    expect(ownsItem(item.id, [])).toBe(false)
    expect(item.unlockGate).toBeUndefined()
  }
})

it('preserves the V1 city-shopkeeper identity and every companion quiet closed-eye rest', () => {
  for (const c of garden.characters) {
    const s = c.states.rest,
      f = s.frames[0]
    expect(s.duration).toBe(8)
    expect(s.frameDurationsMs).toEqual(Array(8).fill(1000))
    for (const p of s.frames) {
      expect(p.sourceClip).toEqual(f.sourceClip)
      expect(p.x).toBe(f.x)
      expect(p.scale).toBe(f.scale)
      expect(Math.abs(p.y - f.y)).toBeLessThanOrEqual(0.350001)
    }
  }
})

it('retains the approved end book, visible rabbit hands and matching panda-eye selection', () => {
  const byId=Object.fromEntries(garden.characters.map(c=>[c.id,c]))
  expect(byId.cat.states.celebrate.path).toContain('/cat-base-book-v2.png')
  expect(byId.rabbit.states.idle.path).toContain('/rabbit-base-alpha-v2.png')
  expect(byId.panda.states.celebrate.frames[4].sourceClip).toEqual(byId.panda.states.celebrate.frames[1].sourceClip)
})
