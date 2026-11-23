import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { readRgbaPng, box } from './companion-png.mjs'

export function inspectClassicalEurope() {
  const root = resolve(import.meta.dirname, '..'),
    design = resolve(root, 'docs/design/古典欧洲-七位伙伴')
  const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
  const source = read(resolve(design, 'manifest.json'))
  const issued = read(resolve(root, 'src/rewards/classical-europe.manifest.json'))
  const approval = read(resolve(design, '商城上架确认-V7.json'))
  assert.equal(approval.artApproved, true)
  assert.equal(
    createHash('sha256')
      .update(readFileSync(resolve(design, 'manifest.json')))
      .digest('hex'),
    approval.sourceManifestSha256,
  )
  assert.equal(issued.artApproved, true)
  assert.equal(issued.price, 300)
  assert.equal(issued.sourceVersion, 7)
  assert.equal(issued.characters.length, 7)
  const frames = [],
    sheets = []
  for (const c of issued.characters) {
    const original = source.characters.find((i) => i.id === c.id)
    assert.equal(c.itemId, original.itemId)
    assert.equal(c.name, original.name)
    assert.equal(c.title, original.title)
    for (const [state, sheet] of Object.entries(c.states)) {
      const approved = original.states[state]
      assert.deepEqual({ ...sheet, path: approved.path }, approved)
      const im = readRgbaPng(resolve(root, 'public', sheet.path))
      assert.equal(im.sha256, approved.sha256)
      assert.equal(im.width, sheet.width)
      assert.equal(im.height, sheet.height)
      assert.equal(sheet.frames.length, sheet.framesPerState)
      assert.equal(sheet.columns * sheet.rows, sheet.framesPerState)
      assert.equal(sheet.duration, 3.2)
      assert.equal(new Set(sheet.frames.map((f) => f.scale)).size, 1)
      for (const [index, f] of sheet.frames.entries()) {
        const [x, y, w, h] = f.sourceClip
        assert.ok(x >= 0 && y >= 0 && x + w <= im.width && y + h <= im.height)
        const b = box(im, x, y, w, h)
        assert.ok(
          b.left >= 2 && b.top >= 2 && b.right <= w - 3 && b.bottom <= h - 3,
          `${c.id}/${state}/${index}: edge`,
        )
        const [l, t, r, d] = f.sourceBounds
        assert.ok(
          l * f.scale + f.x >= 23.99 &&
            r * f.scale + f.x <= 488.01 &&
            t * f.scale + f.y >= 55.99 &&
            d * f.scale + f.y <= 496.01,
        )
        frames.push({ id: c.id, state, index, sourceClip: f.sourceClip })
      }
      sheets.push({
        id: c.id,
        state,
        path: sheet.path,
        hash: im.sha256,
        frames: sheet.frames.length,
      })
    }
  }
  assert.equal(frames.length, 244)
  return {
    artApproved: true,
    sourcePixelsModified: false,
    price: 300,
    characters: 7,
    sheets,
    frames,
  }
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const result = inspectClassicalEurope()
  console.log(
    JSON.stringify({ ...result, sheets: result.sheets.length, frames: result.frames.length }),
  )
}
