import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readRgbaPng, box } from './companion-png.mjs'

export function inspectMidautumnRabbit(root = resolve('.')) {
  const path = resolve(root, 'public/rewards/midautumn/midautumn-rabbit-v2.png')
  const bytes = readFileSync(path),
    atlas = readRgbaPng(path)
  assert.equal(atlas.width, 4096)
  assert.equal(atlas.height, 2048)
  assert.equal(
    atlas.sha256,
    '7eba329afec6d81a4945d45f8a4d5deb8d0f088e986b1985da2b78ade9595b5c',
    'Attachment bytes changed',
  )
  const states = ['idle', 'study', 'rest', 'celebrate'],
    frames = []
  for (let row = 0; row < 4; row++) {
    const hashes = new Set()
    for (let col = 0; col < 8; col++) {
      const pixels = Buffer.alloc(512 * 512 * 4)
      for (let y = 0; y < 512; y++) {
        const offset = ((row * 512 + y) * atlas.width + col * 512) * 4
        atlas.rgba.copy(pixels, y * 2048, offset, offset + 2048)
      }
      const bounds = box(atlas, col * 512, row * 512, 512, 512)
      assert.ok(
        bounds.left >= 16 && bounds.right <= 495 && bounds.top >= 16 && bounds.bottom <= 495,
        `Clipped ${states[row]}-${col}`,
      )
      assert.ok(Math.abs(bounds.bottom - 468) <= 5, `Baseline shifted ${states[row]}-${col}`)
      let borderAlphaMax = 0
      for (let y = 0; y < 512; y++)
        for (let x = 0; x < 512; x++)
          if (x < 16 || x >= 496 || y < 16 || y >= 496)
            borderAlphaMax = Math.max(borderAlphaMax, pixels[(y * 512 + x) * 4 + 3])
      assert.ok(borderAlphaMax < 8, `Neighbouring frame leakage ${states[row]}-${col}`)
      const sha256 = createHash('sha256').update(pixels).digest('hex')
      hashes.add(sha256)
      frames.push({ state: states[row], frame: col, bounds, borderAlphaMax, sha256 })
    }
    assert.equal(hashes.size, 8, `${states[row]} needs eight distinct frames`)
  }
  return {
    width: 4096,
    height: 2048,
    columns: 8,
    rows: 4,
    framesPerState: 8,
    duration: 3.2,
    bytes: bytes.length,
    sha256: atlas.sha256,
    frames,
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(inspectMidautumnRabbit(), null, 2))
