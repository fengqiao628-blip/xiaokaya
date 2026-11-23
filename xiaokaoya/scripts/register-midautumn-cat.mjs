import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { readRgbaPng, box } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'

// Registration metadata only. Generated and uploaded bitmap pixels stay untouched.
const states = {},
  all = []
for (const state of ['idle', 'study', 'rest', 'celebrate']) {
  const path = `rewards/midautumn/cat-repair-v3/${state === 'study' ? 'study-hand-v4' : state}.png`,
    image = readRgbaPng(`public/${path}`),
    cells = findAtlasCells(image, 4, 2)
  const frames = cells.map((cell) => {
    const { x, y, width, height } = cell,
      bounds = box(image, x, y, width, height),
      headX = x + width * 0.2,
      head = box(image, headX, y, width * 0.6, height * 0.43),
      anchor = headX + (head.left + head.right) / 2,
      // Feet/cushion floor in the central body band, excluding a swinging tassel.
      floor = box(image, anchor - width * 0.15, y, width * 0.3, height),
      baseline = y + floor.bottom,
      sourceBounds = [x + bounds.left, y + bounds.top, x + bounds.right, y + bounds.bottom]
    assert.ok(
      bounds.left > 3 && bounds.top > 3 && bounds.right < width - 4 && bounds.bottom < height - 4,
      `${state}: original pose touches its real alpha separator`,
    )
    const frame = { sourceClip: [x, y, width, height], sourceBounds, anchor, baseline }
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
// One isotropic scale across ALL 32 poses, never per-frame stretching or zooming.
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
}
writeFileSync(
  'src/rewards/midautumn-cat.manifest.json',
  JSON.stringify(
    { version: 4, anchorX: 256, baseline: 472, sourcePixelsModified: false, states },
    null,
    2,
  ) + '\n',
)
console.log(
  JSON.stringify({
    states: 4,
    frames: all.length,
    scale,
    mode: 'true alpha gutters and fixed anchors',
  }),
)
