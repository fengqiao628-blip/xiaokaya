import { useId, type CSSProperties } from 'react'
import winter from './winter.manifest.json'
import type { CompanionState } from './Companion'
import './winter.css'
import './winter-timelines.css'

/** Play the approved complete drawings at their approved scale and timing. */
export function WinterCompanion({ id, state }: { id: string; state: CompanionState }) {
  const animal = winter.animals[id as keyof typeof winter.animals]
  const sheet = animal.states[state]
  const prefix = useId().replaceAll(':', '')
  return (
    <span className="winter-companion-art" data-companion={id} aria-hidden="true">
      <svg
        className="winter-illustration"
        viewBox="0 0 512 512"
        data-action={state}
        data-frames={sheet.count}
      >
        {sheet.frames.map((frame, index) => {
          const clipId = prefix + '-winter-' + index
          return (
            <g
              key={index}
              className="winter-frame"
              data-first={index === 0}
              data-frame={index}
              data-source-cell={frame.sourceCell}
              style={
                {
                  '--winter-frame-animation': 'winter-' + id + '-' + state + '-' + index,
                  '--winter-frame-duration': sheet.duration + 's',
                } as CSSProperties
              }
            >
              <svg
                width="512"
                height="512"
                viewBox={frame.viewBox.join(' ')}
                preserveAspectRatio="xMidYMid meet"
                overflow="hidden"
              >
                <defs>
                  <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                    <rect
                      x={frame.sourceClip[0]}
                      y={frame.sourceClip[1]}
                      width={frame.sourceClip[2]}
                      height={frame.sourceClip[3]}
                    />
                  </clipPath>
                </defs>
                <g clipPath={'url(#' + clipId + ')'}>
                  <image href={'./' + sheet.path} width={sheet.width} height={sheet.height} />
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
              style={{ '--sleep-delay': -i * 0.75 + 's', '--z-index': i } as CSSProperties}
            >
              Z
            </span>
          ))}
        </span>
      )}
    </span>
  )
}
