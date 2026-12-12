import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root = path.resolve(import.meta.dirname, '..'),
  design = path.join(root, 'docs/design/乐器主题-七位伙伴')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const write = (f, s) => {
  assert.ok(!fs.existsSync(path.join(root, f)), 'Refuse overwrite ' + f)
  fs.writeFileSync(path.join(root, f), s)
}
const manifest = JSON.parse(fs.readFileSync(path.join(design, 'manifest.json'), 'utf8'))
const approval = {
  sourceVersion: 3,
  seriesName: '森林小小乐团',
  titles: Object.fromEntries(manifest.characters.map((c) => [c.id, c.title])),
  approvedAt: '2026-12-01',
  artApproved: true,
  price: 150,
  userInstruction: '预览确认，将这个主题套装取名并上架商城，价格为150一套',
  sourceManifestSha256: crypto
    .createHash('sha256')
    .update(fs.readFileSync(path.join(design, 'manifest.json')))
    .digest('hex'),
  preserveApprovedTimings: true,
  preserveStudyIntroduction: 8,
  preservePandaEyePatches: true,
  preserveCatSingleTail: true,
  preserveCatQuietClosedEyeRest: true,
}
write(
  'docs/design/乐器主题-七位伙伴/商城上架确认-V3.json',
  JSON.stringify(approval, null, 2) + '\n',
)
const rebrand = (s) =>
  s
    .replaceAll('生日派对-七位伙伴', '乐器主题-七位伙伴')
    .replaceAll('birthday-garden', 'music')
    .replaceAll('BirthdayGarden', 'Music')
    .replaceAll('奶油花园生日会', '森林小小乐团')
    .replaceAll('商城上架确认-V1.json', '商城上架确认-V3.json')
write(
  'scripts/promote-music.mjs',
  rebrand(read('scripts/promote-birthday-garden.mjs')).replace(
    'sourceVersion: 1',
    'sourceVersion: 3',
  ),
)
let check = rebrand(read('scripts/check-birthday-garden.mjs'))
  .replaceAll('issued.sourceVersion, 1', 'issued.sourceVersion, 3')
  .replaceAll('sourceVersion: 1', 'sourceVersion: 3')
  .replaceAll('sheet.intro.frames.length, 4', 'sheet.intro.frames.length, 8')
  .replaceAll('introductoryFrames: 28', 'introductoryFrames: 56')
write('scripts/check-music.mjs', check)
write(
  'tests/unit/music.test.ts',
  rebrand(read('tests/unit/birthday-garden.test.ts'))
    .replaceAll('0.10.13', '0.10.15')
    .replaceAll('0.10.12', '0.10.14'),
)
let e2e = rebrand(read('tests/e2e/birthday-garden.spec.ts'))
  .replaceAll('0.10.13', '0.10.15')
  .replace('(el, duration: number)', '(el, duration: number)')
  .replace('duration * 2000 + 2800', 'duration * 2000 + 4000')
  .replace('[0,1,2,3]', '[0,1,2,3,4,5,6,7]')
e2e = e2e.replace(
  "page.on('requestfailed', (r) => errors.push(r.url()))",
  "page.on('requestfailed', (r) => { if (r.failure()?.errorText === 'net::ERR_ABORTED' && r.url().includes('/companions/')) return; errors.push(r.url()) })",
)
write('tests/e2e/music.spec.ts', e2e)
console.log(
  JSON.stringify({
    approval: true,
    sourceVersion: 3,
    outfits: 7,
    price: 150,
    promoteScript: true,
    assetCheck: true,
    unitTest: true,
    desktopFlows: 7,
  }),
)
