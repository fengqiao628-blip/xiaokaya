import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { readRgbaPng, box } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'
import { registerAnatomicalLandmark } from './classical-europe-landmarks.mjs'

const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴')
const baselineFile = resolve(design, 'manifest-v4.json')
if (!existsSync(baselineFile)) {
  const current = readFileSync(resolve(design, 'manifest.json'), 'utf8')
  assert.equal(JSON.parse(current).version, 4)
  writeFileSync(baselineFile, current)
}
const before = JSON.parse(readFileSync(baselineFile, 'utf8')),
  manifest = structuredClone(before)
const landmarks = {
  bear: { part: '坐姿双脚中线', point: [162, 279], half: [35, 12] },
  rabbit: { part: '坐姿双脚中线', point: [152, 260], half: [30, 10] },
  dog: { part: '坐姿双脚中线', point: [152, 259], half: [32, 12] },
  pig: { part: '腰部椭圆宝石', point: [150, 231], half: [11, 13] },
  panda: { part: '坐姿双脚中线', point: [168, 246], half: [35, 13] },
}
const reports = []
for (const c of manifest.characters) {
  if (!landmarks[c.id]) continue
  const path = `assets/${c.id}/study-v5-16.png`,
    im = readRgbaPng(resolve(design, path)),
    spec = landmarks[c.id]
  const cells = findAtlasCells(im, 1, 4).flatMap((row) =>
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
  assert.equal(cells.length, 16)
  let frames = registerAnatomicalLandmark(
    im,
    cells.map((cell) => {
      const b = box(im, cell.x, cell.y, cell.width, cell.height)
      assert.ok(
        b.left >= 2 && b.top >= 2 && b.right <= cell.width - 3 && b.bottom <= cell.height - 3,
        `${c.id}: cut source frame`,
      )
      return {
        sourceClip: [cell.x, cell.y, cell.width, cell.height],
        sourceBounds: [cell.x + b.left, cell.y + b.top, cell.x + b.right, cell.y + b.bottom],
        bodyMedian: cell.x + spec.point[0],
        baseline: cell.y + b.bottom,
        sourceDensity: 1,
      }
    }),
    spec,
  )
  const previous = c.states.study.frames[0]
  const oldHeight = (previous.sourceBounds[3] - previous.sourceBounds[1]) * previous.scale
  const scale = Math.min(
    oldHeight / Math.max(...frames.map((f) => f.sourceBounds[3] - f.sourceBounds[1])),
    224 /
      Math.max(
        ...frames.flatMap((f) => [f.anchor - f.sourceBounds[0], f.sourceBounds[2] - f.anchor]),
      ),
  )
  frames = frames.map((f, sourceFrame) => {
    const scaleValue = +scale.toFixed(8),
      x = +(256 - f.anchor * scaleValue).toFixed(6),
      y = +(472 - f.baseline * scaleValue).toFixed(6)
    const [l, t, r, b] = f.sourceBounds,
      target = [l * scaleValue + x, t * scaleValue + y, r * scaleValue + x, b * scaleValue + y]
    assert.ok(
      target[0] >= 23.99 && target[1] >= 55.99 && target[2] <= 488.01 && target[3] <= 496.01,
      `${c.id} stage bounds ${target}`,
    )
    return { ...f, sourceFrame, scale: scaleValue, x, y }
  })
  // The final playback position reuses the first COMPLETE drawing, never a
  // layer from it. This makes the actual loop boundary identical and keeps
  // all sixteen drawn phases including the return of the page-turning hand.
  const playback = [...frames, structuredClone(frames[0])]
  c.states.study = {
    path,
    width: im.width,
    height: im.height,
    columns: 4,
    rows: 4,
    sourceFrames: 16,
    framesPerState: 17,
    duration: 3.2,
    frameMilliseconds: 3200 / 17,
    sha256: im.sha256,
    frames: playback,
  }
  assert.equal(c.price, 300)
  assert.equal(c.ready, false)
  reports.push({
    id: c.id,
    sourceFrames: 16,
    playbackFrames: 17,
    frameMilliseconds: 3200 / 17,
    wholeFrameOnly: true,
    sourcePixelsModified: false,
    scale,
    maximumLandmarkRms: Math.max(...frames.map((f) => f.landmark.rms)),
  })
}
let unchanged = 0
for (const c of manifest.characters) {
  const old = before.characters.find((i) => i.id === c.id)
  for (const [state, s] of Object.entries(c.states)) {
    if (state === 'study' && landmarks[c.id]) continue
    assert.deepEqual(s, old.states[state])
    unchanged++
  }
  assert.equal(c.itemId, old.itemId)
  assert.equal(c.price, old.price)
}
assert.equal(unchanged, 23)
manifest.version = 5
manifest.defaultFrameMilliseconds = 400
delete manifest.frameMilliseconds
manifest.sourceFrames = 264
manifest.playbackFrames = 269
manifest.studyRedrawCompanions = Object.keys(landmarks)
writeFileSync(resolve(design, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
writeFileSync(
  resolve(design, '学习V5-结构检查.json'),
  JSON.stringify(
    { reports, unchangedStates: unchanged, formalCatalogChanged: false, artApproved: false },
    null,
    2,
  ) + '\n',
)
console.log(JSON.stringify({ reports, unchangedStates: unchanged }, null, 2))
