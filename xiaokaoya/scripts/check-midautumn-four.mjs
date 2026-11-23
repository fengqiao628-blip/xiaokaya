import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readRgbaPng, box } from './companion-png.mjs'
export function inspectMidautumnFour() {
  const manifest = JSON.parse(readFileSync('src/rewards/midautumn-four.manifest.json', 'utf8'))
  let frameCount = 0
  for (const character of manifest.characters) {
    const scales = new Set()
    assert.deepEqual(Object.keys(character.states), ['idle', 'study', 'rest', 'celebrate'])
    for (const sheet of Object.values(character.states)) {
      const image = readRgbaPng(`public/${sheet.path}`)
      assert.equal(image.sha256, sheet.sha256)
      assert.equal(image.width, sheet.width)
      assert.equal(image.height, sheet.height)
      assert.equal(sheet.frames.length, 8)
      assert.equal(sheet.duration, 3.2)
      assert.equal(sheet.columns, 4)
      assert.equal(sheet.rows, 2)
      for (const pose of sheet.frames) {
        const [x, y, w, h] = pose.sourceClip,
          b = box(image, x, y, w, h)
        assert.ok(b.left > 3 && b.top > 3 && b.right < w - 4 && b.bottom < h - 4)
        const bounds = [x + b.left, y + b.top, x + b.right, y + b.bottom]
        assert.ok(
          bounds[0] * pose.scale + pose.x >= 23.99 && bounds[1] * pose.scale + pose.y >= 55.99,
        )
        assert.ok(
          bounds[2] * pose.scale + pose.x <= 488.01 && bounds[3] * pose.scale + pose.y <= 496.01,
        )
        assert.ok(Math.abs(pose.anchor * pose.scale + pose.x - 256) < 0.001)
        assert.ok(Math.abs(pose.baseline * pose.scale + pose.y - 472) < 0.001)
        scales.add(pose.scale)
        frameCount++
      }
    }
    assert.equal(scales.size, 1)
  }
  assert.equal(frameCount, 128)
  const draft = JSON.parse(readFileSync('docs/design/中秋赏月-四位伙伴/manifest.json', 'utf8'))
  for (const character of manifest.characters)
    for (const [state, sheet] of Object.entries(character.states)) {
      const approved = draft.characters.find((c) => c.id === character.id)
      assert.equal(approved.stateArtApproved[state], true)
      assert.equal(sheet.sha256, approved.states[state].sha256)
    }
  return {
    characters: 4,
    sheets: 16,
    frames: frameCount,
    approvedAt: manifest.approvedAt,
    approvedSourcesMatch: true,
    completePoses: true,
    uniformScalePerCompanion: true,
    fixedAnchors: true,
  }
}
