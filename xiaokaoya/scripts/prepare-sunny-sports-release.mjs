import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'), design='docs/design/晴日运动会-七位伙伴'
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const create=(f,s)=>{assert.ok(!fs.existsSync(path.join(root,f)),'Refuse overwrite '+f);fs.writeFileSync(path.join(root,f),s)}
const hash=f=>crypto.createHash('sha256').update(read(f)).digest('hex')
const source=JSON.parse(read(design+'/manifest.json'))
assert.equal(source.characters.length,7)
assert.equal(source.revision,'运动四态预览 V1')
for(const f of ['playback-check','performance-check','visual-review'])assert.equal(JSON.parse(read('.runtime/sunny-sports-v1/'+f+'.json')).passed,true)
create(design+'/商城上架确认-V1.json',JSON.stringify({seriesName:'晴日运动会',sourceVersion:1,artApproved:true,approvedAt:'2026-12-03',price:100,userInstruction:'可以，给服装命名并上架程序，100币一套',titles:Object.fromEntries(source.characters.map(c=>[c.id,c.title])),sourceManifestSha256:hash(design+'/manifest.json'),preserveApprovedTimings:true,preserveStudyIntroduction:8,preservePandaEyePatches:true,preserveCatSingleTail:true,preserveQuietClosedEyeRest:true,preserveWholeBodyRegistration:true,sourceCostumeVersion:1},null,2)+'\n')
const brand=s=>s.replaceAll('花间小园丁-七位伙伴','晴日运动会-七位伙伴').replaceAll('花间小园丁','晴日运动会').replaceAll('garden.manifest','sunny-sports.manifest').replaceAll('rewards/garden/','rewards/sunny-sports/').replaceAll('商城上架确认-V6','商城上架确认-V1').replaceAll('inspectGarden','inspectSunnySports')
create('scripts/promote-sunny-sports.mjs',brand(read('scripts/promote-garden.mjs')).replace('`garden-${c.id}-v1`','`sunny-sports-${c.id}-v1`').replace('sourceVersion: 6','sourceVersion: 1'))
let check=brand(read('scripts/check-garden.mjs')).replaceAll('issued.sourceVersion, 6','issued.sourceVersion, 1').replaceAll('sourceVersion: 6','sourceVersion: 1')
const a=check.indexOf('  const duck = issued.characters.find'),b=check.indexOf('  assert.equal(frames.length, 252)',a)
assert.ok(a>0&&b>a)
check=check.slice(0,a)+`  assert.equal(approval.sourceCostumeVersion, 1)\n  assert.equal(approval.preservePandaEyePatches, true)\n  assert.equal(approval.preserveCatSingleTail, true)\n`+check.slice(b)
create('scripts/check-sunny-sports.mjs',check.replace('approvedDuckBootsPreserved: true,','approvedCostumeVersion: 1,'))
let unit=read('tests/unit/garden.test.ts').replaceAll('seven garden outfits','seven sports outfits').replaceAll('`garden-${c}-v1`','`sunny-sports-${c}-v1`').replaceAll('`garden-${pet}-v1`','`sunny-sports-${pet}-v1`').replaceAll("'garden-duck-v1'","'sunny-sports-duck-v1'").replaceAll('garden-fund','sports-fund').replaceAll('0.10.17','NEW_VERSION').replaceAll('0.10.16','0.10.18').replaceAll('NEW_VERSION','0.10.19')
unit=unit.replace("    await service.buy('birthday-garden-duck-v1', 150)","    await service.buy('birthday-garden-duck-v1', 150)\n    await service.buy('garden-duck-v1', 100)").replaceAll('toBe(120)','toBe(20)').replaceAll('toBe(18)','toBe(19)').replace('count()).toBe(11)','count()).toBe(12)')
create('tests/unit/sunny-sports.test.ts',unit)
let assets=brand(read('tests/unit/garden-assets.test.ts')).replaceAll('check-garden','check-sunny-sports').replaceAll('V6 garden','V1 sports').replaceAll('sourceVersion: 6','sourceVersion: 1').replaceAll('approvedDuckBootsPreserved: true','approvedCostumeVersion: 1')
const c=assets.indexOf("it('preserves the approved V6"), d=assets.indexOf('  for (const c of garden.characters)',c)
assert.ok(c>0&&d>c)
assets=assets.slice(0,c)+"it('preserves the V1 sports identity and every companion quiet closed-eye rest', () => {\n"+assets.slice(d)
create('tests/unit/sunny-sports-assets.test.ts',assets)
let e2e=brand(read('tests/e2e/garden.spec.ts')).replaceAll('0.10.17','0.10.19').replaceAll('garden-published','sunny-sports-published').replaceAll('`garden-${pet}-','`sunny-sports-${pet}-').replaceAll('approvedPreviewVersion: 6','approvedPreviewVersion: 1')
create('tests/e2e/sunny-sports.spec.ts',e2e)
let catalog=read('src/rewards/catalog.ts')
assert.ok(!catalog.includes("import sunnySports from './sunny-sports.manifest.json'"))
catalog=catalog.replace("import cpaHonor from './cpa-honor.manifest.json'","import cpaHonor from './cpa-honor.manifest.json'\nimport sunnySports from './sunny-sports.manifest.json'")
const mapping=`  ...sunnySports.characters.map((character) => ({
    id: character.itemId,
    name: \`\${character.name} · 晴日运动会 · \${character.title}\`,
    shortName: \`\${character.name} · \${character.title}\`,
    series: '晴日运动会',
    tierLabel: '运动主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: \`\${character.descriptions.idle} 学习先放好运动器材，再亲手翻书，休息闭眼小憩，结束自然鼓掌。\` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
`
assert.ok(catalog.includes('  ...cpaHonor.characters.map'))
fs.writeFileSync(path.join(root,'src/rewards/catalog.ts'),catalog.replace('  ...cpaHonor.characters.map',mapping+'  ...cpaHonor.characters.map'))
const pkg=JSON.parse(read('package.json'));assert.equal(pkg.version,'0.10.18');pkg.version='0.10.19'
fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n')
console.log(JSON.stringify({prepared:true,series:'晴日运动会',outfits:7,price:100,version:pkg.version}))
