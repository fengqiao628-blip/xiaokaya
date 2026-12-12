import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { dirname, basename, resolve } from 'node:path'
import { createHash } from 'node:crypto'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/城市小店员-七位伙伴')
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const sourceFile = resolve(design, 'manifest.json')
const source = read(sourceFile)
const approval = read(resolve(design, '商城上架确认-V1.json'))
assert.equal(source.version, 1)
assert.equal(approval.artApproved, true)
assert.equal(approval.price, 100)
assert.equal(approval.seriesName, '城市小店员')
assert.equal(approval.sourceManifestSha256, hash(sourceFile))
assert.equal(source.characters.length, 7)
const characters = source.characters.map((c) => {
  assert.equal(c.itemId, `city-shopkeepers-${c.id}-v1`)
  assert.equal(c.price, null)
  const states = Object.fromEntries(
    Object.entries(c.stateAtlases).map(([state, sheet]) => {
      const original = resolve(design, sheet.path)
      const path = `rewards/city-shopkeepers/v1/${c.id}/${basename(sheet.path)}`
      const target = resolve(root, 'public', path)
      const sha256 = hash(original)
      if (sheet.sha256) assert.equal(sha256, sheet.sha256)
      mkdirSync(dirname(target), { recursive: true })
      if (existsSync(target)) assert.equal(hash(target), sha256, 'Existing issued art differs')
      else copyFileSync(original, target)
      const frames = sheet.frames.map((f) => ({
        sourceFrame: f.sourceFrame,
        sourceClip: f.clip,
        // Canvas preview draws a cropped image at x/y; SVG transforms the whole sheet.
        x: f.x - f.clip[0] * f.scale,
        y: f.y - f.clip[1] * f.scale,
        scale: f.scale,
      }))
      const intro = sheet.intro && {
        frameDurationsMs: sheet.intro.frameDurationsMs,
        frames: sheet.intro.frames.map((f) => ({
          sourceFrame: f.sourceFrame,
          sourceClip: f.clip,
          x: f.x - f.clip[0] * f.scale,
          y: f.y - f.clip[1] * f.scale,
          scale: f.scale,
        })),
      }
      return [
        state,
        {
          path,
          sha256,
          width: sheet.width,
          height: sheet.height,
          columns: sheet.columns ?? frames.length,
          rows: sheet.rows ?? 1,
          framesPerState: frames.length,
          duration: sheet.duration,
          ...(sheet.frameDurationsMs ? { frameDurationsMs: sheet.frameDurationsMs } : {}),
          frames,
          ...(intro ? { intro } : {}),
        },
      ]
    }),
  )
  return {
    id: c.id,
    itemId: c.itemId,
    name: c.name,
    title: approval.titles[c.id],
    descriptions: c.descriptions,
    states,
  }
})
writeFileSync(
  resolve(root, 'src/rewards/city-shopkeepers.manifest.json'),
  JSON.stringify(
    {
      version: 1,
      sourceVersion: 1,
      series: '城市小店员',
      price: 100,
      approvedAt: approval.approvedAt,
      artApproved: true,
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
    frames: characters
      .flatMap((c) => Object.values(c.states))
      .reduce((n, s) => n + s.frames.length, 0),
    price: 100,
    sourcePixelsModified: false,
  }),
)
