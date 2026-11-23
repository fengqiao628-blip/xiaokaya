import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { readRgbaPng, box } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'

// User approved all four companions on 2026-11-22. Registration never writes user data.
const names = { bear: '栗子', dog: '布丁', pig: '桃桃', panda: '竹竹' }
const titles = { bear: '桂香食盒', dog: '玉兔提灯', pig: '桂花暖茶', panda: '竹影团扇' }
const characters = [],
  report = []
for (const [id, name] of Object.entries(names)) {
  const states = {},
    all = []
  for (const state of ['idle', 'study', 'rest', 'celebrate']) {
    const filename =
      id === 'panda' && ['idle', 'celebrate'].includes(state)
        ? `${state}-eye-v2`
        : id === 'pig' && state === 'idle'
          ? 'idle-clean'
          : state
    const path = `rewards/midautumn/four-draft-v1/${id}/${filename}.png`
    const image = readRgbaPng(`public/${path}`)
    const frames = findAtlasCells(image, 4, 2).map(({ x, y, width, height }, i) => {
      const bounds = box(image, x, y, width, height)
      const headX = x + width * 0.2
      const head = box(image, headX, y, width * 0.6, height * 0.43)
      const anchor = headX + (head.left + head.right) / 2
      const floor = box(image, anchor - width * 0.15, y, width * 0.3, height)
      const baseline = y + floor.bottom
      assert.ok(
        bounds.left > 3 && bounds.top > 3 && bounds.right < width - 4 && bounds.bottom < height - 4,
        `${id}/${state} frame ${i + 1}: source touches separator`,
      )
      const frame = {
        sourceClip: [x, y, width, height],
        sourceBounds: [x + bounds.left, y + bounds.top, x + bounds.right, y + bounds.bottom],
        anchor,
        baseline,
      }
      all.push(frame)
      return frame
    })
    states[state] = {
      path,
      width: image.width,
      height: image.height,
      columns: 4,
      rows: 2,
      framesPerState: 8,
      duration: 3.2,
      sha256: image.sha256,
      frames,
    }
  }
  // One isotropic scale for the entire character, never per-frame shape changes.
  const scale = Math.min(
    416 / Math.max(...all.map((f) => f.baseline - f.sourceBounds[1])),
    224 /
      Math.max(...all.flatMap((f) => [f.anchor - f.sourceBounds[0], f.sourceBounds[2] - f.anchor])),
    24 / Math.max(1, ...all.map((f) => f.sourceBounds[3] - f.baseline)),
  )
  for (const frame of all) {
    frame.scale = +scale.toFixed(8)
    frame.x = +(256 - frame.anchor * frame.scale).toFixed(6)
    frame.y = +(472 - frame.baseline * frame.scale).toFixed(6)
    const [l, t, r, b] = frame.sourceBounds
    const target = [
      l * frame.scale + frame.x,
      t * frame.scale + frame.y,
      r * frame.scale + frame.x,
      b * frame.scale + frame.y,
    ]
    assert.ok(
      target[0] >= 23.99 && target[1] >= 55.99 && target[2] <= 488.01 && target[3] <= 496.01,
      `${id}: stage crop ${target}`,
    )
    assert.ok(Math.abs(frame.anchor * frame.scale + frame.x - 256) < 0.001)
    assert.ok(Math.abs(frame.baseline * frame.scale + frame.y - 472) < 0.001)
  }
  characters.push({
    id,
    name,
    title: titles[id],
    ready: false,
    artApproved: true,
    stateArtApproved: { idle: true, study: true, rest: true, celebrate: true },
    states,
  })
  report.push({
    id,
    states: 4,
    frames: 32,
    scale,
    completeSourceWindows: true,
    stageBoundsPassed: true,
    fixedAnchors: true,
    artApproved: true,
  })
}
writeFileSync(
  'docs/design/中秋赏月-四位伙伴/manifest.json',
  JSON.stringify(
    {
      version: 2,
      draft: false,
      approvedAt: '2026-11-22',
      sourcePixelsModified: false,
      frameMilliseconds: 400,
      characters,
    },
    null,
    2,
  ) + '\n',
)
writeFileSync(
  'docs/design/中秋赏月-四位伙伴/结构检查.json',
  JSON.stringify(
    { characters: 4, states: 16, frames: 128, productionCatalogChanged: false, report },
    null,
    2,
  ) + '\n',
)
console.log(JSON.stringify(report, null, 2))
