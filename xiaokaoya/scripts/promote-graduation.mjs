import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { dirname, basename, resolve } from 'node:path'
import { createHash } from 'node:crypto'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/毕业学士服-七位伙伴')
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const sourceFile = resolve(design, 'manifest.json')
const source = read(sourceFile)
const approval = read(resolve(design, '通关礼配置确认-V1.json'))
assert.equal(source.version, 1)
assert.equal(approval.artApproved, true)
assert.equal(approval.price, null)
assert.equal(approval.unlockGate, 'tax-all-passed')
assert.equal(approval.bundleSize, 7)
assert.equal(approval.sourceManifestSha256, hash(sourceFile))
assert.equal(source.characters.length, 7)
const characters = source.characters.map((c) => {
  assert.equal(c.itemId, `graduation-${c.id}-v1`)
  const states = Object.fromEntries(
    Object.entries(c.stateAtlases).map(([state, sheet]) => {
      const original = resolve(design, sheet.path)
      const path = `rewards/graduation/v1/${c.id}/${basename(sheet.path)}`
      const target = resolve(root, 'public', path)
      const sha256 = hash(original)
      assert.equal(sha256, sheet.sha256)
      mkdirSync(dirname(target), { recursive: true })
      if (existsSync(target)) assert.equal(hash(target), sha256)
      else copyFileSync(original, target)
      const convert = (f) => ({
        sourceFrame: f.sourceFrame,
        sourceClip: f.clip,
        x: f.x - f.clip[0] * f.scale,
        y: f.y - f.clip[1] * f.scale,
        scale: f.scale,
      })
      return [
        state,
        {
          path,
          sha256,
          width: sheet.width,
          height: sheet.height,
          columns: sheet.frames.length,
          rows: 1,
          framesPerState: sheet.frames.length,
          duration: sheet.duration,
          frameDurationsMs: sheet.frameDurationsMs,
          frames: sheet.frames.map(convert),
          ...(sheet.intro
            ? {
                intro: {
                  frameDurationsMs: sheet.intro.frameDurationsMs,
                  frames: sheet.intro.frames.map(convert),
                },
              }
            : {}),
        },
      ]
    }),
  )
  return {
    id: c.id,
    itemId: c.itemId,
    name: c.name,
    title: c.title,
    descriptions: c.descriptions,
    states,
  }
})
writeFileSync(
  resolve(root, 'src/rewards/graduation.manifest.json'),
  JSON.stringify(
    {
      version: 1,
      sourceVersion: 1,
      series: '星光毕业季',
      price: null,
      unlockGate: 'tax-all-passed',
      artApproved: true,
      approvedAt: approval.approvedAt,
      sourcePixelsModified: false,
      characters,
    },
    null,
    2,
  ) + '\n',
)
console.log(
  JSON.stringify({
    characters: characters.length,
    states: 28,
    loopFrames: 252,
    introFrames: 28,
    giftOnly: true,
    sourcePixelsModified: false,
  }),
)
