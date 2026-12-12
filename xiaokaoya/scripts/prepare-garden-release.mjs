import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'

const root = path.resolve(import.meta.dirname, '..')
const design = 'docs/design/花间小园丁-七位伙伴'
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const write = (file, text) => {
  assert.ok(!fs.existsSync(path.join(root, file)), 'Refuse overwrite ' + file)
  fs.writeFileSync(path.join(root, file), text)
}
const manifest = JSON.parse(read(`${design}/manifest.json`))
assert.equal(manifest.revision, '阿鸭园艺靴 V6')
assert.equal(JSON.parse(read('.runtime/garden-v6/visual-review.json')).passed, true)
assert.equal(JSON.parse(read('.runtime/garden-v6/asset-check.json')).passed, true)
write(
  `${design}/商城上架确认-V6.json`,
  JSON.stringify(
    {
      sourceVersion: 6,
      seriesName: '花间小园丁',
      titles: Object.fromEntries(manifest.characters.map((c) => [c.id, c.title])),
      approvedAt: '2026-12-02',
      artApproved: true,
      price: 100,
      userInstruction: '上架商城并命名吧，费用100币一套',
      sourceManifestSha256: crypto
        .createHash('sha256')
        .update(read(`${design}/manifest.json`))
        .digest('hex'),
      preserveApprovedTimings: true,
      preserveStudyIntroduction: 8,
      preservePandaEyePatches: true,
      preserveCatSingleTail: true,
      preserveQuietClosedEyeRest: true,
      preserveWholeBodyRegistration: true,
      preserveDuckGardeningBoots: true,
    },
    null,
    2,
  ) + '\n',
)

const brand = (text) =>
  text
    .replaceAll('厨师主题-七位伙伴', '花间小园丁-七位伙伴')
    .replaceAll('缤纷小厨房', '花间小园丁')
    .replaceAll('chef', 'garden')
    .replaceAll('Chef', 'Garden')
    .replaceAll('商城上架确认-V2.json', '商城上架确认-V6.json')
write(
  'scripts/promote-garden.mjs',
  brand(read('scripts/promote-chef.mjs'))
    .replaceAll('150', '100')
    .replaceAll('sourceVersion: 2', 'sourceVersion: 6'),
)

let check = brand(read('scripts/check-chef.mjs'))
  .replaceAll('150', '100')
  .replaceAll('issued.sourceVersion, 2', 'issued.sourceVersion, 6')
  .replaceAll('sourceVersion: 2', 'sourceVersion: 6')
  .replace("import { findAtlasCells } from './atlas-registration.ts'\n", '')
const start = check.indexOf('  const panda = issued.characters')
const end = check.indexOf('  assert.equal(frames.length, 252)', start)
assert.ok(start > 0 && end > start)
check =
  check.slice(0, start) +
  `  const duck = issued.characters.find(c => c.id === 'duck')
  assert.equal(approval.preserveDuckGardeningBoots, true)
  assert.ok(duck.states.idle.path.endsWith('/duck-base-boots-v6-alpha.png'))
  assert.ok(duck.states.study.path.endsWith('/duck-study-boots-v6-alpha.png'))
` +
  check.slice(end)
check = check.replace('pandaWinkFramesExcluded: true,', 'approvedDuckBootsPreserved: true,')
write('scripts/check-garden.mjs', check)

let unit = brand(read('tests/unit/chef.test.ts'))
  .replaceAll('fixed 150', 'fixed 100')
  .replaceAll('service.buy(id, 150)', 'service.buy(id, 100)')
  .replace('        150,', '        100,')
  .replace(
    "await service.buy('music-duck-v1', 150)",
    "await service.buy('music-duck-v1', 150)\n    await service.buy('chef-duck-v1', 150)\n    await service.buy('birthday-garden-duck-v1', 150)",
  )
  .replaceAll('toBe(70)', 'toBe(120)')
  .replaceAll('toBe(16)', 'toBe(18)')
  .replace('count()).toBe(9)', 'count()).toBe(11)')
  .replaceAll('0.10.16', 'NEXT_VERSION')
  .replaceAll('0.10.15', '0.10.16')
  .replaceAll('NEXT_VERSION', '0.10.17')
write('tests/unit/garden.test.ts', unit)

let assets = brand(read('tests/unit/chef-assets.test.ts'))
  .replaceAll('V2', 'V6')
  .replaceAll('150', '100')
  .replaceAll('sourceVersion: 2', 'sourceVersion: 6')
  .replaceAll('pandaWinkFramesExcluded: true', 'approvedDuckBootsPreserved: true')
assets = assets.replace(
  'panda both-open home sequence and every companion',
  'duck gardening boots and every companion',
)
const a = assets.indexOf('  const panda = garden.characters.find')
const b = assets.indexOf('  for (const c of garden.characters)', a)
assert.ok(a > 0 && b > a)
assets =
  assets.slice(0, a) +
  `  const duck = garden.characters.find(c => c.id === 'duck')!
  expect(duck.states.idle.path).toContain('duck-base-boots-v6-alpha.png')
  expect(duck.states.study.path).toContain('duck-study-boots-v6-alpha.png')
` +
  assets.slice(b)
write('tests/unit/garden-assets.test.ts', assets)

let e2e = brand(read('tests/e2e/chef.spec.ts'))
  .replaceAll('0.10.16', '0.10.17')
  .replaceAll('150', '100')
  .replaceAll('250', '300')
  .replaceAll('approvedPreviewVersion: 2', 'approvedPreviewVersion: 6')
  .replace(
    'expect(new Set(draws.map((d) => d.clip)).size).toBe(5)',
    'expect(new Set(draws.map((d) => d.clip)).size).toBe(approvedClips.size)',
  )
write('tests/e2e/garden.spec.ts', e2e)

const catalogFile = path.join(root, 'src/rewards/catalog.ts')
let catalog = fs.readFileSync(catalogFile, 'utf8')
assert.ok(!catalog.includes("import garden from './garden.manifest.json'"))
catalog = catalog.replace(
  "import chef from './chef.manifest.json'",
  "import chef from './chef.manifest.json'\nimport garden from './garden.manifest.json'",
)
const insertion = `  ...garden.characters.map((character) => ({
    id: character.itemId,
    name: \`\${character.name} · 花间小园丁 · \${character.title}\`,
    shortName: \`\${character.name} · \${character.title}\`,
    series: '花间小园丁',
    tierLabel: '园丁主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description:
      \`\${character.descriptions.idle} 学习先放好园艺工具，再亲手翻书，休息闭眼小憩，结束自然鼓掌。\` +
      (character.id === 'duck' ? ' 搭配奶油黄短筒园艺靴。' : '') +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
`
catalog = catalog.replace(
  '  ...graduation.characters.map',
  insertion + '  ...graduation.characters.map',
)
fs.writeFileSync(catalogFile, catalog)
const packageFile = path.join(root, 'package.json')
const pkg = JSON.parse(fs.readFileSync(packageFile, 'utf8'))
assert.equal(pkg.version, '0.10.16')
pkg.version = '0.10.17'
fs.writeFileSync(packageFile, JSON.stringify(pkg, null, 2) + '\n')
console.log(
  JSON.stringify({
    approval: true,
    sourceVersion: 6,
    outfits: 7,
    price: 100,
    version: pkg.version,
  }),
)
