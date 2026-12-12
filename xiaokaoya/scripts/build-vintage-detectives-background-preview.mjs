import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'

const root = path.resolve(import.meta.dirname, '..')
const design = path.join(root, 'docs/design/复古侦探社-七位伙伴')
const target = path.join(design, '背景')
const manifestPath = path.join(design, 'manifest.json')
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
const catalogPath = path.join(root, 'src/rewards/catalog.ts')
assert.equal(hash(catalogPath), manifest.formalCatalogSha256, 'Preview must not change the formal catalog')
const files = [...new Set(manifest.characters.flatMap(c => Object.values(c.stateAtlases).map(s => s.path)))]
const images = Object.fromEntries(files.map(file => {
  const source = path.join(design, file)
  for (const c of manifest.characters) for (const sheet of Object.values(c.stateAtlases)) {
    if (sheet.path === file) assert.equal(hash(source), sheet.sha256, `${file}: approved source changed`)
  }
  return [file, 'data:image/png;base64,' + fs.readFileSync(source).toString('base64')]
}))
const painting = path.join(target, '暖灯侦探事务所-无花版V2.png')
const recordPath = path.join(target, '背景设计与提示词-V2.json')
const record = JSON.parse(fs.readFileSync(recordPath, 'utf8').replace(/^\uFEFF/, ''))
const background = 'data:image/png;base64,' + fs.readFileSync(painting).toString('base64')
const payload = {manifest, images, background}
let html = fs.readFileSync(path.join(root, 'scripts/art-preview/vintage-detectives-background.html'), 'utf8')
assert.ok(html.includes('/*DETECTIVE_BACKGROUND_DATA*/'))
html = html.replace('/*DETECTIVE_BACKGROUND_DATA*/', `window.detectiveBackgroundData=${JSON.stringify(payload).replaceAll('<', '\\u003c')};`)
const preview = path.join(target, '暖灯侦探事务所-动态预览-V2.html')
fs.writeFileSync(preview, html)
Object.assign(record, {
  sha256: hash(painting),
  previewPath: preview,
  previewSelfContained: true,
  sourceManifestSha256: hash(manifestPath),
  formalCatalogSha256: hash(catalogPath),
  approvedStates: 28,
  approvedSourceAtlases: files.length,
  userApprovedBackground: false,
  published: false,
})
fs.writeFileSync(recordPath, JSON.stringify(record, null, 2) + '\n')
console.log(JSON.stringify({preview, painting, recordPath, sourceAtlases: files.length, bytes: Buffer.byteLength(html), published: false}, null, 2))
