import assert from 'node:assert/strict'
import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'

const root = resolve(import.meta.dirname, '..'),
  manifestVersion = JSON.parse(
    readFileSync(resolve(root, 'docs/design/中秋赏月-四位伙伴/manifest.json'), 'utf8'),
  ).version,
  evidence = resolve(root, `.runtime/midautumn-four-v${manifestVersion}`)
mkdirSync(evidence, { recursive: true })
const catalogHash = createHash('sha256')
  .update(readFileSync(resolve(root, 'src/rewards/catalog.ts')))
  .digest('hex')
const profile = resolve(evidence, 'isolated-profile'),
  entry = resolve(evidence, 'preview-main.cjs')
writeFileSync(
  entry,
  `const {app,BrowserWindow}=require('electron'); app.setPath('userData',${JSON.stringify(profile)}); app.commandLine.appendSwitch('disable-renderer-backgrounding'); app.commandLine.appendSwitch('disable-backgrounding-occluded-windows'); app.whenReady().then(()=>{const w=new BrowserWindow({width:1440,height:1050,show:false,webPreferences:{nodeIntegration:false,contextIsolation:true,backgroundThrottling:false,offscreen:true}});w.loadFile(${JSON.stringify(resolve(root, 'docs/design/中秋赏月-四位伙伴/动态预览.html'))});});`,
)
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key]) =>
      ![
        'ELECTRON_RUN_AS_NODE',
        'ELECTRON_RENDERER_URL',
        'XIAOKAOYA_E2E_PROFILE',
        'XIAOKAOYA_REWARD_TRYON',
      ].includes(key),
  ),
)
const app = await electron.launch({
  executablePath: electronPath,
  args: [entry, '--mute-audio'],
  env,
})
const errors = [],
  report = {
    engine: 'existing RewardAtlas',
    profile,
    productionCatalogUnchanged: false,
    formalDatabaseOpened: false,
    errors,
  }
try {
  const page = await app.firstWindow()
  page.on('pageerror', (e) => errors.push(e.message))
  await page.getByRole('heading', { name: '四位新伙伴，陪你慢慢学。' }).waitFor()
  await page.setViewportSize({ width: 1440, height: 1050 })
  assert.equal(await page.locator('article').count(), 16)
  const decoded = await page.evaluate(async () => {
    const sources = [
      ...new Set(
        [...document.querySelectorAll('.reward-atlas image')].map((e) => e.getAttribute('href')),
      ),
    ]
    return Promise.all(
      sources.map(async (src) => {
        const img = new Image()
        img.src = src
        await img.decode()
        return { src, width: img.naturalWidth, height: img.naturalHeight }
      }),
    )
  })
  assert.equal(decoded.length, 16)
  assert.ok(decoded.every((x) => x.width === 1774 && x.height === 887))
  report.sheetsDecoded = decoded.length
  report.loops = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const frames = {}
        let samples = 0
        const t = setInterval(() => {
          for (const e of document.querySelectorAll('article')) {
            const key = e.dataset.animal + '/' + e.dataset.state
            const s = e.querySelector('.reward-atlas svg')
            ;(frames[key] ??= []).push(Number(s.dataset.frame))
          }
          if (++samples === 72) {
            clearInterval(t)
            resolve(
              Object.fromEntries(
                Object.entries(frames).map(([key, list]) => [
                  key,
                  {
                    frames: [...new Set(list)].sort(),
                    transitions: list.filter((x, i) => i && x !== list[i - 1]).length,
                    wraps: list.filter((x, i) => i && list[i - 1] === 7 && x === 0).length,
                  },
                ]),
              ),
            )
          }
        }, 100)
      }),
  )
  for (const [key, row] of Object.entries(report.loops)) {
    assert.deepEqual(row.frames, [0, 1, 2, 3, 4, 5, 6, 7], key)
    assert.ok(row.wraps >= 2, key + ' loops')
  }
  await page.getByRole('button', { name: '关闭动画' }).click()
  const first = await page
    .locator('.reward-atlas svg')
    .evaluateAll((es) => es.map((e) => e.dataset.frame))
  await page.waitForTimeout(950)
  assert.ok(first.every((f) => f === '0'))
  assert.deepEqual(
    await page.locator('.reward-atlas svg').evaluateAll((es) => es.map((e) => e.dataset.frame)),
    first,
  )
  report.animationOffFirstFrames = true
  await page.screenshot({ path: resolve(evidence, '四位伙伴-四态总览.png'), fullPage: true })
  await page.getByRole('tab', { name: '日常', exact: true }).click()
  await page.screenshot({ path: resolve(evidence, '四位伙伴-日常.png'), fullPage: true })
  await page.getByRole('tab', { name: '学习', exact: true }).click()
  await page.getByLabel('筛选伙伴').selectOption('dog')
  await page.locator('details').evaluateAll((es) => es.forEach((e) => (e.open = true)))
  await page.screenshot({ path: resolve(evidence, '布丁-亲手翻页8帧.png'), fullPage: true })
  for (const state of ['日常', '学习', '休息', '结束']) {
    await page.getByRole('tab', { name: state, exact: true }).click()
    await page.getByLabel('筛选伙伴').selectOption('all')
    assert.equal(await page.locator('article').count(), 4)
    await page.setViewportSize({ width: 390, height: 844 })
    const width = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      viewport: innerWidth,
      stages: [...document.querySelectorAll('.stage')].map((e) =>
        e.getBoundingClientRect().toJSON(),
      ),
    }))
    assert.ok(width.page <= width.viewport, state + ' mobile overflow')
    assert.ok(
      width.stages.every((r) => r.x >= 0 && r.right <= 390),
      state + ' stage overflow',
    )
    await page.screenshot({ path: resolve(evidence, `手机-${state}.png`), fullPage: true })
    await page.setViewportSize({ width: 1440, height: 1050 })
  }
  report.fourStatesFilters = true
  report.mobile390NoOverflow = true
  await page.getByRole('tab', { name: '四态总览', exact: true }).click()
  await page.getByLabel('预览底色').selectOption('night')
  await page.screenshot({ path: resolve(evidence, '夜色-透明边缘.png'), fullPage: true })
  await page.getByLabel('预览底色').selectOption('paper')
  await page.getByRole('button', { name: '开启动画' }).click()
  await page.waitForTimeout(450)
  assert.ok(
    (
      await page
        .locator('.reward-atlas svg')
        .evaluateAll((es) => es.map((e) => Number(e.dataset.frame)))
    ).some((x) => x > 0),
  )
  report.resumeAnimation = true
  await page.reload()
  await page.getByRole('heading', { name: '四位新伙伴，陪你慢慢学。' }).waitFor()
  assert.equal(await page.locator('article').count(), 16)
  report.offlineReopen = true
  await page.waitForFunction(
    () => document.querySelector('.reward-atlas svg')?.dataset.frame === '4',
  )
  await page.addStyleTag({
    content:
      'main{padding:22px 32px}header{margin-bottom:12px}h1{font-size:28px}.intro{font-size:12px}nav,.hint,details,footer{display:none}.stage{aspect-ratio:auto;height:220px}.caption{padding:0 14px 10px}.caption h3{font-size:16px}.section-heading{margin-bottom:8px}section{margin:12px 0 18px}.section-heading h2{font-size:18px}.draft{font-size:12px}',
  })
  await page.screenshot({
    path: resolve(root, 'docs/design/中秋赏月-四位伙伴/四位伙伴-四态效果总览.png'),
    fullPage: true,
  })
  const currentHash = createHash('sha256')
    .update(readFileSync(resolve(root, 'src/rewards/catalog.ts')))
    .digest('hex')
  assert.equal(currentHash, catalogHash)
  report.productionCatalogUnchanged = true
  if (manifestVersion === 2) {
    const originals = JSON.parse(readFileSync(resolve(evidence, 'before.json'), 'utf8'))
    for (const [path, hash] of Object.entries(originals))
      assert.equal(
        createHash('sha256')
          .update(readFileSync(resolve(root, path)))
          .digest('hex'),
        hash,
        `${path} was changed`,
      )
    report.originalSheetsUnchanged = Object.keys(originals).length
    // The poster-only stylesheet hides navigation; select for the focused artifact.
    await page.getByLabel('筛选伙伴').selectOption('panda', { force: true })
    await page.waitForFunction(
      () => document.querySelector('.reward-atlas svg')?.dataset.frame === '4',
    )
    await page.screenshot({
      path: resolve(root, 'docs/design/中秋赏月-四位伙伴/竹竹-黑眼圈修正版.png'),
      fullPage: true,
    })
  }
  assert.deepEqual(errors, [])
  report.passed = true
} finally {
  await app.close()
  writeFileSync(resolve(evidence, 'verification.json'), JSON.stringify(report, null, 2) + '\n')
}
console.log(JSON.stringify(report, null, 2))
