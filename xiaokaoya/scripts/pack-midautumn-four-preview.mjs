import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/中秋赏月-四位伙伴')
const manifest = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
const target = resolve(root, `.runtime/midautumn-four-v${manifest.version}/portable`)
mkdirSync(target, { recursive: true })
for (const character of manifest.characters)
  for (const sheet of Object.values(character.states)) {
    const dest = resolve(target, '素材', sheet.path)
    mkdirSync(dirname(dest), { recursive: true })
    copyFileSync(resolve(root, 'public', sheet.path), dest)
  }
mkdirSync(resolve(target, '素材/fonts'), { recursive: true })
for (const name of ['SourceHanSansSC-VF.otf.woff2', 'LICENSE-SourceHanSans.txt'])
  copyFileSync(resolve(root, 'public/fonts', name), resolve(target, '素材/fonts', name))
const html = readFileSync(resolve(design, '动态预览.html'), 'utf8').replaceAll(
  '../../../public/',
  '素材/',
)
writeFileSync(resolve(target, '动态预览.html'), html)
writeFileSync(
  resolve(target, 'README.txt'),
  `小考鸭｜四位中秋伙伴动作预览V${manifest.version}（竹竹笑脸黑眼圈修正）\r\n\r\n解压后双击「动态预览.html」，用浏览器打开即可离线观看。请保留同级「素材」文件夹。\r\n支持四态总览、伙伴筛选、关闭动画、夜色底图、8帧核对。\r\n本包仅供动作设计确认，不是程序安装包，不会修改正式存档，也不开放兑换。\r\n素材：栗子、布丁、桃桃、竹竹，各4状态8帧；400ms/帧，3.2秒循环。\r\n使用内置imagegen生成，完整提示词见生成提示词.json及竹竹黑眼圈修正-v2提示词.json。\r\n`,
)
for (const name of [
  'manifest.json',
  '制作与检查说明.md',
  '生成提示词.json',
  '透明清理来源.json',
  '竹竹黑眼圈修正-v2提示词.json',
  '竹竹黑眼圈修正-v2来源.json',
  '四位伙伴-四态效果总览.png',
  '竹竹-黑眼圈修正版.png',
])
  copyFileSync(resolve(design, name), resolve(target, name))
console.log(JSON.stringify({ target, activeSheets: 16, frames: 128 }))
