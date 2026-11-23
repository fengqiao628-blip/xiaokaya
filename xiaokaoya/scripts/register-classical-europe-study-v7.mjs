import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { readRgbaPng, box } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'
import { registerAnatomicalLandmark } from './classical-europe-landmarks.mjs'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/古典欧洲-七位伙伴')
const currentFile = resolve(design, 'manifest.json')
const current = JSON.parse(readFileSync(currentFile, 'utf8'))
if (current.version === 6 && !existsSync(resolve(design, 'manifest-v6.json')))
  writeFileSync(resolve(design, 'manifest-v6.json'), JSON.stringify(current, null, 2) + '\n')
const before = JSON.parse(readFileSync(resolve(design, 'manifest-v5.json'), 'utf8'))
const manifest = structuredClone(before)
const specs = {
  bear: { suffix: 'painted', point: [188, 133] },
  rabbit: { suffix: 'return', point: [170, 139] },
  dog: { suffix: 'alpha', point: [208, 124] },
  pig: { suffix: 'painted', point: [198, 149] },
  panda: { suffix: 'painted', point: [187, 111] },
}
const reports = []
for (const c of manifest.characters) {
  const spec = specs[c.id]
  if (!spec) continue
  const path = `assets/${c.id}/study-v7-${spec.suffix}.png`
  const im = readRgbaPng(resolve(design, path))
  const cells = findAtlasCells(im, 1, 3).flatMap((row) =>
    findAtlasCells(
      {
        width: im.width,
        height: row.height,
        rgba: im.rgba.subarray(row.y * im.width * 4, (row.y + row.height) * im.width * 4),
      },
      4,
      1,
    ).map((cell) => ({ ...cell, y: cell.y + row.y })),
  )
  assert.equal(cells.length, 12)
  let frames = registerAnatomicalLandmark(
    im,
    cells.map((cell) => {
      const b = box(im, cell.x, cell.y, cell.width, cell.height)
      assert.ok(
        b.left >= 2 && b.top >= 2 && b.right <= cell.width - 3 && b.bottom <= cell.height - 3,
        `${c.id}: source edge intersects illustration ${JSON.stringify({ cell, b })}`,
      )
      return {
        sourceClip: [cell.x, cell.y, cell.width, cell.height],
        sourceBounds: [cell.x + b.left, cell.y + b.top, cell.x + b.right, cell.y + b.bottom],
        bodyMedian: cell.x + spec.point[0],
        baseline: cell.y + b.bottom,
        sourceDensity: 1,
      }
    }),
    { point: spec.point, half: [23, 13], part: '面部中央固定定位点' },
  )
  // Align entire drawings by the same anatomical landmark. Never move a hand,
  // page or body part independently, and never warp or rescale individual frames.
  const faceToFloor = frames[0].baseline - frames[0].landmark.point[1]
  frames = frames.map((f) => ({ ...f, baseline: f.landmark.point[1] + faceToFloor }))
  const old = c.states.study.frames[0]
  const targetHeight = (old.sourceBounds[3] - old.sourceBounds[1]) * old.scale
  const scale = +Math.min(
    targetHeight / Math.max(...frames.map((f) => f.sourceBounds[3] - f.sourceBounds[1])),
    224 /
      Math.max(
        ...frames.flatMap((f) => [f.anchor - f.sourceBounds[0], f.sourceBounds[2] - f.anchor]),
      ),
    416 / Math.max(...frames.map((f) => f.baseline - f.sourceBounds[1])),
  ).toFixed(8)
  frames = frames.map((f, sourceFrame) => {
    const x = +(256 - f.anchor * scale).toFixed(6)
    const y = +(472 - f.baseline * scale).toFixed(6)
    const [l, t, r, b] = f.sourceBounds
    assert.ok(
      l * scale + x >= 23.99 &&
        r * scale + x <= 488.01 &&
        t * scale + y >= 55.99 &&
        b * scale + y <= 496.01,
      `${c.id}: stage bounds ${sourceFrame}`,
    )
    return { ...f, sourceFrame, scale, x, y }
  })
  c.states.study = {
    path,
    width: im.width,
    height: im.height,
    columns: 4,
    rows: 3,
    sourceFrames: 12,
    framesPerState: 12,
    duration: 3.2,
    frameMilliseconds: 3200 / 12,
    sha256: im.sha256,
    frames,
  }
  reports.push({
    id: c.id,
    sourceFrames: 12,
    playbackFrames: 12,
    wholeFrameOnly: true,
    sourcePixelsModified: false,
    scale,
    maximumLandmarkRms: Math.max(...frames.map((f) => f.landmark.rms)),
  })
}
let unchanged = 0
for (const c of manifest.characters) {
  const old = before.characters.find((i) => i.id === c.id)
  assert.equal(c.itemId, old.itemId)
  assert.equal(c.price, 300)
  assert.equal(c.ready, false)
  assert.ok(!c.readingRig)
  for (const [state, sheet] of Object.entries(c.states)) {
    if (state === 'study' && specs[c.id]) continue
    assert.deepEqual(sheet, old.states[state])
    unchanged++
  }
}
assert.equal(unchanged, 23)
Object.assign(manifest, {
  version: 7,
  motionMode: 'whole-painted-frames',
  sourceFrames: 244,
  playbackFrames: 244,
  studyRedrawCompanions: Object.keys(specs),
})
delete manifest.rigCompanions
writeFileSync(currentFile, JSON.stringify(manifest, null, 2) + '\n')
writeFileSync(
  resolve(design, '学习V7-结构检查.json'),
  JSON.stringify(
    { reports, unchangedStates: unchanged, formalCatalogChanged: false, artApproved: false },
    null,
    2,
  ) + '\n',
)
console.log(JSON.stringify({ reports, unchangedStates: unchanged }, null, 2))
