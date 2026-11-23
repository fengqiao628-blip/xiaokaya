import { writeFileSync } from 'node:fs'
import { readRgbaPng, box } from './companion-png.mjs'
export { readRgbaPng, box } from './companion-png.mjs'
const result = { version: 2, style: 'approved-textured-illustration', states: {} }
for (const state of ['idle', 'study', 'rest', 'celebrate']) {
  const path = `companions/dog/spring/${state}.png`,
    image = readRgbaPng(`public/${path}`)
  const cols = state === 'rest' ? 1 : 4,
    rows = state === 'rest' ? 1 : 2,
    count = cols * rows,
    w = image.width / cols,
    h = image.height / rows
  const frames = []
  for (let i = 0; i < count; i++) {
    const x = (i % cols) * w,
      y = Math.floor(i / cols) * h,
      b = box(image, x, y, w, h)
    if (b.transparent / (w * h) < 0.1)
      throw new Error(`Sprite lacks transparent margin: ${path} frame ${i}`)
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
      const scale = (0.84 * h) / (b.bottom - b.top),
        headCenter = (head.left + head.right) / 2
      const shiftX = -0.02 * w - (headCenter - w / 2) * scale,
        shiftY = 0.07 * h - b.top * scale
      frames.push({
        viewBox: [x, y, w, h],
        scale: Number(scale.toFixed(6)),
        x: Number(((shiftX / w) * 512).toFixed(3)),
        y: Number(((shiftY / h) * 512).toFixed(3)),
      })
    }
  }
  result.states[state] = {
    path,
    width: image.width,
    height: image.height,
    cols,
    rows,
    count,
    sha256: image.sha256,
    duration: state === 'idle' ? 1.35 : state === 'study' ? 3 : state === 'celebrate' ? 0.64 : 4.2,
    frames,
  }
}
writeFileSync('src/companions/spring-dog.manifest.json', JSON.stringify(result, null, 2) + '\n')
console.log(
  Object.fromEntries(
    Object.entries(result.states).map(([s, v]) => [
      s,
      { width: v.width, height: v.height, frames: v.count, alpha: 'verified' },
    ]),
  ),
)
