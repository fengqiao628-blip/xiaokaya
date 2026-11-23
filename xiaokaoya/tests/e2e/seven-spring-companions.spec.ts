import { test, expect, _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import catalog from '../../src/companions/catalog.json'
import { seasonalArt } from '../../src/companions/seasonal-art'
import { SPRING_PREVIEW_LABEL } from '../../src/appearance/preview'

for (const season of ['spring', 'summer', 'autumn'] as const) {
  test(`seven ${season} companions animate their individual preview states offline without creating learning data`, async () => {
    test.setTimeout(150000)
    const env = Object.fromEntries(
      Object.entries(process.env).filter(
        ([k, v]) => k !== 'ELECTRON_RUN_AS_NODE' && v !== undefined,
      ),
    ) as Record<string, string>
    const app = await electron.launch({
      executablePath: electronPath as unknown as string,
      args: [resolve('.'), '--mute-audio'],
      env: { ...env, XIAOKAOYA_E2E_PROFILE: `seven-spring-${Date.now()}` },
    })
    try {
      const page = await app.firstWindow()
      await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
      expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await app.context().setOffline(true)
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const dir = `.runtime/${season}-sample-r12/seven`
      await mkdir(dir, { recursive: true })
      const lintSource = await readFile(
        'C:/Users/ADMIN/.codex/skills/oil-ui/scripts/shoot.mjs',
        'utf8',
      )
      const lint = lintSource.slice(
        lintSource.indexOf('function lintPage()'),
        lintSource.indexOf('\nasync function lint()'),
      )
      const audits: unknown[] = [],
        observed: unknown[] = []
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
      }
      await size(1440)
      await page.getByLabel('季节主题', { exact: true }).selectOption(season)
      await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
      await expect(page.locator('.companion-option')).toHaveCount(7)
      const preview = page.getByRole('region', { name: '伙伴动作预览', exact: true })
      const model = preview.locator('.companion-art')
      const visible = () =>
        model.locator('.dog-frame').evaluateAll((els) =>
          els
            .filter((el) => +getComputedStyle(el).opacity > 0.9)
            .map((el) => el.getAttribute('data-frame'))
            .join(','),
        )
      for (const animal of catalog) {
        await page.getByRole('button', { name: `选择${animal.name}`, exact: true }).click()
        await expect(preview.getByRole('heading', { name: animal.name, exact: true })).toBeVisible()
        await expect(model).toHaveAttribute('data-companion', animal.id)
        await page.evaluate(
          async (paths) => {
            for (const path of paths) {
              const i = new Image()
              i.src = `./${path}`
              await i.decode()
            }
          },
          [
            ...new Set(
              Object.values(seasonalArt[season][animal.id].states).map((sheet) => sheet.path),
            ),
          ],
        )
        for (const [state, label] of [
          ['idle', '日常'],
          ['study', '学习'],
          ['rest', '休息'],
          ['celebrate', '结束'],
        ]) {
          await preview.getByRole('button', { name: label, exact: true }).click()
          await expect(model).toHaveAttribute('data-state', state)
          await expect(model).toHaveAttribute('data-reaction', '')
          if (state === 'rest') {
            await expect(model.locator('.dog-frame')).toHaveCount(1)
            await expect(model.locator('.dog-sleep-z')).toHaveCount(4)
            expect(
              await model
                .locator('.dog-sleep-z')
                .evaluateAll((els) =>
                  els.every((el) => parseFloat(getComputedStyle(el).fontSize) >= 12),
                ),
            ).toBe(true)
          } else {
            await expect(model.locator('.dog-frame')).toHaveCount(8)
            const first = await visible()
            expect(first).toMatch(/^[0-7]$/)
            await expect.poll(visible).not.toBe(first)
            if (season === 'autumn') {
              const drawing = () =>
                model.locator('.dog-frame').evaluateAll((frames) =>
                  frames
                    .filter((f) => +getComputedStyle(f).opacity > 0.9)
                    .map((f) => f.querySelector('svg')?.getAttribute('viewBox'))
                    .join(','),
                )
              const originalDrawing = await drawing()
              await expect.poll(drawing).not.toBe(originalDrawing)
            }
            observed.push({ id: animal.id, state, first, next: await visible() })
          }
          await preview.screenshot({ path: `${dir}/${animal.id}-${state}.png` })
        }
        if (season === 'autumn') {
          await page.getByRole('button', { name: '学习总览', exact: true }).click()
          await page.locator('.hero-card').screenshot({ path: `${dir}/${animal.id}-home-day.png` })
          await page.getByRole('button', { name: '夜间', exact: true }).click()
          await page
            .locator('.hero-card')
            .screenshot({ path: `${dir}/${animal.id}-home-night.png` })
          await page.getByRole('button', { name: '白天', exact: true }).click()
          await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
        }
      }
      await expect(page.locator('.toast')).toHaveCount(0)
      await page.locator('.companion-grid').screenshot({ path: `${dir}/seven-selection.png` })
      await page.screenshot({ path: `${dir}/seven-page-desktop.png`, fullPage: true })
      audits.push({ mode: 'day', width: 1440, lint: await page.evaluate(`(${lint})()`) })
      await page.getByRole('button', { name: '选择小兔糯糯', exact: true }).click()
      await preview.getByRole('button', { name: '休息', exact: true }).click()
      await page.getByRole('button', { name: '夜间', exact: true }).click()
      await expect(page.locator('.toast')).toHaveCount(0)
      await preview.screenshot({ path: `${dir}/rabbit-night.png` })
      await size(390, 844)
      await preview.evaluate((el) =>
        window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - 24),
      )
      await preview.screenshot({ path: `${dir}/rabbit-night-mobile.png` })
      audits.push({ mode: 'night', width: 390, lint: await page.evaluate(`(${lint})()`) })
      for (const width of [320, 390, 768]) {
        await size(width, 844)
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
        ).toBe(true)
        await expect(page.getByLabel('当前预览版本')).toHaveText(SPRING_PREVIEW_LABEL)
      }
      await size(1440)
      await page.getByLabel('季节主题', { exact: true }).selectOption(season)
      await page.getByRole('button', { name: '白天', exact: true }).click()
      for (const [id, name] of [
        ['pig', '小猪桃桃'],
        ['panda', '熊猫竹竹'],
      ]) {
        await page.getByRole('button', { name: `选择${name}`, exact: true }).click()
        await expect(
          page.getByRole('button', { name: `选择${name}`, exact: true }),
        ).toHaveAttribute('aria-pressed', 'true')
        await expect(model).toHaveAttribute('data-companion', id)
        await page.reload({ waitUntil: 'domcontentloaded' })
        await expect(page.locator('.hero-pet > .companion-art')).toHaveAttribute(
          'data-companion',
          id,
        )
        await expect(page.locator('.hero-pet image').first()).toHaveAttribute(
          'href',
          `./${seasonalArt[season][id].states.idle.path}`,
        )
        await page.locator('.hero-card').screenshot({ path: `${dir}/${id}-home.png` })
        await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
      }
      expect(
        await page.evaluate(
          () =>
            new Promise((resolve) => {
              const r = indexedDB.open('XiaokaoyaStudy')
              r.onsuccess = () => {
                const d = r.result,
                  names = ['tasks', 'focusTimers', 'studySessions', 'timeSegments'],
                  tx = d.transaction(names, 'readonly'),
                  counts: number[] = []
                for (const name of names) {
                  const q = tx.objectStore(name).count()
                  q.onsuccess = () => counts.push(q.result)
                }
                tx.oncomplete = () => {
                  d.close()
                  resolve(counts)
                }
              }
            }),
        ),
      ).toEqual([0, 0, 0, 0])
      expect(errors).toEqual([])
      await writeFile(`${dir}/readability.json`, JSON.stringify(audits, null, 2))
      await writeFile(`${dir}/visible-frames.json`, JSON.stringify(observed, null, 2))
    } finally {
      await app.close()
    }
  })
}
