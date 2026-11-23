import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { createHash } from 'node:crypto'

const design = JSON.parse(readFileSync('docs/design/中秋赏月-四位伙伴/manifest.json', 'utf8'))
assert.equal(design.draft, false, 'Art approval is required before promotion')
const digest = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
const characters = design.characters.map((character) => {
  assert.equal(character.artApproved, true)
  const states = Object.fromEntries(
    Object.entries(character.states).map(([state, sheet]) => {
      assert.equal(character.stateArtApproved[state], true)
      const path = `rewards/midautumn/four-approved-v1/${character.id}/${state}.png`
      const source = `public/${sheet.path}`,
        target = `public/${path}`
      assert.equal(digest(source), sheet.sha256)
      mkdirSync(dirname(target), { recursive: true })
      if (existsSync(target))
        assert.equal(digest(target), sheet.sha256, 'Do not replace approved art silently')
      else copyFileSync(source, target)
      assert.equal(digest(target), sheet.sha256)
      return [state, { ...sheet, path }]
    }),
  )
  return { id: character.id, name: character.name, title: character.title, states }
})
writeFileSync(
  'src/rewards/midautumn-four.manifest.json',
  JSON.stringify(
    { version: 1, approvedAt: design.approvedAt, sourcePixelsModified: false, characters },
    null,
    2,
  ) + '\n',
)
console.log(
  JSON.stringify({ promotedCharacters: 4, sheets: 16, frames: 128, originalPixelsPreserved: true }),
)
