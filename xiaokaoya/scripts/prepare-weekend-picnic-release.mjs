import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design='docs/design/周末野餐团-七位伙伴',version='0.10.23'
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'')
const create=(f,s)=>{assert.ok(!fs.existsSync(path.join(root,f)),'Refuse overwrite '+f);fs.writeFileSync(path.join(root,f),f.endsWith('.ps1')?'\uFEFF'+s:s)}
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')
const source=JSON.parse(read(design+'/manifest.json'))
assert.equal(source.revision,'野餐四态预览 V1');assert.equal(source.characters.length,7)
assert.equal(JSON.parse(read(design+'/动作配置与提示词.json')).sourceDesignVersion,5)
assert.equal(JSON.parse(read('package.json')).version,'0.10.22')
for(const f of ['playback-check','performance-check','visual-review'])assert.equal(JSON.parse(read('.runtime/weekend-picnic-v1/'+f+'.json')).passed,true)
const dir=path.join(root,'.runtime/update-'+version);fs.mkdirSync(dir,{recursive:true})
for(const f of ['src/rewards/catalog.ts','package.json','tests/unit/reward-assets.test.ts']){
 const target=path.join(dir,'source-before',f);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,f),target)
}
create(design+'/商城上架确认-V1.json',JSON.stringify({seriesName:'周末野餐团',sourceVersion:1,sourceCostumeVersion:5,artApproved:true,approvedAt:'2026-12-04',price:100,userInstruction:'帮忙给上线商城，100一套',sourceManifestSha256:hash(design+'/manifest.json'),titles:Object.fromEntries(source.characters.map(c=>[c.id,c.title])),preserveApprovedTimings:true,preserveStudyIntroduction:8,preservePandaEyePatches:true,preserveCatSingleTail:true,preserveQuietClosedEyeRest:true,preserveWholeBodyRegistration:true},null,2)+'\n')
const brand=s=>s.replaceAll('城市小店员-七位伙伴','周末野餐团-七位伙伴').replaceAll('城市小店员','周末野餐团').replaceAll('city-shopkeepers','weekend-picnic').replaceAll('cityShopkeepers','weekendPicnic').replaceAll('CityShopkeepers','WeekendPicnic')
const reversion=s=>brand(s).replaceAll('0.10.22','NEXT_VERSION').replaceAll('0.10.21','0.10.22').replaceAll('NEXT_VERSION',version).replaceAll('10\\.22','10\\.23').replaceAll('City shopkeeper verification','Weekend picnic verification')
create('scripts/promote-weekend-picnic.mjs',brand(read('scripts/promote-city-shopkeepers.mjs')))
let check=brand(read('scripts/check-city-shopkeepers.mjs')).replace('approval.sourceCostumeVersion, 1','approval.sourceCostumeVersion, 5').replace('approvedCostumeVersion: 1','approvedCostumeVersion: 5')
create('scripts/check-weekend-picnic.mjs',check)
let assets=brand(read('tests/unit/city-shopkeepers-assets.test.ts')).split("it('retains the approved end book")[0].replaceAll('V1 city-shopkeeper','V5 picnic').replace('approvedCostumeVersion: 1','approvedCostumeVersion: 5')
create('tests/unit/weekend-picnic-assets.test.ts',assets)
let unit=reversion(read('tests/unit/city-shopkeepers.test.ts')).replaceAll('seven city-shopkeeper outfits','seven picnic outfits').replaceAll('city-fund','picnic-fund').replace('i < 135','i < 140').replace('toBe(2700)','toBe(2800)').replace("    await service.buy('campus-friends-duck-v1', 100)","    await service.buy('campus-friends-duck-v1', 100)\n    await service.buy('city-shopkeepers-duck-v1', 100)").replaceAll('count()).toBe(22)','count()).toBe(23)').replace('count()).toBe(15)','count()).toBe(16)')
create('tests/unit/weekend-picnic.test.ts',unit)
create('tests/e2e/weekend-picnic.spec.ts',reversion(read('tests/e2e/city-shopkeepers.spec.ts')).replace('approvedPreviewVersion: 1,','approvedPreviewVersion: 1,\n          approvedCostumeVersion: 5,'))
let catalog=read('src/rewards/catalog.ts');assert.ok(!catalog.includes("import weekendPicnic from './weekend-picnic.manifest.json'"))
catalog=catalog.replace("import cityShopkeepers from './city-shopkeepers.manifest.json'","import cityShopkeepers from './city-shopkeepers.manifest.json'\nimport weekendPicnic from './weekend-picnic.manifest.json'")
const mapping=`  ...weekendPicnic.characters.map((character) => ({
    id: character.itemId,
    name: \`\${character.name} · 周末野餐团 · \${character.title}\`,
    shortName: \`\${character.name} · \${character.title}\`,
    series: '周末野餐团',
    tierLabel: '野餐主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: \`\${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪鼓掌。\` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
`
assert.ok(catalog.includes('  ...cityShopkeepers.characters.map'))
fs.writeFileSync(path.join(root,'src/rewards/catalog.ts'),catalog.replace('  ...cityShopkeepers.characters.map',mapping+'  ...cityShopkeepers.characters.map'))
const pkg=JSON.parse(read('package.json'));pkg.version=version;fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n')
const contract=read('tests/unit/reward-assets.test.ts');assert.ok(contract.includes('toHaveLength(128)'));fs.writeFileSync(path.join(root,'tests/unit/reward-assets.test.ts'),contract.replace('toHaveLength(128)','toHaveLength(135)'))
const old=path.join(root,'.runtime/update-0.10.22')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(old,file),path.join(dir,file))
for(const file of ['export-readonly-copy.mjs','install.ps1'])fs.writeFileSync(path.join(dir,file),(file.endsWith('.ps1')?'\uFEFF':'')+reversion(fs.readFileSync(path.join(old,file),'utf8').replace(/^\uFEFF/,'')).replaceAll(' -Raw |',' -Raw -Encoding UTF8 |'))
create('scripts/verify-weekend-picnic-shortcuts.ps1',reversion(read('scripts/verify-city-shopkeepers-shortcuts.ps1')).replaceAll(' -Raw |',' -Raw -Encoding UTF8 |'))
create('scripts/record-weekend-picnic-release.mjs',reversion(read('scripts/record-city-shopkeepers-release.mjs')))
let finalize=reversion(read('scripts/finalize-city-shopkeepers-release.mjs'))
const oldActions='主页分别展示面包篮、理齐图书页口、查看购物篮、整理花束包装、抚平包裹标签、展示玩具火车和扶齐彩铅。学习先放稳道具再收爪和翻页，奶糖继续使用原有图书。休息双眼一致闭合，结束空爪鼓掌。保留奶糖鼓掌时膝上的书本、糯糯可见的收爪、竹竹双眼一致的鼓掌姿势与睁闭眼时的完整黑眼圈。'
assert.ok(finalize.includes(oldActions))
finalize=finalize.replace('采用用户确认的第一版服装与V1四态动作','采用用户确认的第五版服装与V1四态动作').replaceAll('沿用确认的V1造型与V1动作','沿用确认的V5造型与V1动作').replace(oldActions,'主页分别掀合野餐篮盖、托盒分享草莓、双爪持壶添水、展开并卷好餐垫、举相机按快门、掀合便当盒和轻摇团扇。学习先安放道具再收手，打开同一本蓝色课本并完成右页向左翻页；栗子杯子全程保留，糯糯不叠放第二本课本。休息双眼一致闭合，结束空爪鼓掌。保留奶糖单尾、可见的收手与竹竹睁闭眼时的完整黑眼圈。')
create('scripts/finalize-weekend-picnic-release.mjs',finalize)
create(design+'/DESIGN.md','# 周末野餐团 · 七位伙伴\n\n用户已确认V5服装和V1四态动作，并授权以每套100币上架商城。七套名称为：阿鸭·晴风野餐篮、奶糖·莓莓晴野、栗子·檬檬补给、糯糯·花影餐垫、布丁·晴野快门、桃桃·桃香便当、竹竹·竹风纳凉。保留各自野餐动作、放稳道具后的学习入场与右向左翻页、闭眼休息和空爪鼓掌。奶糖单尾；糯糯收手双爪可见；竹竹所有表情均保留完整黑眼圈。\n')
console.log(JSON.stringify({prepared:true,series:'周末野餐团',outfits:7,price:100,sourceCostumeVersion:5,sourceActionVersion:1,version}))
