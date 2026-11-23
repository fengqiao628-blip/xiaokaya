import { useEffect, useRef } from 'react'
import { useAppearance } from './AppearanceProvider'
import { useCompanionExperience } from '../companions/ExperienceProvider'
import { useAnimationVisibility } from './useAnimationVisibility'
import { paintWinterWeather } from './winter-weather'

export function WinterLandscape() {
  const { colorMode, snow } = useAppearance()
  const { settings } = useCompanionExperience()
  const motion = settings?.motion ?? 'system'
  const { ref, active } = useAnimationVisibility<HTMLDivElement>()
  const canvasRef = useRef<HTMLCanvasElement>(null),
    elapsed = useRef(0)
  useEffect(() => {
    const field = ref.current,
      canvas = canvasRef.current,
      ctx = canvas?.getContext('2d')
    if (!field || !canvas || !ctx) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0,
      last = 0,
      w = 0,
      h = 0
    const enabled = () => snow && (motion === 'on' || (motion === 'system' && !media.matches))
    const draw = () => {
      if (!enabled()) {
        ctx.clearRect(0, 0, w, h)
        canvas.dataset.snowCount = '0'
        canvas.dataset.fireworks = 'quiet'
        canvas.dataset.fireworkRadius = '0'
        return
      }
      const status = paintWinterWeather(ctx, w, h, elapsed.current, colorMode === 'night')
      canvas.dataset.snowCount = String(status.snow)
      canvas.dataset.fireworks = status.fireworks
      canvas.dataset.fireworkRadius = status.fireworkRadius.toFixed(1)
    }
    const tick = (now: number) => {
      raf = 0
      if (!active || document.hidden || !enabled()) {
        last = 0
        return
      }
      if (last) elapsed.current += Math.min(now - last, 80)
      last = now
      draw()
      raf = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
      draw()
      if (active && !document.hidden && enabled()) raf = requestAnimationFrame(tick)
    }
    const resize = () => {
      const bounds = field.getBoundingClientRect(),
        dpr = Math.min(devicePixelRatio || 1, 2)
      w = bounds.width
      h = bounds.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(field)
    media.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    resize()
    sync()
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      media.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [active, colorMode, motion, snow, ref])
  return (
    <div
      ref={ref}
      className="winter-landscape"
      data-enabled={snow}
      data-motion={motion}
      data-animation-paused={!active}
      aria-hidden="true"
    >
      <img
        className="winter-scenery-image"
        src={'./themes/winter/newyear-street-' + colorMode + '.png'}
        width="2172"
        height="724"
        alt=""
        draggable={false}
      />
      <div className="winter-reading-shade" />
      <canvas ref={canvasRef} className="winter-weather" />
    </div>
  )
}
