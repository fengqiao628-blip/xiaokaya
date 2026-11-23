import { findAtlasCells } from './atlas-registration.ts'

// Rows are not perfectly aligned horizontally in the generated source sheets.
// Locate real alpha gutters within EACH row, preserving the entire drawing.
export function findClassicalEuropeCells(image) {
  return findAtlasCells(image, 1, 2).flatMap((row) => {
    const rowPixels = {
      width: image.width,
      height: row.height,
      rgba: image.rgba.subarray(row.y * image.width * 4, (row.y + row.height) * image.width * 4),
    }
    return findAtlasCells(rowPixels, 4, 1).map((cell) => ({ ...cell, y: cell.y + row.y }))
  })
}

// Read-only translation registration. Track a small, static patch on the lower
// torso/legs; the tip of a moving hem, tassel or one shoe is not an anchor.
// Source pixels are never edited. Every state retains all eight drawing poses.
export function registerFixedBody(image, frames) {
  const first = frames[0]
  const [l, t, r, b] = first.sourceBounds
  const centerX = first.anchor
  const centerY = t + (b - t) * 0.82
  const half = Math.min(25, (b - t) * 0.07)
  const halfWidth = Math.min(72, (r - l) * 0.28)
  const points = []
  for (let dy = -half; dy <= half; dy += 3)
    for (let dx = -halfWidth; dx <= halfWidth; dx += 4) {
      const x = Math.round(centerX + dx),
        y = Math.round(centerY + dy)
      const i = (y * image.width + x) * 4
      if (image.rgba[i + 3] < 180) continue
      points.push({ dx, dy, rgb: [image.rgba[i], image.rgba[i + 1], image.rgba[i + 2]] })
    }
  if (points.length < 35) throw new Error('Not enough stable-body texture')
  const loss = (cx, cy) => {
    let sum = 0
    for (const p of points) {
      const x = Math.round(cx + p.dx),
        y = Math.round(cy + p.dy)
      if (x < 0 || y < 0 || x >= image.width || y >= image.height) return Infinity
      const i = (y * image.width + x) * 4
      if (image.rgba[i + 3] < 144) {
        sum += 3 * 255 ** 2
        continue
      }
      for (let c = 0; c < 3; c++) sum += (image.rgba[i + c] - p.rgb[c]) ** 2
    }
    return sum / (points.length * 3)
  }
  const tracked = frames.map((frame, index) => {
    const expectedX = centerX + frame.bodyMedian - first.bodyMedian
    const expectedY = centerY + frame.baseline - first.baseline
    const rankedLoss = (x, y) => loss(x, y) + 1.2 * ((x - expectedX) ** 2 + (y - expectedY) ** 2)
    let best = { x: centerX, y: centerY, score: 0 }
    if (index) {
      best = { score: Infinity }
      const [cx, cy, cw, ch] = frame.sourceClip
      for (let y = expectedY - 24; y <= expectedY + 24; y += 4)
        for (let x = expectedX - 34; x <= expectedX + 34; x += 4) {
          if (
            x - halfWidth < cx ||
            x + halfWidth >= cx + cw ||
            y - half < cy ||
            y + half >= cy + ch
          )
            continue
          const score = rankedLoss(x, y)
          if (score < best.score) best = { x, y, score }
        }
      const coarse = { ...best }
      for (let y = coarse.y - 4; y <= coarse.y + 4; y++)
        for (let x = coarse.x - 4; x <= coarse.x + 4; x++) {
          const score = rankedLoss(x, y)
          if (score < best.score) best = { x, y, score }
        }
    }
    if (!Number.isFinite(best.score)) throw new Error('Unable to register static body patch')
    return {
      ...frame,
      anchor: best.x + (first.anchor - centerX),
      baseline: best.y + (first.baseline - centerY),
      stableBodyPoint: [best.x, best.y],
      bodyMatchRms: Math.sqrt(loss(best.x, best.y)),
      registrationPatch: { center: [centerX, centerY], half, halfWidth, samples: points.length },
    }
  })
  return tracked
}
