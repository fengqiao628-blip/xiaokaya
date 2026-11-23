import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { createHash } from 'node:crypto'

// Read/inspect pixels only. The image-generation originals are never cropped or rewritten.
// Per-frame registration prevents tiny drawing offsets from making the body jump.
export function readRgbaPng(file) {
  const png = readFileSync(file)
  if (png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a')
    throw new Error(`Invalid PNG: ${file}`)
  const width = png.readUInt32BE(16),
    height = png.readUInt32BE(20)
  if (png[24] !== 8 || png[25] !== 6 || png[28] !== 0)
    throw new Error(`Expected non-interlaced RGBA8 PNG: ${file}`)
  const chunks = []
  for (let offset = 8; offset < png.length;) {
    const size = png.readUInt32BE(offset),
      kind = png.toString('ascii', offset + 4, offset + 8)
    if (kind === 'IDAT') chunks.push(png.subarray(offset + 8, offset + 8 + size))
    offset += size + 12
  }
  const raw = inflateSync(Buffer.concat(chunks)),
    stride = width * 4
  const rgba = Buffer.alloc(stride * height)
  const paeth = (a, b, c) => {
    const p = a + b - c,
      pa = Math.abs(p - a),
      pb = Math.abs(p - b),
      pc = Math.abs(p - c)
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
  }
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)],
      source = y * (stride + 1) + 1
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? rgba[y * stride + x - 4] : 0,
        up = y ? rgba[(y - 1) * stride + x] : 0,
        corner = y && x >= 4 ? rgba[(y - 1) * stride + x - 4] : 0
      const predict =
        filter === 0
          ? 0
          : filter === 1
            ? left
            : filter === 2
              ? up
              : filter === 3
                ? Math.floor((left + up) / 2)
                : filter === 4
                  ? paeth(left, up, corner)
                  : NaN
      if (!Number.isFinite(predict)) throw new Error(`Invalid PNG filter: ${file}`)
      rgba[y * stride + x] = (raw[source + x] + predict) & 255
    }
  }
  return { width, height, rgba, sha256: createHash('sha256').update(png).digest('hex') }
}
export function box(image, x0, y0, w, h, headOnly = false) {
  let left = Infinity,
    top = Infinity,
    right = -1,
    bottom = -1,
    opaque = 0,
    transparent = 0
  const xmax = Math.floor(x0 + w),
    ymax = Math.floor(y0 + h * (headOnly ? 0.51 : 1))
  for (let y = Math.ceil(y0); y < ymax; y++)
    for (let x = Math.ceil(x0); x < xmax; x++) {
      const a = image.rgba[(y * image.width + x) * 4 + 3]
      if (a < 8) transparent++
      if (a < 144) continue
      opaque++
      left = Math.min(left, x - x0)
      top = Math.min(top, y - y0)
      right = Math.max(right, x - x0)
      bottom = Math.max(bottom, y - y0)
    }
  if (!opaque) throw new Error('Empty sprite frame')
  return { left, top, right, bottom, opaque, transparent }
}
