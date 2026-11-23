import {
  test,
  expect,
  _electron as electron,
  type ElectronApplication,
  type Page,
  type Locator,
} from '@playwright/test'
import electronPath from 'electron'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { SPRING_PREVIEW_LABEL } from '../../src/appearance/preview'
import { seasonalArt } from '../../src/companions/seasonal-art'
import type { Season } from '../../src/appearance/seasons'

let app: ElectronApplication, page: Page
let season: Season = 'spring'
let shots = '.runtime/spring-sample-r12/shots'
const effectLabel = () =>
  season === 'summer' ? '海浪动效' : season === 'autumn' ? '飘落枫叶' : '飘落花瓣'
const effectField = () =>
  page.locator(
    season === 'summer'
      ? '.ocean-waves'
      : season === 'autumn'
        ? '.autumn-leaves'
        : '.spring-petals',
  )
const particle = () =>
  season === 'summer' ? '.summer-wavefront' : season === 'autumn' ? '.autumn-leaf' : '.spring-petal'
const dogPath = (state: 'idle' | 'study' | 'rest' | 'celebrate') =>
  `./${seasonalArt[season].dog.states[state].path}`
const scenery = () =>
  page.locator(
    season === 'summer'
      ? '.summer-scenery-image'
      : season === 'autumn'
        ? '.autumn-scenery-image'
        : '.spring-canopy img',
  )
const pet = () => page.locator('.hero-pet > .companion-art')
async function expectFramesMoving(target: Locator = pet()) {
  const visible = () =>
    target.locator('.dog-frame').evaluateAll((frames) =>
      frames
        .filter((f) => Number(getComputedStyle(f).opacity) > 0.9)
        .map((f) => f.getAttribute('data-frame'))
        .join(','),
    )
  const first = await visible()
  expect(first).not.toBe('')
  await expect.poll(visible).not.toBe(first)
}
async function launch() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k, v]) => k !== 'ELECTRON_RUN_AS_NODE' && v !== undefined),
  ) as Record<string, string>
  app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: `spring-sample-${Date.now()}` },
  })
  page = await app.firstWindow()
  await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
  expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByLabel('季节主题', { exact: true }).selectOption(season)
  await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
  await page.getByRole('button', { name: '选择小狗布丁', exact: true }).click()
  await page.getByRole('button', { name: '学习总览', exact: true }).click()
  await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
  await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
  await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
  await page.getByRole('button', { name: '新建学习任务', exact: true }).click()
  await page.getByLabel('任务内容', { exact: true }).fill('读完会计第一章，整理三个知识点')
  await page.getByRole('button', { name: '保存学习任务', exact: true }).click()
  await mkdir(shots, { recursive: true })
}
async function size(width: number, height = 900) {
  await app.evaluate(
    ({ BrowserWindow }, { width, height }) => {
      const w = BrowserWindow.getAllWindows()[0]
      w.setMinimumSize(320, 640)
      w.setContentSize(width, height)
    },
    { width, height },
  )
  await page.setViewportSize({ width, height })
  await expect.poll(() => page.evaluate(() => innerWidth)).toBe(width)
}
async function settle() {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  )
}
async function records(table: string) {
  return page.evaluate(
    (table) =>
      new Promise<Record<string, any>[]>((resolve, reject) => {
        const r = indexedDB.open('XiaokaoyaStudy')
        r.onerror = () => reject(r.error)
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction(table, 'readonly'),
            get = tx.objectStore(table).getAll()
          tx.oncomplete = () => {
            db.close()
            resolve(get.result)
          }
          tx.onerror = () => {
            db.close()
            reject(tx.error)
          }
        }
      }),
    table,
  )
}
async function begin(seconds: number) {
  await page.getByRole('button', { name: '开始今天的学习', exact: true }).click()
  const panel = page.getByRole('dialog', { name: '学习陪伴倒计时', exact: true })
  await panel.getByLabel('倒计时分钟', { exact: true }).fill('0')
  await panel.getByLabel('倒计时秒数', { exact: true }).fill(String(seconds))
  await panel.getByRole('button', { name: '开始学习', exact: true }).click()
  return panel
}
test.afterEach(async () => {
  await app?.close().catch(() => {})
})

for (const chosenSeason of ['spring', 'summer', 'autumn'] as const) {
  test.describe(chosenSeason, () => {
    test.beforeEach(() => {
      season = chosenSeason
      shots = `.runtime/${season}-sample-r12/shots`
    })
    test('day/night and seasonal effects persist offline, fit desktop/tablet/mobile, and respect reduced motion without changing learning records', async () => {
      await launch()
      await app.context().setOffline(true)
      await expect(page.getByLabel('当前预览版本')).toHaveText(SPRING_PREVIEW_LABEL)
      expect(
        await page
          .locator('.hero-copy blockquote')
          .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
      ).toBeGreaterThanOrEqual(22)
      expect(
        await page
          .locator('.hero-copy > .section-kicker')
          .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
      ).toBeGreaterThanOrEqual(14)
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const before = await records('tasks')
      await expect(pet()).toHaveAttribute('data-wardrobe', season)
      await expect(pet()).toHaveAttribute('data-renderer', 'illustration')
      await expect(pet().locator('.dog-illustration')).toHaveAttribute('data-action', 'idle')
      await expect(pet().locator('.dog-frame')).toHaveCount(8)
      await expectFramesMoving()
      await expect(pet().locator('image').first()).toHaveAttribute('href', dogPath('idle'))
      await expect(page.locator(particle())).toHaveCount(
        season === 'summer' ? 3 : season === 'autumn' ? 24 : 36,
      )
      const drift = await page
        .locator(particle())
        .first()
        .evaluate((el) => {
          const a = el.getAnimations()[0]
          // Scaling changes a wave group's bounding box even as its shoreward
          // front advances. Track its SVG transform origin, not the box edge.
          const position = () => {
            if (el instanceof SVGGraphicsElement) {
              const [x, y] = getComputedStyle(el).transformOrigin.split(' ').map(Number.parseFloat)
              return new DOMPoint(x, y).matrixTransform(el.getScreenCTM()!)
            }
            return el.getBoundingClientRect()
          }
          a.pause()
          a.currentTime = 1500
          const p = position()
          a.currentTime = 5500
          const q = position()
          a.play()
          return { dx: q.x - p.x, dy: q.y - p.y }
        })
      if (season !== 'summer') expect(drift.dx).toBeLessThan(-100)
      expect(drift.dy).toBeGreaterThan(season === 'summer' ? 25 : 100)
      await size(1440)
      await expect(scenery()).toBeVisible()
      expect(
        await page.locator('.hero-card').evaluate((el) => el.getBoundingClientRect().height),
      ).toBeGreaterThanOrEqual(400)
      expect(
        await scenery().evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
      ).toBe(true)
      await expect(page.locator('.toast')).toHaveCount(0)
      await page.screenshot({ path: `${shots}/day-desktop.png`, fullPage: true })
      await page.getByRole('button', { name: '夜间', exact: true }).click()
      await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'night')
      await settle()
      await page.screenshot({ path: `${shots}/night-desktop.png`, fullPage: true })
      await page.getByRole('button', { name: effectLabel(), exact: true }).click()
      await expect(effectField()).toBeHidden()
      await page.reload()
      await expect(pet()).toHaveAttribute('data-wardrobe', season)
      await expect(page.getByRole('button', { name: '夜间', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      await expect(page.getByRole('button', { name: effectLabel(), exact: true })).toHaveAttribute(
        'aria-pressed',
        'false',
      )
      await page.getByRole('button', { name: effectLabel(), exact: true }).click()
      const lintSource = await readFile(
        'C:/Users/ADMIN/.codex/skills/oil-ui/scripts/shoot.mjs',
        'utf8',
      )
      const lint = lintSource
        .slice(
          lintSource.indexOf('function lintPage()'),
          lintSource.indexOf('\nasync function lint()'),
        )
        .replace('r.examples.length < 3', 'r.examples.length < 100')
      const audits: unknown[] = []
      for (const width of [320, 390, 430, 768, 1440]) {
        await size(width, width < 500 ? 844 : 900)
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
        ).toBe(true)
        await expect(page.getByRole('button', { name: '新建学习任务', exact: true })).toBeVisible()
        await expect(pet()).toBeVisible()
        await expect(page.getByLabel('当前预览版本')).toBeVisible()
        if (season !== 'summer')
          await expect
            .poll(() =>
              effectField().evaluate((el) => {
                const branch = document.querySelector('.spring-canopy img')!.getBoundingClientRect()
                const field = el.getBoundingClientRect()
                const top = Number.parseFloat(
                  (el as HTMLElement).style.getPropertyValue('--branch-top'),
                )
                return Number.isFinite(top) && Math.abs(top - (branch.top - field.top)) < 5
              }),
            )
            .toBe(true)
        if (width === 390)
          await page.screenshot({ path: `${shots}/night-mobile.png`, fullPage: true })
        if (width === 390 || width === 1440)
          audits.push({ mode: 'night', width, lint: await page.evaluate(`(${lint})()`) })
      }
      await size(390, 844)
      await page.getByRole('button', { name: '白天', exact: true }).click()
      await settle()
      await page.screenshot({ path: `${shots}/day-mobile.png`, fullPage: true })
      audits.push({ mode: 'day', width: 390, lint: await page.evaluate(`(${lint})()`) })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      expect(await pet().evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
      await expect(effectField()).toBeHidden()
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect(effectField()).toBeVisible()
      await pet().scrollIntoViewIfNeeded()
      await expect
        .poll(() =>
          pet().evaluate(
            (el) =>
              el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
          ),
        )
        .toBeGreaterThan(0)
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      await expect(pet()).toHaveAttribute('data-animation-paused', 'true')
      await pet().scrollIntoViewIfNeeded()
      await expect(pet()).toHaveAttribute('data-animation-paused', 'false')
      await expectFramesMoving()
      expect(await records('tasks')).toEqual(before)
      expect(await records('studySessions')).toHaveLength(0)
      expect(errors).toEqual([])
      await writeFile(
        `.runtime/${season}-sample-r12/readability.json`,
        JSON.stringify(audits, null, 2),
      )
    })

    test('dog reads, sleeps, resumes and claps briefly on stop/due; reopening cannot replay encouragement or save study time automatically', async () => {
      await launch()
      await size(1440)
      let panel = await begin(30)
      await expect(pet()).toHaveAttribute('data-state', 'study')
      await expect(pet().locator('.dog-illustration')).toHaveAttribute('data-action', 'study')
      await expectFramesMoving()
      await expect(pet().locator('image').first()).toHaveAttribute('href', dogPath('study'))
      const focusPet = panel.locator('.focus-face > .companion-art')
      await expect(focusPet).toHaveAttribute('data-animation-paused', 'false')
      await expectFramesMoving(focusPet)
      await size(390, 844)
      await expect(focusPet).toBeInViewport()
      await expectFramesMoving(focusPet)
      await size(1440)
      await panel.locator('.focus-face').screenshot({ path: `${shots}/study-detail.png` })
      await expect
        .poll(async () => Number((await records('focusTimers'))[0].checkpointAt?.length ?? 0))
        .toBeGreaterThan(0)
      await panel.getByRole('button', { name: '暂停休息', exact: true }).click()
      await expect(pet()).toHaveAttribute('data-state', 'rest')
      await expect(pet().locator('.dog-illustration')).toHaveAttribute('data-action', 'rest')
      await expect(pet().locator('.dog-frame')).toHaveCount(1)
      await expect(pet().locator('image')).toHaveAttribute('href', dogPath('rest'))
      const sleeping = panel.locator('.dog-sleep-z')
      await expect(sleeping).toHaveCount(4)
      await expect(focusPet).toHaveAttribute('data-animation-paused', 'false')
      await expect(sleeping.first()).toBeInViewport()
      await size(390, 844)
      expect(
        await focusPet.evaluate((el) => el.getBoundingClientRect().width),
      ).toBeGreaterThanOrEqual(110)
      expect(
        await sleeping.evaluateAll((els) =>
          els.every((el) => parseFloat(getComputedStyle(el).fontSize) >= 12),
        ),
      ).toBe(true)
      await size(1440)
      const zBefore = await sleeping.first().evaluate((el) => getComputedStyle(el).transform)
      await expect
        .poll(() => sleeping.first().evaluate((el) => getComputedStyle(el).transform))
        .not.toBe(zBefore)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      expect(await sleeping.first().evaluate((el) => el.getAnimations().length)).toBe(0)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await panel.locator('.focus-face').screenshot({ path: `${shots}/rest-detail.png` })
      await panel.getByRole('button', { name: '继续本次', exact: true }).click()
      await expect(pet()).toHaveAttribute('data-state', 'study')
      await panel.getByRole('button', { name: '结束本段', exact: true }).click()
      await expect(pet()).toHaveAttribute('data-reaction', 'end')
      await expect(pet()).toHaveAttribute('data-state', 'celebrate')
      await panel.locator('.focus-face').screenshot({ path: `${shots}/end-detail.png` })
      await expect(pet()).toHaveAttribute('data-reaction', '')
      await expect(pet()).toHaveAttribute('data-state', 'idle')
      expect(await records('studySessions')).toHaveLength(0)
      expect(await records('timeSegments')).toHaveLength(0)
      expect((await records('tasks'))[0].status).toBe('pending')
      await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
      await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
      await expect(panel.locator('.companion-art')).toHaveAttribute('data-state', 'idle')
      await panel
        .getByRole('checkbox', { name: '本次不计入学习，保留工作记录并作废', exact: true })
        .check()
      await panel.getByRole('button', { name: '作废本次', exact: true }).click()
      await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
      panel = await begin(3)
      await expect(pet()).toHaveAttribute('data-reaction', 'due')
      await expect(pet()).toHaveAttribute('data-state', 'celebrate')
      await expect(pet()).toHaveAttribute('data-state', 'idle')
      expect(await records('studySessions')).toHaveLength(0)
      expect((await records('tasks'))[0].status).toBe('pending')
      await panel.evaluate((el) => {
        el.scrollTop = 0
      })
      await expect(panel.getByRole('button', { name: '保存实际时长', exact: true })).toBeInViewport(
        {
          ratio: 1,
        },
      )
      await page.screenshot({ path: `${shots}/focus-review-desktop.png` })
      await size(390, 844)
      await panel.evaluate((el) => {
        el.scrollTop = 0
      })
      await expect(panel.getByRole('button', { name: '保存实际时长', exact: true })).toBeInViewport(
        {
          ratio: 1,
        },
      )
      await page.screenshot({ path: `${shots}/focus-review-mobile.png` })
      await panel
        .getByRole('checkbox', { name: '我已核对有效学习片段，确认保存实际时长', exact: true })
        .check()
      await panel.getByRole('button', { name: '保存实际时长', exact: true }).click()
      expect(await records('studySessions')).toHaveLength(1)
      const saved = await records('studySessions')
      await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
      await page.reload()
      await expect(pet()).toHaveAttribute('data-state', 'idle')
      await expect(pet()).toHaveAttribute('data-reaction', '')
      expect(await records('studySessions')).toEqual(saved)
      expect((await records('tasks'))[0].status).toBe('pending')
    })
    test('companion actions can be previewed independently without starting timers or changing learning records', async () => {
      await launch()
      await size(1440)
      const names = ['tasks', 'focusTimers', 'studySessions', 'timeSegments']
      const before = await Promise.all(names.map(records))
      await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
      const preview = page.getByRole('region', { name: '伙伴动作预览', exact: true })
      const model = preview.locator('.companion-art')
      await expect(preview.getByRole('heading', { name: '小狗布丁', exact: true })).toBeVisible()
      await expect(model).toHaveAttribute('data-state', 'idle')
      await preview.getByRole('button', { name: '学习', exact: true }).click()
      await expect(model).toHaveAttribute('data-state', 'study')
      await expectFramesMoving(model)
      await preview.getByRole('button', { name: '休息', exact: true }).click()
      await expect(model).toHaveAttribute('data-state', 'rest')
      await expect(preview.locator('.dog-sleep-z')).toHaveCount(4)
      const z = preview.locator('.dog-sleep-z').first()
      const transform = await z.evaluate((el) => getComputedStyle(el).transform)
      await expect
        .poll(() => z.evaluate((el) => getComputedStyle(el).transform))
        .not.toBe(transform)
      await preview.getByRole('button', { name: '结束', exact: true }).click()
      await expect(model).toHaveAttribute('data-state', 'celebrate')
      await expectFramesMoving(model)
      await expect(model).toHaveAttribute('data-reaction', '')
      await page.waitForTimeout(2800)
      await expect(model).toHaveAttribute('data-state', 'celebrate')
      await expectFramesMoving(model)
      expect(await Promise.all(names.map(records))).toEqual(before)
      await mkdir(shots, { recursive: true })
      await preview.screenshot({ path: `${shots}/preview-desktop.png` })
      await page.getByRole('button', { name: '选择小猫奶糖', exact: true }).click()
      await expect(preview.getByRole('heading', { name: '小猫奶糖', exact: true })).toBeVisible()
      await expect(model.locator('.pet-picture')).toHaveAttribute(
        'data-asset',
        `./${seasonalArt[season].cat.states.celebrate.path}`,
      )
      await expectFramesMoving(model)
      await page.getByRole('button', { name: '选择小狗布丁', exact: true }).click()
      await preview.getByRole('button', { name: '休息', exact: true }).click()
      for (const width of [320, 390, 768]) {
        await size(width, 844)
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
        ).toBe(true)
        await expect(page.getByLabel('当前预览版本')).toBeVisible()
        await expect(preview.getByRole('button', { name: '休息', exact: true })).toHaveAttribute(
          'aria-pressed',
          'true',
        )
        expect(
          await preview
            .locator('.dog-sleep-z')
            .evaluateAll((els) =>
              els.every((el) => parseFloat(getComputedStyle(el).fontSize) >= 12),
            ),
        ).toBe(true)
        if (width === 390) {
          await expect(page.locator('.toast')).toHaveCount(0)
          await preview.evaluate((el) =>
            window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - 24),
          )
          await preview.screenshot({ path: `${shots}/preview-mobile.png` })
        }
      }
      await page.getByRole('button', { name: '夜间', exact: true }).click()
      await size(1440)
      await settle()
      await preview.screenshot({ path: `${shots}/preview-night.png` })
      await page.getByLabel('伙伴动画偏好').selectOption('off')
      await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
      await preview.scrollIntoViewIfNeeded()
      expect(await model.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
      expect(await records('focusTimers')).toEqual(before[1])
      expect(await records('studySessions')).toEqual(before[2])
    })
  })
}
