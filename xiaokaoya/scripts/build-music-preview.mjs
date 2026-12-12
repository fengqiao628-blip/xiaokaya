import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { readRgbaPng, box } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'
import { registerAnatomicalLandmark } from './classical-europe-landmarks.mjs'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/乐器主题-七位伙伴')
const output = resolve(root, '.runtime/music-v1')
mkdirSync(output, { recursive: true })
const config = JSON.parse(readFileSync(resolve(design, '动作配置与提示词.json'), 'utf8'))
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const baselineFile = resolve(output, 'formal-catalog.sha256')
const formalCatalog = resolve(root, 'src/rewards/catalog.ts')
if (!existsSync(baselineFile)) writeFileSync(baselineFile, hash(formalCatalog))
if (hash(formalCatalog) !== readFileSync(baselineFile, 'utf8').trim())
  throw Error('Formal catalog changed')
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const timings = {
  idle: Array(8).fill(300),
  study: [1400, 140, 180, 180, 180, 180, 180, 180, 180, 160, 160, 480],
  rest: Array(8).fill(600),
  celebrate: Array(8).fill(350),
}
const homeDescriptions = {
  "duck": "双翅托稳小号，连续按下、松开活塞，随乐句轻轻换气。",
  "cat": "一爪扶琴颈，另一爪贴着琴弦往返拉弓，自然地演奏小提琴。",
  "bear": "大提琴底针稳稳着地，一爪扶琴颈，另一爪连续往返拉弓。",
  "rabbit": "双爪握稳长笛，配合乐句交替按键，表情轻松自然。",
  "dog": "一爪扶稳琴颈、按住和弦，另一爪在音孔处连续上下拨弦。",
  "pig": "双爪握住手风琴两端，连贯地拉开、收拢风箱并轻按琴键。",
  "panda": "双爪各握一根鼓槌，左右交替击鼓并自然回弹；完整黑眼圈始终保留。"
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
  frames[frames.length - 1] = structuredClone(frames[state === 'study' ? 8 : 0])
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
  const restEndPath = c.restEndFile
  const base = readRgbaPng(resolve(design, basePath)),
    study = readRgbaPng(resolve(design, studyPath)),
    restEnd = restEndPath ? readRgbaPng(resolve(design, restEndPath)) : null
  const baseCells = findAtlasCells(base, 4, 6),
    studyCells = findAtlasCells(study, 4, 5),
    restEndCells = restEnd ? findAtlasCells(restEnd, 4, 4) : null
  const stateAtlases = {}
  for (const state of ['idle', 'study', 'rest', 'celebrate']) {
    const separate = restEnd && (state === 'rest' || state === 'celebrate')
    const image = state === 'study' ? study : separate ? restEnd : base
    const index = separate ? (state === 'rest' ? 0 : 8) : { idle: 0, rest: 8, celebrate: 16 }[state]
    let cells = state === 'study' ? studyCells : (separate ? restEndCells : baseCells).slice(index, index + 8)
    if (c.frameSelection?.[state]) cells = c.frameSelection[state].map((i) => cells[i])
    const registered = register(image, cells, state, c.registration?.[state])
    let frames = state === 'study' ? registered.slice(8) : registered
    const quietRest = state === 'rest' && c.quietRest
    if (quietRest) {
      // One complete, reviewed pose keeps the eyelids and head angle identical.
      // Subpixel vertical breathing has no lateral shift, rotation or per-frame scaling.
      const pose = frames[0]
      frames = [0, -0.08, -0.2, -0.35, -0.2, -0.08, 0, 0].map(dy => ({
        ...structuredClone(pose),
        sourceFrame: 0,
        y: pose.y + dy,
      }))
    }
    const frameDurationsMs = quietRest ? Array(8).fill(1000) : timings[state]
    stateAtlases[state] = {
      path: state === 'study' ? studyPath : separate ? restEndPath : basePath,
      width: image.width,
      height: image.height,
      sha256: image.sha256,
      frames,
      frameDurationsMs,
      duration: frameDurationsMs.reduce((a, b) => a + b, 0) / 1000,
    }
    if (state === 'study') {
      stateAtlases[state].intro = {
        frames: registered.slice(0, 8),
        frameDurationsMs: [350, 350, 380, 420, 400, 360, 340, 460],
        labels: ['收拢演奏姿势', '稳稳握住乐器', '移向固定支架', '缓缓安置', '确认支撑稳固', '松手离开乐器', '双手移向书本', '打开书本'],
      }
      stateAtlases[state].phaseLabels = ['静静阅读', '捏住右页角', '抬页30°', '抬页60°', '纸页直立', '越过书脊', '向左放低', '纸页落下', '轻轻压平', '松开页角', '收手回右侧', '恢复阅读']
    }
  }
  return {
    id: c.id,
    name: c.name,
    fullName: c.fullName,
    instrument: c.instrument,
    title: c.title,
    displayName: `${c.name} · 森林小小乐团 · ${c.title}`,
    itemId: c.itemId,
    price: null,
    ready: false,
    stateAtlases,
    descriptions: {
      idle: homeDescriptions[c.id],
      study: '先沿原握持方向将乐器安置稳妥，再打开书本；一爪扶书，一爪捏页、抬页、越过书脊、压平并收回。',
      rest: '乐器安放在身侧，合上书本，双爪放松，全程闭眼小憩。' + (c.id === 'panda' ? '双侧完整黑眼圈保留。' : ''),
      celebrate: '放下道具，空出双手，沿着连贯的手臂动作合掌、分开并鼓掌。',
    },
  }
})
const manifest = {
  version: 1,
  revision: '奶糖安静闭眼休息 V3',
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
  'data:image/png;base64,' + readFileSync(resolve(design, config.reference)).toString('base64')
const template = readFileSync(resolve(root, 'scripts/art-preview/music.html'), 'utf8')
writeFileSync(
  resolve(design, '动态预览.html'),
  template.replace(
    '/*MUSIC_DATA*/',
    `window.musicData=${JSON.stringify(manifest)};window.musicImages=${JSON.stringify(images)};window.musicReference=${JSON.stringify(reference)};`,
  ),
)
writeFileSync(
  resolve(output, 'structure.json'),
  JSON.stringify(
    {
      characters: 7,
      states: 28,
      frames: 252,
      introductoryFrames: 56,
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
