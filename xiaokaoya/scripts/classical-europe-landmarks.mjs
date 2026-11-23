// Read-only matching of explicitly reviewed anatomical landmarks. No crop,
// pixel edits, local part replacement, per-frame scaling or body-layer masks.
export function registerAnatomicalLandmark(image, frames, spec) {
  const [sx, sy] = spec.point,
    [hw, hh] = spec.half,
    first = frames[0],
    points = []
  for (let dy = -hh; dy <= hh; dy += 2)
    for (let dx = -hw; dx <= hw; dx += 2) {
      const k = ((sy + dy) * image.width + sx + dx) * 4,
        a = image.rgba[k + 3] / 255
      points.push({
        dx,
        dy,
        values: [
          image.rgba[k] * a,
          image.rgba[k + 1] * a,
          image.rgba[k + 2] * a,
          image.rgba[k + 3],
        ],
      })
    }
  function loss(x, y) {
    let sum = 0
    for (const p of points) {
      const px = x + p.dx,
        py = y + p.dy
      if (px < 0 || py < 0 || px >= image.width || py >= image.height) return Infinity
      const k = (py * image.width + px) * 4,
        a = image.rgba[k + 3] / 255
      for (let c = 0; c < 4; c++) {
        const v = c === 3 ? image.rgba[k + 3] : image.rgba[k + c] * a
        sum += (v - p.values[c]) ** 2
      }
    }
    return sum / (points.length * 4)
  }
  return frames.map((f, index) => {
    let best = { x: sx, y: sy, loss: 0 }
    if (index) {
      const ex = Math.round(sx + f.bodyMedian - first.bodyMedian),
        ey = Math.round(sy + f.baseline - first.baseline)
      best = { loss: Infinity }
      const [cx, cy, cw, ch] = f.sourceClip
      const consider = (x, y) => {
        if (x - hw < cx || x + hw >= cx + cw || y - hh < cy || y + hh >= cy + ch) return
        const value = loss(x, y) + 0.2 * ((x - ex) ** 2 + (y - ey) ** 2)
        if (value < best.loss) best = { x, y, loss: value }
      }
      for (let y = ey - 20; y <= ey + 20; y += 2)
        for (let x = ex - 36; x <= ex + 36; x += 2) consider(x, y)
      const coarse = { ...best }
      for (let y = coarse.y - 2; y <= coarse.y + 2; y++)
        for (let x = coarse.x - 2; x <= coarse.x + 2; x++) consider(x, y)
    }
    if (!Number.isFinite(best.loss)) throw Error('Missing anatomical landmark: ' + spec.part)
    return {
      ...f,
      anchor: best.x + (spec.offsetX ?? 0),
      landmark: {
        part: spec.part,
        point: [best.x, best.y],
        offsetX: spec.offsetX ?? 0,
        rms: Math.sqrt(loss(best.x, best.y)),
        half: spec.half,
      },
      registrationMode: 'anatomical-whole-frame',
    }
  })
}
