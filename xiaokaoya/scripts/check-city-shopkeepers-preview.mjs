import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/城市小店员-七位伙伴')
const output = resolve(root, '.runtime/city-shopkeepers-v1')
mkdirSync(resolve(output, 'screenshots'), { recursive: true })
const manifest = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
assert.equal(manifest.characters.length, 7)
assert.equal(manifest.published, false)
assert.equal(manifest.price, null)
for (const c of manifest.characters) {
  assert.equal(c.ready, false)
  assert.equal(c.price, null)
  for (const [state, sheet] of Object.entries(c.stateAtlases)) {
    assert.equal(sheet.frames.length, state === 'study' ? 12 : 8)
    assert.equal(new Set(sheet.frames.map((f) => f.scale)).size, 1)
    assert.deepEqual(sheet.frames.at(-1), sheet.frames[0])
    assert.equal(sheet.frameDurationsMs.length, sheet.frames.length)
    const digest = createHash('sha256')
      .update(readFileSync(resolve(design, sheet.path)))
      .digest('hex')
    assert.equal(digest, sheet.sha256)
    if (state === 'study') {
      assert.equal(sheet.intro.frames.length, 8)
      assert.equal(sheet.intro.frameDurationsMs.length, 8)
      assert.equal(new Set([...sheet.frames, ...sheet.intro.frames].map(f => f.scale)).size, 1)
    }
  }
}
const options = { headless: true }
if (!existsSync(chromium.executablePath())) options.channel = 'msedge'
const browser = await chromium.launch(options)
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
const errors = [],
  network = [],
  checks = [],
  contact = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('request', (request) => {
  if (/^https?:/.test(request.url())) network.push(request.url())
})
const url = pathToFileURL(resolve(design, '动态预览.html')).href
const filmHtml = (name, frames, caption = '完整翻页12帧') =>
  `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:18px;background:#fbf5ec;color:#53392f;font:18px 'Microsoft YaHei',sans-serif}h1{font-size:24px;margin:0 0 14px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}figure{margin:0;background:#fffdfa;border:1px solid #e5d4c1;border-radius:12px;text-align:center;overflow:hidden}img{display:block;width:100%}figcaption{padding:8px}</style><h1>${name} · 完整翻页12帧</h1><main>${frames.map((src, i) => `<figure><img src="${src}"><figcaption>第${i + 1}帧</figcaption></figure>`).join('')}</main>`
try {
  await page.goto(url)
  await page.waitForSelector('body[data-ready=true]')
  for (const c of manifest.characters) {
    await page.locator(`[data-pet="${c.id}"]`).click()
    await page.locator('[data-mode=all]').click()
    assert.equal(await page.locator('.cards .card').count(), 4)
    await page.waitForTimeout(4100)
    await page.screenshot({
      path: resolve(output, `screenshots/${c.id}-four-states.png`),
      fullPage: true,
    })
    contact.push({
      name: c.fullName,
      title: c.title,
      images: await page
        .locator('.cards canvas')
        .evaluateAll((items) => items.map((c) => c.toDataURL())),
    })
    await page.locator('[data-mode=study]').click()
    await page.locator('#speed').selectOption('1')
    const seen = await page.locator('.cards canvas').evaluate(
      (canvas) =>
        new Promise((done) => {
          const seen = [],
            start = performance.now()
          const timer = setInterval(() => {
            const frame = canvas.dataset.phase + ':' + canvas.dataset.frame
            if (frame !== seen.at(-1)) seen.push(frame)
            if (performance.now() - start > 7500) {
              clearInterval(timer)
              done(seen)
            }
          }, 40)
        }),
    )
    const introduction = seen.filter(f => f.startsWith('intro:')).map(f => Number(f.split(':')[1]))
    assert.deepEqual(introduction, [0, 1, 2, 3, 4, 5, 6, 7], 'Intro must play exactly once')
    const loop = seen.filter(f => f.startsWith('loop:')).map(f => Number(f.split(':')[1]))
    assert.deepEqual(
      [...new Set(loop)].sort((a, b) => a - b),
      Array.from({ length: 12 }, (_, i) => i),
    )
    for (let i = 1; i < loop.length; i++) assert.equal(loop[i], (loop[i - 1] + 1) % 12)
    const beforeSpeed = await page.evaluate(() => window.cityShopkeepersPreview.getState().elapsed)
    await page.locator('#speed').selectOption('0.5')
    await page.waitForTimeout(700)
    const afterSpeed = await page.evaluate(() => window.cityShopkeepersPreview.getState().elapsed)
    assert.ok(afterSpeed - beforeSpeed >= 300 && afterSpeed - beforeSpeed < 550, 'Half speed must preserve position and advance at half rate')
    await page.locator('#play').click()
    const frozen = await page.locator('.cards canvas').evaluate((c) => c.toDataURL())
    await page.waitForTimeout(160)
    assert.equal(await page.locator('.cards canvas').evaluate((c) => c.toDataURL()), frozen)
    await page.locator('#inspect').click()
    await page.locator('#inspect-state').selectOption('study')
    assert.equal(await page.locator('.frame-row button').count(), 12)
    const frames = await page
      .locator('.frame-row canvas')
      .evaluateAll((items) => items.map((c) => c.toDataURL()))
    assert.equal(frames[0], frames[11])
    writeFileSync(resolve(output, `${c.id}-study-film.html`), filmHtml(c.fullName, frames))
    await page.locator('#inspect-state').selectOption('study-intro')
    assert.equal(await page.locator('.frame-row button').count(), 8)
    const introFrames = await page.locator('.frame-row canvas').evaluateAll(items => items.map(c => c.toDataURL()))
    writeFileSync(resolve(output, `${c.id}-intro-film.html`), filmHtml(c.fullName, introFrames).replace('完整翻页12帧', '学习入场8帧'))
    await page.locator('#inspect-state').selectOption('study')
    await page.getByRole('button', { name: '停在第6帧', exact: true }).click()
    assert.equal(await page.locator('.cards canvas').getAttribute('data-frame'), '5')
    await page.screenshot({
      path: resolve(output, `screenshots/${c.id}-study-inspector.png`),
      fullPage: true,
    })
    await page.locator('#inspect').click()
    await page.locator('#speed').selectOption('1')
    await page.locator('#play').click()
    checks.push({
      id: c.id,
      fourStates: true,
      fullStudySequence: seen,
      introductionPlayedOnce: true,
      halfSpeed: true,
      pauseStable: true,
      stepToFrame: true,
      studyFrames: 12,
      sameCompleteLoopPose: true,
    })
  }
  await page.locator('[data-pet=panda]').click()
  await page.locator('[data-mode=all]').click()
  await page.locator('#theme').click()
  await page.screenshot({ path: resolve(output, 'screenshots/panda-dark.png'), fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  await page.screenshot({ path: resolve(output, 'screenshots/mobile.png'), fullPage: true })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.waitForSelector('body[data-ready=true]')
  assert.equal(await page.locator('#play').innerText(), '播放动画')
  assert.equal(errors.length, 0, errors.join(';'))
  assert.equal(network.length, 0, 'Preview must work offline')
  const digest = createHash('sha256')
    .update(readFileSync(resolve(root, 'src/rewards/catalog.ts')))
    .digest('hex')
  assert.equal(digest, manifest.formalCatalogSha256)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1440, height: 1000 })
  for (const c of manifest.characters) {
    await page.goto(pathToFileURL(resolve(output, `${c.id}-study-film.html`)).href)
    await page.screenshot({ path: resolve(design, `${c.name}-学习12帧检查.png`), fullPage: true })
    await page.goto(pathToFileURL(resolve(output, `${c.id}-intro-film.html`)).href)
    await page.screenshot({ path: resolve(design, `${c.name}-学习入场8帧检查.png`), fullPage: true })
  }
  const all = `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;background:#fbf5ec;color:#53392f;font:16px 'Microsoft YaHei',sans-serif}h1{text-align:center;font-size:24px}section{display:grid;grid-template-columns:170px repeat(4,1fr);align-items:center;gap:8px;border-top:1px solid #e5d4c1;padding:8px 0}strong,span{display:block;margin:5px}img{display:block;width:190px;background:#fffdfa;border-radius:12px}.head{text-align:center}</style><h1>城市小店员 · 七位伙伴四态预览</h1><section class="head"><span>伙伴 / 服装</span><strong>主页</strong><strong>学习</strong><strong>休息</strong><strong>结束</strong></section>${contact.map((c) => `<section><div><strong>${c.name}</strong><span>${c.title}</span></div>${c.images.map((src) => `<img src="${src}">`).join('')}</section>`).join('')}`
  writeFileSync(resolve(output, 'four-state-contact.html'), all)
  await page.setViewportSize({ width: 1040, height: 1000 })
  await page.goto(pathToFileURL(resolve(output, 'four-state-contact.html')).href)
  await page.screenshot({ path: resolve(design, '七位伙伴-四态总览.png'), fullPage: true })
  const result = {
    passed: true,
    characters: 7,
    states: 28,
    frames: 252,
    introductoryFrames: 56,
    checks,
    reducedMotion: true,
    mobileNoOverflow: true,
    offline: true,
    catalogUnchanged: true,
    published: false,
    price: null,
    errors,
  }
  writeFileSync(resolve(output, 'playback-check.json'), JSON.stringify(result, null, 2))
  console.log(JSON.stringify({ ...result, checks: checks.length }))
} finally {
  await browser.close()
}
