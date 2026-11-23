import React, { useEffect, useId, useRef } from 'react'
import { readingRigMarkup, updateReadingRig } from './reading-rig-motion.mjs'
export function ReadingRig({ item, active = false, frameOverride = null }) {
  const ref = useRef(null),
    prefix = useId().replace(/[^a-zA-Z0-9_-]/g, ''),
    rig = item.readingRig
  useEffect(() => {
    const svg = ref.current,
      art = window.__classicalEuropeInlineArt ?? {},
      body = art[rig.bodyPath] ?? `./${rig.bodyPath}?sha256=${rig.bodySha256}`,
      arms = art[rig.armPath] ?? `./${rig.armPath}?sha256=${rig.armSha256}`
    svg.innerHTML = readingRigMarkup(rig, body, arms, prefix)
    let request = 0,
      cancelled = false
    const draw = (u) => {
      updateReadingRig(svg, rig, u)
      svg.dataset.frame = String(frameOverride ?? Math.floor((u % 1) * 17))
      svg.dataset.sourceFrame = 'continuous'
      svg.dataset.frames = '17'
    }
    draw(frameOverride === null ? 0 : frameOverride / 16)
    if (active && frameOverride === null) {
      const start = performance.now()
      const tick = (now) => {
        if (cancelled) return
        draw(((now - start) / (rig.duration * 1000)) % 1)
        request = requestAnimationFrame(tick)
      }
      request = requestAnimationFrame(tick)
    }
    return () => {
      cancelled = true
      cancelAnimationFrame(request)
    }
  }, [item.id, rig, active, frameOverride, prefix])
  return (
    <svg
      ref={ref}
      viewBox="0 0 512 512"
      data-frame={frameOverride ?? 0}
      data-rig-companion={item.companionId ?? item.id}
      data-body-path={rig.bodyPath}
      data-arm-path={rig.armPath}
    />
  )
}
