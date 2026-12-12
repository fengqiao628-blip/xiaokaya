import { it, expect } from 'vitest'
import chef from '../../src/rewards/chef.manifest.json'
import { rewardItem, itemPrice, ownsItem } from '../../src/rewards/catalog'
import { initialPolicy } from '../../src/rewards/models'

it('publishes seven approved V2 chef outfits at fixed 150 coins with original PNGs, timings, registration and 56 intro poses', async () => {
  const { inspectChef } = await import(
    new URL('../../scripts/check-chef.mjs', import.meta.url).href
  )
  const r = inspectChef()
  expect(r).toMatchObject({
    artApproved: true,
    sourceVersion: 2,
    price: 150,
    characters: 7,
    introductoryFrames: 56,
    uniqueFiles: 14,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    pandaWinkFramesExcluded: true,
  })
  expect(r.sheets).toHaveLength(28)
  expect(r.frames).toHaveLength(252)
  for (const c of chef.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      kind: 'outfit',
      companionId: c.id,
      ready: true,
      price: 150,
      series: '缤纷小厨房',
      stateAtlases: c.states,
    })
    expect(item.name).toBe(`${c.name} · 缤纷小厨房 · ${c.title}`)
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-12-01T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 888,
      }),
    ).toBe(150)
    expect(ownsItem(item.id, [])).toBe(false)
    expect(item.unlockGate).toBeUndefined()
  }
})

it('preserves the approved V2 panda both-open home sequence and every companion quiet closed-eye rest', () => {
  const panda = chef.characters.find((c) => c.id === 'panda')!
  expect(panda.states.idle.frames.map((f) => f.sourceFrame)).toEqual([0, 1, 2, 3, 4, 5, 6, 0])
  expect(new Set(panda.states.idle.frames.map((f) => JSON.stringify(f.sourceClip))).size).toBe(5)
  for (const c of chef.characters) {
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
