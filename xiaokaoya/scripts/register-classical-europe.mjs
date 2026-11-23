import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { readRgbaPng, box } from './companion-png.mjs'
import { findClassicalEuropeCells } from './classical-europe-registration.mjs'
import { registerAnatomicalLandmark } from './classical-europe-landmarks.mjs'

const design = 'docs/design/古典欧洲-七位伙伴'
if (JSON.parse(readFileSync(`${design}/manifest.json`, 'utf8')).version >= 7) {
  await import('./register-classical-europe-study-v7.mjs')
  process.exit(0)
}
if (
  existsSync(`${design}/manifest.json`) &&
  JSON.parse(readFileSync(`${design}/manifest.json`, 'utf8')).version >= 6
) {
  await import('./register-classical-europe-reading-rig.mjs')
  process.exit(0)
}
if (
  existsSync(`${design}/manifest.json`) &&
  JSON.parse(readFileSync(`${design}/manifest.json`, 'utf8')).version >= 5
) {
  await import('./register-classical-europe-study-v5.mjs')
  process.exit(0)
}
const spec = JSON.parse(readFileSync(`${design}/设计配置与提示词.json`, 'utf8'))
const corrected = JSON.parse(readFileSync(`${design}/修正V2-最终素材来源.json`, 'utf8'))
const landmarks = JSON.parse(
  readFileSync(`${design}/完整帧V4-身体定位标注.json`, 'utf8'),
).characters
// Read-only geometry: find the main connected body so flags, umbrellas and trays
// do not become the movement anchor. Bitmap pixels are never edited here.
function bodyContact(image, cell, id) {
  const { x: ox, y: oy, width: w, height: h } = cell
  const visited = new Uint8Array(w * h),
    queue = new Int32Array(w * h)
  let largest = []
  const opaque = (x, y) => image.rgba[((oy + y) * image.width + ox + x) * 4 + 3] >= 144
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const start = y * w + x
      if (visited[start] || !opaque(x, y)) continue
      let head = 0,
        tail = 1
      queue[0] = start
      visited[start] = 1
      while (head < tail) {
        const p = queue[head++],
          px = p % w,
          py = Math.floor(p / w)
        for (const [nx, ny] of [
          [px - 1, py],
          [px + 1, py],
          [px, py - 1],
          [px, py + 1],
        ]) {
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
          const n = ny * w + nx
          if (visited[n] || !opaque(nx, ny)) continue
          visited[n] = 1
          queue[tail++] = n
        }
      }
      if (tail > largest.length) largest = queue.slice(0, tail)
    }
  assert.ok(largest.length > 1000, 'No connected character body')
  let top = h,
    bottom = 0,
    left = w,
    right = 0
  for (const p of largest) {
    const x = p % w,
      y = Math.floor(p / w)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
    left = Math.min(left, x)
    right = Math.max(right, x)
  }
  const lower = new Uint32Array(w)
  for (const p of largest) {
    const x = p % w,
      y = Math.floor(p / w)
    if (y >= top + (bottom - top) * 0.64 && y <= top + (bottom - top) * 0.88) lower[x]++
  }
  const weight = lower.reduce((n, x) => n + x, 0)
  let sum = 0,
    median = (left + right) / 2
  for (let x = 0; x < w; x++) {
    sum += lower[x]
    if (sum >= weight / 2) {
      median = x
      break
    }
  }
  const coreRadius = Math.max(12, (right - left) * 0.16)
  let baseline = 0
  for (const p of largest) {
    const x = p % w,
      y = Math.floor(p / w)
    if (Math.abs(x - median) <= coreRadius) baseline = Math.max(baseline, y)
  }
  const radius = (right - left) * (id === 'duck' ? 0.22 : 0.48)
  let contactLeft = w,
    contactRight = 0
  for (const p of largest) {
    const x = p % w,
      y = Math.floor(p / w)
    if (y >= baseline - 5 && y <= baseline && Math.abs(x - median) <= radius) {
      contactLeft = Math.min(contactLeft, x)
      contactRight = Math.max(contactRight, x)
    }
  }
  assert.ok(contactRight >= contactLeft)
  return {
    anchor: ox + (contactLeft + contactRight) / 2,
    baseline: oy + baseline,
    bodyPixels: largest.length,
    bodyMedian: ox + median,
  }
}
const characters = [],
  reports = []
for (const c of spec.characters) {
  const states = {},
    all = []
  for (const state of ['idle', 'study', 'rest', 'celebrate']) {
    const override = {
      'dog/study': 'study-fixed',
      'rabbit/study': 'study-transparent',
      'rabbit/rest': 'rest-transparent',
      'pig/rest': 'rest-floor-v2',
    }[`${c.id}/${state}`]
    const path =
        corrected.find((s) => s.id === c.id && s.state === state)?.target ??
        `assets/${c.id}/${override && existsSync(`${design}/assets/${c.id}/${override}.png`) ? override : state}.png`,
      image = readRgbaPng(`${design}/${path}`)
    const frames = registerAnatomicalLandmark(
      image,
      findClassicalEuropeCells(image).map((cell, index) => {
        const { x, y, width, height } = cell,
          b = box(image, x, y, width, height)
        // Actual alpha gutters can be narrow; keep at least two clear pixels on
        // every side. The display stage adds its own 24px+ safe margin.
        assert.ok(
          b.left >= 2 && b.top >= 2 && b.right <= width - 3 && b.bottom <= height - 3,
          `${c.id}/${state} #${index + 1}: source edge`,
        )
        const contact = bodyContact(image, cell, c.id)
        const frame = {
          sourceClip: [x, y, width, height],
          sourceBounds: [x + b.left, y + b.top, x + b.right, y + b.bottom],
          ...contact,
          sourceDensity: c.id === 'rabbit' && state === 'study' ? 1.35 : 1,
        }
        return frame
      }),
      landmarks[c.id][state],
    )
    all.push(...frames)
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
  const scale = Math.min(
    416 / Math.max(...all.map((f) => (f.baseline - f.sourceBounds[1]) * f.sourceDensity)),
    224 /
      Math.max(
        ...all.flatMap((f) =>
          [f.anchor - f.sourceBounds[0], f.sourceBounds[2] - f.anchor].map(
            (d) => d * f.sourceDensity,
          ),
        ),
      ),
    24 / Math.max(1, ...all.map((f) => (f.sourceBounds[3] - f.baseline) * f.sourceDensity)),
  )
  for (const f of all) {
    f.scale = +(scale * f.sourceDensity).toFixed(8)
    f.x = +(256 - f.anchor * f.scale).toFixed(6)
    f.y = +(472 - f.baseline * f.scale).toFixed(6)
    const [l, t, r, b] = f.sourceBounds,
      target = [l * f.scale + f.x, t * f.scale + f.y, r * f.scale + f.x, b * f.scale + f.y]
    assert.ok(
      target[0] >= 23.99 && target[1] >= 55.99 && target[2] <= 488.01 && target[3] <= 496.01,
      `${c.id}: stage bounds ${target}`,
    )
  }
  characters.push({
    id: c.id,
    itemId: `classical-europe-${c.id}-v1`,
    name: c.name,
    title: c.title,
    displayName: `${c.name} · 古典欧洲 · ${c.title}`,
    price: 300,
    currency: '小鸭币',
    ready: false,
    idleDescription: c.idle,
    states,
  })
  reports.push({
    id: c.id,
    states: 4,
    frames: 32,
    uniformScale: scale,
    bodyContactAnchor: false,
    stableBodyPatchAnchor: false,
    anatomicalLandmarkAnchor: true,
    maximumLandmarkRms: Math.max(...all.map((f) => f.landmark.rms)),
    completeSourceWindows: true,
    artApproved: false,
  })
}
const manifest = {
  version: 4,
  motionMode: 'whole-frame-landmark-aligned',
  series: '古典欧洲',
  draft: true,
  price: 300,
  sourcePixelsModified: false,
  frameMilliseconds: 400,
  characters,
}
writeFileSync(`${design}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n')
writeFileSync(
  `${design}/结构检查.json`,
  JSON.stringify(
    { characters: 7, states: 28, frames: 224, formalCatalogChanged: false, reports },
    null,
    2,
  ) + '\n',
)
console.log(JSON.stringify(reports, null, 2))
