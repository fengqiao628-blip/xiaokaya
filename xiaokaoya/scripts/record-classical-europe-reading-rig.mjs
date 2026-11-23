import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  out = resolve(root, '.runtime/classical-europe-rig-v6'),
  entry = resolve(out, 'record-v6.cjs')
writeFileSync(
  entry,
  `const{app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(out, 'record-profile'))});app.whenReady().then(()=>new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false}}).loadFile(${JSON.stringify(resolve(design, '动态预览-V6-翻书对照.html'))}))`,
)
const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => k !== 'ELECTRON_RUN_AS_NODE'),
  ),
  app = await electron.launch({ executablePath: electronPath, args: [entry, '--mute-audio'], env })
try {
  const page = await app.firstWindow()
  await page.getByText('修正版V6 · 同手连续翻书', { exact: true }).waitFor()
  await page.getByRole('button', { name: '第1帧', exact: true }).click()
  await page.addScriptTag({
    content:
      '(()=>{' +
      readFileSync(resolve(root, 'scripts/art-preview/reading-rig-motion.mjs'), 'utf8').replaceAll(
        'export function',
        'function',
      ) +
      ';window.__sameReadingPose=readingRigPose})()',
  })
  const result = await page.evaluate(async () => {
    const items = window.__classicalEuropeReview.manifest.characters.filter((c) => c.readingRig),
      art = window.__classicalEuropeInlineArt,
      pictures = {}
    for (const c of items)
      for (const path of [c.readingRig.bodyPath, c.readingRig.armPath]) {
        const im = new Image()
        im.src = art[path]
        await im.decode()
        pictures[path] = im
      }
    const canvas = document.createElement('canvas')
    canvas.width = 1440
    canvas.height = 1040
    const ctx = canvas.getContext('2d'),
      stream = canvas.captureStream(25),
      mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8'].find((t) =>
        MediaRecorder.isTypeSupported(t),
      ),
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 }),
      chunks = []
    const done = new Promise((resolve) => (recorder.onstop = resolve))
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    function part(image, b, pin) {
      ctx.drawImage(image, ...b, -pin[0], -pin[1], b[2], b[3])
    }
    function paint(c, u) {
      const r = c.readingRig,
        p = window.__sameReadingPose(r, u),
        image = pictures[r.armPath],
        [x, y, s] = r.bodyTransform
      const a1 = Math.atan2(p.elbow[1] - p.shoulder[1], p.elbow[0] - p.shoulder[0]),
        a2 = Math.atan2(p.hand[1] - p.elbow[1], p.hand[0] - p.elbow[0])
      ctx.save()
      ctx.translate(...p.shoulder)
      ctx.rotate(a1)
      ctx.scale(r.lengths[0] / r.upper.pinDistance, r.lengths[0] / r.upper.pinDistance)
      part(image, r.upper.bounds, r.upper.pin)
      ctx.restore()
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(s, s)
      ctx.drawImage(pictures[r.bodyPath], 0, 0)
      ctx.restore()
      ctx.save()
      ctx.globalAlpha = p.opacity
      const g = ctx.createLinearGradient(r.book[0], r.book[1], r.book[0] + 60, r.book[1] - 30)
      g.addColorStop(0, '#fff8e6')
      g.addColorStop(0.65, '#f9e8c9')
      g.addColorStop(1, '#e8cea5')
      ctx.fillStyle = g
      ctx.strokeStyle = '#a97951'
      ctx.lineWidth = 0.85
      const path = new Path2D(p.path)
      ctx.fill(path)
      ctx.stroke(path)
      ctx.restore()
      if (r.towel) {
        ctx.save()
        ctx.translate(
          p.elbow[0] + (p.hand[0] - p.elbow[0]) * 0.65,
          p.elbow[1] + (p.hand[1] - p.elbow[1]) * 0.65 + 3,
        )
        ctx.rotate((Math.sin(p.angle) * 3 * Math.PI) / 180)
        ctx.scale(r.towel.scale, r.towel.scale)
        part(image, r.towel.bounds, r.towel.pin)
        ctx.restore()
      }
      ctx.save()
      ctx.translate(...p.hand)
      ctx.rotate(a2)
      ctx.beginPath()
      ctx.rect(-r.lengths[1] - 8, -45, r.lengths[1] + 40, 90)
      ctx.clip()
      ctx.scale(r.fore.handScale, r.fore.handScale)
      part(image, r.fore.bounds, r.fore.handPin)
      ctx.restore()
    }
    let draws = 0
    const samples = []
    function draw(u) {
      ctx.fillStyle = '#f7f3ed'
      ctx.fillRect(0, 0, 1440, 1040)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#574258'
      ctx.font = '30px SourceHan,sans-serif'
      ctx.fillText('古典欧洲 · V6同手连续翻书', 720, 42)
      items.forEach((c, i) => {
        const x = i < 3 ? i * 480 : 240 + (i - 3) * 480,
          y = i < 3 ? 65 : 535
        ctx.font = '23px SourceHan,sans-serif'
        ctx.fillText(c.name + ' · ' + c.title, x + 240, y + 24)
        ctx.save()
        ctx.translate(x + 40, y + 32)
        ctx.scale(400 / 512, 400 / 512)
        paint(c, u)
        ctx.restore()
      })
      ctx.fillStyle = '#998395'
      ctx.font = '18px SourceHan,sans-serif'
      ctx.fillText('同一只手：捏页 → 越过书脊 → 压平 → 收手', 720, 1020)
      draws++
      samples.push(u)
    }
    draw(0)
    recorder.start(100)
    const started = performance.now()
    while (performance.now() - started < 6600) {
      draw(((performance.now() - started) / 3200) % 1)
      await new Promise((r) => setTimeout(r, 40))
    }
    recorder.stop()
    await done
    stream.getTracks().forEach((t) => t.stop())
    return {
      bytes: [...new Uint8Array(await new Blob(chunks, { type: mime }).arrayBuffer())],
      draws,
      durationMs: performance.now() - started,
      mime,
      distinctPositions: new Set(samples.map((v) => v.toFixed(4))).size,
    }
  })
  assert.ok(result.draws > 100)
  assert.ok(result.distinctPositions > 100)
  const file = resolve(design, '五位伙伴-V6同手连续翻书.webm')
  writeFileSync(file, Buffer.from(result.bytes))
  const report = {
    ...result,
    bytes: result.bytes.length,
    file,
    source:
      'Same versioned PNG layers and the same readingRigPose function as the interactive SVG preview, painted at video time; no keyframe collage or optical-flow warp.',
  }
  writeFileSync(resolve(out, 'recording.json'), JSON.stringify(report, null, 2) + '\n')
  await page.goto('file:///' + resolve(design, '五位伙伴-V6翻书短片.html').replaceAll('\\', '/'))
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
  report.video = await page.locator('video').evaluate(async (v) => {
    v.pause()
    v.currentTime = 1.15
    await new Promise((r) => v.addEventListener('seeked', r, { once: true }))
    return { width: v.videoWidth, height: v.videoHeight, readyState: v.readyState }
  })
  assert.equal(report.video.width, 1440)
  assert.equal(report.video.height, 1040)
  await page.setViewportSize({ width: 1440, height: 1250 })
  await page.screenshot({ path: resolve(out, 'video-actual.png'), fullPage: true })
  writeFileSync(resolve(out, 'recording.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
} finally {
  await app.close()
}
