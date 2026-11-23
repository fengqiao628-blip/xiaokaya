import { describe, it, expect } from 'vitest'
import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { findAtlasCells, type AtlasPixels, type AtlasCell } from '../../scripts/atlas-registration'
import { SeasonalCompanion } from '../../src/companions/SeasonalCompanion'

function fixture(): AtlasPixels {
  const image = { width: 400, height: 500, rgba: new Uint8Array(400 * 500 * 4) }
  const xs = [
    [8, 103],
    [118, 201],
    [224, 296],
    [323, 390],
  ]
  const ys = [
    [8, 103],
    [118, 196],
    [213, 291],
    [318, 371],
    [388, 489],
  ]
  const paint = (left: number, top: number, right: number, bottom: number, alpha = 255) => {
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        image.rgba[(y * image.width + x) * 4 + 3] = alpha
      }
  }
  for (const [left, right] of xs) for (const [top, bottom] of ys) paint(left, top, right, bottom)
  // A leaf extends below the nominal first row; a soft cuff crosses a nominal column.
  paint(118, 101, 130, 108)
  paint(104, 15, 106, 100, 32)
  return image
}
const contains = (cell: AtlasCell, x: number, y: number) =>
  x >= cell.x && x < cell.x + cell.width && y >= cell.y && y < cell.y + cell.height

describe('nonuniform illustration atlas boundaries', () => {
  it('keeps the complete overhanging leaf and soft clothing edges inside their original pose', () => {
    const cells = findAtlasCells(fixture(), 4, 5)
    expect(cells).toHaveLength(20)
    expect(contains(cells[1], 125, 108)).toBe(true)
    expect(contains(cells[0], 106, 50)).toBe(true)
    expect(cells[1].y + cells[1].height).toBeGreaterThan(cells[0].y + cells[0].height)
  })
  it('excludes the previous feet from study and the next hat from rest without clipping celebration', () => {
    const cells = findAtlasCells(fixture(), 4, 5)
    expect(contains(cells[4], 30, 103)).toBe(false)
    expect(contains(cells[12], 30, 388)).toBe(false)
    expect(contains(cells[16], 30, 388)).toBe(true)
    expect(contains(cells[12], 30, 371)).toBe(true)
  })
  it('retains every known pose corner with independent per-column row spacing', () => {
    const cells = findAtlasCells(fixture(), 4, 5)
    const xs = [
      [8, 103],
      [118, 201],
      [224, 296],
      [323, 390],
    ]
    const ys = [
      [8, 103],
      [118, 196],
      [213, 291],
      [318, 371],
      [388, 489],
    ]
    for (let row = 0; row < 5; row++)
      for (let column = 0; column < 4; column++) {
        const cell = cells[row * 4 + column]
        expect(contains(cell, xs[column][0], ys[row][0])).toBe(true)
        expect(contains(cell, xs[column][1], ys[row][1])).toBe(true)
      }
  })
  it('rejects an opaque or empty atlas instead of silently cutting at estimated grid lines', () => {
    const image = fixture()
    for (let offset = 3; offset < image.rgba.length; offset += 4) image.rgba[offset] = 127
    expect(() => findAtlasCells(image, 4, 5)).toThrow('transparent separator')
    image.rgba.fill(0)
    expect(() => findAtlasCells(image, 4, 5)).toThrow('Empty atlas')
  })
})

it('gives simultaneous study/rest figures independent clip IDs and references on their shared atlas', () => {
  const html = renderToStaticMarkup(
    createElement(
      Fragment,
      null,
      createElement(SeasonalCompanion, { season: 'autumn', id: 'duck', state: 'rest' }),
      createElement(SeasonalCompanion, { season: 'autumn', id: 'duck', state: 'study' }),
    ),
  )
  const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1])
  const refs = [...html.matchAll(/clip-path="url\(#([^"]+)\)"/g)].map((m) => m[1])
  expect(ids).toHaveLength(9)
  expect(new Set(ids).size).toBe(9)
  expect(refs.sort()).toEqual([...ids].sort())
})
