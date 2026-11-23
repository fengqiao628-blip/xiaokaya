import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, copyFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { createHash } from 'node:crypto'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴')
const evidence = resolve(root, '.runtime/classical-europe-v7'),
  target = resolve(evidence, 'portable')
const m = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
const checks = JSON.parse(readFileSync(resolve(evidence, 'verification.json'), 'utf8'))
assert.equal(m.version, 7)
assert.equal(checks.passed, true)
function copy(file, from = design, destination = file) {
  const out = resolve(target, destination)
  mkdirSync(dirname(out), { recursive: true })
  copyFileSync(resolve(from, file), out)
}
let assets = 0
for (const c of m.characters) {
  assert.equal(c.price, 300)
  assert.equal(c.ready, false)
  assert.ok(!c.readingRig)
  for (const s of Object.values(c.states)) {
    copy(s.path)
    assert.equal(
      createHash('sha256')
        .update(readFileSync(resolve(target, s.path)))
        .digest('hex'),
      s.sha256,
    )
    assets++
  }
}
for (const f of ['SourceHanSansSC-VF.otf.woff2', 'LICENSE-SourceHanSans.txt'])
  copy(f, resolve(root, 'public/fonts'), `fonts/${f}`)
const pages = [
  '动态预览.html',
  '动态预览-V7.html',
  '动态预览-V7-翻书对照.html',
  ...m.characters.map((c) => `${c.name}-${c.title}-动作预览-V7.html`),
]
for (const file of pages)
  writeFileSync(
    resolve(target, file),
    readFileSync(resolve(design, file), 'utf8').replaceAll('../../../public/fonts/', 'fonts/'),
  )
for (const file of [
  'manifest.json',
  '修正V7-整幅重绘与检查说明.md',
  '修正V7-整幅重绘提示词与来源.json',
  '学习V7-结构检查.json',
  '五位伙伴-V7翻书短片.html',
  '五位伙伴-V7翻书播放.webm',
])
  copy(file)
for (const file of ['verification.json', 'recording.json']) copy(file, evidence, `检查记录/${file}`)
writeFileSync(
  resolve(target, 'README.txt'),
  '古典欧洲 V7 整幅重绘翻书\r\n\r\n打开「动态预览-V7-翻书对照.html」可正常或慢速播放，以及逐帧检查。\r\n「五位伙伴-V7翻书短片.html」为实际预览画面的两轮播放。\r\n\r\n五位学习动作各12张完整角色画面，其他23组动作保留。300小鸭币/套，预览阶段；美术效果仍待用户确认。\r\n请保留assets与fonts目录。\r\n',
)
console.log(JSON.stringify({ target, pages: pages.length, assets, previewOnly: true, price: 300 }))
