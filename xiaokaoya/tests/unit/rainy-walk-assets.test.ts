import { it, expect } from 'vitest'
import garden from '../../src/rewards/rainy-walk.manifest.json'
import { rewardItem, itemPrice, ownsItem } from '../../src/rewards/catalog'
import { initialPolicy } from '../../src/rewards/models'

it('publishes seven approved V2 rainy-day outfits at fixed 100 coins with original PNGs, timings, registration and 56 intro poses', async () => {
  const { inspectRainyWalk } = await import(
    new URL('../../scripts/check-rainy-walk.mjs', import.meta.url).href
  )
  const r = inspectRainyWalk()
  expect(r).toMatchObject({
    artApproved: true,
    sourceVersion: 2,
    price: 100,
    characters: 7,
    introductoryFrames: 56,
    uniqueFiles: 15,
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
      series: '雨天散步日',
      stateAtlases: c.states,
    })
    expect(item.name).toBe(`${c.name} · 雨天散步日 · ${c.title}`)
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

it('preserves the V2 rainy-day identity and every companion quiet closed-eye rest', () => {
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

it('issues the approved V2 rabbit hand-return atlas while retaining original rest and corrected reading eyes', () => {
  const rabbit=garden.characters.find(c=>c.id==='rabbit')!
  expect(rabbit.states.idle.path).toContain('/rabbit-home-hand-v2.png')
  expect(rabbit.states.rest.path).toContain('/rabbit-base-v1.png')
  expect(rabbit.states.study.path).toContain('/rabbit-study-eyes-v2.png')
})
