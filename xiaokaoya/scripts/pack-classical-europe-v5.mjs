import assert from 'node:assert/strict'
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { createHash } from 'node:crypto'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  evidence = resolve(root, '.runtime/classical-europe-v5'),
  target = resolve(evidence, 'portable')
const m = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8')),
  checks = JSON.parse(readFileSync(resolve(evidence, 'verification.json'), 'utf8'))
assert.equal(m.version, 5)
assert.equal(checks.passed, true)
assert.equal(checks.frames.length, 269)
function copy(file, from = design, destination = file) {
  const out = resolve(target, destination)
  mkdirSync(dirname(out), { recursive: true })
  copyFileSync(resolve(from, file), out)
}
mkdirSync(target, { recursive: true })
for (const c of m.characters)
  for (const s of Object.values(c.states)) {
    copy(s.path)
    assert.equal(
      createHash('sha256')
        .update(readFileSync(resolve(target, s.path)))
        .digest('hex'),
      s.sha256,
    )
  }
for (const file of ['SourceHanSansSC-VF.otf.woff2', 'LICENSE-SourceHanSans.txt'])
  copy(file, resolve(root, 'public/fonts'), `fonts/${file}`)
const pages = [
  '动态预览.html',
  '动态预览-V5.html',
  '动态预览-V5-翻书对照.html',
  ...m.characters.map((c) => `${c.name}-${c.title}-动作预览-V5.html`),
]
for (const file of pages)
  writeFileSync(
    resolve(target, file),
    readFileSync(resolve(design, file), 'utf8').replaceAll('../../../public/fonts/', 'fonts/'),
  )
for (const file of [
  'manifest.json',
  'manifest-v4.json',
  '学习V5-结构检查.json',
  '修正V5-翻书过渡帧提示词与来源.json',
  '修正V5-翻书动作与检查说明.md',
  '五位伙伴-V5翻书短片.html',
  '五位伙伴-V5翻书播放.webm',
])
  copy(file)
for (const file of ['verification.json', 'recording.json']) copy(file, evidence, `检查记录/${file}`)
for (const id of m.studyRedrawCompanions)
  copy(`${id}-study-16frames.png`, evidence, `实际逐帧画面/${id}-学习16姿势.png`)
writeFileSync(
  resolve(target, 'README.txt'),
  '古典欧洲 V5 翻书修正版\r\n\r\n先打开「五位伙伴-V5翻书短片.html」，或「动态预览-V5-翻书对照.html」。后者支持五位同时播放、17个播放位置逐帧检查，最后一个位置复用第一幅完整姿势。每位有16幅新绘完整姿势，共3.2秒一轮。保留assets、fonts目录。\r\n\r\n此次只补画栗子、糯糯、布丁、桃桃、竹竹的学习动作。其他23组状态配置与V4相同。每套300小鸭币，当前未上架，不修改正式钱包、商品拥有记录或学习存档。详见V5说明及提示词。\r\n',
)
console.log(
  JSON.stringify({
    target,
    pages: pages.length,
    assets: 28,
    drawings: 264,
    playbackPositions: 269,
    price: 300,
    previewOnly: true,
  }),
)
