import type { CSSProperties } from 'react'
import { useAppearance } from './AppearanceProvider'
import { useCompanionExperience } from '../companions/ExperienceProvider'
import { useAnimationVisibility } from './useAnimationVisibility'

export function AutumnLandscape() {
  const { colorMode } = useAppearance()
  return (
    <div className="autumn-landscape" aria-hidden="true">
      <img
        className="autumn-scenery-image"
        src={`./themes/autumn/maple-meadow-${colorMode}.png`}
        width="2172"
        height="724"
        alt=""
        draggable={false}
      />
    </div>
  )
}

export function AutumnReadingCorner() {
  const { settings } = useCompanionExperience()
  const { ref, active } = useAnimationVisibility<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className="autumn-reading"
      aria-hidden="true"
      data-motion={settings?.motion ?? 'system'}
      data-animation-paused={!active}
    >
      <img
        src="./themes/autumn/reading-corner.png"
        width="1536"
        height="1024"
        alt=""
        draggable={false}
      />
      <svg className="autumn-steam" viewBox="0 0 300 200">
        {[0, 1, 2].map((n) => (
          <path
            key={n}
            d={`M${186 + n * 6} 52q-12-14 0-25t0-24`}
            style={{ '--steam-delay': `${-n * 1.6}s` } as CSSProperties}
          />
        ))}
      </svg>
    </div>
  )
}
