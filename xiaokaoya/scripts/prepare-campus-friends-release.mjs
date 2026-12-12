import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design='docs/design/校园好朋友-七位伙伴',version='0.10.21'
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const create=(f,s)=>{assert.ok(!fs.existsSync(path.join(root,f)),'Refuse overwrite '+f);fs.writeFileSync(path.join(root,f),s)}
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')
const source=JSON.parse(read(design+'/manifest.json'))
assert.equal(source.revision,'校园四态预览 V1');assert.equal(source.characters.length,7)
assert.equal(JSON.parse(read('package.json')).version,'0.10.20')
for(const f of ['playback-check','performance-check','visual-review'])assert.equal(JSON.parse(read('.runtime/campus-friends-v1/'+f+'.json')).passed,true)
const dir=path.join(root,'.runtime/update-'+version);fs.mkdirSync(dir,{recursive:true})
for(const f of ['src/rewards/catalog.ts','package.json','tests/unit/reward-assets.test.ts']){
 const target=path.join(dir,'source-before',f);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,f),target)
}
create(design+'/商城上架确认-V1.json',JSON.stringify({seriesName:'校园好朋友',sourceVersion:1,sourceCostumeVersion:1,artApproved:true,approvedAt:'2026-12-04',price:100,userInstruction:'上线，100',sourceManifestSha256:hash(design+'/manifest.json'),titles:Object.fromEntries(source.characters.map(c=>[c.id,c.title])),preserveApprovedTimings:true,preserveStudyIntroduction:8,preservePandaEyePatches:true,preserveCatSingleTail:true,preserveQuietClosedEyeRest:true,preserveWholeBodyRegistration:true,preservePigCrayonHandoff:true},null,2)+'\n')
const brand=s=>s.replaceAll('晴日运动会-七位伙伴','校园好朋友-七位伙伴').replaceAll('晴日运动会','校园好朋友').replaceAll('sunny-sports','campus-friends').replaceAll('sunnySports','campusFriends').replaceAll('SunnySports','CampusFriends')
create('scripts/promote-campus-friends.mjs',brand(read('scripts/promote-sunny-sports.mjs')))
create('scripts/check-campus-friends.mjs',brand(read('scripts/check-sunny-sports.mjs')))
let assets=brand(read('tests/unit/sunny-sports-assets.test.ts')).replaceAll('V1 sports','V1 campus')
assets+=`\nit('preserves the approved campus props and two-paw crayon handoff', () => {
  const byId=Object.fromEntries(garden.characters.map(c=>[c.id,c]))
  expect(byId.rabbit.states.idle.path).toContain('/rabbit-base-alpha-v2.png')
  expect(byId.dog.states.study.path).toContain('/dog-study-entry-v2.png')
  expect(byId.pig.states.study.path).toContain('/pig-study-handoff-v3.png')
  expect(byId.pig.states.study.intro.frames[0].sourceClip).toEqual(byId.pig.states.study.intro.frames[1].sourceClip)
})\n`
create('tests/unit/campus-friends-assets.test.ts',assets)
let unit=read('tests/unit/rainy-walk.test.ts').replaceAll('rainy-walk','campus-friends').replaceAll('rainy-day outfits','campus outfits').replaceAll('sports-fund','campus-fund').replaceAll('0.10.20','NEXT_VERSION').replaceAll('0.10.19','0.10.20').replaceAll('NEXT_VERSION',version)
unit=unit.replace('i < 125','i < 130').replace('toBe(2500)','toBe(2600)').replace("    await service.buy('sunny-sports-duck-v1', 100)","    await service.buy('sunny-sports-duck-v1', 100)\n    await service.buy('rainy-walk-duck-v1', 100)").replace('count()).toBe(13)','count()).toBe(14)').replaceAll('count()).toBe(20)','count()).toBe(21)')
create('tests/unit/campus-friends.test.ts',unit)
create('tests/e2e/campus-friends.spec.ts',brand(read('tests/e2e/sunny-sports.spec.ts')).replaceAll('0.10.19',version))
let catalog=read('src/rewards/catalog.ts');assert.ok(!catalog.includes("import campusFriends from './campus-friends.manifest.json'"))
catalog=catalog.replace("import rainyWalk from './rainy-walk.manifest.json'","import rainyWalk from './rainy-walk.manifest.json'\nimport campusFriends from './campus-friends.manifest.json'")
const mapping=`  ...campusFriends.characters.map((character) => ({
    id: character.itemId,
    name: \`\${character.name} · 校园好朋友 · \${character.title}\`,
    shortName: \`\${character.name} · \${character.title}\`,
    series: '校园好朋友',
    tierLabel: '校园主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: \`\${character.descriptions.idle} 学习扶书翻页，休息闭眼小憩，结束空爪鼓掌。\` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
`
assert.ok(catalog.includes('  ...rainyWalk.characters.map'))
fs.writeFileSync(path.join(root,'src/rewards/catalog.ts'),catalog.replace('  ...rainyWalk.characters.map',mapping+'  ...rainyWalk.characters.map'))
const pkg=JSON.parse(read('package.json'));pkg.version=version;fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n')
const contract=read('tests/unit/reward-assets.test.ts');assert.ok(contract.includes('toHaveLength(114)'));fs.writeFileSync(path.join(root,'tests/unit/reward-assets.test.ts'),contract.replace('toHaveLength(114)','toHaveLength(121)'))
const old=path.join(root,'.runtime/update-0.10.20')
const reversion=s=>s.replaceAll('雨天散步日','校园好朋友').replaceAll('rainy-walk','campus-friends').replaceAll('0.10.20','NEXT_VERSION').replaceAll('0.10.19','0.10.20').replaceAll('NEXT_VERSION',version).replaceAll('10\\.20','10\\.21').replaceAll('2026-12-03','2026-12-04')
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(old,file),path.join(dir,file))
for(const file of ['export-readonly-copy.mjs','install.ps1'])fs.writeFileSync(path.join(dir,file),reversion(fs.readFileSync(path.join(old,file),'utf8')).replace('approvedPreviewVersion -ne 2','approvedPreviewVersion -ne 1').replaceAll('Sports verification','Campus verification'))
create('scripts/verify-campus-friends-shortcuts.ps1',reversion(read('scripts/verify-rainy-walk-shortcuts.ps1')))
create('scripts/record-campus-friends-release.mjs',reversion(read('scripts/record-rainy-walk-release.mjs')).replace('art.uniqueFiles,15','art.uniqueFiles,14').replace('flow.approvedPreviewVersion,2','flow.approvedPreviewVersion,1'))
let finalize=reversion(read('scripts/finalize-rainy-walk-release.mjs')).replaceAll('商城上架确认-V2','商城上架确认-V1').replaceAll('最终V2','V1').replaceAll('确认的V2','确认的V1').replace('15张确认的透明PNG','14张确认的透明PNG')
finalize=finalize.replace('主页分别撑伞踏步、调伞看雨、拢伞、伸爪接雨、整理挎包、轻转花瓣伞与拢雨披慢步。学习先收伞放稳雨具，再扶书和翻页；休息双眼一致闭合，结束双手鼓掌。保留糯糯第四帧收手修正和学习睁眼修正、布丁学习移伞的双爪交接、奶糖单尾及竹竹睁闭眼时的完整黑眼圈。','主页分别领读课本、整理图书、托稳绿植、拧好水壶、接稳篮球、蜡笔画画和放大镜观察手册。学习先安置好随身道具，再扶书和翻页；阿鸭、奶糖与竹竹使用原有课本，桃桃先由双爪接稳同一支蜡笔。休息双眼一致闭合，结束空爪鼓掌。保留糯糯收手时的双爪、奶糖单尾与竹竹睁闭眼时的完整黑眼圈。')
create('scripts/finalize-campus-friends-release.mjs',finalize)
create(design+'/DESIGN.md','# 校园好朋友 · 七位伙伴\n\n服装概念V1与最终四态预览V1已由用户确认，以每套100币上架。保留主页身份动作、学习入场与右向左翻页、双眼闭合休息、空爪鼓掌。桃桃双爪接稳同一支蜡笔后再放置；奶糖单尾；竹竹全程保留完整黑眼圈。\n')
console.log(JSON.stringify({prepared:true,series:'校园好朋友',outfits:7,price:100,sourceVersion:1,version}))
