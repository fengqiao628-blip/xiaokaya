import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readRgbaPng, box } from './companion-png.mjs'

const hashes = {
  'public/rewards/pajamas-duck-v1.png':
    '3dbc85ab24bacc30c3a6fafa74d39901f6b365447cc947302e31d90f0146a047',
  'public/rewards/moon-bedroom-v1.png':
    'ad501633c02dace601474fa261b2db4461d2cb2c2c6f59cce64ab7a63b3f0952',
  'public/rewards/tryon/pajamas-duck-tryon-v1.png':
    '463f8fe56f6e15cc6f51e638c8373c6aa3419e82e8b6808c8850d4ee24ea5b28',
  'public/rewards/tryon/moon-bedroom-tryon-v1.png':
    '8c430af9426494197a895ceddf57148ea84a2e449d45b3620ce7b9fe48b010ef',
}
export function inspectRewardTryon(root = resolve('.')) {
  const files = Object.entries(hashes).map(([path, expected]) => {
    const bytes = readFileSync(resolve(root, path))
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    assert.equal(sha256, expected, `Source bytes changed: ${path}`)
    return { path, sha256, bytes: bytes.length }
  })
  const atlas = readRgbaPng(resolve(root, 'public/rewards/tryon/pajamas-duck-tryon-v1.png'))
  assert.equal(atlas.width, 2048)
  assert.equal(atlas.height, 2048)
  const states = ['idle', 'study', 'rest', 'celebrate']
  const frames = []
  for (let row = 0; row < 4; row++) {
    const unique = new Set()
    for (let column = 0; column < 4; column++) {
      const pixels = Buffer.alloc(512 * 512 * 4)
      for (let y = 0; y < 512; y++) {
        const offset = ((row * 512 + y) * atlas.width + column * 512) * 4
        atlas.rgba.copy(pixels, y * 512 * 4, offset, offset + 512 * 4)
      }
      const frameHash = createHash('sha256').update(pixels).digest('hex')
      unique.add(frameHash)
      const bounds = box(atlas, column * 512, row * 512, 512, 512)
      assert.ok(
        bounds.left >= 16 && bounds.right <= 495 && bounds.top >= 16 && bounds.bottom <= 495,
        `Clipped ${states[row]}-${column}`,
      )
      assert.ok(
        Math.abs(bounds.bottom - 469) <= 2,
        `Inconsistent baseline ${states[row]}-${column}`,
      )
      let borderAlphaMax = 0
      for (let y = 0; y < 512; y++)
        for (let x = 0; x < 512; x++) {
          if (x < 16 || x >= 496 || y < 16 || y >= 496)
            borderAlphaMax = Math.max(borderAlphaMax, pixels[(y * 512 + x) * 4 + 3])
        }
      assert.ok(borderAlphaMax < 8, `Neighbour-frame contamination: ${states[row]}-${column}`)
      frames.push({ state: states[row], frame: column, sha256: frameHash, bounds, borderAlphaMax })
    }
    assert.equal(unique.size, 4, `${states[row]} does not contain four distinct frames`)
  }
  const background = readFileSync(resolve(root, 'public/rewards/tryon/moon-bedroom-tryon-v1.png'))
  assert.equal(background.readUInt32BE(16), 2172)
  assert.equal(background.readUInt32BE(20), 724)
  assert.equal(background[24], 8)
  assert.equal(background[25], 2)
  return {
    originalFilesPreserved: true,
    trialFilesMatchZip: true,
    atlas: { width: 2048, height: 2048, columns: 4, rows: 4 },
    background: { width: 2172, height: 724, colorType: 'RGB' },
    files,
    frames,
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(inspectRewardTryon(), null, 2))
