import { readFileSync, writeFileSync } from 'node:fs'
import { readRgbaPng, box } from './register-spring-dog.mjs'

// Original transparent files stay intact. Registration only records viewBoxes and offsets.
const timing = {
  duck: [1.9, 3, 0.78],
  cat: [2.8, 3, 0.72],
  bear: [3.6, 4, 1.04],
  rabbit: [2.8, 3, 0.72],
  pig: [3.3, 3, 0.8],
  panda: [2.4, 3.4, 0.96],
}
const animals = { dog: JSON.parse(readFileSync('src/companions/spring-dog.manifest.json', 'utf8')) }
for (const [id, durations] of Object.entries(timing)) {
  const states = {}
  for (const state of ['idle', 'study', 'rest', 'celebrate']) {
    const path = `companions/${id}/spring/${state}.png`
    const image = readRgbaPng(`public/${path}`)
    const cols = state === 'rest' ? 1 : 4,
      rows = state === 'rest' ? 1 : 2
    const w = image.width / cols,
      h = image.height / rows,
      frames = []
    for (let i = 0; i < cols * rows; i++) {
      const x = (i % cols) * w,
        y = Math.floor(i / cols) * h
      const b = box(image, x, y, w, h)
      if (b.transparent / (w * h) < 0.1) throw new Error(`Missing transparent gutter: ${path}/${i}`)
      if (state === 'rest') {
        const pad = 0.045 * w
        frames.push({
          viewBox: [
            x + b.left - pad,
            y + b.top - pad,
            b.right - b.left + 2 * pad,
            b.bottom - b.top + 2 * pad,
          ],
        })
      } else {
        const head = box(image, x, y, w, h, true)
        const scale = (0.84 * h) / (b.bottom - b.top)
        frames.push({
          viewBox: [x, y, w, h],
          scale: +scale.toFixed(6),
          x: +(((-0.02 * w - ((head.left + head.right) / 2 - w / 2) * scale) / w) * 512).toFixed(3),
          y: +(((0.07 * h - b.top * scale) / h) * 512).toFixed(3),
        })
      }
    }
    states[state] = {
      path,
      width: image.width,
      height: image.height,
      cols,
      rows,
      count: cols * rows,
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
  'src/companions/spring.manifest.json',
  JSON.stringify({ version: 1, animals }, null, 2) + '\n',
)
console.log(
  `Registered ${Object.keys(animals).length} spring companions, ${Object.keys(animals).length * 25} illustration frames`,
)
