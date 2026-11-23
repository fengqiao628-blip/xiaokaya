import React, { useEffect, useId, useState } from 'react'

// The bitmap is the existing approved-costume drawing. Only these local
// source-space action windows advance; the rest of the character is frame 0.
// This is a renderer composition, never a rewrite of the source PNG pixels.
const studyWindows = {
  duck: [
    [108, 303, 202, 111],
    [140, 270, 170, 50, true],
  ],
  cat: [
    [128, 210, 212, 111],
    [140, 165, 180, 60, true],
  ],
  bear: [
    [146, 218, 208, 122],
    [184, 172, 160, 70, true],
  ],
  rabbit: [
    [89, 264, 157, 72],
    [110, 232, 137, 50, true],
  ],
  dog: [
    [91, 260, 218, 100],
    [110, 217, 200, 70, true],
  ],
  pig: [
    [106, 248, 200, 84],
    [113, 210, 190, 55, true],
  ],
  panda: [
    [130, 190, 280, 145],
    [153, 146, 200, 64, true],
  ],
}
const idleWindows = {
  duck: [[275, 78, 132, 367]],
  cat: [
    [181, 12, 218, 228],
    [235, 230, 84, 96],
  ],
  bear: [[250, 195, 142, 212]],
  rabbit: [[65, 145, 180, 195]],
  dog: [[104, 155, 186, 180]],
  pig: [[15, 195, 292, 145]],
  panda: [[58, 157, 313, 154]],
}
const idleTiming = {
  bear: [0, 1, 2, 2, 1, 1, 0, 0],
  dog: [0, 1, 2, 1, 0, 1, 2, 0],
  panda: [0, 1, 2, 2, 1, 1, 0, 0],
  cat: [0, 1, 2, 3, 2, 1, 0, 0],
}

export function motionWindows(item, state) {
  const sheet = item.stateAtlases[state],
    f = sheet.frames[0]
  let windows =
    state === 'study'
      ? studyWindows[item.companionId]
      : state === 'idle'
        ? idleWindows[item.companionId]
        : []
  if (state === 'celebrate') {
    const [l, t, r, b] = f.sourceBounds,
      w = r - l,
      h = b - t
    windows = [
      [f.anchor - w * 0.34, t + h * 0.4, w * 0.7, h * (item.companionId === 'panda' ? 0.49 : 0.34)],
    ]
  }
  return windows.map(([x, y, w, h, overlayOnly = false]) => ({
    x: x * f.scale + f.x,
    y: y * f.scale + f.y,
    width: w * f.scale,
    height: h * f.scale,
    overlayOnly,
  }))
}

function artUrl(sheet) {
  return window.__classicalEuropeInlineArt?.[sheet.path] ?? `./${sheet.path}?sha256=${sheet.sha256}`
}

function Pose({ sheet, frame, id }) {
  const p = sheet.frames[frame],
    clip = `${id}-source-${frame}`
  return (
    <>
      <defs>
        <clipPath id={clip} clipPathUnits="userSpaceOnUse">
          <rect
            x={p.sourceClip[0]}
            y={p.sourceClip[1]}
            width={p.sourceClip[2]}
            height={p.sourceClip[3]}
          />
        </clipPath>
      </defs>
      <g transform={`translate(${p.x} ${p.y}) scale(${p.scale})`} clipPath={`url(#${clip})`}>
        <image href={artUrl(sheet)} width={sheet.width} height={sheet.height} />
      </g>
    </>
  )
}

export function LayeredFrame({ item, state, frame = 0, id: providedId }) {
  const localId = useId().replace(/[^a-zA-Z0-9_-]/g, ''),
    id = providedId ?? localId
  const sheet = item.stateAtlases[state],
    windows = motionWindows(item, state),
    sourceFrame = state === 'idle' ? (idleTiming[item.companionId]?.[frame] ?? frame) : frame
  return (
    <svg
      viewBox="0 0 512 512"
      data-frame={frame}
      data-source-frame={sourceFrame}
      data-frames="8"
      data-motion-mode="fixed-body-local-regions"
      data-art-path={sheet.path}
    >
      <defs>
        <mask id={`${id}-body`} maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
          <rect width="512" height="512" fill="white" />
          {windows
            .filter((r) => !r.overlayOnly)
            .map(({ overlayOnly, ...r }, i) => (
              <rect
                key={i}
                x={r.x + 1.1}
                y={r.y + 1.1}
                width={r.width - 2.2}
                height={r.height - 2.2}
                fill="black"
              />
            ))}
        </mask>
        <clipPath id={`${id}-action`} clipPathUnits="userSpaceOnUse">
          {windows.map(({ overlayOnly, ...r }, i) => (
            <rect key={i} {...r} />
          ))}
        </clipPath>
      </defs>
      <g data-fixed-body="true" mask={`url(#${id}-body)`}>
        <Pose sheet={sheet} frame={0} id={`${id}-base`} />
      </g>
      {windows.length > 0 && (
        <g data-local-action="true" clipPath={`url(#${id}-action)`}>
          <Pose sheet={sheet} frame={sourceFrame} id={`${id}-moving`} />
        </g>
      )}
    </svg>
  )
}

export function ClassicalEuropeMotion({ item, state, active, frameOverride = null }) {
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    setFrame(0)
    if (!active || frameOverride !== null) return
    const t = setInterval(() => setFrame((f) => (f + 1) % 8), 400)
    return () => clearInterval(t)
  }, [item.id, state, active, frameOverride])
  const visible = frameOverride ?? (active ? frame : 0)
  return (
    <span className="reward-atlas" data-frame={visible}>
      <LayeredFrame item={item} state={state} frame={visible} />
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
