import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { readRgbaPng, box } from './companion-png.mjs'

export function inspectRainyWalk() {
  const root = resolve(import.meta.dirname, '..')
  const design = resolve(root, 'docs/design/雨天散步日-七位伙伴')
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
  const sourceFile = resolve(design, 'manifest.json')
  const source = read(sourceFile)
  const issued = read(resolve(root, 'src/rewards/rainy-walk.manifest.json'))
  const approval = read(resolve(design, '商城上架确认-V2.json'))
  assert.equal(approval.artApproved, true)
  assert.equal(
    approval.sourceManifestSha256,
    createHash('sha256').update(readFileSync(sourceFile)).digest('hex'),
  )
  assert.equal(issued.artApproved, true)
  assert.equal(issued.series, '雨天散步日')
  assert.equal(approval.price, 100)
  assert.equal(issued.sourceVersion, 2)
  assert.equal(issued.price, 100)
  assert.equal(issued.characters.length, 7)
  const files = new Map(),
    sheets = [],
    frames = []
  for (const c of issued.characters) {
    const original = source.characters.find((i) => i.id === c.id)
    assert.equal(c.itemId, original.itemId)
    assert.equal(c.name, original.name)
    assert.equal(c.title, approval.titles[c.id])
    for (const [state, sheet] of Object.entries(c.states)) {
      const approved = original.stateAtlases[state]
      if (!files.has(sheet.path))
        files.set(sheet.path, readRgbaPng(resolve(root, 'public', sheet.path)))
      const image = files.get(sheet.path)
      const sourceHash = createHash('sha256')
        .update(readFileSync(resolve(design, approved.path)))
        .digest('hex')
      assert.equal(image.sha256, sourceHash)
      assert.equal(sheet.sha256, sourceHash)
      assert.equal(image.width, sheet.width)
      assert.equal(image.height, sheet.height)
      assert.equal(sheet.framesPerState, approved.frames.length)
      assert.equal(sheet.columns * sheet.rows, approved.frames.length)
      assert.equal(sheet.duration, approved.duration)
      assert.deepEqual(sheet.frameDurationsMs, approved.frameDurationsMs)
      if (sheet.frameDurationsMs) {
        assert.equal(sheet.frameDurationsMs.length, sheet.frames.length)
        assert.ok(sheet.frameDurationsMs.every((ms) => Number.isFinite(ms) && ms > 0))
        assert.ok(
          Math.abs(sheet.frameDurationsMs.reduce((a, b) => a + b, 0) - sheet.duration * 1000) <
            0.001,
        )
      }
      for (const [index, pose] of sheet.frames.entries()) {
        const expected = approved.frames[index]
        assert.equal(pose.sourceFrame, expected.sourceFrame)
        assert.deepEqual(pose.sourceClip, expected.clip)
        assert.equal(pose.scale, expected.scale)
        const [x, y, w, h] = pose.sourceClip
        assert.ok(x >= 0 && y >= 0 && x + w <= image.width && y + h <= image.height)
        assert.ok(Math.abs(pose.x + x * pose.scale - expected.x) < 0.000001)
        assert.ok(Math.abs(pose.y + y * pose.scale - expected.y) < 0.000001)
        const bounds = box(image, x, y, w, h)
        assert.ok(bounds.opaque > 0)
        assert.ok(expected.x + bounds.left * pose.scale >= 0)
        assert.ok(expected.x + (bounds.right + 1) * pose.scale <= 512)
        assert.ok(expected.y + bounds.top * pose.scale >= 0)
        assert.ok(expected.y + (bounds.bottom + 1) * pose.scale <= 512)
        frames.push({ id: c.id, state, index })
      }
      if (state === 'study') {
        assert.equal(sheet.intro.frames.length, 8)
        assert.deepEqual(sheet.intro.frameDurationsMs, approved.intro.frameDurationsMs)
        assert.equal(new Set([...sheet.frames, ...sheet.intro.frames].map((f) => f.scale)).size, 1)
        for (const [index, pose] of sheet.intro.frames.entries()) {
          const expected = approved.intro.frames[index]
          assert.equal(pose.sourceFrame, expected.sourceFrame)
          assert.deepEqual(pose.sourceClip, expected.clip)
          assert.equal(pose.scale, expected.scale)
          assert.ok(Math.abs(pose.x + pose.sourceClip[0] * pose.scale - expected.x) < 0.000001)
          assert.ok(Math.abs(pose.y + pose.sourceClip[1] * pose.scale - expected.y) < 0.000001)
        }
      } else assert.equal(sheet.intro, undefined)
      sheets.push({ id: c.id, state, path: sheet.path, duration: sheet.duration })
    }
  }
  assert.equal(approval.sourceCostumeVersion, 1)
  assert.equal(approval.preservePandaEyePatches, true)
  assert.equal(approval.preserveCatSingleTail, true)
  const rabbit=issued.characters.find(c=>c.id==='rabbit')
  assert.equal(approval.preserveRabbitHandReturn,true)
  assert.equal(rabbit.states.idle.sha256,approval.rabbitHomeSha256)
  assert.ok(rabbit.states.idle.path.endsWith('/rabbit-home-hand-v2.png'))
  assert.ok(rabbit.states.rest.path.endsWith('/rabbit-base-v1.png'))
  assert.equal(files.size,15)
  assert.equal(frames.length, 252)
  return {
    artApproved: true,
    price: 100,
    sourceVersion: 2,
    characters: 7,
    originalPixelsPreserved: true,
    previewTimingsPreserved: true,
    previewRegistrationPreserved: true,
    approvedCostumeVersion: 1,
    introductoryFrames: 56,
    uniqueFiles: files.size,
    sheets,
    frames,
  }
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const result = inspectRainyWalk()
  console.log(
    JSON.stringify({ ...result, sheets: result.sheets.length, frames: result.frames.length }),
  )
}
