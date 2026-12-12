import {
  test,
  expect,
  _electron as electron,
  type ElectronApplication,
  type Page,
} from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { rewardItem } from '../../src/rewards/catalog'
const ID = 'midautumn-rabbit-v2',
  NAME = '糯糯 · 中秋赏月 · 玉兔捣药',
  dir = '.runtime/midautumn-rabbit-v2'
let app: ElectronApplication, page: Page
async function launch(profile: string) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k, v]) =>
        !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL', 'XIAOKAOYA_REWARD_TRYON'].includes(k) &&
        v !== undefined,
    ),
  ) as Record<string, string>
  app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: profile },
  })
  page = await app.firstWindow()
  await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
  expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0]
    w.setContentSize(1440, 1000)
    w.setPosition(-20000, 0)
    w.showInactive()
  })
}
async function selectRabbit() {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  if (await page.getByRole('button', { name: '筛选商品', exact: true }).isVisible())
    await page.getByRole('button', { name: '筛选商品', exact: true }).click()
  await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('rabbit')
  await page.getByLabel('商品上架状态', { exact: true }).selectOption('all')
  await page.getByRole('button', { name: '预览' + NAME, exact: true }).click()
}
const scene = () => page.locator('.reward-detail .reward-scene')
const svg = () => scene().locator('.reward-atlas svg')
async function frameSnapshot(index: number, name: string) {
  await scene().scrollIntoViewIfNeeded()
  await svg().evaluate(
    (svg, index) =>
      new Promise<void>((resolve, reject) => {
        const done = () => {
          if (Number(svg.getAttribute('data-frame')) !== index) return false
          const clone = svg.cloneNode(true) as SVGElement
          clone.id = 'qa-frame-snapshot'
          clone.style.cssText =
            'position:fixed;left:0;top:0;width:512px;height:512px;z-index:99999;background:#27334b'
          document.body.append(clone)
          resolve()
          return true
        }
        if (done()) return
        const observer = new MutationObserver(() => {
          if (done()) {
            observer.disconnect()
            clearTimeout(timeout)
          }
        })
        const timeout = setTimeout(() => {
          observer.disconnect()
          reject(Error('Frame not observed'))
        }, 7000)
        observer.observe(svg, { attributes: true, attributeFilter: ['data-frame'] })
      }),
    index,
  )
  await page.locator('#qa-frame-snapshot').screenshot({ path: `${dir}/${name}.png` })
  await page.locator('#qa-frame-snapshot').evaluate((el) => el.remove())
}
test.afterEach(async () => {
  await app?.close().catch(() => {})
})
test('refined rabbit plays registered full-state loops with key poses, complete crops and motion-off first frames', async () => {
  test.setTimeout(150000)
  await mkdir(dir, { recursive: true })
  await launch('midautumn-art-' + Date.now())
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url() + ': ' + r.failure()?.errorText))
  await selectRabbit()
  await expect(page.locator('.reward-detail h2')).toHaveText(NAME)
  await expect(page.locator('[aria-label="系列与档位"]')).toContainText('中秋赏月')
  await expect(page.locator('[aria-label="系列与档位"]')).toContainText('节日特别服装')
  await expect(scene().locator('.companion-art')).toHaveAttribute('data-wardrobe', ID)
  const cycles: Record<string, number[]> = {}
  for (const [state, label] of Object.entries({
    idle: '陪伴',
    study: '学习',
    rest: '休息',
    celebrate: '结束',
  })) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await scene().scrollIntoViewIfNeeded()
    await expect(scene().locator('.companion-art')).toHaveAttribute('data-state', state)
    const sheet = rewardItem(ID)!.stateAtlases![state as 'idle']!
    const count = sheet.framesPerState
    await expect(svg()).toHaveAttribute('data-frames', String(count))
    await expect(svg().locator('image')).toHaveAttribute('width', String(sheet.width))
    const sequence = await svg().evaluate(
      (svg, {count, timeoutMs}) =>
        new Promise<number[]>((resolve, reject) => {
          const values = [Number(svg.getAttribute('data-frame'))]
          const observer = new MutationObserver(() => {
            const value = Number(svg.getAttribute('data-frame'))
            if (value === values.at(-1)) return
            values.push(value)
            if (values.length >= count + 2) {
              observer.disconnect()
              clearTimeout(timeout)
              resolve(values)
            }
          })
          const timeout = setTimeout(() => {
            observer.disconnect()
            reject(Error('Four-state animation cycle stalled'))
          }, timeoutMs)
          observer.observe(svg, { attributes: true, attributeFilter: ['data-frame'] })
        }),
      {count, timeoutMs: Math.ceil(sheet.duration * 2000 + 1000)},
    )
    for (let i = 1; i < sequence.length; i++)
      expect(sequence[i]).toBe((sequence[i - 1] + 1) % count)
    expect(sequence.some((n, i) => n === count - 1 && sequence[i + 1] === 0)).toBe(true)
    cycles[state] = sequence
    if (state === 'idle') {
      await frameSnapshot(3, 'idle-fourth-frame')
      await frameSnapshot(4, 'idle-index4-frame')
    }
    if (state === 'celebrate') await frameSnapshot(2, 'celebrate-hands-together')
    await scene().screenshot({ path: `${dir}/animated-${state}.png` })
  }
  for (const width of [1440, 390]) {
    await app.evaluate(
      ({ BrowserWindow }, width) =>
        BrowserWindow.getAllWindows()[0].setContentSize(width, width === 390 ? 900 : 1000),
      width,
    )
    for (const [state, label] of Object.entries({
      idle: '陪伴',
      study: '学习',
      rest: '休息',
      celebrate: '结束',
    })) {
      await page.getByRole('button', { name: label, exact: true }).click()
      await scene().scrollIntoViewIfNeeded()
      await scene().screenshot({ path: `${dir}/crop-${width}-${state}.png` })
      const parent = await scene().boundingBox(),
        child = await scene().locator('.companion-art').boundingBox()
      expect(child!.x).toBeGreaterThanOrEqual(parent!.x)
      expect(child!.y).toBeGreaterThanOrEqual(parent!.y)
      expect(child!.x + child!.width).toBeLessThanOrEqual(parent!.x + parent!.width)
      expect(child!.y + child!.height).toBeLessThanOrEqual(parent!.y + parent!.height)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
    const card = page.getByRole('button', { name: '预览' + NAME, exact: true })
    await card.scrollIntoViewIfNeeded()
    if (width === 390) {
      await expect(card.locator('.reward-name-compact')).toBeVisible()
      await expect(card.locator('.reward-name-full')).toBeHidden()
    }
    await card.screenshot({ path: `${dir}/card-${width}.png` })
  }
  await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
  await page.getByLabel('伙伴动画偏好', { exact: true }).selectOption('off')
  await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
  await selectRabbit()
  for (const [state, label] of Object.entries({
    idle: '陪伴',
    study: '学习',
    rest: '休息',
    celebrate: '结束',
  })) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await scene().scrollIntoViewIfNeeded()
    await expect(svg()).toHaveAttribute('data-frame', '0')
    await expect(scene().locator('.pet-motion')).toHaveCSS('animation-name', 'none')
    await page.waitForTimeout(500)
    await expect(svg()).toHaveAttribute('data-frame', '0')
    await scene().screenshot({ path: `${dir}/static-${state}.png` })
  }
  if (!rewardItem(ID)?.ready)
    await expect(page.getByRole('button', { name: '兑换这套服装', exact: true })).toHaveCount(0)
  expect(errors).toEqual([])
  await writeFile(
    dir + '/playback-verification.json',
    JSON.stringify(
      {
        ready: rewardItem(ID)?.ready,
        cycles,
        states: 4,
        motionOff: true,
        desktopAndMobileCrops: true,
        errors,
      },
      null,
      2,
    ),
  )
})
