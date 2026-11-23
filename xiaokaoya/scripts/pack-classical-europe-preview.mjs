import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  target = resolve(root, '.runtime/classical-europe-v2/portable')
const manifest = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
if (manifest.version >= 7) {
  await import('./pack-classical-europe-v7.mjs')
  process.exit(0)
}
if (manifest.version >= 6) {
  await import('./pack-classical-europe-v6.mjs')
  process.exit(0)
}
if (manifest.version >= 5) {
  await import('./pack-classical-europe-v5.mjs')
  process.exit(0)
}
if (manifest.version >= 4) {
  await import('./pack-classical-europe-v4.mjs')
  process.exit(0)
}
if (manifest.version >= 3) {
  await import('./pack-classical-europe-v3.mjs')
  process.exit(0)
}
mkdirSync(target, { recursive: true })
for (const c of manifest.characters)
  for (const sheet of Object.values(c.states)) {
    const dest = resolve(target, sheet.path)
    mkdirSync(dirname(dest), { recursive: true })
    copyFileSync(resolve(design, sheet.path), dest)
  }
mkdirSync(resolve(target, 'fonts'), { recursive: true })
for (const name of ['SourceHanSansSC-VF.otf.woff2', 'LICENSE-SourceHanSans.txt'])
  copyFileSync(resolve(root, 'public/fonts', name), resolve(target, 'fonts', name))
for (const file of [
  '动态预览.html',
  '动态预览-V2.html',
  ...manifest.characters.map((c) => `${c.name}-${c.title}-动作预览.html`),
])
  writeFileSync(
    resolve(target, file),
    readFileSync(resolve(design, file), 'utf8').replaceAll('../../../public/fonts/', 'fonts/'),
  )
for (const file of [
  'manifest.json',
  '设计配置与提示词.json',
  '素材来源-完整.json',
  '制作与检查说明.md',
  '结构检查.json',
  '修正V2-全量提示词.json',
  '修正V2-最终素材来源.json',
  '修正V2-验收说明.md',
  '布丁去除重复书本-提示词.txt',
  '局部修正与透明清理-提示词.json',
  '桃桃道具落地与边距-v2提示词.txt',
  '七位伙伴-四态总览.png',
  ...manifest.characters.map((c) => `${c.name}-${c.title}-四态效果图.png`),
])
  copyFileSync(resolve(design, file), resolve(target, file))
copyFileSync(
  resolve(root, '.runtime/classical-europe-v2/verification.json'),
  resolve(target, '播放检查.json'),
)
mkdirSync(resolve(target, '逐帧检查'), { recursive: true })
for (const c of manifest.characters)
  copyFileSync(
    resolve(root, `.runtime/classical-europe-v2/${c.id}-8frames.png`),
    resolve(target, `逐帧检查/${c.name}-四态逐帧.png`),
  )
writeFileSync(
  resolve(target, 'README.txt'),
  '小考鸭｜古典欧洲七位伙伴动画修正预览V2\r\n\r\n解压后，用浏览器打开「动态预览-V2.html」，或任一「伙伴-款式-动作预览.html」。保留assets和fonts文件夹，不要只移动HTML。可切换日常、学习、休息、结束，关闭动画、查看8帧、切换夜色底图。\r\n\r\n7套款式每套300小鸭币。本包仅供设计确认，不是程序安装包，不会修改正式学习存档，不开放购买。\r\n\r\n使用内置imagegen制作，完整提示词见「设计配置与提示词.json」及「修正V2-全量提示词.json」，当前源图与显示参数见manifest.json。以manifest.json列出的28张图集为当前使用版本；提示词文件中的早期尝试仅作过程记录。播放、手机布局、静态首帧检查通过，结果见「播放检查.json」。\r\n',
)
console.log(JSON.stringify({ target, sheets: 28, frames: 224, price: 300 }))
