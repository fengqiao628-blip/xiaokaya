import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { readRgbaPng, box } from './companion-png.mjs'

/** Read-only diagnostics. Art warnings do not become a false claim of visual acceptance. */
export function inspectMidautumnCat(root = resolve('.')) {
  const file = resolve(root, 'public/rewards/midautumn/midautumn-cat-naitang-v2.png'),
    atlas = readRgbaPng(file)
  assert.equal(atlas.width, 4096)
  assert.equal(atlas.height, 2048)
  assert.equal(readFileSync(file)[25], 6)
  const frames = [],
    states = []
  for (const [row, state] of ['idle', 'study', 'rest', 'celebrate'].entries()) {
    const hashes = new Set(),
      rowFrames = []
    for (let col = 0; col < 8; col++) {
      const pixels = Buffer.alloc(512 * 512 * 4),
        edges = { left: 0, right: 0, top: 0, bottom: 0 }
      let transparentPixels = 0,
        saturatedFringeCandidates = 0,
        hiddenSaturatedPixels = 0
      for (let y = 0; y < 512; y++) {
        const offset = ((row * 512 + y) * atlas.width + col * 512) * 4
        atlas.rgba.copy(pixels, y * 2048, offset, offset + 2048)
        for (let x = 0; x < 512; x++) {
          const p = offset + x * 4,
            [r, g, b, a] = atlas.rgba.subarray(p, p + 4)
          if (a === 0) transparentPixels++
          if (a >= 8) {
            if (x < 4) edges.left++
            if (x >= 508) edges.right++
            if (y < 4) edges.top++
            if (y >= 508) edges.bottom++
          }
          const saturated = r > 240 && b < 32 && (g < 32 || g > 240)
          if (saturated && a >= 8) saturatedFringeCandidates++
          if (saturated && a < 8) hiddenSaturatedPixels++
        }
      }
      assert.ok(transparentPixels > 0, `${state} #${col + 1} needs transparency`)
      const sha256 = createHash('sha256').update(pixels).digest('hex'),
        bounds = box(atlas, col * 512, row * 512, 512, 512),
        head = box(atlas, col * 512, row * 512, 512, 512, true),
        frame = {
          state,
          frame: col + 1,
          row: row + 1,
          viewBox: `${col * 512} ${row * 512} 512 512`,
          bounds,
          head,
          headCenter: (head.left + head.right) / 2,
          edges,
          transparentPixels,
          saturatedFringeCandidates,
          hiddenSaturatedPixels,
          sha256,
        }
      frames.push(frame)
      rowFrames.push(frame)
      hashes.add(sha256)
    }
    assert.equal(hashes.size, 8, `${state} needs eight distinct frames`)
    const range = (values) => Math.max(...values) - Math.min(...values)
    states.push({
      state,
      distinctFrames: hashes.size,
      headBoundsCenterRange: range(rowFrames.map((f) => f.headCenter)),
      bottomBoundsRange: range(rowFrames.map((f) => f.bounds.bottom)),
      edgeWarningFrames: rowFrames
        .filter((f) => Object.values(f.edges).some((n) => n > 0))
        .map((f) => f.frame),
    })
  }
  return {
    width: atlas.width,
    height: atlas.height,
    columns: 8,
    rows: 4,
    framesPerState: 8,
    frameMilliseconds: 400,
    duration: 3.2,
    sha256: atlas.sha256,
    structuralChecksPassed: true,
    artApproved: false,
    states,
    frames,
    diagnosticNotes: [
      'Bounds use alpha >=144; edge warnings use alpha >=8 within 4 pixels of a cell edge.',
      'Saturated color counts are heuristic candidates, not a declaration that every such pixel is a defect.',
      'RGB where alpha <8 is distinguished from visible fringe. No source pixels are modified.',
      'Head-bound ranges may include headwear; inspect actual frame composites before judging motion.',
    ],
  }
}
export function inspectMidautumnCatRepair(root = resolve('.')) {
  const manifest = JSON.parse(
      readFileSync(resolve(root, 'src/rewards/midautumn-cat.manifest.json'), 'utf8'),
    ),
    frames = [],
    scales = new Set()
  for (const [state, sheet] of Object.entries(manifest.states)) {
    const image = readRgbaPng(resolve(root, 'public', sheet.path))
    assert.equal(image.width, sheet.width)
    assert.equal(image.height, sheet.height)
    assert.equal(image.sha256, sheet.sha256, 'Regenerate registration if a source sheet changes')
    assert.equal(sheet.frames.length, 8)
    for (const [index, pose] of sheet.frames.entries()) {
      const [x, y, width, height] = pose.sourceClip,
        bounds = box(image, x, y, width, height),
        target = [
          (x + bounds.left) * pose.scale + pose.x,
          (y + bounds.top) * pose.scale + pose.y,
          (x + bounds.right) * pose.scale + pose.x,
          (y + bounds.bottom) * pose.scale + pose.y,
        ],
        anchorX = pose.anchor * pose.scale + pose.x,
        baseline = pose.baseline * pose.scale + pose.y
      assert.ok(
        bounds.left > 3 && bounds.top > 3 && bounds.right < width - 4 && bounds.bottom < height - 4,
      )
      assert.ok(
        target[0] >= 24 && target[1] >= 24 && target[2] <= 488 && target[3] <= 496,
        `${state} ${index + 1} is clipped on the 512px stage`,
      )
      assert.ok(Math.abs(anchorX - 256) < 0.001 && Math.abs(baseline - 472) < 0.001)
      scales.add(pose.scale)
      frames.push({
        state,
        frame: index + 1,
        path: sheet.path,
        sourceClip: pose.sourceClip,
        targetBounds: target,
        anchorX,
        baseline,
        scale: pose.scale,
      })
    }
  }
  assert.equal(frames.length, 32)
  assert.equal(scales.size, 1, 'Keep one uniform scale, without per-frame distortion')
  return {
    version: manifest.version,
    completePoses: true,
    fixedAnchors: true,
    oneUniformScale: true,
    originalsPreserved: true,
    frames,
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = process.argv.includes('--repair')
      ? inspectMidautumnCatRepair()
      : inspectMidautumnCat(),
    output = process.argv.find((x) => x.startsWith('--output='))?.slice(9)
  if (output) {
    mkdirSync(dirname(resolve(output)), { recursive: true })
    writeFileSync(output, JSON.stringify(report, null, 2))
  }
  console.log(JSON.stringify({ ...report, frames: undefined }, null, 2))
}
