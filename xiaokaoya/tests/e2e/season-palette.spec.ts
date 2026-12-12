import { test, expect, _electron as electron, type Page } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'

const output = '.runtime/season-palette/after'
const seasons = ['spring', 'summer', 'autumn', 'winter'] as const
async function palette(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement('span')
    document.body.append(probe)
    const resolveColor = (token: string) => {
      probe.style.color = `var(${token})`
      return getComputedStyle(probe).color
    }
    const colors = Object.fromEntries(['green', 'text', 'text-strong', 'muted', 'cream', 'surface-soft', 'accent-soft', 'line', 'focus', 'primary', 'on-primary'].map(key => [key, resolveColor(`--${key}`)]))
    probe.remove()
    return colors
  })
}
async function assertReadableAction(page: Page) {
  const action = page.locator('.button.primary:visible:not(:disabled)').first()
  if (!await action.count()) return
  const contrast = await action.evaluate(element => {
    const style = getComputedStyle(element)
    const canvas = document.createElement('canvas'), context = canvas.getContext('2d')!
    const luminance = (color: string) => {
      context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1)
      const channels = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)
      return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722
    }
    const a = luminance(style.color), b = luminance(style.backgroundColor)
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
  })
  expect(contrast, 'Primary action remains readable in the selected season and mode').toBeGreaterThanOrEqual(4.5)
}
async function fixedGreenColors(page: Page) {
  return page.evaluate(() => {
    const found = new Set<string>()
    for (const element of document.querySelectorAll('body *')) {
      if (!element.getClientRects().length || element.closest('.companion-art,.reward-atlas,.theme-background,.summer-landscape,.autumn-landscape,.winter-landscape,.spring-petals,.season-branch,.spring-reading,.autumn-reading,.seasonal-scenery')) continue
      const style = getComputedStyle(element)
      if (style.visibility === 'hidden') continue
      for (const property of ['color', 'background-color', 'border-top-color', 'accent-color']) {
        const match = style.getPropertyValue(property).match(/^rgba?\(([^)]+)\)/)
        if (!match) continue
        const [r, g, b, alpha = 1] = match[1].split(',').map(Number)
        const max = Math.max(r, g, b), min = Math.min(r, g, b), difference = max - min
        if (alpha < .1 || difference < 3 || max !== g) continue
        const hue = (b - r) / difference * 60 + 120
        if (hue > 70 && hue < 165) found.add(`${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''} ${property}: ${match[0]}`)
      }
    }
    return [...found]
  })
}

test('all pages and countdown share the four seasonal palettes in day and night without changing study records', async () => {
  test.setTimeout(180000)
  const env = Object.fromEntries(Object.entries(process.env).filter(([key, value]) => value !== undefined && !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL'].includes(key))) as Record<string, string>
  const app = await electron.launch({ executablePath: electronPath as unknown as string, args: [resolve('.'), '--mute-audio'], env: { ...env, XIAOKAOYA_E2E_PROFILE: `season-palette-${Date.now()}` } })
  const visits: object[] = [], errors: string[] = []
  try {
    const page = await app.firstWindow()
    await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
    expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
    await app.evaluate(({ BrowserWindow }) => { const window = BrowserWindow.getAllWindows()[0]; window.setContentSize(1440, 1050); window.setPosition(-20000, 0); window.showInactive() })
    await app.context().setOffline(true)
    page.on('pageerror', error => errors.push(error.message))
    await mkdir(output, { recursive: true })
    await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
    await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
    await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
    await page.getByRole('button', { name: '学习记录与计时', exact: true }).click()
    await page.getByRole('button', { name: '开启陪伴倒计时', exact: true }).click()
    await page.getByRole('button', { name: '开始学习', exact: true }).click()
    await page.getByRole('button', { name: '结束本段', exact: true }).click()
    await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
    const snapshot = () => page.evaluate(() => new Promise(resolve => {
      const request = indexedDB.open('XiaokaoyaStudy')
      request.onsuccess = () => {
        const database = request.result, names = ['tasks', 'focusTimers', 'studySessions', 'timeSegments']
        const transaction = database.transaction(names, 'readonly'), result: Record<string, unknown> = {}
        for (const name of names) { const read = transaction.objectStore(name).getAll(); read.onsuccess = () => { result[name] = read.result } }
        transaction.oncomplete = () => { database.close(); resolve(result) }
      }
    }))
    const before = await snapshot()
    const labels = ['学习总览', '我的科目', '学习日历', '学习记录与计时', '学习日记', '奖励与纪念', '学习统计与进度', '练习、错题与模拟', '学习伙伴', '励志语与诗词', '数据与备份', '关于与数据']
    const navigate = async (label: string) => {
      await page.locator('.sidebar').getByRole('button', { name: new RegExp(`^${label}`) }).click()
      await expect(page.locator('.nav-item.active')).toContainText(label)
    }
    for (const season of seasons) {
      await page.getByLabel('季节主题', { exact: true }).selectOption(season)
      for (const mode of ['day', 'night'] as const) {
        await page.getByRole('button', { name: mode === 'day' ? '白天' : '夜间', exact: true }).click()
        await expect(page.locator('html')).toHaveAttribute('data-color-mode', mode)
        const colors = await palette(page)
        for (const label of labels) {
          await navigate(label)
          await expect(page.locator('.nav-item.active')).toHaveCSS('color', colors.green)
          await expect(page.locator('.focus-banner')).toHaveCSS('background-color', mode === 'day' ? colors['accent-soft'] : colors['surface-soft'])
          const fields = page.locator('.field :is(input:not([type=checkbox]):not([type=range]),select,textarea):visible')
          if (await fields.count()) {
            await expect(fields.first()).toHaveCSS('border-top-color', colors.line)
            await fields.first().focus()
            await expect(fields.first()).toHaveCSS('border-top-color', colors.focus)
            await fields.first().evaluate(element => (element as HTMLElement).blur())
          }
          await assertReadableAction(page)
          if (season !== 'spring') expect(await fixedGreenColors(page), `${season} ${mode}: ${label} contains a fixed green UI color`).toEqual([])
          visits.push({ season, mode, page: label })
          if (label === '我的科目') {
            await expect(page.locator('.cycle-status-form')).toHaveCSS('background-color', colors['surface-soft'])
            await expect(page.locator('.cycle-choice.selected')).toHaveCSS('border-top-color', colors.focus)
            await page.screenshot({ path: `${output}/${season}-${mode}-curriculum.png` })
          }
          if (label === '学习统计与进度' && mode === 'day') await page.screenshot({ path: `${output}/${season}-${mode}-statistics.png` })
          if (label === '学习总览' && mode === 'day') await page.screenshot({ path: `${output}/${season}-${mode}-overview.png` })
        }
        await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
        await expect(page.getByRole('dialog', { name: '学习陪伴倒计时', exact: true })).toBeVisible()
        await expect(page.locator('.focus-face')).toHaveCSS('background-color', mode === 'day' ? colors['accent-soft'] : colors['surface-soft'])
        await expect(page.locator('.focus-numbers > span').first()).toHaveCSS('background-color', colors['surface-soft'])
        await expect(page.locator('.focus-clock')).toHaveCSS('color', mode === 'day' ? colors.green : colors['text-strong'])
        await page.screenshot({ path: `${output}/${season}-${mode}-focus.png` })
        await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
        console.log(`Verified ${season} ${mode}: all 12 pages and countdown`)
      }
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setContentSize(390, 900))
      await navigate('我的科目')
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await page.screenshot({ path: `${output}/${season}-mobile.png` })
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setContentSize(1440, 1050))
    }
    expect(await snapshot()).toEqual(before)
    expect(errors).toEqual([])
    await writeFile('.runtime/season-palette/verification.json', JSON.stringify({ passed: true, seasons: seasons.length, modes: 2, pageVisits: visits.length, countdownVariants: 8, narrowViewports: 4, actualStudyDataUnchanged: true, primaryContrastAtLeast45: true, focusedControlColors: true, offline: true, errors, visits }, null, 2))
  } finally { await app.close() }
})
