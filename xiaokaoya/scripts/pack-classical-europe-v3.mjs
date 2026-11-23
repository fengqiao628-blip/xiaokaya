import assert from 'node:assert/strict'
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  target = resolve(root, '.runtime/classical-europe-v3/portable')
const m = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
const checks = JSON.parse(
  readFileSync(resolve(root, '.runtime/classical-europe-v3/verification.json'), 'utf8'),
)
assert.equal(m.version, 3)
assert.equal(checks.passed, true)
mkdirSync(target, { recursive: true })
for (const c of m.characters)
  for (const s of Object.values(c.states)) {
    const out = resolve(target, s.path)
    mkdirSync(dirname(out), { recursive: true })
    copyFileSync(resolve(design, s.path), out)
  }
mkdirSync(resolve(target, 'fonts'), { recursive: true })
for (const f of ['SourceHanSansSC-VF.otf.woff2', 'LICENSE-SourceHanSans.txt'])
  copyFileSync(resolve(root, 'public/fonts', f), resolve(target, 'fonts', f))
const pages = [
  '动态预览.html',
  '动态预览-V3.html',
  ...m.characters.map((c) => `${c.name}-${c.title}-动作预览-V3.html`),
]
for (const file of pages)
  writeFileSync(
    resolve(target, file),
    readFileSync(resolve(design, file), 'utf8').replaceAll('../../../public/fonts/', 'fonts/'),
  )
for (const file of [
  'manifest.json',
  '设计配置与提示词.json',
  '修正V2-全量提示词.json',
  '修正V2-最终素材来源.json',
  '修正V3-播放与检查说明.md',
])
  copyFileSync(resolve(design, file), resolve(target, file))
copyFileSync(
  resolve(root, '.runtime/classical-europe-v3/verification.json'),
  resolve(target, '实际播放像素与资源检查.json'),
)
mkdirSync(resolve(target, '实际画面对照'), { recursive: true })
for (const c of m.characters) {
  copyFileSync(
    resolve(design, `${c.name}-${c.title}-V3四态.png`),
    resolve(target, '实际画面对照', `${c.name}-V3四态.png`),
  )
  copyFileSync(
    resolve(root, `.runtime/classical-europe-v3/${c.id}-actual-8frames.png`),
    resolve(target, '实际画面对照', `${c.name}-V3逐帧.png`),
  )
}
writeFileSync(
  resolve(target, 'README.txt'),
  '小考鸭｜古典欧洲V3固定人物预览\r\n\r\n解压后打开「动态预览-V3.html」，或任一伙伴的「动作预览-V3.html」。页面右上角显示「修正版V3 · 固定人物底图」。可连续播放，也可用第1～8帧按钮检查实际播放画面。休息固定闭眼，由动态Z表示入睡。\r\n\r\n请保留assets和fonts文件夹，供切换其他伙伴、字体显示使用。每位独立页面内嵌自己的四态PNG，并带有校验标识。\r\n\r\n售价每套300小鸭币，当前仅为待确认预览，不修改正式程序和学习存档，不开放购买。原始图集保持不变；V3修改播放合成和时序，使用局部动作配合固定底图。旧图制作提示词随包附上。详见「修正V3-播放与检查说明.md」。\r\n',
)
console.log(
  JSON.stringify({
    target,
    pages: pages.length,
    price: 300,
    checks: checks.states.length,
    embeddedAssets: checks.embeddedAssets.length,
  }),
)
