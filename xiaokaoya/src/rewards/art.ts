import type { RewardItem } from './models'

/** Approved production art. Paths stay versioned; issued originals remain bundled. */
export const CURRENT_REWARD_ATLAS = {
  path: 'rewards/tryon/pajamas-duck-tryon-v1.png',
  width: 2048,
  height: 2048,
  columns: 4,
  rows: 4,
  framesPerState: 4,
  duration: 3.2,
} as const
export const CURRENT_REWARD_BACKGROUND = 'rewards/tryon/moon-bedroom-tryon-v1.png'

/** Old art is available only for explicit isolated compatibility checks. */
export function resolveRewardArt(item: RewardItem | undefined, currentArt = true) {
  if (currentArt || !item) return item
  if (item.id === 'pajamas-duck-v1')
    return {
      ...item,
      atlas: {
        path: 'rewards/pajamas-duck-v1.png',
        width: 1254,
        height: 1254,
        columns: 4,
        rows: 4,
        framesPerState: 4,
        duration: 3.2,
      },
    }
  if (item.id === 'moon-bedroom-v1')
    return {
      ...item,
      image: 'rewards/moon-bedroom-v1.png',
      nightImage: undefined,
      imagePosition: undefined,
    }
  return item
}
