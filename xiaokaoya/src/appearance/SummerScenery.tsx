import { useId, type CSSProperties } from 'react'
import { useCompanionExperience } from '../companions/ExperienceProvider'
import { useAnimationVisibility } from './useAnimationVisibility'
import { useAppearance } from './AppearanceProvider'

// Three related but distinct crests: a wide translucent wash, scalloped foam
// and small water pockets. Geometry is static; only the parent fronts move.
const surf = [0, 1, 2].map((phase) => {
  const shore = (x: number) => 433 - 118 * Math.pow(Math.max(0, Math.min(1, x / 1400)), 1.7)
  const ripple = (x: number) =>
    Math.sin(x * 0.063 + phase * 1.8) * 2.1 + Math.sin(x * 0.173 + phase) * 0.9
  const xs = Array.from({ length: 130 }, (_, i) => -80 + i * 12)
  const point = (x: number, offset: number) => `${x},${(shore(x) + ripple(x) + offset).toFixed(2)}`
  const front = 'M' + xs.map((x) => point(x, 0)).join('L')
  const rear = 'M' + xs.map((x) => point(x, -22 - Math.sin(x * 0.024 + phase) * 3.5)).join('L')
  const body =
    rear +
    'L' +
    [...xs]
      .reverse()
      .map((x) => point(x, 0))
      .join('L') +
    'Z'
  const wash =
    front +
    'L' +
    [...xs]
      .reverse()
      .map((x) => point(x, 16 + Math.sin(x * 0.019) * 2))
      .join('L') +
    'Z'
  const pockets = Array.from({ length: 43 }, (_, i) => {
    const x = -45 + i * 31 + Math.sin(i * 1.7 + phase) * 8
    return { x, y: shore(x) - 9 - ((i * 7 + phase * 3) % 9), r: 1.4 + ((i * 5 + phase) % 7) * 0.3 }
  })
  return { front, rear, body, wash, pockets }
})

export function SummerLandscape() {
  const { settings } = useCompanionExperience()
  const { colorMode, waves } = useAppearance()
  const { ref, active } = useAnimationVisibility<HTMLDivElement>()
  const id = useId().replaceAll(':', '')
  return (
    <div
      ref={ref}
      className="summer-landscape"
      data-motion={settings?.motion ?? 'system'}
      data-animation-paused={!active}
      aria-hidden="true"
    >
      <div className="summer-scene-plane">
        <img
          className="summer-scenery-image"
          src={`./themes/summer/blue-coast-${colorMode}.png`}
          alt=""
          draggable={false}
        />
        <svg
          className="ocean-waves"
          viewBox="0 0 1400 440"
          preserveAspectRatio="none"
          data-enabled={waves}
        >
          <defs>
            <clipPath id={id}>
              <path d="M0 286H1180V344C1060 355 970 372 800 395S310 446 0 446Z" />
            </clipPath>
            <filter id={id + '-soft'} x="-5%" y="-60%" width="110%" height="220%">
              <feGaussianBlur stdDeviation="1.3" />
            </filter>
            <filter
              id={id + '-foam-grain'}
              x="-2%"
              y="-20%"
              width="104%"
              height="140%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency=".035 .18"
                numOctaves="2"
                seed="11"
                result="grain"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="grain"
                scale="2.4"
                xChannelSelector="R"
                yChannelSelector="G"
                result="ruffled"
              />
              <feColorMatrix in="grain" type="luminanceToAlpha" result="grain-alpha" />
              <feComponentTransfer in="grain-alpha" result="foam-opacity">
                <feFuncA type="table" tableValues=".4 .85 1" />
              </feComponentTransfer>
              <feComposite in="ruffled" in2="foam-opacity" operator="in" />
            </filter>
          </defs>
          <g clipPath={`url(#${id})`}>
            {surf.map((foam, i) => (
              <g
                key={i}
                className="summer-wavefront"
                style={{ '--wave-delay': `${-i * 3}s` } as CSSProperties}
              >
                <path className="wave-wash" d={foam.wash} />
                <path className="wave-foam-soft" filter={`url(#${id}-soft)`} d={foam.front} />
                <g filter={`url(#${id}-foam-grain)`}>
                  <path className="wave-foam-body" d={foam.body} />
                  <path className="wave-foam-rear" d={foam.rear} />
                  <path className="wave-foam" d={foam.front} />
                  <g className="wave-foam-pockets">
                    {foam.pockets.map(({ x, y, r }, n) => (
                      <g key={n}>
                        <ellipse cx={x} cy={y} rx={r * 1.7} ry={r} />
                        <circle
                          className="wave-foam-spark"
                          cx={x + 7}
                          cy={y + 4}
                          r={0.8 + (n % 3) * 0.3}
                        />
                      </g>
                    ))}
                  </g>
                </g>
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  )
}
