import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  out = resolve(root, '.runtime/classical-europe-rig-v6')
mkdirSync(out, { recursive: true })
const m = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8')),
  old = JSON.parse(readFileSync(resolve(design, 'manifest-v5.json'), 'utf8')),
  entry = resolve(out, 'v6-main.cjs')
writeFileSync(
  entry,
  `const{app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(out, 'v6-profile'))});app.commandLine.appendSwitch('disable-renderer-backgrounding');app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');app.whenReady().then(()=>new BrowserWindow({show:false,width:1440,height:1050,webPreferences:{offscreen:true,backgroundThrottling:false}}).loadFile(${JSON.stringify(resolve(design, '动态预览-V6-翻书对照.html'))}))`,
)
const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => k !== 'ELECTRON_RUN_AS_NODE'),
  ),
  app = await electron.launch({ executablePath: electronPath, args: [entry], env }),
  report = { version: 6, errors: [], companions: [], resourceHashes: [], unmodifiedStates: 23 }
try {
  const page = await app.firstWindow()
  page.on('pageerror', (e) => report.errors.push(e.message))
  for (const c of m.characters) {
    const previous = old.characters.find((p) => p.id === c.id)
    assert.deepEqual(c.states, previous.states)
    assert.equal(c.price, 300)
    assert.equal(c.ready, false)
    assert.equal(c.itemId, previous.itemId)
    await page.goto(
      'file:///' + resolve(design, `${c.name}-${c.title}-动作预览-V6.html`).replaceAll('\\', '/'),
    )
    await page.getByText('修正版V6 · 同手连续翻书', { exact: true }).waitFor()
    report.resourceHashes.push(
      ...(await page.evaluate(async () =>
        Promise.all(
          Object.entries(window.__classicalEuropeInlineArt).map(async ([path, uri]) => {
            const bytes = await (await fetch(uri)).arrayBuffer(),
              hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
                .map((v) => v.toString(16).padStart(2, '0'))
                .join('')
            if (hash !== window.__classicalEuropeResourceHashes[path])
              throw Error('Resource mismatch ' + path)
            return { path, hash }
          }),
        ),
      )),
    )
    await page.getByRole('tab', { name: '学习', exact: true }).click()
    if (c.readingRig) {
      for (const frame of [0, 4, 7, 11, 13, 15, 16]) {
        await page.getByRole('button', { name: `第${frame + 1}帧`, exact: true }).click()
        await page.locator(`.reward-atlas>svg[data-frame="${frame}"]`).waitFor()
        assert.equal(await page.locator('.reward-atlas [data-rig-body]').count(), 1)
        assert.equal(await page.locator('.reward-atlas [data-rig-fore]').count(), 1)
        assert.equal(await page.locator('.reward-atlas [data-rig-upper]').count(), 1)
        await page.locator('.stage').screenshot({ path: resolve(out, `${c.id}-new-${frame}.png`) })
      }
      await page.getByRole('button', { name: '连续播放', exact: true }).click()
      const observed = await page.locator('.reward-atlas>svg').evaluate(
        (el) =>
          new Promise((resolve) => {
            const values = [],
              body = el.querySelector('[data-rig-body]'),
              source = body.getAttribute('href'),
              transform = body.getAttribute('transform')
            let n = 0
            const t = setInterval(() => {
              if (
                source !== body.getAttribute('href') ||
                transform !== body.getAttribute('transform')
              )
                throw Error('Body swapped')
              values.push(Number(el.dataset.time))
              if (++n === 140) {
                clearInterval(t)
                resolve({
                  samples: values.length,
                  distinctPositions: new Set(values.map((v) => v.toFixed(5))).size,
                  wraps: values.filter((v, i) => i && v < values[i - 1] - 0.5).length,
                  bodyTransform: transform,
                })
              }
            }, 50)
          }),
      )
      assert.ok(observed.distinctPositions > 100)
      assert.ok(observed.wraps >= 2)
      report.companions.push({ id: c.id, ...observed })
    }
    await page.getByRole('button', { name: '关闭动画', exact: true }).click()
    if (c.readingRig)
      assert.equal(Number(await page.locator('.reward-atlas>svg').getAttribute('data-time')), 0)
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: resolve(out, `${c.id}-v6-mobile.png`), fullPage: true })
    await page.setViewportSize({ width: 1440, height: 1050 })
    for (const state of ['日常', '休息', '结束']) {
      await page.getByRole('tab', { name: state, exact: true }).click()
      assert.equal(await page.locator('.reward-atlas>svg image').count(), 1)
    }
  }
  await page.goto('file:///' + resolve(design, '动态预览-V5-翻书对照.html').replaceAll('\\', '/'))
  await page.getByText('修正版V6 · 同手连续翻书', { exact: true }).waitFor()
  assert.ok(decodeURI(page.url()).endsWith('V6-翻书对照.html'))
  report.oldEntryRedirected = true
  await page.getByRole('button', { name: '第8帧', exact: true }).click()
  await page.screenshot({ path: resolve(out, 'five-new-reading.png'), fullPage: true })
  const hashes = JSON.parse(
    readFileSync(resolve(root, '.runtime/classical-europe-v1/production-before.json'), 'utf8'),
  )
  for (const [file, hash] of Object.entries(hashes))
    assert.equal(
      createHash('sha256')
        .update(readFileSync(resolve(root, file)))
        .digest('hex'),
      hash,
      file,
    )
  report.formalFilesUnchanged = Object.keys(hashes).length
  assert.deepEqual(report.errors, [])
  assert.equal(report.companions.length, 5)
  report.passed = true
} finally {
  await app.close()
  writeFileSync(resolve(out, 'v6-verification.json'), JSON.stringify(report, null, 2) + '\n')
}
console.log(JSON.stringify({ ...report, resourceHashes: report.resourceHashes.length }, null, 2))
