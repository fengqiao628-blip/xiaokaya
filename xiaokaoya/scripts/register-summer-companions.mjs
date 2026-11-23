import { writeFileSync } from 'node:fs'
import { readRgbaPng, box } from './register-spring-dog.mjs'

// Register crops, never redraw or alter the approved whole-illustration PNGs.
const timing = {
  duck: [2.5, 3, 0.8],
  cat: [2.7, 3, 0.72],
  bear: [4, 3.5, 0.98],
  rabbit: [3, 3, 0.78],
  dog: [2.6, 3, 0.68],
  pig: [4, 3, 0.84],
  panda: [4, 3.4, 0.96],
}
const animals = {}
for (const [id, durations] of Object.entries(timing)) {
  const states = {}
  for (const state of ['idle', 'study', 'rest', 'celebrate']) {
    const path = `companions/${id}/summer/${state}.png`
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
        // Ignore an outstretched fan/bubbles when finding the head centre.
        const head = box(image, x + 0.22 * w, y, 0.56 * w, h, true)
        const centre = 0.22 * w + (head.left + head.right) / 2
        const scale = (0.84 * h) / (b.bottom - b.top)
        frames.push({
          viewBox: [x, y, w, h],
          scale: +scale.toFixed(6),
          x: +(((-0.02 * w - (centre - w / 2) * scale) / w) * 512).toFixed(3),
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
  'src/companions/summer.manifest.json',
  JSON.stringify({ version: 1, animals }, null, 2) + '\n',
)
console.log(
  `Registered ${Object.keys(animals).length} summer companions / ${Object.keys(animals).length * 25} illustration frames`,
)
