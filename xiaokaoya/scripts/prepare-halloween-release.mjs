import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design='docs/design/万圣节-七位伙伴',version='0.10.24'
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'')
const create=(f,s)=>{assert.ok(!fs.existsSync(path.join(root,f)),'Refuse overwrite '+f);fs.writeFileSync(path.join(root,f),f.endsWith('.ps1')?'\uFEFF'+s:s)}
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')
const source=JSON.parse(read(design+'/manifest.json'))
assert.equal(source.revision,'万圣节四态预览 V1');assert.equal(source.characters.length,7)
assert.equal(JSON.parse(read('package.json')).version,'0.10.23')
for(const f of ['playback-check','performance-check','visual-review'])assert.equal(JSON.parse(read('.runtime/halloween-v1/'+f+'.json')).passed,true)
const dir=path.join(root,'.runtime/update-'+version);fs.mkdirSync(dir,{recursive:true})
for(const f of ['src/rewards/catalog.ts','package.json','tests/unit/reward-assets.test.ts']){
 const target=path.join(dir,'source-before',f);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,f),target)
}
create(design+'/商城上架确认-V1.json',JSON.stringify({seriesName:'万圣奇妙夜',sourceVersion:1,sourceCostumeVersion:1,artApproved:true,approvedAt:'2026-12-08',price:150,userInstruction:'算了，还是直接上架商城吧，150一套',sourceManifestSha256:hash(design+'/manifest.json'),titles:Object.fromEntries(source.characters.map(c=>[c.id,c.title])),preserveApprovedTimings:true,preserveStudyIntroduction:8,preservePandaEyePatches:true,preserveCatSingleTail:true,preserveQuietClosedEyeRest:true,preserveWholeBodyRegistration:true,preserveDogOriginalMagicBook:true,preserveRabbitBothPaws:true},null,2)+'\n')
const brand=s=>s.replaceAll('周末野餐团-七位伙伴','万圣节-七位伙伴').replaceAll('周末野餐团','万圣奇妙夜').replaceAll('weekend-picnic','halloween').replaceAll('weekendPicnic','halloween').replaceAll('WeekendPicnic','Halloween')
const reversion=s=>brand(s).replaceAll('0.10.23','NEXT_VERSION').replaceAll('0.10.22','0.10.23').replaceAll('NEXT_VERSION',version).replaceAll('10\\.23','10\\.24').replaceAll('2026-12-04','2026-12-08').replaceAll('Weekend picnic verification','Halloween verification')
const priced=s=>s.replace(/\b100\b/g,'150')
create('scripts/promote-halloween.mjs',priced(brand(read('scripts/promote-weekend-picnic.mjs'))))
create('scripts/check-halloween.mjs',priced(brand(read('scripts/check-weekend-picnic.mjs'))).replace('approval.sourceCostumeVersion, 5','approval.sourceCostumeVersion, 1').replace('approvedCostumeVersion: 5','approvedCostumeVersion: 1'))
let assets=priced(brand(read('tests/unit/weekend-picnic-assets.test.ts'))).replaceAll('V5 picnic','V1 Halloween').replace('approvedCostumeVersion: 5','approvedCostumeVersion: 1')
create('tests/unit/halloween-assets.test.ts',assets)
let unit=reversion(read('tests/unit/weekend-picnic.test.ts')).replaceAll('seven picnic outfits','seven Halloween outfits').replaceAll('fixed 100','fixed 150').replaceAll('picnic-fund','halloween-fund').replace('i < 140','i < 163').replace('toBe(2800)','toBe(3260)').replace("    await service.buy('city-shopkeepers-duck-v1', 100)","    await service.buy('city-shopkeepers-duck-v1', 100)\n    await service.buy('weekend-picnic-duck-v1', 100)").replaceAll('service.buy(id, 100)','service.buy(id, 150)').replace('        100,','        150,').replace('walletBalance(d)).toBe(20)','walletBalance(d)).toBe(30)').replaceAll('count()).toBe(23)','count()).toBe(24)').replace('count()).toBe(16)','count()).toBe(17)')
create('tests/unit/halloween.test.ts',unit.replace(/\n\}\)\s*$/, '\n}, 15000)\n'))
const e2e=reversion(read('tests/e2e/weekend-picnic.spec.ts')).replace(".reward-detail .reward-price')).toContainText('100')",".reward-detail .reward-price')).toContainText('150')").replace(".reward-balance strong')).toHaveText('300')",".reward-balance strong')).toHaveText('250')").replace('price: 100,','price: 150,').replace('approvedCostumeVersion: 5','approvedCostumeVersion: 1')
assert.ok(e2e.includes(".reward-price')).toContainText('150')"));assert.ok(e2e.includes(".reward-balance strong')).toHaveText('250')"))
create('tests/e2e/halloween.spec.ts',e2e)
let catalog=read('src/rewards/catalog.ts');assert.ok(!catalog.includes("import halloween from './halloween.manifest.json'"))
catalog=catalog.replace("import weekendPicnic from './weekend-picnic.manifest.json'","import weekendPicnic from './weekend-picnic.manifest.json'\nimport halloween from './halloween.manifest.json'")
const mapping=`  ...halloween.characters.map((character) => ({
    id: character.itemId,
    name: \`\${character.name} · 万圣奇妙夜 · \${character.title}\`,
    shortName: \`\${character.name} · \${character.title}\`,
    series: '万圣奇妙夜',
    tierLabel: '万圣节主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    description: \`\${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪鼓掌。\` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
`
assert.ok(catalog.includes('  ...weekendPicnic.characters.map'))
fs.writeFileSync(path.join(root,'src/rewards/catalog.ts'),catalog.replace('  ...weekendPicnic.characters.map',mapping+'  ...weekendPicnic.characters.map'))
const pkg=JSON.parse(read('package.json'));pkg.version=version;fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n')
const contract=read('tests/unit/reward-assets.test.ts');assert.ok(contract.includes('toHaveLength(135)'));fs.writeFileSync(path.join(root,'tests/unit/reward-assets.test.ts'),contract.replace('toHaveLength(135)','toHaveLength(142)'))
const old=path.join(root,'.runtime/update-0.10.23')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(old,file),path.join(dir,file))
for(const file of ['export-readonly-copy.mjs','install.ps1'])fs.writeFileSync(path.join(dir,file),(file.endsWith('.ps1')?'\uFEFF':'')+(file==='install.ps1'?priced(reversion(fs.readFileSync(path.join(old,file),'utf8').replace(/^\uFEFF/,''))):reversion(fs.readFileSync(path.join(old,file),'utf8'))))
create('scripts/verify-halloween-shortcuts.ps1',reversion(read('scripts/verify-weekend-picnic-shortcuts.ps1')))
create('scripts/record-halloween-release.mjs',priced(reversion(read('scripts/record-weekend-picnic-release.mjs'))))
let finalize=priced(reversion(read('scripts/finalize-weekend-picnic-release.mjs')))
const oldActions='主页分别掀合野餐篮盖、托盒分享草莓、双爪持壶添水、展开并卷好餐垫、举相机按快门、掀合便当盒和轻摇团扇。学习先安放道具再收手，打开同一本蓝色课本并完成右页向左翻页；栗子杯子全程保留，糯糯不叠放第二本课本。休息双眼一致闭合，结束空爪鼓掌。保留奶糖单尾、可见的收手与竹竹睁闭眼时的完整黑眼圈。'
assert.ok(finalize.includes(oldActions))
finalize=finalize.replace('采用用户确认的第五版服装与V1四态动作','采用用户提供的万圣节服装与V1四态动作').replaceAll('沿用确认的V5造型与V1动作','沿用用户万圣节服装与V1动作').replace(oldActions,'主页分别查看南瓜糖果篮、轻挥星星魔杖、转动糖果罐、提起幽灵灯、抚平魔法书页边、转动棒棒糖和展示南瓜灯。学习先安放道具再收手，布丁继续使用原有棕色魔法书，其余伙伴使用同一本蓝色课本完成右页向左翻页。休息双眼一致闭合，结束空爪鼓掌。保留奶糖单尾、糯糯可见的双爪与前臂，以及竹竹睁闭眼时的完整黑眼圈。')
create('scripts/finalize-halloween-release.mjs',finalize)
create(design+'/DESIGN.md','# 万圣奇妙夜 · 七位伙伴\n\n2026-12-08用户授权直接将本组万圣节服装及V1四态动作上架商城，每套150币。七套名称：阿鸭·南瓜糖果夜、奶糖·星糖小女巫、栗子·伯爵糖果罐、糯糯·幽灵夜游灯、布丁·星页小巫师、桃桃·焦糖棒棒糖、竹竹·蝠翼南瓜灯。\n\n保留原图服装、帽饰、斗篷、斜挎包与各自道具。学习先安放道具再收手，布丁使用原有棕色魔法书；翻书右页向左，休息双眼闭合，结束空爪鼓掌。奶糖单尾，糯糯双爪与前臂可见，竹竹睁闭眼始终保留双侧完整黑眼圈。PNG按原始字节保存，动作只裁切完整姿势和整体配准。\n')
console.log(JSON.stringify({prepared:true,series:'万圣奇妙夜',outfits:7,price:150,sourceCostumeVersion:1,sourceActionVersion:1,version}))
