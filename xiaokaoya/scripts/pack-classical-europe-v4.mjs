import assert from 'node:assert/strict'
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { createHash } from 'node:crypto'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  evidence = resolve(root, '.runtime/classical-europe-v4'),
  target = resolve(evidence, 'portable'),
  manifest = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8')),
  checks = JSON.parse(readFileSync(resolve(evidence, 'verification.json'), 'utf8'))
assert.equal(manifest.version, 4)
assert.equal(checks.passed, true)
assert.equal(checks.scope, 'all-seven')
assert.equal(checks.frames.length, 224)
mkdirSync(target, { recursive: true })
function copy(file, from = design, destination = file) {
  const out = resolve(target, destination)
  mkdirSync(dirname(out), { recursive: true })
  copyFileSync(resolve(from, file), out)
}
for (const c of manifest.characters)
  for (const sheet of Object.values(c.states)) {
    copy(sheet.path)
    assert.equal(createHash('sha256').update(readFileSync(resolve(target, sheet.path))).digest('hex'), sheet.sha256)
  }
for (const f of ['SourceHanSansSC-VF.otf.woff2', 'LICENSE-SourceHanSans.txt'])
  copy(f, resolve(root, 'public/fonts'), `fonts/${f}`)
const pages = ['动态预览.html', '动态预览-V4.html', ...manifest.characters.map(c => `${c.name}-${c.title}-动作预览-V4.html`)]
for (const file of pages)
  writeFileSync(resolve(target, file), readFileSync(resolve(design, file), 'utf8').replaceAll('../../../public/fonts/', 'fonts/'))
for (const file of ['manifest.json', '设计配置与提示词.json', '修正V2-全量提示词.json', '修正V2-最终素材来源.json', '完整帧V4-身体定位标注.json', '修正V4-完整帧与检查说明.md', '结构检查.json', '奶糖与竹竹-V4完整帧播放.webm', '奶糖与竹竹-V4播放对照.html', '奶糖与竹竹-V4实际播放.png'])
  copy(file)
copy('verification.json', evidence, '实际完整帧与资源检查.json')
copy('recording.json', evidence, '播放对照来源.json')
copy('delivery-verification.json', evidence, '入口与短片检查.json')
for (const c of manifest.characters)
  copy(`${c.name}-${c.title}-V4四态.png`, design, `实际画面对照/${c.name}-V4四态.png`)
writeFileSync(resolve(target, 'README.txt'), '小考鸭｜古典欧洲 V4 完整角色帧预览\r\n\r\n解压后打开「动态预览-V4.html」，右上角应为「修正版V4 · 完整角色帧」。也可打开各伙伴的独立V4页面，切换四态，逐帧或连续播放。先看「奶糖与竹竹-V4播放对照.html」可查看本轮移除局部拼接后的短片。\r\n\r\n请保留assets与fonts目录。每套300小鸭币，当前仅为本地预览，未正式上架。V4撤掉V3局部拼接，使用一张完整原画显示一帧；本轮没有重新绘制224帧，不把技术通过视为用户已认可手绘细节。详见V4说明。\r\n')
console.log(JSON.stringify({target, pages:pages.length, assets:28, frames:224, price:300, previewOnly:true}))
