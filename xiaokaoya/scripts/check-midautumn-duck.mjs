import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { readRgbaPng, box } from './companion-png.mjs'

export function inspectDuckPreview(file) {
  const data = readFileSync(file)
  assert.match(data.subarray(0, 6).toString(), /^GIF8[79]a$/)
  const width = data.readUInt16LE(6),
    height = data.readUInt16LE(8),
    delays = []
  let offset = 13 + (data[10] & 128 ? 3 * 2 ** ((data[10] & 7) + 1) : 0),
    frames = 0
  const skipBlocks = () => {
    while (data[offset]) {
      const length = data[offset++]
      offset += length
    }
    offset++
  }
  while (offset < data.length) {
    const block = data[offset++]
    if (block === 0x3b) break
    if (block === 0x21) {
      const label = data[offset++]
      if (label === 0xf9) delays.push(data.readUInt16LE(offset + 2) * 10)
      skipBlocks()
    } else if (block === 0x2c) {
      const flags = data[offset + 8]
      offset += 9 + (flags & 128 ? 3 * 2 ** ((flags & 7) + 1) : 0)
      offset++ // LZW minimum code size
      skipBlocks()
      frames++
    } else throw Error(`Unexpected GIF block ${block}`)
  }
  assert.equal(frames, 8)
  assert.deepEqual(delays, Array(8).fill(400))
  return { width, height, frames, frameMilliseconds: delays, duration: 3.2 }
}

export function inspectDuckStudyReading(root = resolve('.')) {
  const image = readRgbaPng(
    resolve(root, 'public/rewards/midautumn/midautumn-duck-study-hand-v4.png'),
  )
  assert.equal(image.width, 1774)
  assert.equal(image.height, 887)
  const w = image.width / 4,
    h = image.height / 2,
    frames = []
  let edgePixels = 0
  for (let i = 0; i < 8; i++) {
    const x0 = (i % 4) * w,
      y0 = Math.floor(i / 4) * h,
      bounds = box(image, x0, y0, w, h),
      head = box(image, x0, y0, w, h, true)
    assert.ok(
      bounds.left >= 4 && bounds.top >= 4 && bounds.right < w - 4 && bounds.bottom < h - 4,
      `Incomplete pose ${i + 1}`,
    )
    for (let y = Math.ceil(y0); y < y0 + h; y++)
      for (let x = Math.ceil(x0); x < x0 + w; x++)
        if (
          (x - x0 < 4 || x - x0 >= w - 4 || y - y0 < 4 || y - y0 >= h - 4) &&
          image.rgba[(y * image.width + x) * 4 + 3] >= 8
        )
          edgePixels++
    frames.push({
      frame: i,
      row: Math.floor(i / 4) + 1,
      column: (i % 4) + 1,
      bounds,
      head,
      headCenter: (head.left + head.right) / 2,
    })
  }
  assert.equal(edgePixels, 0)
  const range = (values) => Math.max(...values) - Math.min(...values),
    headHorizontalDrift = range(frames.map((f) => f.headCenter)),
    baselineDrift = range(frames.map((f) => f.bounds.bottom))
  assert.ok(headHorizontalDrift <= 2, 'Head slides between poses')
  assert.ok(baselineDrift <= 2, 'Seated baseline slides between poses')
  return {
    width: image.width,
    height: image.height,
    sha256: image.sha256,
    columns: 4,
    rows: 2,
    frames,
    edgePixels,
    headHorizontalDrift,
    baselineDrift,
    handDrawnPageTurn: true,
  }
}

/** Structural acceptance and honest diagnostics; known art defects are never hidden. */
export function inspectMidautumnDuck(root = resolve('.')) {
  const file = resolve(root, 'public/rewards/midautumn/midautumn-duck-v2.png'),
    atlas = readRgbaPng(file)
  assert.equal(atlas.width, 4096)
  assert.equal(atlas.height, 2048)
  assert.equal(readFileSync(file)[25], 6, 'An RGBA PNG is required')
  const frames = []
  for (const [row, state] of ['idle', 'study', 'rest', 'celebrate'].entries()) {
    const distinct = new Set()
    for (let col = 0; col < 8; col++) {
      const pixels = Buffer.alloc(512 * 512 * 4)
      let borderPixels = 0,
        redYellowPixels = 0,
        transparentPixels = 0,
        hiddenRedYellowPixels = 0
      for (let y = 0; y < 512; y++) {
        const offset = ((row * 512 + y) * atlas.width + col * 512) * 4
        atlas.rgba.copy(pixels, y * 2048, offset, offset + 2048)
        for (let x = 0; x < 512; x++) {
          const p = offset + x * 4,
            [r, g, b, a] = atlas.rgba.subarray(p, p + 4)
          if (a === 0) transparentPixels++
          if (a >= 8 && (x < 16 || x >= 496 || y < 16 || y >= 496)) borderPixels++
          if (a >= 8 && r > 240 && b < 32 && (g < 32 || g > 240)) redYellowPixels++
          if (a < 8 && r > 240 && b < 32 && (g < 32 || g > 240)) hiddenRedYellowPixels++
        }
      }
      assert.ok(transparentPixels > 0, `${state}-${col + 1} has no transparency`)
      const hash = createHash('sha256').update(pixels).digest('hex')
      distinct.add(hash)
      frames.push({
        state,
        row: row + 1,
        column: col + 1,
        viewBox: `${col * 512} ${row * 512} 512 512`,
        bounds: box(atlas, col * 512, row * 512, 512, 512),
        transparentPixels,
        borderPixels,
        redYellowPixels,
        hiddenRedYellowPixels,
        sha256: hash,
      })
    }
    assert.equal(distinct.size, 8, `${state} needs eight distinct frames`)
  }
  return {
    width: 4096,
    height: 2048,
    columns: 8,
    rows: 4,
    framesPerState: 8,
    frameMilliseconds: 400,
    duration: 3.2,
    sha256: atlas.sha256,
    frames,
    structuralChecksPassed: true,
    artApproved: false,
    findings: [
      'Study artwork is cropped inside cells; see the visual issue report.',
      'Hidden RGB contamination must be distinguished from visible alpha fringes; inspect light/dark composites.',
    ],
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(inspectMidautumnDuck(), null, 2))
