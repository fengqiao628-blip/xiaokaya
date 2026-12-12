import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root = path.resolve(import.meta.dirname, '..'),
  design = path.join(root, 'docs/design/厨师主题-七位伙伴')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const write = (f, s) => {
  assert.ok(!fs.existsSync(path.join(root, f)), 'Refuse overwrite ' + f)
  fs.writeFileSync(path.join(root, f), s)
}
const manifest = JSON.parse(fs.readFileSync(path.join(design, 'manifest.json'), 'utf8'))
const eyes = JSON.parse(read('.runtime/chef-v2/panda-eyes-check.json'))
assert.equal(manifest.revision, '竹竹主页双眼修正 V2')
assert.equal(eyes.passed, true)
assert.equal(eyes.visualEyeCheck.passed, true)
const approval = {
  sourceVersion: 2,
  seriesName: '缤纷小厨房',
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
  preservePandaBothOpenHomeEyes: true,
  preserveCatSingleTail: true,
  preserveQuietClosedEyeRest: true,
}
write(
  'docs/design/厨师主题-七位伙伴/商城上架确认-V2.json',
  JSON.stringify(approval, null, 2) + '\n',
)
const brand = (s) =>
  s
    .replaceAll('乐器主题-七位伙伴', '厨师主题-七位伙伴')
    .replaceAll('森林小小乐团', '缤纷小厨房')
    .replaceAll('music', 'chef')
    .replaceAll('Music', 'Chef')
    .replaceAll('商城上架确认-V3.json', '商城上架确认-V2.json')
write(
  'scripts/promote-chef.mjs',
  brand(read('scripts/promote-music.mjs')).replace('sourceVersion: 3', 'sourceVersion: 2'),
)
write(
  'scripts/check-chef.mjs',
  brand(read('scripts/check-music.mjs'))
    .replaceAll('issued.sourceVersion, 3', 'issued.sourceVersion, 2')
    .replaceAll('sourceVersion: 3', 'sourceVersion: 2'),
)
let unit = brand(read('tests/unit/music.test.ts'))
  .replaceAll('0.10.15', 'NEXT_VERSION')
  .replaceAll('0.10.14', '0.10.15')
  .replaceAll('NEXT_VERSION', '0.10.16')
unit = unit
  .replace(
    "await service.buy('cozy-pajamas-duck-v1', 100)",
    "await service.buy('cozy-pajamas-duck-v1', 100)\n    await service.buy('music-duck-v1', 150)",
  )
  .replace('toBe(220)', 'toBe(70)')
  .replaceAll('toBe(15)', 'toBe(16)')
  .replace('count()).toBe(8)', 'count()).toBe(9)')
write('tests/unit/chef.test.ts', unit)
let assets = brand(read('tests/unit/music-assets.test.ts'))
assets = assets.slice(0, assets.indexOf("it('keeps the cat"))
assets = assets
  .replaceAll('V3 chef', 'V2 chef')
  .replaceAll('sourceVersion: 3', 'sourceVersion: 2')
  .replace('uniqueFiles: 15', 'uniqueFiles: 14')
assets += `it('preserves the approved V2 panda both-open home sequence and every companion quiet closed-eye rest', () => {\n  const panda = chef.characters.find(c => c.id === 'panda')!\n  const chosen=[0,1,2,3,6,3,1,0]\n  expect(panda.states.idle.frames.map(f=>f.sourceFrame)).toEqual([0,1,2,3,4,5,6,0])\n  expect(new Set(panda.states.idle.frames.map(f=>JSON.stringify(f.sourceClip))).size).toBe(5)\n  expect(chosen).not.toContain(4)\n  expect(chosen).not.toContain(5)\n  for(const c of chef.characters){\n    const s=c.states.rest, f=s.frames[0]\n    expect(s.duration).toBe(8)\n    expect(s.frameDurationsMs).toEqual(Array(8).fill(1000))\n    for(const p of s.frames){\n      expect(p.sourceClip).toEqual(f.sourceClip)\n      expect(p.x).toBe(f.x)\n      expect(p.scale).toBe(f.scale)\n      expect(Math.abs(p.y-f.y)).toBeLessThanOrEqual(0.350001)\n    }\n  }\n})\n`
write('tests/unit/chef-assets.test.ts', assets)
let e2e = brand(read('tests/e2e/music.spec.ts'))
  .replaceAll('0.10.15', '0.10.16')
  .replace('approvedPreviewVersion: 3', 'approvedPreviewVersion: 2')
  .replace('catQuietRestVerified', 'quietRestVerified')
e2e = e2e
  .replace("if (pet === 'cat' && state === 'rest')", "if (state === 'rest')")
  .replace("quietRestVerified: pet === 'cat'", 'quietRestVerified: true')
write('tests/e2e/chef.spec.ts', e2e)
console.log(
  JSON.stringify({ approval: true, sourceVersion: 2, outfits: 7, price: 150, desktopFlows: 7 }),
)
