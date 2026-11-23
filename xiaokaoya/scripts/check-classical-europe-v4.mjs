import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  evidence = resolve(root, '.runtime/classical-europe-v4')
mkdirSync(evidence, { recursive: true })
const m = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
assert.equal(m.version, 4)
assert.equal(m.price, 300)
assert.ok(m.characters.every((c) => c.price === 300 && c.ready === false))
const only = process.argv.find((arg) => arg.startsWith('--animal='))?.split('=')[1]
const characters = only ? m.characters.filter((c) => c.id === only) : m.characters
assert.ok(characters.length > 0)
const entry = resolve(evidence, 'main.cjs')
writeFileSync(
  entry,
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(evidence, 'profile'))});app.commandLine.appendSwitch('disable-renderer-backgrounding');app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');app.whenReady().then(()=>new BrowserWindow({width:1440,height:1050,show:false,webPreferences:{offscreen:true,backgroundThrottling:false,nodeIntegration:false,contextIsolation:true}}).loadFile(${JSON.stringify(resolve(design, '动态预览-V4.html'))}))`,
)
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([k]) =>
      ![
        'ELECTRON_RUN_AS_NODE',
        'ELECTRON_RENDERER_URL',
        'XIAOKAOYA_E2E_PROFILE',
        'XIAOKAOYA_REWARD_TRYON',
      ].includes(k),
  ),
)
const app = await electron.launch({
  executablePath: electronPath,
  args: [entry, '--mute-audio'],
  env,
})
const report = {
  revision: 4,
  wholeFrame: true,
  price: 300,
  previewOnly: true,
  scope: only ?? 'all-seven',
  frames: [],
  loops: [],
  embeddedAssets: [],
  errors: [],
}
const labels = { idle: '日常', study: '学习', rest: '休息', celebrate: '结束' }
try {
  const page = await app.firstWindow()
  page.on('pageerror', (e) => report.errors.push(e.message))
  for (const c of characters) {
    await page.goto(
      'file:///' + resolve(design, `${c.name}-${c.title}-动作预览-V4.html`).replaceAll('\\', '/'),
    )
    await page.getByText('修正版V4 · 完整角色帧', { exact: true }).waitFor()
    report.embeddedAssets.push(
      ...(await page.evaluate(async () => {
        const out = []
        for (const [path, uri] of Object.entries(window.__classicalEuropeInlineArt)) {
          const data = await (await fetch(uri)).arrayBuffer(),
            hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))]
              .map((v) => v.toString(16).padStart(2, '0'))
              .join('')
          if (hash !== window.__classicalEuropeResourceHashes[path])
            throw Error('asset hash ' + path)
          out.push({ path, sha256: hash })
        }
        return out
      })),
    )
    for (const [state, label] of Object.entries(labels)) {
      await page.getByRole('tab', { name: label, exact: true }).click()
      for (let frame = 0; frame < 8; frame++) {
        await page.getByRole('button', { name: `第${frame + 1}帧`, exact: true }).click()
        await page.locator(`.reward-atlas>svg[data-frame="${frame}"]`).waitFor()
        const p = c.states[state].frames[frame],
          sheet = c.states[state]
        const check = await page.evaluate(
          async ({ p, sheet }) => {
            const el = document.querySelector('.reward-atlas>svg'),
              images = el.querySelectorAll('image')
            if (
              images.length !== 1 ||
              el.querySelectorAll('mask').length !== 0 ||
              el.querySelectorAll('clipPath').length !== 1
            )
              throw Error('Part composition reintroduced')
            const svg = el.cloneNode(true)
            svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
            svg.setAttribute('width', '512')
            svg.setAttribute('height', '512')
            const url = URL.createObjectURL(
                new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }),
              ),
              rendered = new Image(),
              source = new Image()
            rendered.src = url
            source.src = images[0].getAttribute('href')
            await Promise.all([rendered.decode(), source.decode()])
            const actual = document.createElement('canvas'),
              reference = document.createElement('canvas')
            actual.width = actual.height = reference.width = reference.height = 512
            const a = actual.getContext('2d', { willReadFrequently: true }),
              b = reference.getContext('2d', { willReadFrequently: true })
            a.drawImage(rendered, 0, 0, 512, 512)
            const [x, y, w, h] = p.sourceClip
            b.setTransform(p.scale, 0, 0, p.scale, p.x, p.y)
            b.beginPath()
            b.rect(x, y, w, h)
            b.clip()
            b.drawImage(source, 0, 0, sheet.width, sheet.height)
            URL.revokeObjectURL(url)
            const ap = a.getImageData(0, 0, 512, 512).data,
              bp = b.getImageData(0, 0, 512, 512).data
            let different = 0,
              max = 0,
              opaqueDelta = 0,
              squaredError = 0
            const bounds = [[512,512,-1,-1], [512,512,-1,-1]]
            for (let i = 0; i < ap.length; i += 4) {
              let delta = 0
              for (let k = 0; k < 4; k++) delta = Math.max(delta, Math.abs(ap[i + k] - bp[i + k]))
              if (delta > 4 && Math.max(ap[i + 3], bp[i + 3]) >= 32) different++
              max = Math.max(max, delta)
              opaqueDelta += Number(ap[i + 3] >= 144) - Number(bp[i + 3] >= 144)
              // SVG and Canvas resample translucent edges differently. Compare
              // premultiplied color; invisible RGB is not a visible discrepancy.
              for (let k = 0; k < 4; k++) {
                const av = k === 3 ? ap[i+3] : ap[i+k] * ap[i+3] / 255
                const bv = k === 3 ? bp[i+3] : bp[i+k] * bp[i+3] / 255
                squaredError += (av-bv) ** 2
              }
              for (let side = 0; side < 2; side++) {
                if ((side === 0 ? ap : bp)[i+3] < 32) continue
                const x = (i/4)%512, y = Math.floor(i/4/512), v = bounds[side]
                v[0]=Math.min(v[0],x); v[1]=Math.min(v[1],y)
                v[2]=Math.max(v[2],x); v[3]=Math.max(v[3],y)
              }
            }
            return {
              images: images.length,
              masks: el.querySelectorAll('mask').length,
              different,
              max,
              opaqueDelta,
              premultipliedRmse: Math.sqrt(squaredError / ap.length),
              boundsDelta: Math.max(...bounds[0].map((v,k)=>Math.abs(v-bounds[1][k]))),
              sourceWidth: source.width,
              sourceHeight: source.height,
            }
          },
          { p, sheet },
        )
        assert.equal(check.sourceWidth, sheet.width)
        assert.equal(check.sourceHeight, sheet.height)
        assert.ok(
          check.premultipliedRmse < 2 && check.boundsDelta <= 1 && Math.abs(check.opaqueDelta) < 100,
          c.id +
            '/' +
            state +
            '/' +
            frame +
            ' differs from complete original ' +
            JSON.stringify(check),
        )
        report.frames.push({ id: c.id, state, frame, ...check })
        if (['cat', 'panda'].includes(c.id) && state === 'idle' && [0, 2, 4, 7].includes(frame))
          await page
            .locator('.stage')
            .screenshot({ path: resolve(evidence, `${c.id}-idle-${frame + 1}.png`) })
      }
      await page.getByRole('button', { name: '第5帧', exact: true }).click()
      if (state === 'study' || (['cat', 'panda'].includes(c.id) && state === 'idle'))
        await page.screenshot({
          path: resolve(evidence, `${c.id}-${state}-large.png`),
          fullPage: true,
        })
      await page.locator('details').evaluateAll((es) => es.forEach((e) => (e.open = true)))
      const style = await page.addStyleTag({
        content:
          'header,nav,.hint,.frame-controls,footer,.stage,summary{display:none}main{max-width:2048px;padding:8px}.cards,.cards.single{display:block;max-width:none;width:100%}.frames{grid-template-columns:repeat(4,minmax(0,1fr));gap:0}.frames figure{margin:0;background:#f6efef}.frames svg{width:100%;aspect-ratio:1}.caption p{display:none}.caption{padding:4px}.collection-heading{margin:0 0 8px}details{padding:0}',
      })
      await page.setViewportSize({ width: 2048, height: 1250 })
      await page.screenshot({
        path: resolve(evidence, `${c.id}-${state}-complete-8frames.png`),
        fullPage: true,
      })
      await style.evaluate((e) => e.remove())
      await page.setViewportSize({ width: 1440, height: 1050 })
    }
    await page.getByRole('tab', { name: '四态总览', exact: true }).click()
    await page.locator('details').evaluateAll((es) => es.forEach((e) => (e.open = false)))
    await page.getByRole('button', { name: '连续播放', exact: true }).click()
    const loops = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const values = {}
          let n = 0
          const t = setInterval(() => {
            for (const el of document.querySelectorAll('article')) {
              const state = el.dataset.state
              ;(values[state] ??= []).push(Number(el.querySelector('svg').dataset.frame))
            }
            if (++n === 67) {
              clearInterval(t)
              resolve(
                Object.fromEntries(
                  Object.entries(values).map(([k, v]) => [
                    k,
                    {
                      frames: [...new Set(v)].sort(),
                      wraps: v.filter((f, i) => i && f === 0 && v[i - 1] === 7).length,
                    },
                  ]),
                ),
              )
            }
          }, 100)
        }),
    )
    for (const [state, value] of Object.entries(loops)) {
      assert.deepEqual(value.frames, [0, 1, 2, 3, 4, 5, 6, 7])
      assert.ok(value.wraps >= 2)
      report.loops.push({ id: c.id, state, ...value })
    }
    await page.screenshot({
      path: resolve(design, `${c.name}-${c.title}-V4四态.png`),
      fullPage: true,
    })
    await page.getByRole('button', { name: '关闭动画', exact: true }).click()
    assert.ok(
      (
        await page.locator('.reward-atlas>svg').evaluateAll((es) => es.map((e) => e.dataset.frame))
      ).every((f) => f === '0'),
    )
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      c.id + ' mobile overflow',
    )
    await page.screenshot({ path: resolve(evidence, c.id + '-mobile.png'), fullPage: true })
    await page.setViewportSize({ width: 1440, height: 1050 })
  }
  const before = JSON.parse(
    readFileSync(resolve(root, '.runtime/classical-europe-v1/production-before.json'), 'utf8'),
  )
  for (const [file, hash] of Object.entries(before))
    assert.equal(
      createHash('sha256')
        .update(readFileSync(resolve(root, file)))
        .digest('hex'),
      hash,
      file,
    )
  assert.deepEqual(report.errors, [])
  assert.equal(report.frames.length, characters.length * 32)
  assert.equal(report.embeddedAssets.length, characters.length * 4)
  report.productionFilesUnchanged = Object.keys(before).length
  report.passed = true
} finally {
  await app.close()
  writeFileSync(resolve(evidence, only ? `verification-${only}.json` : 'verification.json'), JSON.stringify(report, null, 2) + '\n')
}
console.log(
  JSON.stringify(
    {
      ...report,
      frames: report.frames.length,
      loops: report.loops.length,
      embeddedAssets: report.embeddedAssets.length,
    },
    null,
    2,
  ),
)
