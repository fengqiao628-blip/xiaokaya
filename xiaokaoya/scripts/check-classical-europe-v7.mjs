import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  evidence = resolve(root, '.runtime/classical-europe-v7')
mkdirSync(evidence, { recursive: true })
const m = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8')),
  before = JSON.parse(readFileSync(resolve(design, 'manifest-v5.json'), 'utf8'))
assert.equal(m.version, 7)
assert.deepEqual(m.studyRedrawCompanions, ['bear', 'rabbit', 'dog', 'pig', 'panda'])
const entry = resolve(evidence, 'main.cjs')
writeFileSync(
  entry,
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(resolve(evidence, 'profile'))});app.commandLine.appendSwitch('disable-renderer-backgrounding');app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');app.whenReady().then(()=>new BrowserWindow({width:1440,height:1050,show:false,webPreferences:{offscreen:true,backgroundThrottling:false}}).loadFile(${JSON.stringify(resolve(design, '动态预览-V7.html'))}))`,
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
  version: 7,
  frames: [],
  loops: [],
  embeddedAssets: [],
  unchangedStates: 0,
  errors: [],
  previewOnly: true,
  price: 300,
}
const labels = { idle: '日常', study: '学习', rest: '休息', celebrate: '结束' }
try {
  const page = await app.firstWindow()
  page.on('pageerror', (e) => report.errors.push(e.message))
  for (const c of m.characters) {
    assert.equal(c.price, 300)
    assert.equal(c.ready, false)
    const previous = before.characters.find((i) => i.id === c.id)
    assert.equal(c.itemId, previous.itemId)
    await page.goto(
      'file:///' + resolve(design, `${c.name}-${c.title}-动作预览-V7.html`).replaceAll('\\', '/'),
    )
    await page.getByText('修正版V7 · 整幅重绘翻书', { exact: true }).waitFor()
    report.embeddedAssets.push(
      ...(await page.evaluate(async () =>
        Promise.all(
          Object.entries(window.__classicalEuropeInlineArt).map(async ([path, uri]) => {
            const bytes = await (await fetch(uri)).arrayBuffer(),
              hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
                .map((v) => v.toString(16).padStart(2, '0'))
                .join('')
            if (hash !== window.__classicalEuropeResourceHashes[path])
              throw Error('Wrong embedded ' + path)
            return { path, hash }
          }),
        ),
      )),
    )
    for (const [state, label] of Object.entries(labels)) {
      const sheet = c.states[state],
        redrawn = state === 'study' && m.studyRedrawCompanions.includes(c.id)
      if (!redrawn) {
        assert.deepEqual(sheet, previous.states[state])
        report.unchangedStates++
      } else {
        assert.equal(sheet.frames.length, 12)
        assert.equal(sheet.sourceFrames, 12)
        assert.ok(!c.readingRig)
        assert.equal(new Set(sheet.frames.map((f) => f.scale)).size, 1)
        assert.notEqual(sheet.sha256, previous.states.study.sha256)
      }
      await page.getByRole('tab', { name: label, exact: true }).click()
      for (let frame = 0; frame < sheet.frames.length; frame++) {
        await page.getByRole('button', { name: `第${frame + 1}帧`, exact: true }).click()
        await page.locator(`.reward-atlas>svg[data-frame="${frame}"]`).waitFor()
        const v = await page.locator('.reward-atlas>svg').evaluate((el) => ({
          images: el.querySelectorAll('image').length,
          masks: el.querySelectorAll('mask').length,
          clip: el.querySelectorAll('clipPath').length,
          frame: Number(el.dataset.frame),
          sourceFrame: Number(el.dataset.sourceFrame),
          count: Number(el.dataset.frames),
          path: el.dataset.artPath,
        }))
        assert.equal(v.images, 1)
        assert.equal(v.masks, 0)
        assert.equal(v.clip, 1)
        assert.equal(v.count, sheet.frames.length)
        assert.equal(v.path, sheet.path)
        assert.equal(v.sourceFrame, sheet.frames[frame].sourceFrame ?? frame)
        const f = sheet.frames[frame],
          [l, t, r, b] = f.sourceBounds
        assert.ok(
          l * f.scale + f.x >= 23.99 &&
            r * f.scale + f.x <= 488.01 &&
            t * f.scale + f.y >= 55.99 &&
            b * f.scale + f.y <= 496.01,
        )
        report.frames.push({ id: c.id, state, ...v })
      }
      if (redrawn) {
        await page.locator('details').evaluateAll((es) => es.forEach((e) => (e.open = true)))
        const style = await page.addStyleTag({
          content:
            'header,nav,.hint,.frame-controls,footer,.stage,summary{display:none}main{max-width:1600px;padding:8px}.cards,.cards.single{display:block;max-width:none;width:100%}.frames{grid-template-columns:repeat(4,minmax(0,1fr));gap:0}.frames figure{margin:0;background:#f6efef}.frames svg{width:100%;aspect-ratio:1}.caption p{display:none}.caption{padding:4px}.collection-heading{margin:0 0 8px}details{padding:0}',
        })
        await page.setViewportSize({ width: 1600, height: 1800 })
        await page.screenshot({
          path: resolve(evidence, `${c.id}-study-12frames.png`),
          fullPage: true,
        })
        await style.evaluate((e) => e.remove())
        await page.setViewportSize({ width: 1440, height: 1050 })
      }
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
            for (const el of document.querySelectorAll('article'))
              (values[el.dataset.state] ??= []).push(Number(el.querySelector('svg').dataset.frame))
            if (++n === 142) {
              clearInterval(t)
              resolve(
                Object.fromEntries(
                  Object.entries(values).map(([k, v]) => [
                    k,
                    {
                      frames: [...new Set(v)].sort((a, b) => a - b),
                      wraps: v.filter((f, i) => i && f === 0 && v[i - 1] > 0).length,
                    },
                  ]),
                ),
              )
            }
          }, 50)
        }),
    )
    for (const [state, value] of Object.entries(loops)) {
      assert.deepEqual(
        value.frames,
        Array.from({ length: c.states[state].frames.length }, (_, i) => i),
      )
      assert.ok(value.wraps >= 2)
      report.loops.push({ id: c.id, state, ...value })
    }
    if (m.studyRedrawCompanions.includes(c.id)) {
      await page.getByRole('tab', { name: '学习', exact: true }).click()
      await page.getByLabel('播放速度').selectOption('0.5')
      await page.getByRole('button', { name: '连续播放', exact: true }).click()
      const start = await page.locator('.reward-atlas>svg').getAttribute('data-frame')
      await page.waitForTimeout(650)
      const next = await page.locator('.reward-atlas>svg').getAttribute('data-frame')
      assert.notEqual(start, next)
      await page.getByLabel('播放速度').selectOption('1')
      await page.getByRole('tab', { name: '四态总览', exact: true }).click()
    }
    await page.getByRole('button', { name: '关闭动画', exact: true }).click()
    assert.ok(
      (
        await page.locator('.reward-atlas>svg').evaluateAll((es) => es.map((e) => e.dataset.frame))
      ).every((f) => f === '0'),
    )
    await page.setViewportSize({ width: 390, height: 844 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: resolve(evidence, `${c.id}-mobile.png`), fullPage: true })
    await page.setViewportSize({ width: 1440, height: 1050 })
  }
  assert.equal(report.frames.length, 244)
  assert.equal(report.unchangedStates, 23)
  assert.equal(report.embeddedAssets.length, 28)
  await page.goto('file:///' + resolve(design, '动态预览-V7-翻书对照.html').replaceAll('\\', '/'))
  await page.getByRole('button', { name: '第9帧', exact: true }).click()
  assert.equal(await page.locator('article').count(), 5)
  await page.screenshot({ path: resolve(evidence, 'five-study.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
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
  report.productionFilesUnchanged = Object.keys(hashes).length
  assert.deepEqual(report.errors, [])
  report.passed = true
} finally {
  await app.close()
  writeFileSync(resolve(evidence, 'verification.json'), JSON.stringify(report, null, 2) + '\n')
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
