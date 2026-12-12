import { useEffect, useState } from 'react'

/** Keep JavaScript atlas playback in sync with live system accessibility changes. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const refresh = () => setReduced(media.matches)
    media.addEventListener('change', refresh)
    refresh()
    return () => media.removeEventListener('change', refresh)
  }, [])
  return reduced
}
