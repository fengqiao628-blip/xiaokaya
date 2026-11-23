import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴')
const manifest = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
const result = await build({
  root,
  configFile: false,
  publicDir: false,
  plugins: [react()],
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    write: false,
    minify: false,
    lib: {
      entry: resolve(root, 'scripts/art-preview/classical-europe.jsx'),
      name: 'ClassicalEuropeReview',
      formats: ['iife'],
    },
  },
})
const output = Array.isArray(result) ? result[0].output : result.output
const js = output
  .filter((x) => x.type === 'chunk')
  .map((x) => x.code)
  .join('\n')
  .replaceAll('</script', '<\\/script')
const css = output
  .filter((x) => x.type === 'asset' && x.fileName.endsWith('.css'))
  .map((x) => x.source)
  .join('\n')
function html(pet) {
  const inline = {},
    hashes = {}
  for (const c of manifest.characters) {
    if (!c.readingRig) continue
    const rig = c.readingRig
    for (const [path, hash] of [
      [rig.bodyPath, rig.bodySha256],
      [rig.armPath, rig.armSha256],
    ]) {
      hashes[path] = hash
      if (c.id === pet || pet === 'study-group')
        inline[path] =
          'data:image/png;base64,' + readFileSync(resolve(design, path)).toString('base64')
    }
  }
  for (const c of manifest.characters)
    for (const sheet of Object.values(c.states)) {
      hashes[sheet.path] = sheet.sha256
      if (
        c.id === pet ||
        (pet === 'study-group' &&
          manifest.studyRedrawCompanions?.includes(c.id) &&
          sheet === c.states.study)
      )
        inline[sheet.path] =
          `data:image/png;base64,${readFileSync(resolve(design, sheet.path)).toString('base64')}`
    }
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>小考鸭 · 古典欧洲V${manifest.version}完整角色预览</title><style>${css}</style></head><body data-default-pet="${pet}"><div id="root"></div><script>window.__classicalEuropePreviewManifest=${JSON.stringify(manifest)};window.__classicalEuropeInlineArt=${JSON.stringify(inline)};window.__classicalEuropeResourceHashes=${JSON.stringify(hashes)};</script><script>${js}</script></body></html>`
}
writeFileSync(resolve(design, '动态预览.html'), html('duck'))
writeFileSync(resolve(design, `动态预览-V${manifest.version}.html`), html('duck'))
if (manifest.studyRedrawCompanions)
  writeFileSync(resolve(design, `动态预览-V${manifest.version}-翻书对照.html`), html('study-group'))
function redirect(file) {
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./${file}"><title>旧版动作预览已停用</title><p>旧版动作预览已停用，请打开当前重绘版。</p><a href="./${file}">打开完整角色帧预览V${manifest.version}</a></html>`
}
if (manifest.version >= 4)
  writeFileSync(resolve(design, '动态预览-V3.html'), redirect(`动态预览-V${manifest.version}.html`))
if (manifest.version >= 5)
  writeFileSync(resolve(design, '动态预览-V4.html'), redirect(`动态预览-V${manifest.version}.html`))
if (manifest.version >= 6) {
  writeFileSync(resolve(design, '动态预览-V5.html'), redirect(`动态预览-V${manifest.version}.html`))
  writeFileSync(
    resolve(design, '动态预览-V5-翻书对照.html'),
    redirect(`动态预览-V${manifest.version}-翻书对照.html`),
  )
}
if (manifest.version >= 7) {
  writeFileSync(resolve(design, '动态预览-V6.html'), redirect(`动态预览-V${manifest.version}.html`))
  writeFileSync(
    resolve(design, '动态预览-V6-翻书对照.html'),
    redirect(`动态预览-V${manifest.version}-翻书对照.html`),
  )
}
for (const c of manifest.characters) {
  if (manifest.version >= 7)
    writeFileSync(
      resolve(design, `${c.name}-${c.title}-动作预览-V6.html`),
      redirect(`${c.name}-${c.title}-动作预览-V${manifest.version}.html`),
    )
  writeFileSync(resolve(design, `${c.name}-${c.title}-动作预览.html`), html(c.id))
  writeFileSync(
    resolve(design, `${c.name}-${c.title}-动作预览-V${manifest.version}.html`),
    html(c.id),
  )
  if (manifest.version >= 4)
    writeFileSync(
      resolve(design, `${c.name}-${c.title}-动作预览-V3.html`),
      redirect(`${c.name}-${c.title}-动作预览-V${manifest.version}.html`),
    )
  if (manifest.version >= 5)
    writeFileSync(
      resolve(design, `${c.name}-${c.title}-动作预览-V4.html`),
      redirect(`${c.name}-${c.title}-动作预览-V${manifest.version}.html`),
    )
  if (manifest.version >= 6)
    writeFileSync(
      resolve(design, `${c.name}-${c.title}-动作预览-V5.html`),
      redirect(`${c.name}-${c.title}-动作预览-V${manifest.version}.html`),
    )
}
console.log(
  JSON.stringify({
    file: resolve(design, '动态预览.html'),
    individualPages: 7,
    engine: manifest.motionMode ?? 'whole-frame',
    offline: true,
    price: 300,
    formalCatalogChanged: false,
  }),
)
