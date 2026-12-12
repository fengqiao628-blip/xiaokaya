import { it, expect } from 'vitest'
import { readFile } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
import { rewardCatalog, rewardItem } from '../../src/rewards/catalog'
import { seasonalArt } from '../../src/companions/seasonal-art'
import {
  resolveRewardArt,
  CURRENT_REWARD_ATLAS,
  CURRENT_REWARD_BACKGROUND,
} from '../../src/rewards/art'
import { initialPolicy } from '../../src/rewards/models'
import { itemPrice } from '../../src/rewards/catalog'
import companions from '../../src/companions/catalog.json'
import catRepair from '../../src/rewards/midautumn-cat.manifest.json'
import midautumnFour from '../../src/rewards/midautumn-four.manifest.json'
import classicalEurope from '../../src/rewards/classical-europe.manifest.json'
import weddingFlower from '../../src/rewards/wedding-flower.manifest.json'
import fairytale from '../../src/rewards/fairytale.manifest.json'
import modernNewyear from '../../src/rewards/modern-newyear.manifest.json'
import christmas from '../../src/rewards/christmas.manifest.json'
import dragonboat from '../../src/rewards/dragonboat.manifest.json'
import cozyPajamas from '../../src/rewards/cozy-pajamas.manifest.json'
import birthdayGarden from '../../src/rewards/birthday-garden.manifest.json'
it('published birthday-garden outfits retain the approved V1 poses and timing at a fixed 150 coins', async () => {
  const { inspectBirthdayGarden } = await import(
    new URL('../../scripts/check-birthday-garden.mjs', import.meta.url).href
  )
  const report = inspectBirthdayGarden()
  expect(report).toMatchObject({
    artApproved: true,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    price: 150,
  })
  expect(report.sheets).toHaveLength(28)
  expect(report.frames).toHaveLength(252)
  expect(report.uniqueFiles).toBe(14)
  for (const c of birthdayGarden.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      name: `${c.name} · 奶油花园生日会 · ${c.title}`,
      series: '奶油花园生日会',
      companionId: c.id,
      kind: 'outfit',
      ready: true,
      price: 150,
      stateAtlases: c.states,
    })
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-11-23T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 888,
      }),
    ).toBe(150)
  }
})

it('published cozy-pajamas outfits retain the approved V1 poses and timing at a fixed 100 coins', async () => {
  const { inspectCozyPajamas } = await import(
    new URL('../../scripts/check-cozy-pajamas.mjs', import.meta.url).href
  )
  const report = inspectCozyPajamas()
  expect(report).toMatchObject({
    artApproved: true,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    price: 100,
  })
  expect(report.sheets).toHaveLength(28)
  expect(report.frames).toHaveLength(252)
  expect(report.uniqueFiles).toBe(14)
  for (const c of cozyPajamas.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      name: `${c.name} · 晚安软梦 · ${c.title}`,
      series: '晚安软梦',
      companionId: c.id,
      kind: 'outfit',
      ready: true,
      price: 100,
      stateAtlases: c.states,
    })
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-11-23T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 888,
      }),
    ).toBe(100)
  }
})

it('published dragonboat outfits retain the approved V1 poses and timing at a fixed 150 coins', async () => {
  const { inspectDragonboat } = await import(
    new URL('../../scripts/check-dragonboat.mjs', import.meta.url).href
  )
  const report = inspectDragonboat()
  expect(report).toMatchObject({
    artApproved: true,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    price: 150,
  })
  expect(report.sheets).toHaveLength(28)
  expect(report.frames).toHaveLength(252)
  expect(report.uniqueFiles).toBe(14)
  for (const c of dragonboat.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      name: `${c.name} · 端午安康 · ${c.title}`,
      series: '端午安康',
      companionId: c.id,
      kind: 'outfit',
      ready: true,
      price: 150,
      stateAtlases: c.states,
    })
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-11-23T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 888,
      }),
    ).toBe(150)
  }
})

it('published christmas outfits retain the approved V1 poses and timing at a fixed 150 coins', async () => {
  const { inspectChristmas } = await import(
    new URL('../../scripts/check-christmas.mjs', import.meta.url).href
  )
  const report = inspectChristmas()
  expect(report).toMatchObject({
    artApproved: true,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    price: 150,
  })
  expect(report.sheets).toHaveLength(28)
  expect(report.frames).toHaveLength(252)
  expect(report.uniqueFiles).toBe(14)
  for (const c of christmas.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      name: `${c.name} · 圣诞暖愿 · ${c.title}`,
      series: '圣诞暖愿',
      companionId: c.id,
      kind: 'outfit',
      ready: true,
      price: 150,
      stateAtlases: c.states,
    })
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-11-23T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 888,
      }),
    ).toBe(150)
  }
})

it('published modern-newyear outfits retain the approved V1 poses and timing at a fixed 150 coins', async () => {
  const { inspectModernNewyear } = await import(
    new URL('../../scripts/check-modern-newyear.mjs', import.meta.url).href
  )
  const report = inspectModernNewyear()
  expect(report).toMatchObject({
    artApproved: true,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    price: 150,
  })
  expect(report.sheets).toHaveLength(28)
  expect(report.frames).toHaveLength(252)
  expect(report.uniqueFiles).toBe(14)
  for (const c of modernNewyear.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      name: `${c.name} · 新岁暖绒 · ${c.title}`,
      series: '新岁暖绒',
      companionId: c.id,
      kind: 'outfit',
      ready: true,
      price: 150,
      stateAtlases: c.states,
    })
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-11-23T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 888,
      }),
    ).toBe(150)
  }
})

it('published fairytale outfits retain the approved V1 poses and timing at a fixed 100 coins', async () => {
  const { inspectFairytale } = await import(
    new URL('../../scripts/check-fairytale.mjs', import.meta.url).href
  )
  const report = inspectFairytale()
  expect(report).toMatchObject({
    artApproved: true,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    price: 100,
  })
  expect(report.sheets).toHaveLength(28)
  expect(report.frames).toHaveLength(252)
  expect(report.uniqueFiles).toBe(14)
  for (const c of fairytale.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      name: `${c.name} · 童话奇遇 · ${c.title}`,
      series: '童话奇遇',
      companionId: c.id,
      kind: 'outfit',
      ready: true,
      price: 100,
      stateAtlases: c.states,
    })
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-11-23T00:00:00Z'),
        regularPrice: 999,
        specialPrice: 888,
      }),
    ).toBe(100)
  }
})
it('published wedding outfits preserve all V5 artwork, poses, timings and fixed 300 prices', async () => {
  const { inspectWeddingFlower } = await import(
    new URL('../../scripts/check-wedding-flower.mjs', import.meta.url).href
  )
  const report = inspectWeddingFlower()
  expect(report).toMatchObject({
    artApproved: true,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
  })
  expect(report.sheets).toHaveLength(28)
  expect(report.frames).toHaveLength(260)
  for (const c of weddingFlower.characters) {
    const item = rewardItem(c.itemId)!
    expect(item).toMatchObject({
      name: `${c.name} · 婚礼花童 · ${c.title}`,
      series: '婚礼花童',
      companionId: c.id,
      kind: 'outfit',
      ready: true,
      price: 300,
      stateAtlases: c.states,
    })
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-11-23T00:00:00Z'),
        regularPrice: 1,
        specialPrice: 999,
      }),
    ).toBe(300)
  }
})
it('approved European outfits use the final whole-character art and fixed 300 prices', async () => {
  const { inspectClassicalEurope } = await import(
    new URL('../../scripts/check-classical-europe.mjs', import.meta.url).href
  )
  const report = inspectClassicalEurope()
  expect(report.artApproved).toBe(true)
  expect(report.sheets).toHaveLength(28)
  expect(report.frames).toHaveLength(244)
  for (const c of classicalEurope.characters) {
    const item = rewardItem(c.itemId)!
    expect(companions.some((p) => p.id === c.id)).toBe(true)
    expect(item).toMatchObject({
      name: `${c.name} · 古典欧洲 · ${c.title}`,
      series: '古典欧洲',
      companionId: c.id,
      kind: 'outfit',
      ready: true,
      price: 300,
      stateAtlases: c.states,
    })
    expect(
      itemPrice(item, {
        ...initialPolicy('2026-11-22T00:00:00Z'),
        regularPrice: 1,
        specialPrice: 1,
      }),
    ).toBe(300)
  }
})
it('all ready rewards have real local independent backgrounds or complete four-state character assets', async () => {
  const root = resolve('public'),
    ids = new Set<string>()
  const png = async (path: string) => {
    const file = resolve(root, path)
    expect(relative(root, file).startsWith('..')).toBe(false)
    const b = await readFile(file)
    expect(b.subarray(1, 4).toString()).toBe('PNG')
    return b
  }
  for (const item of rewardCatalog) {
    expect(ids.has(item.id)).toBe(false)
    ids.add(item.id)
    if (item.recommended) expect(rewardItem(item.recommended)?.kind).toBe('background')
    if (!item.ready) continue
    if (item.kind === 'background') {
      expect(item.image).toBeTruthy()
      await png(item.image!)
      if (item.nightImage) await png(item.nightImage)
    } else if (item.stateAtlases) {
      for (const state of ['idle', 'study', 'rest', 'celebrate'] as const) {
        const s = item.stateAtlases[state]!,
          b = await png(s.path)
        expect(b.readUInt32BE(16)).toBe(s.width)
        expect(b.readUInt32BE(20)).toBe(s.height)
        expect(b[25]).toBe(6)
        // Registered loops may revisit a complete drawing for a smooth return/hold.
        expect(
          new Set(s.frames?.map((frame) => frame.sourceClip.join(','))).size,
        ).toBeLessThanOrEqual(s.columns * s.rows)
        expect(s.frames).toHaveLength(s.framesPerState)
        for (const frame of s.frames!) {
          const [x, y, w, h] = frame.sourceClip
          expect(x).toBeGreaterThanOrEqual(0)
          expect(y).toBeGreaterThanOrEqual(0)
          expect(w).toBeGreaterThan(0)
          expect(h).toBeGreaterThan(0)
          expect(x + w).toBeLessThanOrEqual(s.width)
          expect(y + h).toBeLessThanOrEqual(s.height)
        }
      }
    } else if (item.atlas) {
      const s = item.atlas,
        b = await png(s.path)
      expect(b.readUInt32BE(16)).toBe(s.width)
      expect(b.readUInt32BE(20)).toBe(s.height)
      expect([4, 6]).toContain(b[25])
      expect(s.rows).toBeGreaterThanOrEqual(4)
      expect(s.columns).toBeGreaterThanOrEqual(s.framesPerState)
      expect(s.framesPerState).toBeGreaterThanOrEqual(2)
    } else {
      expect(item.season).toBeTruthy()
      for (const state of ['idle', 'study', 'rest', 'celebrate'] as const) {
        const s = seasonalArt[item.season!][item.companionId!].states[state]
        await png(s.path)
        expect(s.count).toBeGreaterThan(0)
      }
    }
  }
})
it('approved art is the production default and keeps issued IDs, ownership keys, prices and original art available', () => {
  const outfit = rewardItem('pajamas-duck-v1')!,
    background = rewardItem('moon-bedroom-v1')!
  const before = structuredClone(rewardCatalog)
  const triedOutfit = resolveRewardArt(outfit, true)!,
    triedBackground = resolveRewardArt(background, true)!
  expect(triedOutfit.id).toBe(outfit.id)
  expect(triedOutfit.atlas).toEqual(CURRENT_REWARD_ATLAS)
  expect(triedBackground.id).toBe(background.id)
  expect(triedBackground.image).toBe(CURRENT_REWARD_BACKGROUND)
  expect(triedBackground.imagePosition).toBe('100% 50%')
  expect(itemPrice(triedOutfit, initialPolicy('2026-11-20T00:00:00Z'))).toBe(100)
  expect(itemPrice(triedBackground, initialPolicy('2026-11-20T00:00:00Z'))).toBe(80)
  for (const item of rewardCatalog) {
    expect(resolveRewardArt(item)).toBe(item)
    if (![outfit.id, background.id].includes(item.id))
      expect(resolveRewardArt(item, true)).toBe(item)
  }
  expect(resolveRewardArt(outfit, false)?.atlas?.path).toBe('rewards/pajamas-duck-v1.png')
  expect(resolveRewardArt(background, false)?.image).toBe('rewards/moon-bedroom-v1.png')
  expect(rewardCatalog).toEqual(before)
  expect(rewardCatalog.filter((i) => !i.free && i.ready)).toHaveLength(201)
})
it('trial ZIP art has four distinct complete frames per state, consistent baselines and no edge contamination', async () => {
  const moduleUrl = new URL('../../scripts/check-reward-tryon.mjs', import.meta.url).href
  const { inspectRewardTryon } = await import(moduleUrl)
  const report = inspectRewardTryon()
  expect(report.originalFilesPreserved).toBe(true)
  expect(report.trialFilesMatchZip).toBe(true)
  expect(report.frames).toHaveLength(16)
})
it('rabbit Mid-Autumn art preserves 32 complete distinct frames and uses the configured series name and special price', async () => {
  const moduleUrl = new URL('../../scripts/check-midautumn-rabbit.mjs', import.meta.url).href
  const { inspectMidautumnRabbit } = await import(moduleUrl)
  const report = inspectMidautumnRabbit()
  expect(report.frames).toHaveLength(32)
  const item = rewardItem('midautumn-rabbit-v2')!
  expect(item.name).toBe('糯糯 · 中秋赏月 · 玉兔捣药')
  expect(item.shortName).toBe('糯糯 · 玉兔捣药')
  expect(item.series).toBe('中秋赏月')
  expect(item.tierLabel).toBe('节日特别服装')
  expect(item.companionId).toBe('rabbit')
  expect(item.ready).toBe(true)
  expect(item.atlas).toMatchObject({
    width: 4096,
    height: 2048,
    columns: 8,
    rows: 4,
    framesPerState: 8,
    duration: 3.2,
  })
  expect(itemPrice(item, initialPolicy('2026-11-20T00:00:00Z'))).toBe(150)
})
it('approved duck combination is published at a fixed 150 price independent of tier settings', async () => {
  const moduleUrl = new URL('../../scripts/check-midautumn-duck.mjs', import.meta.url).href
  const { inspectMidautumnDuck } = await import(moduleUrl)
  const report = inspectMidautumnDuck()
  expect(report.structuralChecksPassed).toBe(true)
  expect(report.frames).toHaveLength(32)
  expect(report.artApproved).toBe(false)
  const item = rewardItem('midautumn-duck-v2')!
  expect(item).toMatchObject({
    name: '阿鸭 · 中秋赏月 · 捧月饼',
    series: '中秋赏月',
    kind: 'outfit',
    companionId: 'duck',
    ready: true,
    price: 150,
    restFrames: [2, 3, 4, 5, 5, 4, 3, 2],
  })
  const policy = initialPolicy('2026-11-20T00:00:00Z')
  expect(itemPrice(item, policy)).toBe(150)
  expect(itemPrice(item, { ...policy, specialPrice: 999 })).toBe(150)
  expect(itemPrice(rewardItem('midautumn-rabbit-v2')!, { ...policy, specialPrice: 999 })).toBe(999)
  expect(itemPrice(rewardItem('pajamas-duck-v1')!, policy)).toBe(100)
  expect(itemPrice(rewardItem('moon-bedroom-v1')!, policy)).toBe(80)
})
it('duck reading uses eight complete hand-drawn poses with stable anchors and no floating-page overlay', async () => {
  const { inspectDuckStudyReading } = await import(
    new URL('../../scripts/check-midautumn-duck.mjs', import.meta.url).href
  )
  const report = inspectDuckStudyReading()
  expect(report.edgePixels).toBe(0)
  const reading = rewardItem('midautumn-duck-v2')!.studyAtlas!
  expect(reading).toMatchObject({
    width: report.width,
    height: report.height,
    columns: 4,
    rows: 2,
    framesPerState: 8,
    duration: 3.2,
  })
  expect(report.frames).toHaveLength(8)
  expect(report.headHorizontalDrift).toBeLessThanOrEqual(2)
  expect(report.baselineDrift).toBeLessThanOrEqual(2)
  expect(rewardItem('midautumn-rabbit-v2')!.studyAtlas).toBeUndefined()
})
it('published cat preserves its original sheet, fixed 150 and the existing companion', async () => {
  const { inspectMidautumnCat } = await import(
    new URL('../../scripts/check-midautumn-cat.mjs', import.meta.url).href
  )
  const report = inspectMidautumnCat(),
    cat = companions.find((c) => c.name === '小猫奶糖')!,
    item = rewardItem('midautumn-cat-naitang-v2')!,
    policy = initialPolicy('2026-11-21T00:00:00Z')
  expect(cat.id).toBe('cat')
  expect(report.structuralChecksPassed).toBe(true)
  expect(report.artApproved).toBe(false)
  expect(report.frames).toHaveLength(32)
  expect(item).toMatchObject({
    name: '奶糖 · 中秋赏月 · 玉兔花灯',
    shortName: '奶糖 · 玉兔花灯',
    series: '中秋赏月',
    tierLabel: '节日特别服装',
    kind: 'outfit',
    companionId: cat.id,
    ready: true,
    special: true,
    price: 150,
    atlas: {
      path: 'rewards/midautumn/midautumn-cat-naitang-v2.png',
      width: 4096,
      height: 2048,
      columns: 8,
      rows: 4,
      framesPerState: 8,
      duration: 3.2,
    },
  })
  expect(itemPrice(item, { ...policy, specialPrice: 999 })).toBe(150)
  expect(item.restFrames).toBeUndefined()
  expect(item.studyAtlas).toBeUndefined()
})
it('repaired cat poses use full alpha gutters, stable anchors, uniform scale and preserved original art', async () => {
  const { inspectMidautumnCatRepair } = await import(
    new URL('../../scripts/check-midautumn-cat.mjs', import.meta.url).href
  )
  const report = inspectMidautumnCatRepair(),
    item = rewardItem('midautumn-cat-naitang-v2')!
  expect(report.completePoses).toBe(true)
  expect(report.fixedAnchors).toBe(true)
  expect(report.oneUniformScale).toBe(true)
  expect(report.frames).toHaveLength(32)
  expect(item.stateAtlases).toEqual(catRepair.states)
  expect(item.stateAtlases?.study?.path).toBe('rewards/midautumn/cat-repair-v3/study-hand-v4.png')
  expect(item.ready).toBe(true)
  expect(item.price).toBe(150)
})
it('four approved Mid-Autumn companions use complete 128-frame art and fixed 150 prices', async () => {
  const { inspectMidautumnFour } = await import(
    new URL('../../scripts/check-midautumn-four.mjs', import.meta.url).href
  )
  expect(inspectMidautumnFour()).toMatchObject({
    characters: 4,
    sheets: 16,
    frames: 128,
    approvedSourcesMatch: true,
    fixedAnchors: true,
  })
  const policy = { ...initialPolicy('2026-11-22T00:00:00Z'), specialPrice: 999 }
  for (const c of midautumnFour.characters) {
    const item = rewardItem(`midautumn-${c.id}-v1`)!
    expect(item).toMatchObject({
      companionId: c.id,
      ready: true,
      special: true,
      price: 150,
      series: '中秋赏月',
      tierLabel: '节日特别服装',
    })
    expect(item.name).toBe(`${c.name} · 中秋赏月 · ${c.title}`)
    expect(itemPrice(item, policy)).toBe(150)
    expect(item.stateAtlases).toEqual(c.states)
    expect(companions.some((p) => p.id === c.id)).toBe(true)
  }
  const panda = midautumnFour.characters.find((c) => c.id === 'panda')!
  const approved = JSON.parse(
    await readFile('docs/design/中秋赏月-四位伙伴/manifest.json', 'utf8'),
  ).characters.find((c: { id: string }) => c.id === 'panda')
  expect(approved.states.idle.path).toContain('idle-eye-v2.png')
  expect(approved.states.celebrate.path).toContain('celebrate-eye-v2.png')
  expect(panda.states.idle.sha256).toBe(approved.states.idle.sha256)
})
