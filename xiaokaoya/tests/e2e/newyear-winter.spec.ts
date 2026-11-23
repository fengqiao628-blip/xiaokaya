import { test, expect, _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import catalog from '../../src/companions/catalog.json'
import winter from '../../src/companions/winter.manifest.json'

test('approved New Year art plays all 140 poses in the actual program, with day/night effects and responsive layouts', async () => {
  test.setTimeout(180000)
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k, v]) => k !== 'ELECTRON_RUN_AS_NODE' && k !== 'ELECTRON_RENDERER_URL' && v !== undefined,
    ),
  ) as Record<string, string>
  const app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: 'winter-r13-' + Date.now() },
  })
  const dir = '.runtime/winter-newyear-integration-r13',
    errors: string[] = [],
    report: any = { poses: [], layouts: [] }
  try {
    const page = await app.firstWindow()
    page.on('pageerror', (e) => errors.push(e.message))
    await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
    expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
    await app.context().setOffline(true)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.getByLabel('季节主题', { exact: true }).selectOption('winter')
    await expect(
      page.locator('.spring-canopy,.spring-picnic,.autumn-leaves,.ocean-waves'),
    ).toHaveCount(0)
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    await page.getByLabel('伙伴动画偏好').selectOption('on')
    await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
    const preview = page.getByRole('region', { name: '伙伴动作预览', exact: true }),
      model = preview.locator('.companion-art')
    await mkdir(dir + '/shots', { recursive: true })
    for (const animal of catalog) {
      await page.getByRole('button', { name: '选择' + animal.name, exact: true }).click()
      for (const [state, label] of [
        ['idle', '日常'],
        ['study', '学习'],
        ['rest', '休息'],
        ['celebrate', '结束'],
      ] as const) {
        await preview.getByRole('button', { name: label, exact: true }).click()
        await model.scrollIntoViewIfNeeded()
        await expect(model).toHaveAttribute('data-animation-paused', 'false')
        await expect(model).toHaveAttribute('data-state', state)
        const n = state === 'study' ? 8 : 4
        await expect(model.locator('.winter-frame')).toHaveCount(n)
        await page.evaluate(
          async (path) => {
            const img = new Image()
            img.src = './' + path
            await img.decode()
          },
          winter.animals[animal.id as keyof typeof winter.animals].states[state].path,
        )
        const playback = await model.evaluate((el) => {
          const frames = [...el.querySelectorAll<SVGGElement>('.winter-frame')]
          const animations = frames.map((f) => f.getAnimations()[0])
          if (animations.some((a) => !a)) throw Error('Missing winter playback')
          const duration = Number(animations[0].effect!.getTiming().duration),
            seen = new Set<string>()
          for (let i = 0; i < 100; i++) {
            animations.forEach((a) => {
              a.pause()
              a.currentTime = (duration * i) / 100
            })
            const visible = frames.filter((f) => Number(getComputedStyle(f).opacity) > 0.9)
            if (visible.length !== 1)
              throw Error('Visible frame overlap/gap at ' + i + ': ' + visible.length)
            seen.add(visible[0].dataset.sourceCell!)
          }
          animations.forEach((a) => a.play())
          return [...seen].map(Number)
        })
        expect(playback).toHaveLength(n)
        report.poses.push({ id: animal.id, state, sourceCells: playback })
        if (state === 'rest') await expect(model.locator('.dog-sleep-z')).toHaveCount(4)
      }
    }
    expect(report.poses.reduce((n: number, p: any) => n + p.sourceCells.length, 0)).toBe(140)
    const clipIds = await page.locator('clipPath').evaluateAll((nodes) => nodes.map((n) => n.id))
    expect(new Set(clipIds).size).toBe(clipIds.length)
    await page.getByRole('button', { name: '选择小鸭阿鸭', exact: true }).click()
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    const canvas = page.locator('.winter-weather')
    await page.getByRole('button', { name: '白天', exact: true }).click()
    await expect.poll(() => canvas.getAttribute('data-snow-count')).not.toBe('0')
    const snowA = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())
    await page.waitForTimeout(220)
    expect(await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(snowA)
    await expect(canvas).toHaveAttribute('data-fireworks', 'quiet')
    await page.getByRole('button', { name: '夜间', exact: true }).click()
    await expect(canvas).toHaveAttribute('data-fireworks', 'burst')
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-firework-radius')))
      .toBeGreaterThan(40)
    await page.getByRole('button', { name: '新岁飘雪与夜间烟花', exact: true }).click()
    await expect(canvas).toHaveAttribute('data-snow-count', '0')
    await expect(canvas).toHaveAttribute('data-fireworks', 'quiet')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByLabel('季节主题', { exact: true })).toHaveValue('winter')
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'night')
    await expect(
      page.getByRole('button', { name: '新岁飘雪与夜间烟花', exact: true }),
    ).toHaveAttribute('aria-pressed', 'false')
    await page.getByRole('button', { name: '新岁飘雪与夜间烟花', exact: true }).click()
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    await page.getByLabel('伙伴动画偏好').selectOption('system')
    await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(canvas).toHaveAttribute('data-snow-count', '0')
    const staticFrames = await page
      .locator('.hero-pet .winter-frame')
      .evaluateAll((fs) =>
        fs
          .filter((f) => Number(getComputedStyle(f).opacity) > 0.9)
          .map((f) => f.getAttribute('data-frame')),
      )
    expect(staticFrames).toEqual(['0'])
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const width of [1440, 768, 390])
      for (const mode of ['day', 'night']) {
        await app.evaluate(({ BrowserWindow }, width) => {
          const w = BrowserWindow.getAllWindows()[0]
          w.setMinimumSize(320, 400)
          w.setContentSize(width, 1000)
        }, width)
        await page.setViewportSize({ width, height: 1000 })
        await page
          .getByRole('button', { name: mode === 'day' ? '白天' : '夜间', exact: true })
          .click()
        await page.evaluate(async () => {
          window.scrollTo(0, 0)
          await Promise.all([...document.querySelectorAll('img')].map((i) => i.decode()))
        })
        await page.waitForTimeout(300)
        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
          false,
        )
        const actor = await page.locator('.hero-pet>.companion-art').boundingBox(),
          hero = await page.locator('.hero-card').boundingBox()
        expect(actor!.x).toBeGreaterThanOrEqual(hero!.x)
        expect(actor!.x + actor!.width).toBeLessThanOrEqual(hero!.x + hero!.width)
        await page.screenshot({
          path: dir + '/shots/' + mode + '-' + width + '.png',
          fullPage: true,
        })
        const scenery = await page
          .locator('.winter-scenery-image')
          .evaluate((img: HTMLImageElement) => {
            const box = img.getBoundingClientRect(),
              style = getComputedStyle(img)
            const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight)
            const renderedWidth = img.naturalWidth * scale,
              renderedHeight = img.naturalHeight * scale
            const [px, py] = style.objectPosition.split(' ').map((p) => parseFloat(p) / 100)
            const left = box.left + (box.width - renderedWidth) * px,
              top = box.top + (box.height - renderedHeight) * py
            const feature = (x1: number, y1: number, x2: number, y2: number) => ({
              left: left + renderedWidth * x1,
              top: top + renderedHeight * y1,
              right: left + renderedWidth * x2,
              bottom: top + renderedHeight * y2,
            })
            return {
              bench: feature(0.82, 0.55, 0.965, 0.88),
              plum: feature(0.77, 0.045, 0.965, 0.32),
            }
          })
        for (const feature of [scenery.bench, scenery.plum]) {
          expect(feature.left).toBeGreaterThanOrEqual(hero!.x)
          expect(feature.right).toBeLessThanOrEqual(hero!.x + hero!.width)
          expect(feature.top).toBeGreaterThanOrEqual(hero!.y)
          expect(feature.bottom).toBeLessThanOrEqual(hero!.y + hero!.height)
        }
        expect(actor!.x + actor!.width).toBeLessThanOrEqual(scenery.bench.left)
        report.layouts.push({ width, mode, actorInside: true, scenery })
      }
    expect(errors).toEqual([])
    report.errors = errors
    await writeFile(dir + '/acceptance.json', JSON.stringify(report, null, 2))
  } finally {
    await app.close()
  }
})
