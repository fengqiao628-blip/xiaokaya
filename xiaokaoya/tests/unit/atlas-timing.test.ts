import { expect, it } from 'vitest'
import { atlasPoseAt, celebrationPlaybackMs } from '../../src/rewards/atlas-timing'
import { rewardItem } from '../../src/rewards/catalog'

it('lets wedding and European ending sequences finish, with the original fallback for seasonal outfits', () => {
  expect(celebrationPlaybackMs(rewardItem('wedding-flower-rabbit-v1'))).toBe(2800)
  expect(celebrationPlaybackMs(rewardItem('classical-europe-duck-v1'))).toBe(3200)
  expect(celebrationPlaybackMs(rewardItem('pajamas-duck-v1'))).toBe(3200)
  expect(celebrationPlaybackMs()).toBe(2600)
})

it('keeps the approved reading pause, fast page turn, final rest and exact loop boundary', () => {
  const timing = [1400, 140, 180, 180, 180, 180, 180, 180, 180, 160, 160, 480]
  expect(atlasPoseAt(1399, timing).frame).toBe(0)
  expect(atlasPoseAt(1400, timing)).toEqual({ frame: 1, remainingMs: 140 })
  expect(atlasPoseAt(1539, timing).frame).toBe(1)
  expect(atlasPoseAt(1540, timing).frame).toBe(2)
  expect(atlasPoseAt(3599, timing).frame).toBe(11)
  expect(atlasPoseAt(3600, timing)).toEqual({ frame: 0, remainingMs: 1400 })
  expect(atlasPoseAt(3600 * 99 + 1540, timing).frame).toBe(2)
})

it('retains uniform legacy animation timing and resumes correctly after delayed callbacks', () => {
  const timing = Array<number>(8).fill(400)
  expect(atlasPoseAt(399, timing).frame).toBe(0)
  expect(atlasPoseAt(400, timing).frame).toBe(1)
  expect(atlasPoseAt(3199, timing).frame).toBe(7)
  expect(atlasPoseAt(3200, timing).frame).toBe(0)
  expect(atlasPoseAt(11650, timing)).toEqual({ frame: 5, remainingMs: 350 })
})
