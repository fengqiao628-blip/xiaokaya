import React, { useEffect, useId, useState } from 'react'

// Each displayed pose is exactly one complete source drawing. Do not combine
// the head, body, hands or props of different poses: these PNGs are not rigged
// layers and do not share matching contours.
export function WholeFrame({ item, state, frame = 0 }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const sheet = item.stateAtlases[state],
    sourceFrame = Math.min(frame, sheet.frames.length - 1),
    p = sheet.frames[sourceFrame]
  const href =
    window.__classicalEuropeInlineArt?.[sheet.path] ?? `./${sheet.path}?sha256=${sheet.sha256}`
  return (
    <svg
      viewBox="0 0 512 512"
      data-frame={sourceFrame}
      data-source-frame={p.sourceFrame ?? sourceFrame}
      data-frames={sheet.frames.length}
      data-motion-mode="whole-frame"
      data-art-path={sheet.path}
    >
      <defs>
        <clipPath id={id} clipPathUnits="userSpaceOnUse">
          <rect
            x={p.sourceClip[0]}
            y={p.sourceClip[1]}
            width={p.sourceClip[2]}
            height={p.sourceClip[3]}
          />
        </clipPath>
      </defs>
      <g transform={`translate(${p.x} ${p.y}) scale(${p.scale})`} clipPath={`url(#${id})`}>
        <image href={href} width={sheet.width} height={sheet.height} />
      </g>
    </svg>
  )
}

function AtlasMotion({ item, state, active, frameOverride = null, playbackRate = 1 }) {
  const [frame, setFrame] = useState(0)
  const sheet = item.stateAtlases[state],
    frameCount = sheet.frames.length,
    milliseconds = (sheet.duration * 1000) / frameCount / playbackRate
  useEffect(() => {
    setFrame(0)
    if (!active || frameOverride !== null) return
    const timer = setInterval(() => setFrame((f) => (f + 1) % frameCount), milliseconds)
    return () => clearInterval(timer)
  }, [item.id, state, active, frameOverride, frameCount, milliseconds])
  return (
    <span className="reward-atlas">
      <WholeFrame item={item} state={state} frame={frameOverride ?? (active ? frame : 0)} />
      {state === 'rest' && (
        <span className="dog-sleep-signs" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="dog-sleep-z"
              style={{ '--sleep-delay': `${-i * 0.75}s`, '--z-index': i }}
            >
              Z
            </span>
          ))}
        </span>
      )}
    </span>
  )
}

export function ClassicalEuropeMotion(props) {
  return <AtlasMotion {...props} />
}
