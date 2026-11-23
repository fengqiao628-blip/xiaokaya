import { useEffect, type CSSProperties, type RefObject } from 'react'
import { useAppearance } from './AppearanceProvider'
import { useCompanionExperience } from '../companions/ExperienceProvider'
import { useAnimationVisibility } from './useAnimationVisibility'

const particles = Array.from({ length: 24 }, (_, i) => ({
  '--bud-x': `${0.22 + ((i * 29) % 63) / 100}`,
  '--bud-y': `${0.5 - (0.22 + ((i * 29) % 63) / 100) * 0.46 + ((i * 7) % 7) / 100}`,
  '--leaf-size': `${16 + ((i * 7) % 10)}px`,
  '--leaf-duration': `${12 + ((i * 11) % 61) / 10}s`,
  '--leaf-delay': `${-((i * 0.61803398875) % 1) * (12 + ((i * 11) % 61) / 10)}s`,
  '--leaf-turn': `${((i * 43) % 120) - 60}deg`,
}))

export function AutumnLeaves({ branchRef }: { branchRef: RefObject<HTMLImageElement | null> }) {
  const { season, leaves } = useAppearance()
  const { settings } = useCompanionExperience()
  const { ref, active } = useAnimationVisibility<HTMLDivElement>()
  const enabled = season === 'autumn' && leaves
  useEffect(() => {
    const field = ref.current,
      branch = branchRef.current
    if (!field || !branch) return
    const measure = () => {
      const f = field.getBoundingClientRect(),
        b = branch.getBoundingClientRect()
      field.style.setProperty('--branch-left', `${b.left - f.left}px`)
      field.style.setProperty('--branch-top', `${b.top - f.top}px`)
      field.style.setProperty('--branch-width', `${b.width}px`)
      field.style.setProperty('--branch-height', `${b.height}px`)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(field)
    observer.observe(branch)
    branch.addEventListener('load', measure)
    measure()
    return () => {
      observer.disconnect()
      branch.removeEventListener('load', measure)
    }
  }, [branchRef, ref])
  return (
    <div
      ref={ref}
      className="autumn-leaves"
      aria-hidden="true"
      data-enabled={enabled}
      data-motion={settings?.motion ?? 'system'}
      data-animation-paused={!active}
    >
      {enabled &&
        particles.map((style, i) => (
          <span key={i} className="autumn-leaf" style={style as CSSProperties}>
            <svg className="autumn-leaf-surface" viewBox="0 0 24 28">
              <path
                d="M12 1 14 6 19 3 18 9 23 8 20 13 22 16 16 17 16 22 12 20 8 22 8 17 2 16 4 13 1 8 6 9 5 3 10 6Z"
                fill="currentColor"
              />
              <path
                d="M12 5V25m0-11L7 10m5 4 5-4m-5 8L6 15m6 3 6-3"
                fill="none"
                stroke="#70421c"
                strokeWidth=".7"
                opacity=".5"
              />
            </svg>
          </span>
        ))}
    </div>
  )
}
