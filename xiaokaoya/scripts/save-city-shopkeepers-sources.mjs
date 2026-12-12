import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { readRgbaPng } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'
const root = path.resolve(import.meta.dirname, '..'),
  design = path.join(root, 'docs/design/城市小店员-七位伙伴'),
  out = path.join(root, '.runtime/city-shopkeepers-v1')
const hash = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const all = fs
  .readdirSync(out)
  .filter((f) => /^generation-batch-\d+\.json$/.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(out, f), 'utf8')).records)
const selected = [...new Map(all.map((r) => [r.id + '/' + r.kind, r])).values()]
const configPath = path.join(design, '动作配置与提示词.json'),
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
if (selected.length !== 14) throw Error('Expected all 14 source atlases')
for (const r of selected) {
  const image = readRgbaPng(r.path)
  if (image.rgba[3] !== 0) throw Error('Expected transparent PNG corner: ' + r.target)
  findAtlasCells(image, 4, r.kind === 'study' ? 5 : 6)
}
for (const r of selected) {
  const target = path.join(design, r.target)
  if (fs.existsSync(target)) {
    if (hash(target) !== hash(r.path)) throw Error('Refuse overwrite differing PNG: ' + r.target)
  } else fs.copyFileSync(r.path, target)
  const image = readRgbaPng(target),
    cells = findAtlasCells(image, 4, r.kind === 'study' ? 5 : 6)
  if (image.rgba[3] !== 0) throw Error('Expected transparent PNG corner: ' + r.target)
  r.sha256 = hash(target)
  r.width = image.width
  r.height = image.height
  r.sourcePoses = cells.length
  const c = config.characters.find((c) => c.id === r.id)
  if (!c) throw Error('Unknown character')
  c[r.kind === 'study' ? 'studyFile' : 'baseFile'] = r.target
  console.log(r.id + '/' + r.kind + ': ' + cells.length + ' complete poses, original PNG preserved')
}
fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n')
fs.writeFileSync(
  path.join(design, 'imagegen-实际执行提示词.json'),
  JSON.stringify({ mode: '内置 image_gen', selected: selected.map(({ id, kind, target, prompt, correction }) => ({ id, kind, target, prompt, correction })) }, null, 2) + '\n',
)
fs.writeFileSync(
  path.join(design, '生成动作文件记录-V1.json'),
  JSON.stringify(
    {
      mode: '内置 image_gen',
      complete: selected.length === 14,
      records: selected,
      discarded: all.filter((r) => !selected.includes(r)),
    },
    null,
    2,
  ) + '\n',
)
