import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { writeFileSync, copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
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
      entry: resolve(root, 'scripts/art-preview/midautumn-four.jsx'),
      name: 'MidautumnArtReview',
      formats: ['iife'],
    },
  },
})
const output = Array.isArray(result) ? result[0].output : result.output
const script = output
  .filter((x) => x.type === 'chunk')
  .map((x) => x.code)
  .join('\n')
const css = output
  .filter((x) => x.type === 'asset' && x.fileName.endsWith('.css'))
  .map((x) => x.source)
  .join('\n')
const file = resolve(root, 'docs/design/中秋赏月-四位伙伴/动态预览.html')
writeFileSync(
  file,
  `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>小考鸭 · 四位中秋伙伴动作预览</title><style>${css}</style></head><body><div id="root"></div><script>${script.replaceAll('</script', '<\\/script')}</script></body></html>`,
)
console.log(
  JSON.stringify({
    file,
    engine: 'src/rewards/RewardArt.tsx / RewardAtlas',
    offline: true,
    productionCatalogChanged: false,
  }),
)
// Fresh URL avoids an already-open V1 preview retaining its old bundled data.
copyFileSync(file, resolve(root, 'docs/design/中秋赏月-四位伙伴/动态预览-竹竹黑眼圈修正版.html'))
