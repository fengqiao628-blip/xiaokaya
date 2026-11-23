import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createHash } from 'node:crypto'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/古典欧洲-七位伙伴')
const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const digest = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
const manifestPath = resolve(design, 'manifest.json')
const source = read(manifestPath)
const approval = read(resolve(design, '商城上架确认-V7.json'))
assert.equal(source.version, 7)
assert.equal(approval.artApproved, true)
assert.equal(approval.sourceManifestSha256, digest(manifestPath))
assert.equal(source.characters.length, 7)
const characters = source.characters.map((c) => {
  assert.equal(c.itemId, `classical-europe-${c.id}-v1`)
  assert.equal(c.price, 300)
  assert.ok(!c.readingRig)
  const states = Object.fromEntries(
    Object.entries(c.states).map(([state, sheet]) => {
      const path = `rewards/classical-europe/v1/${c.id}/${state}.png`
      const original = resolve(design, sheet.path),
        target = resolve(root, 'public', path)
      assert.equal(digest(original), sheet.sha256)
      mkdirSync(dirname(target), { recursive: true })
      if (existsSync(target))
        assert.equal(digest(target), sheet.sha256, 'Existing issued art differs')
      else copyFileSync(original, target)
      assert.equal(digest(target), sheet.sha256)
      assert.equal(sheet.frames.length, sheet.framesPerState)
      return [state, { ...sheet, path }]
    }),
  )
  return { id: c.id, itemId: c.itemId, name: c.name, title: c.title, states }
})
const result = {
  version: 1,
  sourceVersion: 7,
  series: '古典欧洲',
  price: 300,
  approvedAt: approval.approvedAt,
  artApproved: true,
  sourcePixelsModified: false,
  characters,
}
writeFileSync(
  resolve(root, 'src/rewards/classical-europe.manifest.json'),
  JSON.stringify(result, null, 2) + '\n',
)
console.log(
  JSON.stringify({
    characters: characters.length,
    sheets: 28,
    frames: characters
      .flatMap((c) => Object.values(c.states))
      .reduce((n, s) => n + s.frames.length, 0),
    price: 300,
    sourcePixelsModified: false,
  }),
)
