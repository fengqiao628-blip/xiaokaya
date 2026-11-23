import type { RefObject } from 'react'
import { useCompanionExperience } from '../companions/ExperienceProvider'
import { useAnimationVisibility } from './useAnimationVisibility'
import './scenery.css'
import { useAppearance } from './AppearanceProvider'
import { seasonDetails } from './seasons'

export function SpringLandscape() {
  const { colorMode } = useAppearance()
  return (
    <div className="spring-landscape" aria-hidden="true">
      <img
        className="spring-scenery-image"
        src={`./themes/spring/picnic-meadow-${colorMode}.png`}
        width="2172"
        height="724"
        alt=""
        draggable={false}
      />
    </div>
  )
}

export function SpringPicnic() {
  return (
    <img
      className="spring-picnic"
      src="./themes/spring/picnic-fruit.png"
      width="1536"
      height="1024"
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  )
}

export function SpringCanopy({ branchRef }: { branchRef: RefObject<HTMLImageElement | null> }) {
  const { season } = useAppearance()
  const { settings } = useCompanionExperience()
  const { ref, active } = useAnimationVisibility<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={`spring-canopy ${season}-canopy`}
      aria-hidden="true"
      data-motion={settings?.motion ?? 'system'}
      data-animation-paused={!active}
    >
      <img ref={branchRef} src={seasonDetails[season].branch} width="1774" height="887" alt="" />
    </div>
  )
}
