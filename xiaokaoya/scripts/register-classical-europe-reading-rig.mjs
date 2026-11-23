import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { readRgbaPng } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'
import { readingRigPose } from './art-preview/reading-rig-motion.mjs'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  baseline = resolve(design, 'manifest-v5.json')
if (!existsSync(baseline)) {
  const current = readFileSync(resolve(design, 'manifest.json'), 'utf8')
  assert.equal(JSON.parse(current).version, 5)
  writeFileSync(baseline, current)
}
const before = JSON.parse(readFileSync(baseline, 'utf8')),
  m = structuredClone(before)
function bounds(im, cell = { x: 0, y: 0, width: im.width, height: im.height }) {
  let l = Infinity,
    t = Infinity,
    r = -1,
    b = -1
  for (let y = cell.y; y < cell.y + cell.height; y++)
    for (let x = cell.x; x < cell.x + cell.width; x++)
      if (im.rgba[(y * im.width + x) * 4 + 3] >= 8) {
        l = Math.min(l, x)
        t = Math.min(t, y)
        r = Math.max(r, x)
        b = Math.max(b, y)
      }
  return [l - 2, t - 2, r - l + 5, b - t + 5]
}
const specs = {
  dog: { bookSource: [650, 727], height: 384, shoulderY: -31 },
  bear: { bookSource: [626, 804], height: 387, shoulderY: -31 },
  rabbit: { bookSource: [588, 744], height: 371, shoulderY: -15 },
  pig: { bookSource: [626, 714], height: 371, shoulderY: 9 },
  panda: { bookSource: [623, 660], height: 346, shoulderY: -17 },
}
const reports = []
for (const c of m.characters) {
  const spec = specs[c.id]
  if (!spec) continue
  const bodyPath = `rig-v6/${c.id}/${c.id}-body.png`,
    armPath = `rig-v6/${c.id}/${c.id}-${['rabbit', 'panda'].includes(c.id) ? 'arm-clean' : 'arm-parts'}.png`,
    body = readRgbaPng(resolve(design, bodyPath)),
    arms = readRgbaPng(resolve(design, armPath)),
    bb = bounds(body)
  const scale = spec.height / (bb[3] - 4),
    cx = c.id === 'dog' ? 263 : 256,
    tx = cx - spec.bookSource[0] * scale,
    ty = 472 - (bb[1] + bb[3] - 3) * scale,
    cy = spec.bookSource[1] * scale + ty
  const cells = findAtlasCells(arms, c.id === 'panda' ? 3 : 2, 1),
    bs = cells.map((cell) => bounds(arms, cell))
  const segment = (b, start, end) => ({
    bounds: b,
    pin: [b[2] * start, b[3] * 0.5],
    pinDistance: b[2] * (end - start),
  })
  const rig = {
    bodyPath,
    armPath,
    bodySha256: body.sha256,
    armSha256: arms.sha256,
    bodyWidth: body.width,
    bodyHeight: body.height,
    bodyTransform: [tx, ty, scale],
    book: [cx, cy],
    shoulder: [cx + 67, cy + spec.shoulderY],
    lengths: [52, 58],
    upper: segment(bs[0], 0.096, 0.9),
    fore: segment(bs[1], 0.07, 0.918),
    armSheet: { width: arms.width, height: arms.height },
    duration: 3.2,
  }
  const handWidths = { dog: 230, bear: 195, rabbit: 250, pig: 180, panda: 215 }
  rig.fore.handPin = [bs[1][2] * 0.918, bs[1][3] * 0.5]
  rig.fore.handScale = 28 / handWidths[c.id]
  if (c.id === 'panda')
    rig.towel = { bounds: bs[2], pin: [bs[2][2] * 0.5, bs[2][3] * 0.04], scale: 48 / bs[2][3] }
  let maxLengthError = 0,
    maxHandStep = 0,
    maxElbowStep = 0,
    prev = null,
    minReach = Infinity,
    maxReach = 0
  for (let i = 0; i <= 3200; i++) {
    const p = readingRigPose(rig, i / 3200)
    maxLengthError = Math.max(
      maxLengthError,
      Math.abs(p.upperLength - 52),
      Math.abs(p.foreLength - 58),
    )
    minReach = Math.min(minReach, p.reach)
    maxReach = Math.max(maxReach, p.reach)
    if (prev) {
      maxHandStep = Math.max(
        maxHandStep,
        Math.hypot(p.hand[0] - prev.hand[0], p.hand[1] - prev.hand[1]),
      )
      maxElbowStep = Math.max(
        maxElbowStep,
        Math.hypot(p.elbow[0] - prev.elbow[0], p.elbow[1] - prev.elbow[1]),
      )
    }
    prev = p
  }
  assert.ok(maxLengthError < 1e-6, `${c.id}: invalid reach ${minReach}..${maxReach}`)
  assert.ok(maxHandStep < 1 && maxElbowStep < 2, `${c.id}: jump`)
  c.readingRig = rig
  reports.push({
    id: c.id,
    maxLengthError,
    maxHandStepPerMillisecond: maxHandStep,
    maxElbowStepPerMillisecond: maxElbowStep,
    minReach,
    maxReach,
    bodyTransform: rig.bodyTransform,
    book: rig.book,
  })
}
m.version = 6
m.motionMode = 'coupled-reading-rig'
m.rigCompanions = Object.keys(specs)
m.artApproved = false
for (const c of m.characters) {
  const old = before.characters.find((p) => p.id === c.id)
  assert.deepEqual(c.states, old.states)
  assert.equal(c.price, 300)
  assert.equal(c.ready, false)
  assert.equal(c.itemId, old.itemId)
}
writeFileSync(resolve(design, 'manifest.json'), JSON.stringify(m, null, 2) + '\n')
writeFileSync(
  resolve(design, 'rig-v6/结构与连续性检查.json'),
  JSON.stringify(
    {
      reports,
      continuousRigStates: 5,
      unchangedOtherStates: 23,
      formalCatalogChanged: false,
      artApproved: false,
    },
    null,
    2,
  ) + '\n',
)
console.log(JSON.stringify(reports, null, 2))
