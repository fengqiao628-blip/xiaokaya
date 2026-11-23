export type AtlasPixels = { width: number; height: number; rgba: Uint8Array }
export type AtlasCell = { x: number; y: number; width: number; height: number }

/** A separator must be an actual transparent gutter, never an estimated grid line. */
function gutter(projection: Uint32Array, expected: number, radius: number): number {
  const lower = Math.max(1, Math.ceil(expected - radius))
  const upper = Math.min(projection.length - 1, Math.floor(expected + radius))
  const gaps: { middle: number; length: number }[] = []
  for (let point = lower; point <= upper; point++) {
    if (projection[point]) continue
    const start = point
    while (point <= upper && projection[point] === 0) point++
    if (point - start >= 2)
      gaps.push({ middle: Math.floor((start + point) / 2), length: point - start })
  }
  gaps.sort(
    (a, b) => b.length - a.length || Math.abs(a.middle - expected) - Math.abs(b.middle - expected),
  )
  if (!gaps.length)
    throw new Error('Atlas has no transparent separator near the expected frame boundary')
  return gaps[0].middle
}

/**
 * Generators do not place rows at exact fractions of the image height.
 * Split at real alpha gutters, independently for each column, preserving props
 * that extend beyond an estimated cell and keeping adjacent poses out.
 */
export function findAtlasCells(image: AtlasPixels, columns: number, rows: number): AtlasCell[] {
  const { width, height, rgba } = image
  if (
    !Number.isInteger(columns) ||
    !Number.isInteger(rows) ||
    columns < 1 ||
    rows < 1 ||
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < columns ||
    height < rows ||
    rgba.length !== width * height * 4
  )
    throw new Error('Invalid atlas dimensions')
  const vertical = new Uint32Array(width)
  let occupied = 0
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] < 16) continue
      vertical[x]++
      occupied++
    }
  if (!occupied) throw new Error('Empty atlas')
  const xCuts = [
    0,
    ...Array.from({ length: columns - 1 }, (_, i) =>
      gutter(vertical, (width * (i + 1)) / columns, (width / columns) * 0.3),
    ),
    width,
  ]
  const cells: AtlasCell[] = Array(columns * rows)
  for (let column = 0; column < columns; column++) {
    const left = xCuts[column],
      right = xCuts[column + 1]
    const horizontal = new Uint32Array(height)
    for (let y = 0; y < height; y++)
      for (let x = left; x < right; x++) {
        if (rgba[(y * width + x) * 4 + 3] >= 16) horizontal[y]++
      }
    const yCuts = [
      0,
      ...Array.from({ length: rows - 1 }, (_, i) =>
        gutter(horizontal, (height * (i + 1)) / rows, (height / rows) * 0.3),
      ),
      height,
    ]
    for (let row = 0; row < rows; row++) {
      cells[row * columns + column] = {
        x: left,
        y: yCuts[row],
        width: right - left,
        height: yCuts[row + 1] - yCuts[row],
      }
    }
  }
  return cells
}
