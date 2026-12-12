import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),design='docs/design/雨天散步日-七位伙伴',version='0.10.20'
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const create=(f,s)=>{assert.ok(!fs.existsSync(path.join(root,f)),'Refuse overwrite '+f);fs.writeFileSync(path.join(root,f),s)}
const hash=f=>crypto.createHash('sha256').update(read(f)).digest('hex')
const source=JSON.parse(read(design+'/manifest.json')),fix=JSON.parse(read(design+'/糯糯收手修正-V2.json'))
assert.equal(source.revision,'糯糯主页收手修正 V2');assert.equal(source.characters.length,7)
for(const f of ['rabbit-hand-check-v2','visual-review'])assert.equal(JSON.parse(read('.runtime/rainy-walk-v2/'+f+'.json')).passed,true)
assert.equal(source.characters.find(c=>c.id==='rabbit').stateAtlases.idle.sha256,fix.sha256)
create(design+'/商城上架确认-V2.json',JSON.stringify({seriesName:'雨天散步日',sourceVersion:2,sourceCostumeVersion:1,artApproved:true,approvedAt:'2026-12-03',price:100,userInstruction:'现在没问题了，快命名上架小程序商城吧，100一套',sourceManifestSha256:hash(design+'/manifest.json'),titles:Object.fromEntries(source.characters.map(c=>[c.id,c.title])),preserveApprovedTimings:true,preserveStudyIntroduction:8,preservePandaEyePatches:true,preserveCatSingleTail:true,preserveQuietClosedEyeRest:true,preserveWholeBodyRegistration:true,preserveRabbitHandReturn:true,rabbitHomeSha256:fix.sha256},null,2)+'\n')
const brand=s=>s.replaceAll('晴日运动会-七位伙伴','雨天散步日-七位伙伴').replaceAll('晴日运动会','雨天散步日').replaceAll('sunny-sports','rainy-walk').replaceAll('sunnySports','rainyWalk').replaceAll('SunnySports','RainyWalk')
create('scripts/promote-rainy-walk.mjs',brand(read('scripts/promote-sunny-sports.mjs')).replaceAll('商城上架确认-V1','商城上架确认-V2').replace('sourceVersion: 1','sourceVersion: 2'))
let check=brand(read('scripts/check-sunny-sports.mjs')).replaceAll('商城上架确认-V1','商城上架确认-V2').replace('issued.sourceVersion, 1','issued.sourceVersion, 2').replace('sourceVersion: 1','sourceVersion: 2')
check=check.replace('  assert.equal(frames.length, 252)',`  const rabbit=issued.characters.find(c=>c.id==='rabbit')
  assert.equal(approval.preserveRabbitHandReturn,true)
  assert.equal(rabbit.states.idle.sha256,approval.rabbitHomeSha256)
  assert.ok(rabbit.states.idle.path.endsWith('/rabbit-home-hand-v2.png'))
  assert.ok(rabbit.states.rest.path.endsWith('/rabbit-base-v1.png'))
  assert.equal(files.size,15)
  assert.equal(frames.length, 252)`)
create('scripts/check-rainy-walk.mjs',check)
let assets=brand(read('tests/unit/sunny-sports-assets.test.ts')).replaceAll('V1 sports','V2 rainy-day').replace('sourceVersion: 1','sourceVersion: 2').replace('uniqueFiles: 14','uniqueFiles: 15')
assets+=`\nit('issues the approved V2 rabbit hand-return atlas while retaining original rest and corrected reading eyes', () => {
  const rabbit=garden.characters.find(c=>c.id==='rabbit')!
  expect(rabbit.states.idle.path).toContain('/rabbit-home-hand-v2.png')
  expect(rabbit.states.rest.path).toContain('/rabbit-base-v1.png')
  expect(rabbit.states.study.path).toContain('/rabbit-study-eyes-v2.png')
})\n`
create('tests/unit/rainy-walk-assets.test.ts',assets)
let unit=brand(read('tests/unit/sunny-sports.test.ts')).replace('seven sports outfits','seven rainy-day outfits').replaceAll('0.10.19','NEW_VERSION').replaceAll('0.10.18','0.10.19').replaceAll('NEW_VERSION',version)
unit=unit.replace('i < 120','i < 125').replace('toBe(2400)','toBe(2500)').replace("    await service.buy('garden-duck-v1', 100)","    await service.buy('garden-duck-v1', 100)\n    await service.buy('sunny-sports-duck-v1', 100)").replaceAll('toBe(19)','toBe(20)').replace('count()).toBe(12)','count()).toBe(13)')
create('tests/unit/rainy-walk.test.ts',unit)
create('tests/e2e/rainy-walk.spec.ts',brand(read('tests/e2e/sunny-sports.spec.ts')).replaceAll('0.10.19',version).replace('approvedPreviewVersion: 1','approvedPreviewVersion: 2'))
let catalog=read('src/rewards/catalog.ts')
assert.ok(!catalog.includes("import rainyWalk from './rainy-walk.manifest.json'"))
catalog=catalog.replace("import sunnySports from './sunny-sports.manifest.json'","import sunnySports from './sunny-sports.manifest.json'\nimport rainyWalk from './rainy-walk.manifest.json'")
const mapping=`  ...rainyWalk.characters.map((character) => ({
    id: character.itemId,
    name: \`\${character.name} · 雨天散步日 · \${character.title}\`,
    shortName: \`\${character.name} · \${character.title}\`,
    series: '雨天散步日',
    tierLabel: '雨天主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: \`\${character.descriptions.idle} 学习先放稳雨具，再亲手翻书，休息闭眼小憩，结束自然鼓掌。\` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
`
assert.ok(catalog.includes('  ...sunnySports.characters.map'))
fs.writeFileSync(path.join(root,'src/rewards/catalog.ts'),catalog.replace('  ...sunnySports.characters.map',mapping+'  ...sunnySports.characters.map'))
const pkg=JSON.parse(read('package.json'));assert.equal(pkg.version,'0.10.19');pkg.version=version
fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n')
const assetContract=read('tests/unit/reward-assets.test.ts');assert.ok(assetContract.includes('toHaveLength(107)'))
fs.writeFileSync(path.join(root,'tests/unit/reward-assets.test.ts'),assetContract.replace('toHaveLength(107)','toHaveLength(114)'))
const old=path.join(root,'.runtime/update-0.10.19'),dir=path.join(root,'.runtime/update-'+version)
fs.mkdirSync(dir,{recursive:true})
const reversion=s=>brand(s.replaceAll('0.10.19','NEXT_VERSION').replaceAll('0.10.18','0.10.19').replaceAll('NEXT_VERSION',version).replaceAll('10\\.19','10\\.20'))
for(const file of ['read-indexeddb-copy.cjs','backup-api.ts'])fs.copyFileSync(path.join(old,file),path.join(dir,file))
for(const file of ['export-readonly-copy.mjs','install.ps1'])fs.writeFileSync(path.join(dir,file),reversion(fs.readFileSync(path.join(old,file),'utf8')).replace('approvedPreviewVersion -ne 1','approvedPreviewVersion -ne 2'))
create('scripts/verify-rainy-walk-shortcuts.ps1',reversion(read('scripts/verify-sunny-sports-shortcuts.ps1')))
let record=reversion(read('scripts/record-sunny-sports-release.mjs')).replace('art.uniqueFiles,14','art.uniqueFiles,15').replace('flow.approvedPreviewVersion,1','flow.approvedPreviewVersion,2')
create('scripts/record-rainy-walk-release.mjs',record)
let finalize=reversion(read('scripts/finalize-sunny-sports-release.mjs')).replace('14张原始透明PNG','15张确认的透明PNG').replace('第一版服装与四态动作','第一版服装与最终V2四态动作').replace('确认的V1四态动作','确认的V2四态动作').replace('沿用确认的V1造型与动作','沿用确认的V1造型与最终V2动作').replaceAll('商城上架确认-V1','商城上架确认-V2')
finalize=finalize.replace('主页分别挥羽毛球拍、网球颠球、篮球运球、跳绳、滑板蹬行、彩带体操与接力小步跑。学习先放稳器材，再扶书和翻页；休息双眼一致闭合，结束双手鼓掌。桃桃沿用原始V1侧边发饰和耳形，奶糖单尾，竹竹睁闭眼均保留完整黑眼圈。','主页分别撑伞踏步、调伞看雨、拢伞、伸爪接雨、整理挎包、轻转花瓣伞与拢雨披慢步。学习先收伞放稳雨具，再扶书和翻页；休息双眼一致闭合，结束双手鼓掌。保留糯糯第四帧收手修正和学习睁眼修正、布丁学习移伞的双爪交接、奶糖单尾及竹竹睁闭眼时的完整黑眼圈。')
create('scripts/finalize-rainy-walk-release.mjs',finalize)
create(design+'/DESIGN.md','# 雨天散步日 · 七位伙伴\n\n服装概念V1与最终动作V2已由用户确认。主页按雨天散步情境设置；学习安置雨具后翻页；休息双眼闭合；结束空爪鼓掌。奶糖单尾，竹竹始终保留完整黑眼圈。糯糯第四帧收手修正版的源图与校验值保存在「糯糯收手修正-V2.json」。\n')
console.log(JSON.stringify({prepared:true,series:'雨天散步日',price:100,outfits:7,sourceVersion:2,version}))
