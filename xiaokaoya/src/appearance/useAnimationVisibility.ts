import { useEffect, useRef, useState } from 'react'

/** Decoration never needs to animate in a hidden window or outside the viewport. */
export function useAnimationVisibility<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [active, setActive] = useState(true)
  useEffect(() => {
    let inView = true
    let nativeVisible = true,
      disposed = false,
      version = 0
    const refresh = () => setActive(inView && nativeVisible && !document.hidden)
    const removeNative = window.desktop?.visibility?.listen((value) => {
      ++version
      nativeVisible = value
      refresh()
    })
    const initialVersion = version
    void window.desktop?.visibility
      ?.isVisible()
      .then((value) => {
        if (!disposed && version === initialVersion) {
          nativeVisible = value
          refresh()
        }
      })
      .catch(() => {})
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      refresh()
    })
    if (ref.current) observer.observe(ref.current)
    document.addEventListener('visibilitychange', refresh)
    refresh()
    return () => {
      disposed = true
      removeNative?.()
      observer.disconnect()
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return { ref, active }
}
