import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { readRgbaPng } from './companion-png.mjs'
const inspected = new Map()
const assets = JSON.parse(readFileSync('src/companions/artwork.generated.json', 'utf8'))
const spring = JSON.parse(readFileSync('src/companions/spring-dog.manifest.json', 'utf8'))
const collection = JSON.parse(readFileSync('src/companions/spring.manifest.json', 'utf8')).animals
const summer = JSON.parse(readFileSync('src/companions/summer.manifest.json', 'utf8')).animals
const autumn = JSON.parse(readFileSync('src/companions/autumn.manifest.json', 'utf8')).animals
const winter = JSON.parse(readFileSync('src/companions/winter.manifest.json', 'utf8')).animals
const catalog = JSON.parse(readFileSync('src/companions/catalog.json', 'utf8'))
const expected = catalog
  .filter((animal) => animal.assets.idle.endsWith('.svg'))
  .flatMap((animal) => [
    ...Object.values(animal.assets),
    `companions/${animal.id}/blink.svg`,
    `companions/${animal.id}/idle-blink.svg`,
  ])
assert.deepEqual(Object.keys(assets).sort(), expected.sort(), 'Incomplete companion drawings')
for (const [path, svg] of Object.entries(assets)) {
  assert.match(
    path,
    /^companions\/[a-z]+\/(?:spring\/)?(?:idle|study|rest|celebrate|blink|idle-blink)\.svg$/,
  )
  assert.equal(
    svg,
    readFileSync(`public/${path}`, 'utf8'),
    `Inline/exported drawing mismatch: ${path}`,
  )
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.doesNotMatch(
    svg,
    /<script|<foreignObject|<!DOCTYPE|\bon[a-z]+\s*=|\b(?:href|src)\s*=/i,
    `Unsafe bundled vector: ${path}`,
  )
}
assert.deepEqual(Object.keys(collection).sort(), catalog.map((animal) => animal.id).sort())
assert.deepEqual(collection.dog, spring, 'Approved dog registration must remain unchanged')
for (const [season, animals] of Object.entries({ spring: collection, summer, autumn, winter })) {
  assert.deepEqual(Object.keys(animals).sort(), catalog.map((animal) => animal.id).sort())
  for (const [animal, illustration] of Object.entries(animals)) {
    assert.deepEqual(Object.keys(illustration.states).sort(), [
      'celebrate',
      'idle',
      'rest',
      'study',
    ])
    for (const [state, sheet] of Object.entries(illustration.states)) {
      assert.equal(
        sheet.path,
        `companions/${animal}/${season}/${season === 'autumn' || season === 'winter' ? 'atlas' : state}.png`,
      )
      const png = readFileSync(`public/${sheet.path}`)
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
      assert.equal(png[25], 6, 'Illustrations must have alpha')
      assert.equal(png.readUInt32BE(16), sheet.width)
      assert.equal(png.readUInt32BE(20), sheet.height)
      assert.equal(createHash('sha256').update(png).digest('hex'), sheet.sha256)
      assert.equal(
        sheet.frames.length,
        season === 'winter' ? (state === 'study' ? 8 : 4) : state === 'rest' ? 1 : 8,
      )
      if (season === 'autumn' || season === 'winter') {
        if (!inspected.has(sheet.path))
          inspected.set(sheet.path, readRgbaPng(`public/${sheet.path}`))
        const image = inspected.get(sheet.path)
        for (const frame of sheet.frames) {
          assert.equal(frame.sourceClip?.length, 4, 'Each atlas frame needs its own clip boundary')
          const [x, y, w, h] = frame.sourceClip
          assert.ok(x >= 0 && y >= 0 && x + w <= image.width && y + h <= image.height)
          const alpha = (px, py) => image.rgba[(py * image.width + px) * 4 + 3]
          for (let px = x; px < x + w; px++) {
            assert.ok(
              alpha(px, y) < 16 && alpha(px, y + h - 1) < 16,
              `Clipped top/bottom: ${animal}/${state}`,
            )
          }
          for (let py = y; py < y + h; py++) {
            assert.ok(
              alpha(x, py) < 16 && alpha(x + w - 1, py) < 16,
              `Clipped side: ${animal}/${state}`,
            )
          }
        }
      }
    }
  }
}
console.log(
  `Verified companions: ${expected.length} legacy SVGs + ${catalog.length} companions × 4 seasons / ${catalog.length * 95} registered playback frames`,
)
for (const mode of ['day', 'night']) {
  const scene = readFileSync(`public/themes/summer/blue-coast-${mode}.png`)
  assert.equal(scene.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(scene.readUInt32BE(16) / scene.readUInt32BE(20), 3)
}
console.log('Verified blue coast day/night scenes.')
for (const mode of ['day', 'night']) {
  const scene = readFileSync(`public/themes/autumn/maple-meadow-${mode}.png`)
  assert.equal(scene.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(scene.readUInt32BE(16) / scene.readUInt32BE(20), 3)
}
for (const asset of ['maple-branch', 'reading-corner']) {
  const image = readFileSync(`public/themes/autumn/${asset}.png`)
  assert.equal(image[25], 6, `${asset} must remain transparent`)
}
console.log('Verified autumn day/night scenes and transparent decorative layers.')
for (const mode of ['day', 'night']) {
  const bundled = readFileSync(`public/themes/winter/newyear-street-${mode}.png`)
  assert.deepEqual(
    bundled,
    readFileSync(`docs/design/冬·新岁/assets/street-${mode}.png`),
    'Winter scene must match the approved preview',
  )
}
const approvedWinter = JSON.parse(
  readFileSync('docs/design/冬·新岁/assets/manifest.json', 'utf8'),
).animals
for (const [id, animal] of Object.entries(winter)) {
  for (const [state, sheet] of Object.entries(animal.states)) {
    assert.equal(sheet.sha256, approvedWinter[id].sha256)
    assert.deepEqual(
      sheet.frames.map((f) => ({
        sourceCell: f.sourceCell,
        clip: f.sourceClip,
        viewBox: f.viewBox,
      })),
      approvedWinter[id].states[state],
      'Approved winter registration changed',
    )
  }
}
console.log('Verified exact approved New Year scenes, atlases and all 140 key poses.')
