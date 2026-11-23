/* New Year snowfall and fireworks shared with the integrated application. */
/** Right-to-left snowfall with readable, staggered New Year fireworks. */
const rand = (n) => {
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
function paintWinterWeather(ctx, w, h, t, night) {
  ctx.clearRect(0, 0, w, h)
  let snow = 0,
    phaseName = 'quiet'
  const crystal = (x, y, r, alpha) => {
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

;(() => {
  'use strict'
  const art = window.NEW_YEAR_ART
  if (!art?.animals) throw Error('新年动作素材未载入')
  const info = [
    {
      id: 'duck',
      name: '阿鸭',
      period: '明风男童',
      action: '递上新年红包',
      detail: '双手各拿一个红包，将其中一个轻轻递向你。',
    },
    {
      id: 'cat',
      name: '奶糖',
      period: '唐风衫裙',
      action: '尝一口糖葫芦',
      detail: '轻咬糖葫芦，尾尖跟着心情弯起来。',
    },
    {
      id: 'bear',
      name: '栗子',
      period: '汉风直裾',
      action: '举福字送祝福',
      detail: '举起福字，笑着轻轻点头。',
    },
    {
      id: 'rabbit',
      name: '糯糯',
      period: '宋风褙子',
      action: '轻挥仙女棒',
      detail: '轻挥仙女棒，金色火花在身侧散开。',
    },
    {
      id: 'dog',
      name: '布丁',
      period: '唐风圆领袍',
      action: '捂耳放小串爆竹',
      detail: '捂住软耳朵，看小爆竹与红纸屑跳起来。',
    },
    {
      id: 'pig',
      name: '桃桃',
      period: '明风袄裙',
      action: '捧元宝轻摇',
      detail: '捧着金元宝，小幅晃身迎新年。',
    },
    {
      id: 'panda',
      name: '竹竹',
      period: '魏晋宽袍',
      action: '提灯笼挥爪',
      detail: '灯笼轻摆，歪头向你挥挥爪。',
    },
  ]
  const stateNames = {
    idle: '首页互动',
    study: '学习翻书',
    rest: '暂停休息',
    celebrate: '结束鼓励',
  }
  const notes = {
    idle: '红包、糖葫芦、福字、仙女棒、爆竹、元宝与灯笼。',
    study: '安静读书，轻轻抬起书页，再越过书脊落下。',
    rest: '小猫、小兔、小猪戴着头饰小憩，枕边各有新年小道具，Z 轻轻上浮。',
    celebrate: '短暂鼓掌，轻动耳朵和尾巴，为这一小步送上鼓励。',
  }
  const state = {
    id: 'duck',
    mode: 'day',
    pose: 'idle',
    effects: true,
    paused: false,
    reduced: false,
    time: 0,
    start: 0,
    forcedFrame: -1,
    manualTime: null,
  }
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  state.reduced = media.matches
  const hero = document.getElementById('hero'),
    heroActor = document.getElementById('hero-actor'),
    canvas = document.getElementById('weather'),
    ctx = canvas.getContext('2d')
  const actors = new Map(),
    errors = []
  let uid = 0,
    raf = 0,
    lastNow = 0,
    heroVisible = true,
    weatherSize = { w: 1, h: 1, dpr: 1 },
    weatherStats = { snow: 0, burst: false, launch: false },
    frameChanges = 0
  function framesFor(id) {
    return art.animals[id]?.states[state.pose] ?? []
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const a = actors.get(e.target)
        if (a) {
          a.active = e.isIntersecting
          e.target.dataset.visible = String(e.isIntersecting)
        }
      }
      requestTick()
    },
    { rootMargin: '60px' },
  )
  const heroObserver = new IntersectionObserver(
    (entries) => {
      heroVisible = entries[0].isIntersecting
      requestTick()
    },
    { rootMargin: '60px' },
  )
  heroObserver.observe(hero)
  function renderActor(el, id, offset = 0) {
    const old = actors.get(el)
    if (old) observer.unobserve(el)
    const data = art.animals[id],
      frames = data?.states[state.pose]
    el.dataset.id = id
    el.dataset.state = state.pose
    el.setAttribute(
      'aria-label',
      info.find((a) => a.id === id).name + '，' + stateNames[state.pose],
    )
    if (!frames?.length) {
      el.innerHTML = '<p>动作素材正在准备</p>'
      return
    }
    const prefix = 'newyear-' + ++uid + '-'
    el.innerHTML =
      '<div class="actor-breathe"><svg class="sprite" viewBox="0 0 512 512" aria-hidden="true">' +
      frames
        .map(
          (f, i) =>
            '<g class="sprite-frame" data-frame="' +
            i +
            '" data-source-cell="' +
            f.sourceCell +
            '" data-current="' +
            (i === 0) +
            '"><svg width="512" height="512" viewBox="' +
            f.viewBox.join(' ') +
            '" overflow="hidden"><defs><clipPath id="' +
            prefix +
            i +
            '"><rect x="' +
            f.clip[0] +
            '" y="' +
            f.clip[1] +
            '" width="' +
            f.clip[2] +
            '" height="' +
            f.clip[3] +
            '"/></clipPath></defs><g clip-path="url(#' +
            prefix +
            i +
            ')"><image href="' +
            data.path +
            '" width="' +
            data.width +
            '" height="' +
            data.height +
            '"/></g></svg></g>',
        )
        .join('') +
      '</svg></div>' +
      (state.pose === 'rest'
        ? '<div class="sleep-signs" aria-hidden="true">' +
          [0, 1, 2, 3]
            .map((i) => '<span class="sleep-z" style="--i:' + i + ';animation:none">Z</span>')
            .join('') +
          '</div>'
        : '')
    const model = {
      el,
      id,
      nodes: [...el.querySelectorAll('.sprite-frame')],
      zs: [...el.querySelectorAll('.sleep-z')],
      active: true,
      index: -1,
      offset,
    }
    actors.set(el, model)
    observer.observe(el)
  }
  function timelineFor(id) {
    if (state.pose === 'study')
      return [
        [0, 1100],
        [1, 135],
        [2, 135],
        [3, 135],
        [4, 170],
        [5, 135],
        [6, 135],
        [7, 1055],
      ]
    if (state.pose === 'rest')
      return [
        [0, 1500],
        [1, 1200],
        [2, 1500],
        [3, 1200],
      ]
    if (state.pose === 'celebrate')
      return [
        [0, 270],
        [1, 170],
        [2, 210],
        [3, 270],
        [0, 270],
        [1, 170],
        [2, 210],
        [3, 270],
        [0, 1400],
      ]
    const durations = {
      duck: [1000, 500, 1100, 650],
      cat: [1000, 450, 570, 680],
      bear: [1350, 480, 650, 720],
      rabbit: [1000, 600, 660, 540],
      dog: [1200, 420, 550, 750],
      pig: [1100, 650, 650, 600],
      panda: [1150, 600, 650, 650],
    }
    return durations[id].map((d, i) => [i, d])
  }
  function chooseFrame(id, t) {
    const frames = framesFor(id)
    if (state.forcedFrame >= 0) return state.forcedFrame % Math.max(1, frames.length)
    if (state.reduced) return 0
    const line = timelineFor(id),
      duration = line.reduce((s, f) => s + f[1], 0)
    let p = ((t % duration) + duration) % duration
    for (const [i, d] of line) {
      if (p < d) return i
      p -= d
    }
    return 0
  }
  function updateActors(t, force = false) {
    for (const a of actors.values()) {
      if (!force && !a.active) continue
      const index = chooseFrame(a.id, Math.max(0, t - state.start + a.offset))
      if (index !== a.index) {
        a.nodes.forEach((n, i) => (n.dataset.current = String(i === index)))
        a.index = index
        a.el.dataset.frame = String(index)
        frameChanges++
      }
      a.zs.forEach((z, i) => {
        const p = state.reduced ? 0.4 : (t / 3200 + i * 0.25) % 1
        z.style.opacity = String(state.reduced ? 0.65 : Math.max(0, Math.sin(p * Math.PI)) * 0.75)
        z.style.translate =
          (state.reduced ? 0 : -9 * p) + 'px ' + (state.reduced ? 0 : 8 - 34 * p) + 'px'
      })
    }
    const current = actors.get(heroActor)
    document.getElementById('frame-output').textContent =
      (current?.index ?? 0) + 1 + ' / ' + framesFor(state.id).length
  }
  function rand(n) {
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
  function resizeWeather() {
    const r = canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2)
    weatherSize = { w: r.width, h: r.height, dpr }
    canvas.width = Math.round(r.width * dpr)
    canvas.height = Math.round(r.height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawWeather(state.manualTime ?? state.time)
  }
  function crystal(x, y, r, alpha) {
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
  function drawWeather(t) {
    const { w, h } = weatherSize
    ctx.clearRect(0, 0, w, h)
    weatherStats = { snow: 0, burst: false, launch: false }
    if (!state.effects || state.reduced || !w || !h) return
    const result = paintWinterWeather(ctx, w, h, t, state.mode === 'night')
    weatherStats = {
      snow: result.snow,
      burst: result.fireworks === 'burst',
      launch: result.fireworks === 'launch',
    }
  }
  function isPaused() {
    return state.paused || state.reduced || document.hidden
  }
  function applyPause() {
    document.documentElement.dataset.paused = String(isPaused())
    document.documentElement.dataset.reduced = String(state.reduced)
    document.getElementById('motion-toggle').setAttribute('aria-pressed', String(state.paused))
    document.getElementById('motion-toggle').textContent = state.paused ? '播放动画' : '暂停动画'
    document.getElementById('motion-status').textContent = state.reduced
      ? '已按系统偏好减少动态'
      : state.paused
        ? '动画已暂停'
        : '动画播放中'
    if (isPaused()) {
      cancelAnimationFrame(raf)
      raf = 0
      lastNow = 0
    } else requestTick()
  }
  function requestTick() {
    if (!raf && !isPaused() && (heroVisible || [...actors.values()].some((a) => a.active)))
      raf = requestAnimationFrame(tick)
  }
  function tick(now) {
    raf = 0
    if (isPaused()) return
    if (lastNow) state.time += Math.min(50, now - lastNow)
    lastNow = now
    const t = state.manualTime ?? state.time
    updateActors(t)
    if (heroVisible) drawWeather(t)
    requestTick()
  }
  function setPose(pose) {
    if (!stateNames[pose]) throw Error('Unknown pose')
    state.pose = pose
    state.start = state.manualTime ?? state.time
    state.forcedFrame = -1
    document.querySelectorAll('[data-state]').forEach((b) => {
      if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.state === pose))
    })
    document.getElementById('state-note').textContent = notes[pose]
    for (const card of document.querySelectorAll('.animal-card')) {
      const id = card.querySelector('.actor').dataset.id
      card.querySelector('p').textContent =
        pose === 'idle'
          ? info.find((animal) => animal.id === id).action
          : pose === 'study'
            ? '专心读一段，轻轻翻书'
            : pose === 'rest'
              ? '枕边小憩，Z 轻轻上浮'
              : '小幅鼓掌，为今天加油'
    }
    for (const [el, a] of [...actors]) renderActor(el, a.id, a.offset)
    document.getElementById('study-start').textContent =
      pose === 'study' ? 'Ⅱ 休息一下' : pose === 'rest' ? '▷ 继续学习' : '◷ 开始学习'
    updateActors(state.manualTime ?? state.time, true)
    applyPause()
  }
  function setAnimal(id) {
    if (!art.animals[id]) throw Error('Unknown companion')
    state.id = id
    state.forcedFrame = -1
    state.start = state.manualTime ?? state.time
    document
      .querySelectorAll('[data-companion-choice]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.companionChoice === id)))
    renderActor(heroActor, id)
    document.getElementById('companion-pill').textContent =
      info.find((a) => a.id === id).name + '陪着你'
    updateActors(state.manualTime ?? state.time, true)
    requestTick()
  }
  function setMode(mode) {
    if (!['day', 'night'].includes(mode)) throw Error('Unknown mode')
    state.mode = mode
    document.documentElement.dataset.mode = mode
    document.getElementById('scene-bg').src = 'assets/street-' + mode + '.png'
    document
      .querySelectorAll('button[data-mode]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)))
    document.getElementById('scene-description').textContent =
      mode === 'night' ? '夜间 · 轻雪与远处烟花' : '白天 · 右上向左下的轻雪'
    drawWeather(state.manualTime ?? state.time)
    requestTick()
  }
  for (const a of info) {
    const button = document.createElement('button')
    button.textContent = a.name
    button.dataset.companionChoice = a.id
    button.setAttribute('aria-pressed', String(a.id === state.id))
    button.addEventListener('click', () => setAnimal(a.id))
    document.getElementById('companion-choices').append(button)
    const card = document.createElement('article')
    card.className = 'animal-card'
    card.innerHTML =
      '<h3>' +
      a.name +
      '<small>' +
      a.period +
      '</small></h3><p>' +
      a.action +
      '</p><div class="actor" data-card-id="' +
      a.id +
      '"></div><footer><a href="伙伴动作/' +
      encodeURIComponent(a.name) +
      '-四状态动作图.png" target="_blank">查看动作图 ↗</a></footer>'
    document.getElementById('animal-grid').append(card)
    renderActor(card.querySelector('.actor'), a.id, info.indexOf(a) * 91)
  }
  renderActor(heroActor, state.id)
  document
    .querySelectorAll('button[data-mode]')
    .forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)))
  document
    .querySelectorAll('button[data-state]')
    .forEach((b) => b.addEventListener('click', () => setPose(b.dataset.state)))
  document.getElementById('study-start').addEventListener('click', () => {
    setPose(state.pose === 'study' ? 'rest' : 'study')
    document
      .getElementById('state-note')
      .scrollIntoView({ block: 'nearest', behavior: state.reduced ? 'instant' : 'smooth' })
  })
  document.getElementById('effects-toggle').addEventListener('click', (e) => {
    state.effects = !state.effects
    e.currentTarget.setAttribute('aria-pressed', String(state.effects))
    e.currentTarget.textContent = state.effects ? '飘雪开启' : '飘雪关闭'
    drawWeather(state.manualTime ?? state.time)
  })
  document.getElementById('motion-toggle').addEventListener('click', () => {
    state.paused = !state.paused
    state.forcedFrame = -1
    state.manualTime = null
    applyPause()
  })
  function step(delta) {
    state.paused = true
    state.manualTime = null
    const n = framesFor(state.id).length
    state.forcedFrame =
      ((state.forcedFrame < 0 ? (actors.get(heroActor)?.index ?? 0) : state.forcedFrame) +
        delta +
        n) %
      n
    applyPause()
    updateActors(state.time, true)
  }
  document.getElementById('frame-prev').addEventListener('click', () => step(-1))
  document.getElementById('frame-next').addEventListener('click', () => step(1))
  document.getElementById('frame-resume').addEventListener('click', () => {
    state.paused = false
    state.forcedFrame = -1
    state.manualTime = null
    applyPause()
  })
  media.addEventListener('change', () => {
    state.reduced = media.matches
    applyPause()
    updateActors(state.time, true)
    drawWeather(state.time)
  })
  document.addEventListener('visibilitychange', applyPause)
  new ResizeObserver(resizeWeather).observe(hero)
  const allPaths = [
    'assets/street-day.png',
    'assets/street-night.png',
    ...Object.values(art.animals).map((a) => a.path),
  ]
  Promise.all(
    allPaths.map((path) => {
      const img = new Image()
      img.src = path
      return img.decode().catch((e) => {
        errors.push(path)
        throw e
      })
    }),
  )
    .then(() => document.fonts.ready)
    .then(() => {
      resizeWeather()
      updateActors(0, true)
      document.documentElement.dataset.ready = 'true'
      applyPause()
    })
    .catch((e) => {
      document.getElementById('motion-status').textContent = '图片暂未载入，请重新打开预览'
      console.error(e)
    })
  window.NEW_YEAR_PREVIEW = {
    state,
    info,
    art,
    setMode,
    setAnimal,
    setPose,
    seek(t) {
      state.manualTime = t
      updateActors(t, true)
      drawWeather(t)
    },
    forceFrame(i) {
      state.forcedFrame = i
      updateActors(state.manualTime ?? state.time, true)
    },
    play() {
      state.paused = false
      state.manualTime = null
      state.forcedFrame = -1
      applyPause()
    },
    pause() {
      state.paused = true
      applyPause()
    },
    stats() {
      return {
        ...weatherStats,
        time: state.manualTime ?? state.time,
        frameChanges,
        errors,
        actorFrame: actors.get(heroActor)?.index,
        paused: isPaused(),
        reduced: state.reduced,
        snowDirection: flakes.map((f) => ({ dx: -f.drift, dy: 1, duration: f.duration })),
      }
    },
    actorModels: actors,
  }
  applyPause()
})()
