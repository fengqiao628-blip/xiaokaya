import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  evidence = resolve(root, '.runtime/classical-europe-v3')
mkdirSync(evidence, { recursive: true })
const manifest = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
assert.equal(manifest.version, 3)
const entry = resolve(evidence, 'main.cjs'),
  profile = resolve(evidence, 'isolated-profile')
writeFileSync(
  entry,
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(profile)});app.commandLine.appendSwitch('disable-renderer-backgrounding');app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');app.whenReady().then(()=>{new BrowserWindow({width:1440,height:1050,show:false,webPreferences:{offscreen:true,backgroundThrottling:false,nodeIntegration:false,contextIsolation:true}}).loadFile(${JSON.stringify(resolve(design, '动态预览-V3.html'))})})`,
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
  revision: 3,
  previewOnly: true,
  price: 300,
  errors: [],
  states: [],
  embeddedAssets: [],
  formalCatalogChanged: false,
}
const labels = { idle: '日常', study: '学习', rest: '休息', celebrate: '结束' }
try {
  const page = await app.firstWindow()
  page.on('pageerror', (e) => report.errors.push(e.message))
  for (const c of manifest.characters) {
    await page.goto(
      'file:///' + resolve(design, `${c.name}-${c.title}-动作预览.html`).replaceAll('\\', '/'),
    )
    await page.getByText('修正版V3 · 固定人物底图', { exact: true }).waitFor()
    assert.equal(await page.locator('article').count(), 4)
    const hashes = await page.evaluate(async () => {
      const out = []
      for (const [path, uri] of Object.entries(window.__classicalEuropeInlineArt)) {
        const bytes = await (await fetch(uri)).arrayBuffer(),
          digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
            .map((v) => v.toString(16).padStart(2, '0'))
            .join('')
        if (digest !== window.__classicalEuropeResourceHashes[path])
          throw Error('Embedded art mismatch ' + path)
        out.push({ path, sha256: digest })
      }
      return out
    })
    assert.equal(hashes.length, 4)
    report.embeddedAssets.push(...hashes)
    for (const [state, label] of Object.entries(labels)) {
      await page.getByRole('tab', { name: label, exact: true }).click()
      await page.getByRole('button', { name: '第1帧', exact: true }).click()
      await page.locator('.reward-atlas>svg[data-frame="0"]').waitFor()
      // Rasterize the real live player's self-contained SVG, not the old thumbnail
      // renderer. Compare actual pixels outside local action windows across 8 poses.
      const baseline = await page.evaluate(
        async ({ id, state }) => {
          window.__v3capture = async () => {
            const element = document.querySelector('.reward-atlas>svg').cloneNode(true)
            element.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
            element.setAttribute('width', '512')
            element.setAttribute('height', '512')
            const url = URL.createObjectURL(
                new Blob([new XMLSerializer().serializeToString(element)], {
                  type: 'image/svg+xml',
                }),
              ),
              im = new Image()
            im.src = url
            await im.decode()
            const cv = document.createElement('canvas')
            cv.width = cv.height = 512
            const ctx = cv.getContext('2d', { willReadFrequently: true })
            ctx.drawImage(im, 0, 0, 512, 512)
            URL.revokeObjectURL(url)
            return ctx.getImageData(0, 0, 512, 512).data
          }
          window.__v3base = await window.__v3capture()
          window.__v3windows = window.__classicalEuropeReview.regions[id][state]
          return { windows: window.__v3windows }
        },
        { id: c.id, state },
      )
      const frames = []
      for (let frame = 1; frame < 8; frame++) {
        await page.getByRole('button', { name: `第${frame + 1}帧`, exact: true }).click()
        await page.locator(`.reward-atlas>svg[data-frame="${frame}"]`).waitFor()
        const pixels = await page.evaluate(async () => {
          const a = window.__v3base,
            b = await window.__v3capture()
          let outside = 0,
            inside = 0
          for (let y = 0; y < 512; y++)
            for (let x = 0; x < 512; x++) {
              const i = (y * 512 + x) * 4
              if (
                a[i] === b[i] &&
                a[i + 1] === b[i + 1] &&
                a[i + 2] === b[i + 2] &&
                a[i + 3] === b[i + 3]
              )
                continue
              const local = window.__v3windows.some(
                (r) =>
                  x >= r.x - 2 && x <= r.x + r.width + 2 && y >= r.y - 2 && y <= r.y + r.height + 2,
              )
              if (local) inside++
              else outside++
            }
          return { outside, inside }
        })
        assert.equal(
          pixels.outside,
          0,
          c.id + '/' + state + ' frame' + frame + ' static body moved',
        )
        frames.push({ frame, ...pixels })
      }
      if (state !== 'rest')
        assert.ok(
          frames.some((f) => f.inside > 80),
          c.id + '/' + state + ' lost its animation',
        )
      else
        assert.ok(
          frames.every((f) => f.inside === 0),
          c.id + ' sleep pose changed',
        )
      report.states.push({ id: c.id, state, windows: baseline.windows, frames })
      await page.getByRole('button', { name: '第5帧', exact: true }).click()
      if (state === 'study')
        await page.screenshot({
          path: resolve(evidence, c.id + '-study-large.png'),
          fullPage: true,
        })
    }
    await page.getByRole('tab', { name: '四态总览', exact: true }).click()
    await page.getByRole('button', { name: '连续播放', exact: true }).click()
    await page.waitForTimeout(420)
    const sleep = await page
      .locator('.dog-sleep-z')
      .evaluateAll((es) =>
        es.map((e) => ({
          name: getComputedStyle(e).animationName,
          state: getComputedStyle(e).animationPlayState,
        })),
      )
    assert.equal(sleep.length, 4)
    assert.ok(sleep.every((s) => s.name !== 'none' && s.state === 'running'))
    await page.screenshot({
      path: resolve(design, `${c.name}-${c.title}-V3四态.png`),
      fullPage: true,
    })
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      c.id + ' mobile overflow',
    )
    await page.screenshot({ path: resolve(evidence, c.id + '-mobile.png'), fullPage: true })
    await page.setViewportSize({ width: 1440, height: 1050 })
    await page.locator('details').evaluateAll((es) => es.forEach((e) => (e.open = true)))
    const style = await page.addStyleTag({
      content:
        'header,nav,.hint,.frame-controls,footer,.stage,summary{display:none}main{padding:15px}.cards{display:block}article{margin-bottom:12px}details{padding:0;border:0}.frames{grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;padding:0}.frames figure{margin:0;background:#f1e8ec}.frames svg{width:100%;aspect-ratio:1}.caption p{display:none}.caption{padding:4px 10px}.collection-heading{margin:0 0 8px}',
    })
    await page.setViewportSize({ width: 2400, height: 1700 })
    await page.screenshot({ path: resolve(evidence, c.id + '-actual-8frames.png'), fullPage: true })
    await style.evaluate((e) => e.remove())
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
  report.productionFilesUnchanged = Object.keys(before).length
  report.passed = true
} finally {
  await app.close()
  writeFileSync(resolve(evidence, 'verification.json'), JSON.stringify(report, null, 2) + '\n')
}
console.log(
  JSON.stringify(
    { ...report, states: report.states.length, embeddedAssets: report.embeddedAssets.length },
    null,
    2,
  ),
)
