import type { FocusTimer } from '../domain/models'
import type { CompanionState } from './Companion'
/** Pauses rest; stored completion never replays a short live celebration. */
export function companionVisualState(
  timer?: Pick<FocusTimer, 'status'> | null,
  fallback: CompanionState = 'idle',
): CompanionState {
  if (timer?.status === 'running') return 'study'
  if (timer?.status === 'paused') return 'rest'
  if (timer?.status === 'review') return 'idle'
  return fallback === 'celebrate' ? 'idle' : fallback
}
