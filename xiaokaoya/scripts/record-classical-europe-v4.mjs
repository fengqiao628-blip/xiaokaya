import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  evidence = resolve(root, '.runtime/classical-europe-v4')
mkdirSync(evidence, { recursive: true })
const m = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8')),
  cat = m.characters.find((c) => c.id === 'cat'),
  panda = m.characters.find((c) => c.id === 'panda')
const entry = resolve(evidence, 'record.cjs')
writeFileSync(
  entry,
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(evidence, 'record-profile'))});app.commandLine.appendSwitch('disable-renderer-backgrounding');app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');app.whenReady().then(()=>new BrowserWindow({width:1440,height:1050,show:false,webPreferences:{offscreen:true,backgroundThrottling:false,nodeIntegration:false,contextIsolation:true}}).loadFile(${JSON.stringify(resolve(design, `${cat.name}-${cat.title}-动作预览-V4.html`))}))`,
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
  await page.getByText('修正版V4 · 完整角色帧', { exact: true }).waitFor()
  await page.evaluate(({ path, uri }) => (window.__classicalEuropeInlineArt[path] = uri), {
    path: panda.states.idle.path,
    uri:
      'data:image/png;base64,' +
      readFileSync(resolve(design, panda.states.idle.path)).toString('base64'),
  })
  await page.getByRole('button', { name: '七位总览', exact: true }).click()
  await page.getByRole('tab', { name: '日常', exact: true }).click()
  for (let frame = 0; frame < 8; frame++) {
    await page.getByRole('button', { name: `第${frame + 1}帧`, exact: true }).click()
    await page.locator(`article[data-animal="panda"] .reward-atlas>svg[data-frame="${frame}"]`).waitFor()
    await page.evaluate(async (frame) => {
      window.__wholeFrameRecording ??= []
      const images = []
      for (const animal of ['cat', 'panda']) {
        const el = document.querySelector(`article[data-animal="${animal}"] .reward-atlas>svg`)
        if (el.querySelectorAll('image').length !== 1 || el.querySelectorAll('mask').length)
          throw Error('Not a complete frame')
        if (!el.querySelector('image').getAttribute('href').startsWith('data:'))
          throw Error('Recording source not self-contained')
        const copy = el.cloneNode(true)
        copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
        copy.setAttribute('width', '512')
        copy.setAttribute('height', '512')
        const url = URL.createObjectURL(
            new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }),
          ),
          image = new Image()
        image.src = url
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 512
        canvas.getContext('2d').drawImage(image, 0, 0, 512, 512)
        URL.revokeObjectURL(url)
        images.push(canvas)
      }
      window.__wholeFrameRecording[frame] = images
    }, frame)
  }
  const result = await page.evaluate(async () => {
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    canvas.width = 1120
    canvas.height = 660
    const ctx = canvas.getContext('2d'),
      stream = canvas.captureStream(25)
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((x) =>
      MediaRecorder.isTypeSupported(x),
    )
    if (!mime) throw Error('WebM encoder unavailable')
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2400000 }),
      chunks = []
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    const done = new Promise((resolve) => (recorder.onstop = resolve)),
      seen = new Set()
    let drawn = 0
    const draw = (frame) => {
      ctx.fillStyle = '#f8f3ed'
      ctx.fillRect(0, 0, 1120, 660)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#574258'
      ctx.font = '26px SourceHan, sans-serif'
      ctx.fillText('古典欧洲 · V4完整角色帧', 560, 42)
      ctx.font = '22px SourceHan, sans-serif'
      ctx.fillText('奶糖 · 蔷薇伞语', 290, 84)
      ctx.fillText('竹竹 · 午后司茶', 830, 84)
      ctx.drawImage(window.__wholeFrameRecording[frame][0], 50, 105, 480, 480)
      ctx.drawImage(window.__wholeFrameRecording[frame][1], 590, 105, 480, 480)
      ctx.fillStyle = '#998395'
      ctx.font = '18px SourceHan, sans-serif'
      ctx.fillText('日常动作 · 每轮3.2秒', 560, 626)
      seen.add(frame)
      drawn++
    }
    draw(0)
    recorder.start(100)
    const started = performance.now()
    while (performance.now() - started < 6500) {
      draw(Math.floor((performance.now() - started) / 400) % 8)
      await new Promise((r) => setTimeout(r, 40))
    }
    recorder.stop()
    await done
    stream.getTracks().forEach((t) => t.stop())
    const bytes = new Uint8Array(await new Blob(chunks, { type: mime }).arrayBuffer())
    return {
      bytes: [...bytes],
      mime,
      durationMs: performance.now() - started,
      drawn,
      frames: [...seen].sort(),
    }
  })
  assert.deepEqual(result.frames, [0, 1, 2, 3, 4, 5, 6, 7])
  assert.ok(result.drawn > 80)
  assert.ok(result.bytes.length > 10000)
  const file = resolve(design, '奶糖与竹竹-V4完整帧播放.webm')
  writeFileSync(file, Buffer.from(result.bytes))
  const report = {
    ...result,
    bytes: result.bytes.length,
    file,
    source:
      'Actual preview SVG poses, replayed at original 400ms frame timing; no local part compositing.',
  }
  writeFileSync(resolve(evidence, 'recording.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
} finally {
  await app.close()
}
