import { it, expect } from 'vitest'
import garden from '../../src/rewards/garden.manifest.json'
import { rewardItem, itemPrice, ownsItem } from '../../src/rewards/catalog'
import { initialPolicy } from '../../src/rewards/models'

it('publishes seven approved V6 garden outfits at fixed 100 coins with original PNGs, timings, registration and 56 intro poses', async () => {
  const { inspectGarden } = await import(
    new URL('../../scripts/check-garden.mjs', import.meta.url).href
  )
  const r = inspectGarden()
  expect(r).toMatchObject({
    artApproved: true,
    sourceVersion: 6,
    price: 100,
    characters: 7,
    introductoryFrames: 56,
    uniqueFiles: 14,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    approvedDuckBootsPreserved: true,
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
      series: '花间小园丁',
      stateAtlases: c.states,
    })
    expect(item.name).toBe(`${c.name} · 花间小园丁 · ${c.title}`)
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

it('preserves the approved V6 duck gardening boots and every companion quiet closed-eye rest', () => {
  const duck = garden.characters.find((c) => c.id === 'duck')!
  expect(duck.states.idle.path).toContain('duck-base-boots-v6-alpha.png')
  expect(duck.states.study.path).toContain('duck-study-boots-v6-alpha.png')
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
