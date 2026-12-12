import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root = path.resolve(import.meta.dirname, '..'),
  design = 'docs/design/CPA通关奖励-七位伙伴'
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const write = (f, s) => {
  assert.ok(!fs.existsSync(path.join(root, f)), 'Refuse overwrite ' + f)
  fs.writeFileSync(path.join(root, f), s)
}
const source = JSON.parse(read(design + '/manifest.json'))
assert.equal(source.characters.length, 7)
assert.equal(JSON.parse(read('.runtime/cpa-honor-v1/playback-check.json')).passed, true)
assert.equal(JSON.parse(read('.runtime/cpa-honor-v1/visual-review.json')).passed, true)
write(
  design + '/通关礼配置确认-V1.json',
  JSON.stringify(
    {
      seriesName: '星曜荣誉殿堂',
      artApproved: true,
      approvedAt: '2026-12-02',
      price: null,
      giftOnly: true,
      unlockGate: 'cpa-all-passed',
      bundleSize: 7,
      requiredSubjectIds: [
        ...Array.from({ length: 6 }, (_, i) => `cpa-${i + 1}`),
        'cpa-comprehensive',
      ],
      crossYear: true,
      permanent: true,
      userRequest: '请给7套服装命名，并作为cpa考试的通过奖励上架小程序',
      sourceManifestSha256: crypto
        .createHash('sha256')
        .update(read(design + '/manifest.json'))
        .digest('hex'),
      titles: Object.fromEntries(source.characters.map((c) => [c.id, c.title])),
      preservePandaEyePatches: true,
      preserveCatSingleTail: true,
      preserveStudyIntroduction: 8,
      preservePigEntrySelection: true,
    },
    null,
    2,
  ) + '\n',
)
const brand = (s) =>
  s
    .replaceAll('毕业学士服-七位伙伴', 'CPA通关奖励-七位伙伴')
    .replaceAll('星光毕业季', '星曜荣誉殿堂')
    .replaceAll('tax-all-passed', 'cpa-all-passed')
    .replaceAll('graduation-', 'cpa-honor-')
    .replaceAll('rewards/graduation/', 'rewards/cpa-honor/')
    .replaceAll('graduation.manifest', 'cpa-honor.manifest')
    .replaceAll('inspectGraduation', 'inspectCpaHonor')
write(
  'scripts/promote-cpa-honor.mjs',
  brand(read('scripts/promote-graduation.mjs')).replace('introFrames: 28', 'introFrames: 56'),
)
write(
  'scripts/check-cpa-honor.mjs',
  brand(read('scripts/check-graduation.mjs'))
    .replace('sheet.intro.frames.length, 4', 'sheet.intro.frames.length, 8')
    .replace('introductoryFrames: 28', 'introductoryFrames: 56'),
)
let catalog = read('src/rewards/catalog.ts')
assert.ok(!catalog.includes("import cpaHonor from './cpa-honor.manifest.json'"))
catalog = catalog.replace(
  "import graduation from './graduation.manifest.json'",
  "import graduation from './graduation.manifest.json'\nimport cpaHonor from './cpa-honor.manifest.json'",
)
const mapping = `  ...cpaHonor.characters.map((character) => ({
    id: character.itemId,
    name: \`\${character.name} · 星曜荣誉殿堂 · \${character.title}\`,
    shortName: \`\${character.name} · \${character.title}\`,
    series: '星曜荣誉殿堂',
    tierLabel: 'CPA全科通关礼',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    pool: ['graduation' as const],
    unlockGate: 'cpa-all-passed' as const,
    description: \`\${character.descriptions.idle} CPA专业六科及综合阶段正式通过后，一次免费领取七套，永久拥有。\` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
`
catalog = catalog.replace(
  '  ...graduation.characters.map',
  mapping + '  ...graduation.characters.map',
)
fs.writeFileSync(path.join(root, 'src/rewards/catalog.ts'), catalog)
const pkg = JSON.parse(read('package.json'))
assert.equal(pkg.version, '0.10.17')
pkg.version = '0.10.18'
fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(pkg, null, 2) + '\n')
let test = read('tests/e2e/graduation.spec.ts')
  .replaceAll(
    '../../src/rewards/graduation.manifest.json',
    '../../src/rewards/cpa-honor.manifest.json',
  )
  .replaceAll('graduation-gift', 'cpa-honor-gift')
  .replaceAll('0.10.14', '0.10.18')
  .replaceAll('税务师', 'CPA')
  .replaceAll('星光毕业季', '星曜荣誉殿堂')
  .replaceAll('晴空初章', '曙光领航')
  .replaceAll('学士服', '荣誉礼服')
test = test.replace(
  "const names = ['税法（一）', '税法（二）', '涉税服务实务', '涉税服务相关法律', '财务与会计']",
  "const names = ['会计', '审计', '财务成本管理', '公司战略与风险管理', '经济法', '税法', '职业能力综合测试']",
)
test = test
  .replaceAll('已通过 0/5 科', '专业阶段 0/6 科 · 综合阶段待通过')
  .replaceAll('还差 5 科，继续加油', '专业阶段还差 6 科，继续加油')
  .replaceAll('names.slice(0, 4)', 'names.slice(0, 6)')
  .replaceAll('已通过 4/5 科', '专业阶段 6/6 科 · 综合阶段待通过')
  .replaceAll('还差 1 科，继续加油', '综合阶段通过后领取')
  .replaceAll('setResult(names[4]', 'setResult(names[6]')
  .replaceAll('已通过 5/5 科', '专业阶段 6/6 科 · 综合阶段已通过')
  .replaceAll('requiredPasses: 5', 'requiredPasses: 7')
  .replaceAll("test('tax graduation gift:", "test('CPA honor gift:")
test = test.replace(
  "sheet.duration * 1000 + (state === 'study' ? 1700 : 0) + 450",
  "sheet.duration * 1000 + (state === 'study' ? c.states.study.intro.frameDurationsMs.reduce((a,b)=>a+b,0) : 0) + 450",
)
test = test.replace(
  "          'intro:3',\n",
  "          'intro:3',\n          'intro:4',\n          'intro:5',\n          'intro:6',\n          'intro:7',\n",
)
test = test.replace(
  "    await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption(c.id)",
  "    if (await page.getByRole('button', { name: '筛选商品', exact: true }).isVisible()) await page.getByRole('button', { name: '筛选商品', exact: true }).click()\n    await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption(c.id)",
)
write('tests/e2e/cpa-honor.spec.ts', test)
let tax = read('tests/e2e/graduation.spec.ts')
  .replace(
    "const dir = '.runtime/graduation-gift-0.10.14'",
    "const dir = '.runtime/tax-graduation-regression-0.10.18'",
  )
  .replace("version: '0.10.14'", "version: '0.10.18'")
tax = tax.replace(
  "    await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption(c.id)",
  "    if (await page.getByRole('button', { name: '筛选商品', exact: true }).isVisible()) await page.getByRole('button', { name: '筛选商品', exact: true }).click()\n    await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption(c.id)",
)
fs.writeFileSync(path.join(root, 'tests/e2e/graduation.spec.ts'), tax)
console.log(JSON.stringify({ prepared: true, giftOnly: true, outfits: 7, version: pkg.version }))
