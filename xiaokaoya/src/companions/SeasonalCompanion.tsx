import { useEffect, useId, type CSSProperties } from 'react'
import { seasonalArt } from './seasonal-art'
import type { Season } from '../appearance/seasons'
import type dogManifest from './spring-dog.manifest.json'
import type { CompanionState } from './Companion'
import './spring-dog.css'
import { WinterCompanion } from './WinterCompanion'

const decoded = new Set<string>()
function preloadArtwork(season: Season, id: string, state: CompanionState, allStates: boolean) {
  const illustrations = seasonalArt[season]
  const sheets = allStates
    ? Object.values(illustrations[id].states)
    : [illustrations[id].states[state]]
  for (const { path } of sheets) {
    if (decoded.has(path)) continue
    decoded.add(path)
    const image = new Image()
    image.src = `./${path}`
    void image.decode().catch(() => decoded.delete(path))
  }
}
/** Use the approved illustration as intact animation frames, without puppet joints. */
export function SeasonalCompanion({
  season,
  id,
  state,
  preload = false,
}: {
  season: Season
  id: string
  state: CompanionState
  preload?: boolean
}) {
  useEffect(() => {
    preloadArtwork(season, id, state, preload)
  }, [season, id, state, preload])
  const sheet = seasonalArt[season][id].states[state]
  const clipPrefix = useId().replaceAll(':', '')
  if (season === 'winter') return <WinterCompanion id={id} state={state} />
  return (
    <span
      className="seasonal-companion-art spring-companion-art spring-dog-art"
      data-companion={id}
      aria-hidden="true"
    >
      <svg
        className="dog-illustration"
        viewBox="0 0 512 512"
        aria-hidden="true"
        data-action={state}
        data-frames={sheet.count}
      >
        {sheet.frames.map((frame, index) => {
          const pose = frame as (typeof dogManifest.states.idle.frames)[number] & {
            sourceClip?: number[]
            sourceCell?: number
          }
          const clipId = `${clipPrefix}-frame-${index}`
          const transform =
            state === 'rest'
              ? undefined
              : `translate(${pose.x} ${pose.y}) translate(256 0) scale(${pose.scale}) translate(-256 0)`
          return (
            <g
              key={index}
              className="dog-frame"
              data-first={index === 0}
              data-frame={index}
              data-source-cell={pose.sourceCell}
              transform={transform}
              style={
                {
                  '--frame-delay':
                    state === 'study'
                      ? '0s'
                      : `${(-(sheet.count - index) * sheet.duration) / sheet.count}s`,
                  '--frame-animation': state === 'study' ? `dog-study-${index}` : 'dog-frame-cycle',
                  '--frame-duration': `${sheet.duration}s`,
                } as CSSProperties
              }
            >
              <svg
                width="512"
                height={state === 'rest' ? 480 : 512}
                viewBox={frame.viewBox.join(' ')}
                preserveAspectRatio={state === 'rest' ? 'xMidYMax meet' : 'none'}
                overflow="hidden"
              >
                {pose.sourceClip && (
                  <defs>
                    <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                      <rect
                        x={pose.sourceClip[0]}
                        y={pose.sourceClip[1]}
                        width={pose.sourceClip[2]}
                        height={pose.sourceClip[3]}
                      />
                    </clipPath>
                  </defs>
                )}
                <g clipPath={pose.sourceClip ? `url(#${clipId})` : undefined}>
                  <image href={`./${sheet.path}`} width={sheet.width} height={sheet.height} />
                </g>
              </svg>
            </g>
          )
        })}
      </svg>
      {state === 'rest' && (
        <span className="dog-sleep-signs">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="dog-sleep-z"
              style={{ '--sleep-delay': `${-i * 0.75}s`, '--z-index': i } as CSSProperties}
            >
              Z
            </span>
          ))}
        </span>
      )}
    </span>
  )
}
