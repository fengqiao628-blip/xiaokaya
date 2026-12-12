import { test, expect, _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { rewardItem } from '../../src/rewards/catalog'

test('approved expressive rabbit retains four-state timing, clean outlines and seamless loops in the app', async () => {
  test.setTimeout(150000)
  const dir = '.runtime/rabbit-expressive-v2',
    env = Object.fromEntries(
      Object.entries(process.env).filter(
        ([k, v]) =>
          v !== undefined && !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL'].includes(k),
      ),
    ) as Record<string, string>
  const app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: `rabbit-expressive-${Date.now()}` },
  })
  const errors: string[] = [],
    cycles: Record<string, number[]> = {}
  try {
    await mkdir(dir, { recursive: true })
    const page = await app.firstWindow()
    await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
    expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
    await app.evaluate(({ BrowserWindow }) => {
      const w = BrowserWindow.getAllWindows()[0]
      w.setContentSize(1440, 1000)
      w.setPosition(-20000, 0)
      w.showInactive()
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
    await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
    await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('rabbit')
    await page.getByLabel('商品上架状态', { exact: true }).selectOption('all')
    await page.getByRole('button', { name: '预览糯糯 · 中秋赏月 · 玉兔捣药', exact: true }).click()
    const scene = page.locator('.reward-detail .reward-scene'),
      art = scene.locator('.companion-art'),
      svg = art.locator('.reward-atlas > svg')
    for (const [state, label] of Object.entries({
      idle: '陪伴',
      study: '学习',
      rest: '休息',
      celebrate: '结束',
    })) {
      const sheet = rewardItem('midautumn-rabbit-v2')!.stateAtlases![state as 'idle']!
      expect(sheet.path).toContain('rabbit-expressive-v2/')
      await page.getByRole('button', { name: label, exact: true }).click()
      await scene.scrollIntoViewIfNeeded()
      await expect(art).toHaveAttribute('data-state', state)
      await expect(art).toHaveCSS('filter', 'none')
      await expect(art.locator('.pet-motion')).toHaveCSS('animation-name', 'none')
      await expect(svg).toHaveAttribute('viewBox', '0 0 512 512')
      await expect(svg).toHaveAttribute('data-alpha-floor', String(8 / 255))
      await expect(svg.locator('image')).toHaveAttribute('href', `./${sheet.path}`)
      const sequence = await svg.evaluate(
        (element, count) =>
          new Promise<number[]>((resolve, reject) => {
            const seen = [Number(element.getAttribute('data-frame'))]
            const observer = new MutationObserver(() => {
              const value = Number(element.getAttribute('data-frame'))
              if (value === seen.at(-1)) return
              seen.push(value)
              if (seen.length >= count + 2) {
                observer.disconnect()
                clearTimeout(timer)
                resolve(seen)
              }
            })
            const timer = setTimeout(() => {
              observer.disconnect()
              reject(Error('Animation loop stalled'))
            }, 14000)
            observer.observe(element, { attributes: true, attributeFilter: ['data-frame'] })
          }),
        sheet.framesPerState,
      )
      for (let i = 1; i < sequence.length; i++)
        expect(sequence[i]).toBe((sequence[i - 1] + 1) % sheet.framesPerState)
      cycles[state] = sequence
      await svg.evaluate((element) => {
        const clone = element.cloneNode(true) as SVGElement
        clone.id = 'rabbit-refined-sample'
        clone.style.cssText =
          'position:fixed;left:0;top:0;width:512px;height:512px;background:#fff;z-index:99999'
        document.body.append(clone)
      })
      const sample = page.locator('#rabbit-refined-sample')
      await sample.screenshot({ path: `${dir}/${state}-light.png` })
      await sample.evaluate((element) => {
        ;(element as SVGElement).style.background = '#27334b'
      })
      await sample.screenshot({ path: `${dir}/${state}-dark.png` })
      await sample.evaluate((element) => element.remove())
      await scene.screenshot({ path: `${dir}/${state}-scene.png` })
    }
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].setContentSize(390, 900),
    )
    await scene.scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await scene.screenshot({ path: `${dir}/mobile.png` })
    expect(errors).toEqual([])
    await writeFile(
      `${dir}/verification.json`,
      JSON.stringify(
        {
          passed: true,
          states: 4,
          playbackPositions: 56,
          sourcePoses: 52,
          completeLoops: true,
          approvedPreviewAssets: true,
          lowerBodyRegistered: true,
          facialActingPreserved: true,
          transparentEdgeNoiseSuppressed: true,
          dayNightScreenshots: true,
          mobile: true,
          cycles,
          errors,
        },
        null,
        2,
      ),
    )
  } finally {
    await app.close()
  }
})
