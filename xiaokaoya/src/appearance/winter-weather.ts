/** Right-to-left snowfall with readable, staggered New Year fireworks. */
const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return v - Math.floor(v)
}
const flakes = Array.from({ length: 32 }, (_, i) => ({
  x: 0.48 + rand(i + 3) * 0.84,
  duration: 5200 + rand(i + 19) * 4300,
  phase: rand(i + 37),
  drift: 0.66 + rand(i + 43) * 0.38,
  r: 1.1 + rand(i + 51) * 2.2,
  a: 0.35 + rand(i + 73) * 0.4,
  crystal: i % 6 === 0,
}))
export function paintWinterWeather(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  night: boolean,
) {
  ctx.clearRect(0, 0, w, h)
  let snow = 0,
    phaseName = 'quiet'
  const crystal = (x: number, y: number, r: number, alpha: number) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.strokeStyle = 'rgba(255,252,240,' + alpha + ')'
    ctx.lineWidth = 0.8
    for (let j = 0; j < 3; j++) {
      ctx.rotate(Math.PI / 3)
      ctx.beginPath()
      ctx.moveTo(-r * 1.8, 0)
      ctx.lineTo(r * 1.8, 0)
      ctx.stroke()
    }
    ctx.restore()
  }
  for (const [i, f] of flakes.entries()) {
    const p = (t / f.duration + f.phase) % 1,
      x = f.x * w - p * f.drift * w + Math.sin(p * 5 + i) * 4,
      y = -35 + p * (h + 80)
    if (x < -10 || x > w + 10 || y < 0 || y > h + 10) continue
    snow++
    if (f.crystal) crystal(x, y, f.r, f.a * 0.8)
    else {
      ctx.beginPath()
      ctx.fillStyle = 'rgba(255,253,245,' + f.a + ')'
      ctx.arc(x, y, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  let fireworkRadius = 0,
    bursts = 0
  if (night) {
    const period = 6200,
      cycle = Math.floor(t / period),
      phase = (t % period) / 1000
    const primaryRadius = Math.min(w * 0.075, h * 0.17, 80),
      portrait = h > w * 0.8
    const rockets = [
      {
        start: 0.25,
        launch: 0.85,
        life: 2.55,
        x: (0.565 + rand(cycle + 205) * 0.025) * w,
        y: h * (portrait ? 0.43 : 0.18),
        radius: primaryRadius,
        red: false,
      },
      {
        start: 1.55,
        launch: 0.75,
        life: 2.6,
        x: (0.65 + rand(cycle + 221) * 0.02) * w,
        y: h * (portrait ? 0.49 : 0.22),
        radius: primaryRadius * 0.76,
        red: true,
      },
    ]
    for (const [rocketIndex, rocket] of rockets.entries()) {
      const age = phase - rocket.start
      if (age < 0 || age >= rocket.launch + rocket.life) continue
      const warm = rocket.red ? [250, 167, 155] : [255, 216, 146]
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      if (age < rocket.launch) {
        if (phaseName !== 'burst') phaseName = 'launch'
        const p = age / rocket.launch,
          baseline = h * (portrait ? 0.64 : 0.46),
          tipY = baseline + (rocket.y - baseline) * p
        ctx.shadowColor = 'rgba(255,206,132,.6)'
        ctx.shadowBlur = 3
        ctx.lineWidth = 1.4
        ctx.strokeStyle = 'rgba(255,221,164,.82)'
        ctx.beginPath()
        ctx.moveTo(rocket.x, tipY + 16)
        ctx.lineTo(rocket.x, tipY)
        ctx.stroke()
        ctx.beginPath()
        ctx.fillStyle = '#fff0cb'
        ctx.arc(rocket.x, tipY, 1.7, 0, Math.PI * 2)
        ctx.fill()
      } else {
        phaseName = 'burst'
        bursts++
        const burstAge = age - rocket.launch,
          fade = Math.pow(1 - burstAge / rocket.life, 0.85)
        const expand = 1 - Math.exp(-burstAge * 2.5),
          radius = rocket.radius * expand
        fireworkRadius = Math.max(fireworkRadius, radius)
        ctx.shadowColor = 'rgba(' + warm.join(',') + ',' + 0.48 * fade + ')'
        ctx.shadowBlur = 3.5
        const rays = rocket.red ? 42 : 54
        for (let i = 0; i < rays; i++) {
          const angle = (i / rays) * Math.PI * 2 + rocketIndex * 0.14
          const d = radius * (0.6 + rand(i + cycle * 41 + rocketIndex * 113) * 0.4)
          const gravity = burstAge * burstAge * 2.1
          const px = rocket.x + Math.cos(angle) * d,
            py = rocket.y + Math.sin(angle) * d + gravity
          const tail = Math.min(d * 0.8, rocket.radius * (0.18 + rand(i + 83) * 0.25) * fade)
          const tx = px - Math.cos(angle) * tail,
            ty = py - Math.sin(angle) * tail
          const trail = ctx.createLinearGradient(tx, ty, px, py)
          trail.addColorStop(0, 'rgba(' + warm.join(',') + ',' + 0.06 * fade + ')')
          trail.addColorStop(0.55, 'rgba(' + warm.join(',') + ',' + 0.65 * fade + ')')
          trail.addColorStop(1, 'rgba(' + warm.join(',') + ',' + 0.98 * fade + ')')
          ctx.strokeStyle = trail
          ctx.lineWidth = 1.45
          ctx.beginPath()
          ctx.moveTo(tx, ty)
          ctx.lineTo(px, py)
          ctx.stroke()
          if (i % 3 === 0) {
            ctx.fillStyle = 'rgba(255,241,204,' + 0.95 * fade + ')'
            ctx.beginPath()
            ctx.arc(px, py, 1.25, 0, Math.PI * 2)
            ctx.fill()
          }
          if (i % 2 === 0) {
            ctx.strokeStyle = 'rgba(' + warm.join(',') + ',' + 0.42 * fade + ')'
            ctx.lineWidth = 0.9
            ctx.beginPath()
            ctx.moveTo(
              rocket.x + Math.cos(angle) * d * 0.48,
              rocket.y + Math.sin(angle) * d * 0.48 + gravity * 0.5,
            )
            ctx.lineTo(
              rocket.x + Math.cos(angle) * d * 0.62,
              rocket.y + Math.sin(angle) * d * 0.62 + gravity * 0.6,
            )
            ctx.stroke()
          }
        }
      }
      ctx.restore()
    }
  }

  return { snow, fireworks: phaseName, fireworkRadius, bursts }
}
