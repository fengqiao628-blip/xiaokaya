import { test, expect, _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

test('summer keeps animated surf but never restores retired ocean audio, even with enabled legacy preferences', async () => {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k, v]) => k !== 'ELECTRON_RUN_AS_NODE' && v !== undefined),
  ) as Record<string, string>
  const app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: `silent-summer-${Date.now()}` },
  })
  try {
    const page = await app.firstWindow()
    await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
    expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
    await app.context().setOffline(true)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const requests: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('ocean-surf')) requests.push(request.url())
    })
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    // Other existing sounds and narration keep their original master switch.
    await page.getByLabel('声音总开关', { exact: true }).check()
    await expect(page.getByLabel('声音总开关', { exact: true })).toBeChecked()
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    await page.evaluate(() =>
      localStorage.setItem(
        'xiaokaoya.appearance.spring.v1',
        JSON.stringify({
          season: 'summer',
          colorMode: 'night',
          petals: true,
          waves: true,
          oceanSound: true,
          oceanVolume: 0.9,
        }),
      ),
    )
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByLabel('季节主题', { exact: true })).toHaveValue('summer')
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'night')
    await expect(page.getByRole('button', { name: '海浪声', exact: true })).toHaveCount(0)
    await expect(page.getByRole('slider', { name: '海浪声音量', exact: true })).toHaveCount(0)
    await expect(page.locator('.ocean-audio,.ocean-sound')).toHaveCount(0)
    await expect(page.locator('.summer-wavefront')).toHaveCount(3)
    const wave = page.locator('.summer-wavefront').first()
    const first = await wave.evaluate((el) => getComputedStyle(el).transform)
    await expect.poll(() => wave.evaluate((el) => getComputedStyle(el).transform)).not.toBe(first)
    await page.getByRole('button', { name: '海浪动效', exact: true }).click()
    await expect(page.locator('.ocean-waves')).toBeHidden()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('button', { name: '海浪动效', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    await expect(page.locator('.ocean-audio,.ocean-sound')).toHaveCount(0)
    expect(
      await page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('xiaokaoya.appearance.spring.v1')!)
        return ['oceanSound', 'oceanVolume'].filter((key) => Object.hasOwn(saved, key))
      }),
    ).toEqual([])
    await page.getByRole('button', { name: '海浪动效', exact: true }).click()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(page.locator('.ocean-waves')).toBeHidden()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(page.locator('.ocean-waves')).toBeVisible()
    await mkdir('.runtime/summer-sample-r9', { recursive: true })
    for (const [width, mode] of [
      [1440, '白天'],
      [390, '夜间'],
    ] as const) {
      await app.evaluate(({ BrowserWindow }, width) => {
        const w = BrowserWindow.getAllWindows()[0]
        w.setMinimumSize(320, 640)
        w.setContentSize(width, 900)
      }, width)
      await page.setViewportSize({ width, height: 900 })
      await page.getByRole('button', { name: mode, exact: true }).click()
      await page.waitForTimeout(250)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
      ).toBe(true)
      await page.screenshot({ path: `.runtime/summer-sample-r9/${width}.png`, fullPage: true })
    }
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    await expect(page.getByLabel('声音总开关', { exact: true })).toBeChecked()
    expect(requests).toEqual([])
    const counts = await page.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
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
    )
    expect(counts).toEqual([0, 0, 0, 0])
  } finally {
    await app.close()
  }
})
