import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design='docs/design/城市小店员-七位伙伴',version='0.10.22'
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const create=(f,s)=>{assert.ok(!fs.existsSync(path.join(root,f)),'Refuse overwrite '+f);fs.writeFileSync(path.join(root,f),s)}
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')
const source=JSON.parse(read(design+'/manifest.json'))
assert.equal(source.revision,'小店四态预览 V1');assert.equal(source.characters.length,7)
assert.equal(JSON.parse(read('package.json')).version,'0.10.21')
for(const f of ['playback-check','performance-check','visual-review'])assert.equal(JSON.parse(read('.runtime/city-shopkeepers-v1/'+f+'.json')).passed,true)
const dir=path.join(root,'.runtime/update-'+version);fs.mkdirSync(dir,{recursive:true})
for(const f of ['src/rewards/catalog.ts','package.json','tests/unit/reward-assets.test.ts']){
 const target=path.join(dir,'source-before',f);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,f),target)
}
create(design+'/商城上架确认-V1.json',JSON.stringify({seriesName:'城市小店员',sourceVersion:1,sourceCostumeVersion:1,artApproved:true,approvedAt:'2026-12-04',price:100,userInstruction:'没问题，上架商城，100',sourceManifestSha256:hash(design+'/manifest.json'),titles:Object.fromEntries(source.characters.map(c=>[c.id,c.title])),preserveApprovedTimings:true,preserveStudyIntroduction:8,preservePandaEyePatches:true,preservePandaMatchingEyes:true,preserveCatSingleTail:true,preserveCatEndBook:true,preserveQuietClosedEyeRest:true,preserveWholeBodyRegistration:true},null,2)+'\n')
const brand=s=>s.replaceAll('校园好朋友-七位伙伴','城市小店员-七位伙伴').replaceAll('校园好朋友','城市小店员').replaceAll('campus-friends','city-shopkeepers').replaceAll('campusFriends','cityShopkeepers').replaceAll('CampusFriends','CityShopkeepers')
create('scripts/promote-city-shopkeepers.mjs',brand(read('scripts/promote-campus-friends.mjs')))
create('scripts/check-city-shopkeepers.mjs',brand(read('scripts/check-campus-friends.mjs')))
let assets=read('tests/unit/campus-friends-assets.test.ts').split("it('preserves the approved campus props")[0]
assets=brand(assets).replaceAll('V1 campus','V1 city-shopkeeper')
assets+=`it('retains the approved end book, visible rabbit hands and matching panda-eye selection', () => {
  const byId=Object.fromEntries(garden.characters.map(c=>[c.id,c]))
  expect(byId.cat.states.celebrate.path).toContain('/cat-base-book-v2.png')
  expect(byId.rabbit.states.idle.path).toContain('/rabbit-base-alpha-v2.png')
  expect(byId.panda.states.celebrate.frames[4].sourceClip).toEqual(byId.panda.states.celebrate.frames[1].sourceClip)
})\n`
create('tests/unit/city-shopkeepers-assets.test.ts',assets)
let unit=brand(read('tests/unit/campus-friends.test.ts')).replaceAll('seven campus outfits','seven city-shopkeeper outfits').replaceAll('campus-fund','city-fund').replaceAll('0.10.21','NEXT_VERSION').replaceAll('0.10.20','0.10.21').replaceAll('NEXT_VERSION',version)
unit=unit.replace('i < 130','i < 135').replace('toBe(2600)','toBe(2700)').replace("    await service.buy('rainy-walk-duck-v1', 100)","    await service.buy('rainy-walk-duck-v1', 100)\n    await service.buy('campus-friends-duck-v1', 100)").replace('count()).toBe(14)','count()).toBe(15)').replaceAll('count()).toBe(21)','count()).toBe(22)')
create('tests/unit/city-shopkeepers.test.ts',unit)
create('tests/e2e/city-shopkeepers.spec.ts',brand(read('tests/e2e/campus-friends.spec.ts')).replaceAll('0.10.21',version))
let catalog=read('src/rewards/catalog.ts');assert.ok(!catalog.includes("import cityShopkeepers from './city-shopkeepers.manifest.json'"))
catalog=catalog.replace("import campusFriends from './campus-friends.manifest.json'","import campusFriends from './campus-friends.manifest.json'\nimport cityShopkeepers from './city-shopkeepers.manifest.json'")
const mapping=`  ...cityShopkeepers.characters.map((character) => ({
    id: character.itemId,
    name: \`\${character.name} · 城市小店员 · \${character.title}\`,
    shortName: \`\${character.name} · \${character.title}\`,
    series: '城市小店员',
    tierLabel: '小店主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: \`\${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪鼓掌。\` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
`
assert.ok(catalog.includes('  ...campusFriends.characters.map'))
fs.writeFileSync(path.join(root,'src/rewards/catalog.ts'),catalog.replace('  ...campusFriends.characters.map',mapping+'  ...campusFriends.characters.map'))
const pkg=JSON.parse(read('package.json'));pkg.version=version;fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n')
const contract=read('tests/unit/reward-assets.test.ts');assert.ok(contract.includes('toHaveLength(121)'));fs.writeFileSync(path.join(root,'tests/unit/reward-assets.test.ts'),contract.replace('toHaveLength(121)','toHaveLength(128)'))
const old=path.join(root,'.runtime/update-0.10.21')
const reversion=s=>brand(s).replaceAll('0.10.21','NEXT_VERSION').replaceAll('0.10.20','0.10.21').replaceAll('NEXT_VERSION',version).replaceAll('10\\.21','10\\.22').replaceAll('Campus verification','City shopkeeper verification')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(old,file),path.join(dir,file))
for(const file of ['export-readonly-copy.mjs','install.ps1'])fs.writeFileSync(path.join(dir,file),reversion(fs.readFileSync(path.join(old,file),'utf8')))
create('scripts/verify-city-shopkeepers-shortcuts.ps1',reversion(read('scripts/verify-campus-friends-shortcuts.ps1')))
create('scripts/record-city-shopkeepers-release.mjs',reversion(read('scripts/record-campus-friends-release.mjs')))
let finalize=reversion(read('scripts/finalize-campus-friends-release.mjs'))
finalize=finalize.replace('主页分别领读课本、整理图书、托稳绿植、拧好水壶、接稳篮球、蜡笔画画和放大镜观察手册。学习先安置好随身道具，再扶书和翻页；阿鸭、奶糖与竹竹使用原有课本，桃桃先由双爪接稳同一支蜡笔。休息双眼一致闭合，结束空爪鼓掌。保留糯糯收手时的双爪、奶糖单尾与竹竹睁闭眼时的完整黑眼圈。','主页分别展示面包篮、理齐图书页口、查看购物篮、整理花束包装、抚平包裹标签、展示玩具火车和扶齐彩铅。学习先放稳道具再收爪和翻页，奶糖继续使用原有图书。休息双眼一致闭合，结束空爪鼓掌。保留奶糖鼓掌时膝上的书本、糯糯可见的收爪、竹竹双眼一致的鼓掌姿势与睁闭眼时的完整黑眼圈。')
create('scripts/finalize-city-shopkeepers-release.mjs',finalize)
create(design+'/DESIGN.md','# 城市小店员 · 七位伙伴\n\n服装概念V1与四态预览V1已由用户确认，以每套100币上架。保留各自小店身份动作、道具放稳后的学习入场与右向左翻页、闭眼休息与空爪鼓掌。奶糖保持单尾及鼓掌时膝上原有图书；糯糯收爪可见；竹竹全程保留完整黑眼圈，鼓掌使用双眼一致的完整姿势。\n')
console.log(JSON.stringify({prepared:true,series:'城市小店员',outfits:7,price:100,sourceVersion:1,version}))
