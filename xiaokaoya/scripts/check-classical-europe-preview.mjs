import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const root = resolve(import.meta.dirname, '..'),
  design = resolve(root, 'docs/design/古典欧洲-七位伙伴'),
  evidence = resolve(root, '.runtime/classical-europe-v2')
mkdirSync(evidence, { recursive: true })
const manifest = JSON.parse(readFileSync(resolve(design, 'manifest.json'), 'utf8'))
if (manifest.version >= 7) {
  await import('./check-classical-europe-v7.mjs')
  process.exit(0)
}
if (manifest.version >= 6) {
  await import('./check-classical-europe-v6.mjs')
  process.exit(0)
}
if (manifest.version >= 5) {
  await import('./check-classical-europe-v5.mjs')
  process.exit(0)
}
if (manifest.version >= 4) {
  await import('./check-classical-europe-v4.mjs')
  process.exit(0)
}
if (manifest.version >= 3) {
  await import('./check-classical-europe-v3.mjs')
  process.exit(0)
}
assert.equal(manifest.price, 300)
assert.equal(manifest.characters.length, 7)
assert.ok(manifest.characters.every((c) => c.price === 300 && c.ready === false))
const profile = resolve(evidence, 'isolated-profile'),
  entry = resolve(evidence, 'preview-main.cjs')
writeFileSync(
  entry,
  `const {app,BrowserWindow}=require('electron');app.setPath('userData',${JSON.stringify(profile)});app.commandLine.appendSwitch('disable-renderer-backgrounding');app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');app.whenReady().then(()=>{const w=new BrowserWindow({width:1440,height:1050,show:false,webPreferences:{offscreen:true,backgroundThrottling:false,nodeIntegration:false,contextIsolation:true}});w.loadFile(${JSON.stringify(resolve(design, '动态预览.html'))})})`,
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
const errors = [],
  report = {
    previewOnly: true,
    engine: 'existing RewardAtlas',
    profile,
    price: 300,
    formalCatalogChanged: false,
    formalDatabaseOpened: false,
    errors,
    revision: manifest.version,
  }
try {
  const page = await app.firstWindow()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.getByRole('heading', { name: '七位伙伴的古典欧洲衣橱' }).waitFor()
  await page.setViewportSize({ width: 1440, height: 1050 })
  assert.equal(await page.locator('article').count(), 4)
  await page.getByText('修正版V2 · 待你确认', { exact: true }).waitFor()
  for (const c of manifest.characters)
    for (const sheet of Object.values(c.states)) {
      const xs = sheet.frames.map((f) => f.stableBodyPoint[0] * f.scale + f.x)
      assert.ok(Math.max(...xs) - Math.min(...xs) < 0.001, c.id + ' fixed body')
      assert.equal(new Set(sheet.frames.map((f) => f.scale)).size, 1, c.id + ' state scale')
    }
  report.fixedBodyStates = 28
  await page.getByRole('button', { name: '七位总览', exact: true }).click()
  assert.equal(await page.locator('article').count(), 28)
  const decoded = await page.evaluate(async () => {
    const srcs = [
      ...new Set(
        [...document.querySelectorAll('.reward-atlas image')].map((e) => e.getAttribute('href')),
      ),
    ]
    return Promise.all(
      srcs.map(async (src) => {
        const image = new Image()
        image.src = src
        await image.decode()
        return { src, width: image.naturalWidth, height: image.naturalHeight }
      }),
    )
  })
  assert.equal(decoded.length, 28)
  assert.ok(decoded.every((i) => i.width > 1000 && i.height > 700))
  report.sheetsDecoded = decoded.length
  report.loops = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const frames = {}
        let samples = 0
        const t = setInterval(() => {
          for (const el of document.querySelectorAll('article')) {
            const key = el.dataset.animal + '/' + el.dataset.state
            ;(frames[key] ??= []).push(Number(el.querySelector('.reward-atlas svg').dataset.frame))
          }
          if (++samples === 76) {
            clearInterval(t)
            resolve(
              Object.fromEntries(
                Object.entries(frames).map(([k, list]) => [
                  k,
                  {
                    frames: [...new Set(list)].sort(),
                    transitions: list.filter((f, i) => i && f !== list[i - 1]).length,
                    wraps: list.filter((f, i) => i && f === 0 && list[i - 1] === 7).length,
                  },
                ]),
              ),
            )
          }
        }, 100)
      }),
  )
  for (const [k, l] of Object.entries(report.loops)) {
    assert.deepEqual(l.frames, [0, 1, 2, 3, 4, 5, 6, 7], k)
    assert.ok(l.wraps >= 2, k + ' loops')
  }
  await page.getByRole('button', { name: '关闭动画', exact: true }).click()
  await page.waitForTimeout(900)
  assert.ok(
    (
      await page.locator('.reward-atlas svg').evaluateAll((es) => es.map((e) => e.dataset.frame))
    ).every((f) => f === '0'),
  )
  report.staticFirstFrames = true
  for (const c of manifest.characters) {
    await page.getByRole('button', { name: `查看${c.name}动作`, exact: true }).click()
    assert.equal(await page.locator('article').count(), 4)
    await page.screenshot({ path: resolve(evidence, `${c.id}-desktop.png`), fullPage: true })
    for (const label of ['日常', '学习', '休息', '结束']) {
      await page.getByRole('tab', { name: label, exact: true }).click()
      assert.equal(await page.locator('article').count(), 1)
    }
    await page.getByRole('tab', { name: '四态总览', exact: true }).click()
    await page.setViewportSize({ width: 390, height: 844 })
    const geometry = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      viewport: innerWidth,
      stages: [...document.querySelectorAll('.stage')].map((e) =>
        e.getBoundingClientRect().toJSON(),
      ),
    }))
    assert.ok(geometry.page <= geometry.viewport, c.id + ' mobile overflow')
    assert.ok(
      geometry.stages.every((r) => r.x >= 0 && r.right <= 390),
      c.id + ' mobile crop',
    )
    await page.screenshot({ path: resolve(evidence, `${c.id}-mobile.png`), fullPage: true })
    await page.setViewportSize({ width: 1440, height: 1050 })
  }
  report.individualFilters = true
  report.mobile390NoOverflow = true
  await page.getByRole('button', { name: '查看竹竹动作', exact: true }).click()
  await page.getByLabel('预览底色').selectOption('night')
  await page.getByRole('button', { name: '开启动画', exact: true }).click()
  await page.waitForFunction(
    () => document.querySelector('.reward-atlas svg')?.dataset.frame === '4',
  )
  await page.screenshot({ path: resolve(evidence, 'panda-dark-eye-patches.png'), fullPage: true })
  report.resumeAnimation = true
  await page.getByRole('button', { name: '七位总览', exact: true }).click()
  await page.getByLabel('预览底色').selectOption('paper')
  const posterStyle = await page.addStyleTag({
    content:
      'main{padding:22px 30px}header{margin-bottom:14px}h1{font-size:27px}nav,.hint,details,footer{display:none}.stage{aspect-ratio:auto;height:220px}.caption{padding:0 13px 10px}.caption h3{font-size:16px}.caption p{font-size:11px}.collection-heading{margin:10px 0}.collection-heading h2{font-size:21px}section{margin:14px 0 20px}.price{font-size:22px}',
  })
  await page.waitForFunction(
    () => document.querySelector('.reward-atlas svg')?.dataset.frame === '4',
  )
  await page.screenshot({ path: resolve(design, '七位伙伴-四态总览.png'), fullPage: true })
  await posterStyle.evaluate((e) => e.remove())
  for (const c of manifest.characters) {
    await page.goto(
      'file:///' + resolve(design, `${c.name}-${c.title}-动作预览.html`).replaceAll('\\', '/'),
    )
    await page.getByRole('heading', { name: '七位伙伴的古典欧洲衣橱' }).waitFor()
    assert.equal(await page.locator('article').count(), 4)
    assert.ok(
      (await page.locator('article').evaluateAll((es) => es.map((e) => e.dataset.animal))).every(
        (a) => a === c.id,
      ),
    )
    await page.waitForFunction(
      () => document.querySelector('.reward-atlas svg')?.dataset.frame === '4',
    )
    await page.screenshot({
      path: resolve(design, `${c.name}-${c.title}-四态效果图.png`),
      fullPage: true,
    })
    await page.setViewportSize({ width: 2200, height: 1500 })
    await page.locator('details').evaluateAll((es) => es.forEach((e) => (e.open = true)))
    const stripStyle = await page.addStyleTag({
      content:
        'header,nav,.hint,footer,.stage,summary{display:none}main{padding:15px}.cards{display:block}article{margin-bottom:12px}details{padding:0;border:0}.frames{grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;padding:0}.frames figure{margin:0;background:#f1e8ec}.frames svg{width:100%;aspect-ratio:1}.caption p{display:none}.caption{padding:4px 10px}.collection-heading{margin:0 0 8px}',
    })
    await page.screenshot({ path: resolve(evidence, `${c.id}-8frames.png`), fullPage: true })
    await stripStyle.evaluate((e) => e.remove())
    await page.setViewportSize({ width: 1440, height: 1050 })
  }
  report.individualOfflinePages = 7
  const before = JSON.parse(
    readFileSync(resolve(root, '.runtime/classical-europe-v1/production-before.json'), 'utf8'),
  )
  for (const [file, hash] of Object.entries(before))
    assert.equal(
      createHash('sha256')
        .update(readFileSync(resolve(root, file)))
        .digest('hex'),
      hash,
      file + ' changed',
    )
  report.productionFilesUnchanged = Object.keys(before).length
  assert.deepEqual(errors, [])
  report.passed = true
} finally {
  await app.close()
  writeFileSync(resolve(evidence, 'verification.json'), JSON.stringify(report, null, 2) + '\n')
}
console.log(JSON.stringify({ ...report, loops: Object.keys(report.loops ?? {}).length }, null, 2))
