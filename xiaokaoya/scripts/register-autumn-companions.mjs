import { writeFileSync } from 'node:fs'
import { readRgbaPng, box } from './companion-png.mjs'
import { findAtlasCells } from './atlas-registration.ts'

// A single atlas per animal is decoded once across all four states.
// Images stay intact; frame windows and registration only inspect pixels.
const timing = {
  duck: [3.2, 3.2, 0.9],
  cat: [3.8, 3.1, 0.8],
  bear: [4.4, 3.6, 1.05],
  rabbit: [3.7, 3.1, 0.88],
  dog: [3.3, 3, 0.74],
  pig: [4, 3.2, 0.9],
  panda: [4.2, 3.6, 1.02],
}
const cellIndices = {
  idle: [0, 0, 1, 1, 2, 2, 3, 3],
  study: [4, 5, 6, 7, 8, 9, 10, 11],
  rest: [12],
  celebrate: [16, 16, 17, 17, 18, 18, 19, 19],
}
const animals = {}
for (const [id, durations] of Object.entries(timing)) {
  const path = `companions/${id}/autumn/atlas.png`
  const image = readRgbaPng(`public/${path}`),
    states = {}
  const cells = findAtlasCells(image, 4, 5)
  for (const [state, indices] of Object.entries(cellIndices)) {
    const selected = state === 'rest' && id === 'rabbit' ? [14] : indices
    const frames = selected.map((cell) => {
      const { x, y, width: w, height: h } = cells[cell]
      const b = box(image, x, y, w, h)
      if (b.transparent / (w * h) < 0.1)
        throw new Error(`Missing transparent gutter: ${path}/${cell}`)
      if (state === 'rest') {
        const pad = 0.04 * w
        return {
          sourceCell: cell,
          sourceClip: [x, y, w, h],
          viewBox: [
            x + b.left - pad,
            y + b.top - pad,
            b.right - b.left + 2 * pad,
            b.bottom - b.top + 2 * pad,
          ],
        }
      }
      const head = box(image, x + 0.2 * w, y, 0.6 * w, h, true)
      const centre = x + 0.2 * w + (head.left + head.right) / 2
      const size = Math.max(w, h),
        squareX = x + (w - size) / 2,
        squareY = y + (h - size) / 2
      const scale = (0.84 * size) / (b.bottom - b.top)
      return {
        sourceCell: cell,
        sourceClip: [x, y, w, h],
        viewBox: [squareX, squareY, size, size],
        scale: +scale.toFixed(6),
        x: +(((-0.02 * size - (centre - squareX - size / 2) * scale) / size) * 512).toFixed(3),
        y: +(((0.07 * size - (y + b.top - squareY) * scale) / size) * 512).toFixed(3),
      }
    })
    states[state] = {
      path,
      width: image.width,
      height: image.height,
      cols: state === 'rest' ? 1 : 8,
      rows: 1,
      count: frames.length,
      sha256: image.sha256,
      duration:
        state === 'idle'
          ? durations[0]
          : state === 'study'
            ? durations[1]
            : state === 'celebrate'
              ? durations[2]
              : 4.2,
      frames,
    }
  }
  animals[id] = { version: 2, style: 'approved-textured-illustration', states }
}
writeFileSync(
  'src/companions/autumn.manifest.json',
  JSON.stringify({ version: 1, atlas: { cols: 4, rows: 5 }, animals }, null, 2) + '\n',
)
const uniquePoses = Object.values(animals).reduce(
  (count, animal) =>
    count +
    new Set(
      Object.values(animal.states).flatMap((sheet) =>
        sheet.frames.map((frame) => frame.viewBox.join(',')),
      ),
    ).size,
  0,
)
console.log(
  `Registered ${Object.keys(animals).length} autumn companions / 175 playback frames (${uniquePoses} unique key poses).`,
)
