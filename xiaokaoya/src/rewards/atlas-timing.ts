import type { RewardItem } from './models'

/** Allow the complete ending sequence to finish before returning to idle. */
export function celebrationPlaybackMs(item?: Pick<RewardItem, 'stateAtlases' | 'atlas'>) {
  return Math.max(
    2600,
    (item?.stateAtlases?.celebrate?.duration ?? item?.atlas?.duration ?? 0) * 1000,
  )
}

/** Locate a pose by elapsed time so delayed callbacks do not slow the animation. */
export function atlasPoseAt(elapsedMs: number, durations: readonly number[]) {
  const total = durations.reduce((sum, ms) => sum + ms, 0)
  let offset = Math.max(0, elapsedMs) % total
  for (let frame = 0; frame < durations.length; frame++) {
    if (offset < durations[frame]) return { frame, remainingMs: durations[frame] - offset }
    offset -= durations[frame]
  }
  return { frame: 0, remainingMs: durations[0] }
}

/** Entry actions play once; the remainder loops independently of callback delays. */
export function atlasPlaybackAt(
  elapsedMs: number,
  durations: readonly number[],
  introDurations?: readonly number[],
) {
  const elapsed = Math.max(0, elapsedMs)
  const introMs = introDurations?.reduce((sum, ms) => sum + ms, 0) ?? 0
  if (introDurations?.length && elapsed < introMs)
    return { ...atlasPoseAt(elapsed, introDurations), intro: true }
  return { ...atlasPoseAt(elapsed - introMs, durations), intro: false }
}
