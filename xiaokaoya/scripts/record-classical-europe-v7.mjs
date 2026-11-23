import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  evidence = resolve(root, '.runtime/classical-europe-v7')
const m = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
assert.equal(m.version, 7)
const ids = m.studyRedrawCompanions,
  characters = ids.map((id) => m.characters.find((c) => c.id === id)),
  count = characters[0].states.study.frames.length
const entry = resolve(evidence, 'record.cjs')
writeFileSync(
  entry,
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(evidence, 'record-profile'))});app.commandLine.appendSwitch('disable-renderer-backgrounding');app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');app.whenReady().then(()=>new BrowserWindow({show:false,webPreferences:{offscreen:true,backgroundThrottling:false}}).loadFile(${JSON.stringify(resolve(design, '动态预览-V7-翻书对照.html'))}))`,
)
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => k !== 'ELECTRON_RUN_AS_NODE'),
)
const app = await electron.launch({
  executablePath: electronPath,
  args: [entry, '--mute-audio'],
  env,
})
try {
  const page = await app.firstWindow()
  await page.getByText('修正版V7 · 整幅重绘翻书', { exact: true }).waitFor()
  for (let frame = 0; frame < count; frame++) {
    await page.getByRole('button', { name: `第${frame + 1}帧`, exact: true }).click()
    await page
      .locator(`article[data-animal="panda"] .reward-atlas>svg[data-frame="${frame}"]`)
      .waitFor()
    await page.evaluate(
      async ({ frame, ids }) => {
        window.__recordedWholeFrames ??= []
        const pictures = []
        for (const id of ids) {
          const el = document.querySelector(`article[data-animal="${id}"] .reward-atlas>svg`)
          if (el.querySelectorAll('image').length !== 1 || el.querySelectorAll('mask').length)
            throw Error('Not a full pose')
          const svg = el.cloneNode(true)
          svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
          svg.setAttribute('width', '512')
          svg.setAttribute('height', '512')
          const uri = URL.createObjectURL(
              new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }),
            ),
            image = new Image()
          image.src = uri
          await image.decode()
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 512
          canvas.getContext('2d').drawImage(image, 0, 0)
          URL.revokeObjectURL(uri)
          pictures.push(canvas)
        }
        window.__recordedWholeFrames[frame] = pictures
      },
      { frame, ids },
    )
  }
  const result = await page.evaluate(
    async ({ count, names }) => {
      await document.fonts.ready
      const canvas = document.createElement('canvas')
      canvas.width = 1440
      canvas.height = 1040
      const ctx = canvas.getContext('2d'),
        stream = canvas.captureStream(25),
        mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) =>
          MediaRecorder.isTypeSupported(m),
        )
      if (!mime) throw Error('No WebM encoder')
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 }),
        chunks = [],
        seen = new Set()
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      const done = new Promise((resolve) => (recorder.onstop = resolve))
      let drawn = 0
      function draw(frame) {
        ctx.fillStyle = '#f7f3ed'
        ctx.fillRect(0, 0, 1440, 1040)
        ctx.textAlign = 'center'
        ctx.fillStyle = '#574258'
        ctx.font = '30px SourceHan,sans-serif'
        ctx.fillText('古典欧洲 · V7五位翻书动作', 720, 42)
        names.forEach((name, i) => {
          const x = i < 3 ? i * 480 : 240 + (i - 3) * 480,
            y = i < 3 ? 65 : 535
          ctx.font = '23px SourceHan,sans-serif'
          ctx.fillText(name, x + 240, y + 24)
          ctx.drawImage(window.__recordedWholeFrames[frame][i], x + 40, y + 32, 400, 400)
        })
        ctx.fillStyle = '#998395'
        ctx.font = '19px SourceHan,sans-serif'
        ctx.fillText('完整人物过渡帧 · 每轮3.2秒 · 右页翻到左侧，再收手', 720, 1020)
        seen.add(frame)
        drawn++
      }
      draw(0)
      recorder.start(100)
      const started = performance.now()
      while (performance.now() - started < 6600) {
        draw(Math.floor((performance.now() - started) / (3200 / count)) % count)
        await new Promise((r) => setTimeout(r, 40))
      }
      recorder.stop()
      await done
      stream.getTracks().forEach((t) => t.stop())
      return {
        bytes: [...new Uint8Array(await new Blob(chunks, { type: mime }).arrayBuffer())],
        mime,
        durationMs: performance.now() - started,
        drawn,
        frames: [...seen].sort((a, b) => a - b),
      }
    },
    { count, names: characters.map((c) => `${c.name} · ${c.title}`) },
  )
  assert.deepEqual(
    result.frames,
    Array.from({ length: count }, (_, i) => i),
  )
  assert.ok(result.drawn > 80)
  assert.ok(result.bytes.length > 10000)
  const file = resolve(design, '五位伙伴-V7翻书播放.webm')
  writeFileSync(file, Buffer.from(result.bytes))
  const report = {
    ...result,
    bytes: result.bytes.length,
    file,
    source:
      'Actual V7 preview SVG complete poses replayed at 3200/12 milliseconds. Twelve complete hand-painted poses; no independent arm or paper compositing.',
  }
  await page.goto('file:///' + resolve(design, '五位伙伴-V7翻书短片.html').replaceAll('\\', '/'))
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
  report.decodedVideo = await page.locator('video').evaluate(async (v) => {
    v.pause()
    v.currentTime = 1.45
    await new Promise((r) => v.addEventListener('seeked', r, { once: true }))
    return { width: v.videoWidth, height: v.videoHeight, readyState: v.readyState }
  })
  assert.equal(report.decodedVideo.width, 1440)
  assert.equal(report.decodedVideo.height, 1040)
  await page.setViewportSize({ width: 1440, height: 1250 })
  await page.screenshot({ path: resolve(evidence, 'video-playback.png'), fullPage: true })
  writeFileSync(resolve(evidence, 'recording.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
} finally {
  await app.close()
}
