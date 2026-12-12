import { it, expect } from 'vitest'
import music from '../../src/rewards/music.manifest.json'
import { rewardItem, itemPrice, ownsItem } from '../../src/rewards/catalog'
import { initialPolicy } from '../../src/rewards/models'

it('publishes seven approved V3 music outfits at fixed 150 coins with original PNGs, timings, registration and 56 intro poses', async () => {
  const { inspectMusic } = await import(
    new URL('../../scripts/check-music.mjs', import.meta.url).href
  )
  const r = inspectMusic()
  expect(r).toMatchObject({
    artApproved: true,
    sourceVersion: 3,
    price: 150,
    characters: 7,
    introductoryFrames: 56,
    uniqueFiles: 15,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
  })
  expect(r.sheets).toHaveLength(28)
  expect(r.frames).toHaveLength(252)
  for (const c of music.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      kind: 'outfit',
      companionId: c.id,
      ready: true,
      price: 150,
      series: '森林小小乐团',
      stateAtlases: c.states,
    })
    expect(item.name).toBe(`${c.name} · 森林小小乐团 · ${c.title}`)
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

it('keeps the cat single-tail rest/end sheet and consistent closed-eye head pose, with only 0.35px slow vertical breathing', () => {
  const cat = music.characters.find((c) => c.id === 'cat')!
  const s = cat.states.rest,
    f = s.frames[0]
  expect(s.path).toContain('cat-rest-end-v2.png')
  expect(cat.states.celebrate.path).toBe(s.path)
  expect(s.duration).toBe(8)
  expect(s.frameDurationsMs).toEqual(Array(8).fill(1000))
  for (const p of s.frames) {
    expect(p.sourceFrame).toBe(0)
    expect(p.sourceClip).toEqual(f.sourceClip)
    expect(p.x).toBe(f.x)
    expect(p.scale).toBe(f.scale)
    expect(Math.abs(p.y - f.y)).toBeLessThanOrEqual(0.350001)
  }
  expect(s.frames.at(-1)).toEqual(f)
})
