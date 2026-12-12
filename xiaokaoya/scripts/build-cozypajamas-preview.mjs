import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { readRgbaPng, box } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'
import { registerAnatomicalLandmark } from './classical-europe-landmarks.mjs'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/睡衣-七位伙伴')
const output = resolve(root, '.runtime/cozypajamas-v1')
mkdirSync(output, { recursive: true })
const config = JSON.parse(readFileSync(resolve(design, '设计配置与提示词.json'), 'utf8'))
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const baselineFile = resolve(output, 'formal-catalog.sha256')
const formalCatalog = resolve(root, 'src/rewards/catalog.ts')
if (!existsSync(baselineFile)) writeFileSync(baselineFile, hash(formalCatalog))
if (hash(formalCatalog) !== readFileSync(baselineFile, 'utf8').trim())
  throw Error('Formal catalog changed')
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const timings = {
  idle: [700, 300, 300, 450, 500, 350, 300, 700],
  study: [1400, 140, 180, 180, 180, 180, 180, 180, 180, 160, 160, 480],
  rest: Array(8).fill(600),
  celebrate: Array(8).fill(350),
}
const homeDescriptions = {
  "duck": "双翅抱稳云朵枕，轻轻靠近、低头看看，再微笑着放回胸前。",
  "cat": "双爪托住月牙枕，轻轻抱近，低头微笑后放松双臂。",
  "bear": "一爪托稳小熊玩偶，轻轻举近脸旁，再放低微笑。",
  "rabbit": "双爪捧起星星枕，低头点点头，再轻轻放低。",
  "dog": "一爪抱稳星月故事书，轻轻举起展示封面，再收回胸前。",
  "pig": "双臂托稳毛绒毯，抱近一点，看看爱心角标后轻轻放低。",
  "panda": "一爪抱稳竹叶枕，轻轻靠近并微笑；眼罩留在额头，睁眼闭眼都保留黑眼圈。"
}

function register(sheet, cells, state, spec = {}) {
  const raw = cells.map((cell, sourceFrame) => {
    const bounds = box(sheet, cell.x, cell.y, cell.width, cell.height)
    if (!bounds.opaque) throw Error(`Empty ${state} pose ${sourceFrame}`)
    return {
      sourceFrame,
      sourceClip: [cell.x, cell.y, cell.width, cell.height],
      bounds,
      bodyMedian: cell.x + (bounds.left + bounds.right) / 2,
      baseline: cell.y + bounds.bottom,
    }
  })
  let frames
  if (state === 'idle') {
    // Align whole drawings by the lower body so intentional head bows remain visible.
    const anchored = raw.map((f) => {
      const [cx, cy, width] = f.sourceClip,
        b = f.bounds,
        xs = []
      for (
        let y = Math.round(b.top + (b.bottom - b.top) * 0.74);
        y <= Math.round(b.top + (b.bottom - b.top) * 0.92);
        y++
      )
        for (let x = 0; x < width; x++)
          if (sheet.rgba[((cy + y) * sheet.width + cx + x) * 4 + 3] >= 170) xs.push(x)
      const anchor = xs.length ? median(xs) : (b.left + b.right) / 2
      return { ...f, anchor }
    })
    const scale = Math.min(
      420 / median(raw.map((f) => f.bounds.bottom - f.bounds.top + 1)),
      232 /
        Math.max(
          ...anchored.flatMap((f) => [f.anchor - f.bounds.left, f.bounds.right + 1 - f.anchor]),
        ),
      450 / Math.max(...raw.map((f) => f.bounds.bottom - f.bounds.top + 1)),
    )
    frames = anchored.map((f) => ({
      sourceFrame: f.sourceFrame,
      clip: f.sourceClip,
      bounds: f.bounds,
      scale,
      x: 256 - f.anchor * scale,
      y: 472 - (f.bounds.bottom + 1) * scale,
    }))
  } else {
    const first = cells[0]
    const point = spec.facePoint ?? [
      Math.round(first.x + first.width * 0.5),
      Math.round(first.y + first.height * 0.3),
    ]
    const half = spec.faceHalf ?? [
      Math.max(12, Math.round(first.width * 0.075)),
      Math.max(9, Math.round(first.height * 0.045)),
    ]
    const aligned = registerAnatomicalLandmark(sheet, raw, { point, half, part: '固定面部中心' })
    const extents = aligned.map((f) => {
      const [cx, cy] = f.sourceClip,
        [lx, ly] = f.landmark.point,
        b = f.bounds
      return {
        left: lx - cx - b.left,
        right: cx + b.right + 1 - lx,
        top: ly - cy - b.top,
        bottom: cy + b.bottom + 1 - ly,
      }
    })
    const scale = Math.min(
      420 / median(extents.map((e) => e.top + e.bottom)),
      232 / Math.max(...extents.flatMap((e) => [e.left, e.right])),
      450 / (Math.max(...extents.map((e) => e.top)) + Math.max(...extents.map((e) => e.bottom))),
    )
    const faceY = 472 - Math.max(...extents.map((e) => e.bottom)) * scale
    frames = aligned.map((f) => ({
      sourceFrame: f.sourceFrame,
      clip: f.sourceClip,
      bounds: f.bounds,
      landmark: f.landmark,
      scale,
      x: 256 - (f.landmark.point[0] - f.sourceClip[0]) * scale,
      y: faceY - (f.landmark.point[1] - f.sourceClip[1]) * scale,
    }))
  }
  // Reuse the complete first drawing, without splicing body parts, for an exact loop join.
  frames[frames.length - 1] = structuredClone(frames[0])
  for (const f of frames) {
    const b = f.bounds
    if (
      b.left * f.scale + f.x < -1 ||
      (b.right + 1) * f.scale + f.x > 513 ||
      b.top * f.scale + f.y < -1 ||
      (b.bottom + 1) * f.scale + f.y > 513
    )
      throw Error(`Pose outside stage: ${state}/${f.sourceFrame}`)
  }
  return frames
}

const characters = config.characters.map((c) => {
  const basePath = c.baseFile ?? `assets/${c.id}-base-v1.png`
  const studyPath = c.studyFile ?? `assets/${c.id}-study-v1.png`
  const base = readRgbaPng(resolve(design, basePath)),
    study = readRgbaPng(resolve(design, studyPath))
  const baseCells = findAtlasCells(base, 4, 6),
    studyCells = findAtlasCells(study, 4, 3)
  const stateAtlases = {}
  for (const state of ['idle', 'study', 'rest', 'celebrate']) {
    const image = state === 'study' ? study : base
    const index = { idle: 0, rest: 8, celebrate: 16 }[state]
    let cells = state === 'study' ? studyCells : baseCells.slice(index, index + 8)
    if (c.frameSelection?.[state]) cells = c.frameSelection[state].map((i) => cells[i])
    const frames = register(image, cells, state, c.registration?.[state])
    const frameDurationsMs = timings[state]
    stateAtlases[state] = {
      path: state === 'study' ? studyPath : basePath,
      width: image.width,
      height: image.height,
      sha256: image.sha256,
      frames,
      frameDurationsMs,
      duration: frameDurationsMs.reduce((a, b) => a + b, 0) / 1000,
    }
  }
  return {
    id: c.id,
    name: c.name,
    fullName: c.fullName,
    title: c.title,
    displayName: `${c.name} · 睡衣伙伴衣橱 · ${c.title}`,
    itemId: c.itemId,
    price: null,
    ready: false,
    stateAtlases,
    descriptions: {
      idle: homeDescriptions[c.id],
      study: '一爪扶稳书本，另一爪捏页、抬起、翻过书脊并压平，最后收手。',
      rest: '道具放在身侧，全程闭眼，安静地呼吸和小憩。' + (c.id === 'panda' ? '眼罩留在额头，黑眼圈完整保留。' : ''),
      celebrate: '放下道具，空出双手，沿着连贯的手臂动作合掌、分开并鼓掌。',
    },
  }
})
const manifest = {
  version: 1,
  revision: '四态动作初版 V1',
  series: config.series,
  draft: true,
  published: false,
  price: null,
  sourcePixelsModified: false,
  formalCatalogSha256: hash(formalCatalog),
  characters,
}
writeFileSync(resolve(design, 'manifest.json'), JSON.stringify(manifest, null, 2))
const paths = [
  ...new Set(characters.flatMap((c) => Object.values(c.stateAtlases).map((s) => s.path))),
]
const images = Object.fromEntries(
  paths.map((path) => [
    path,
    'data:image/png;base64,' + readFileSync(resolve(design, path)).toString('base64'),
  ]),
)
const reference =
  'data:image/png;base64,' + readFileSync(resolve(design, 'reference.png')).toString('base64')
const template = readFileSync(resolve(root, 'scripts/art-preview/cozypajamas.html'), 'utf8')
writeFileSync(
  resolve(design, '动态预览.html'),
  template.replace(
    '/*COZYPAJAMAS_DATA*/',
    `window.cozypajamasData=${JSON.stringify(manifest)};window.cozypajamasImages=${JSON.stringify(images)};window.cozypajamasReference=${JSON.stringify(reference)};`,
  ),
)
writeFileSync(
  resolve(output, 'structure.json'),
  JSON.stringify(
    {
      characters: 7,
      states: 28,
      frames: 252,
      studyFramesPerCharacter: 12,
      published: false,
      price: null,
      sourcePixelsModified: false,
      formalCatalogSha256: manifest.formalCatalogSha256,
      assets: paths.map((path) => ({ path, sha256: hash(resolve(design, path)) })),
    },
    null,
    2,
  ),
)
console.log(
  JSON.stringify({
    file: resolve(design, '动态预览.html'),
    characters: 7,
    states: 28,
    frames: 252,
    published: false,
  }),
)
