import { useAppearance } from './AppearanceProvider'
import { useCompanionExperience } from '../companions/ExperienceProvider'
import { useAnimationVisibility } from './useAnimationVisibility'
import { useEffect, type CSSProperties, type RefObject } from 'react'

const particles = Array.from({ length: 36 }, (_, i) => ({
  '--bud-x': `${0.2 + ((i * 29) % 67) / 100}`,
  '--bud-y': `${0.68 - (0.2 + ((i * 29) % 67) / 100) * 0.58 + ((i * 7) % 11) / 100}`,
  '--petal-size': `${9 + ((i * 7) % 9)}px`,
  '--petal-duration': `${8.5 + ((i * 13) % 70) / 10}s`,
  '--petal-delay': `${-((i * 0.61803398875) % 1) * (8.5 + ((i * 13) % 70) / 10)}s`,
  '--petal-turn': `${((i * 47) % 140) - 70}deg`,
}))

export function SpringPetals({ branchRef }: { branchRef: RefObject<HTMLImageElement | null> }) {
  const { season, petals } = useAppearance()
  const enabled = season === 'spring' && petals
  const { settings } = useCompanionExperience()
  const { ref, active } = useAnimationVisibility<HTMLDivElement>()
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
  }, [branchRef, ref, season])
  return (
    <div
      ref={ref}
      className="spring-petals"
      data-enabled={enabled}
      data-motion={settings?.motion ?? 'system'}
      data-animation-paused={!active}
      aria-hidden="true"
    >
      {enabled &&
        particles.map((style, i) => (
          <span key={i} className="spring-petal" style={style as CSSProperties}>
            <svg className="petal-surface" viewBox="0 0 24 20">
              <path
                d={
                  i % 2
                    ? 'M2 14C-2 2 10-3 21 5 20 15 9 22 2 14Z'
                    : 'M2 16C-2 6 5-2 13 3 23-1 27 11 17 16 12 21 6 21 2 16Z'
                }
                fill="currentColor"
              />
              <path
                d="M4 15Q12 12 19 6"
                fill="none"
                stroke="currentColor"
                strokeWidth=".6"
                opacity=".6"
              />
            </svg>
          </span>
        ))}
    </div>
  )
}
