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
import { todayKey, shiftDate } from '../../src/domain/dates'
import type { FocusTimer } from '../../src/domain/models'

let app: ElectronApplication, page: Page
const localSample = process.env.XIAOKAOYA_REWARD_TRYON === 'stars-v1'
const dir = localSample ? '.runtime/rewards-tryon-r19' : '.runtime/rewards-tryon-r18'
const backgroundAsset = './rewards/tryon/moon-bedroom-tryon-v1.png'
async function launch(profile: string, currentArt = true) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k, v]) => !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL'].includes(k) && v !== undefined,
    ),
  ) as Record<string, string>
  app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: {
      ...env,
      XIAOKAOYA_E2E_PROFILE: profile,
      XIAOKAOYA_REWARD_TRYON: currentArt ? (localSample ? 'stars-v1' : '') : 'issued-v1',
    },
  })
  page = await app.firstWindow()
  await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
  const info = await page.evaluate(() => window.desktop.getInfo())
  expect(info.environment).toBe('test')
  expect(info.rewardArtVariant).toBe(
    currentArt ? (localSample ? 'stars-v1' : undefined) : 'issued-v1',
  )
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0]
    w.setContentSize(1440, 1000)
    w.setPosition(-20000, 0)
    w.showInactive()
  })
}
async function rows(table: string) {
  return page.evaluate(
    (table) =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const request = indexedDB.open('XiaokaoyaStudy')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction(table, 'readonly'),
            read = tx.objectStore(table).getAll()
          read.onsuccess = () => resolve(read.result)
          tx.oncomplete = () => db.close()
        }
      }),
    table,
  )
}
const timer = async () => (await rows('focusTimers'))[0] as unknown as FocusTimer
const elapsed = (t: FocusTimer) =>
  t.intervals.reduce((n, i) => n + Date.parse(i.endedAt) - Date.parse(i.startedAt), 0)
const shop = async () => {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
}
const scene = () => page.locator('.reward-detail .reward-scene')
async function expectPair() {
  await expect(scene()).toHaveAttribute('data-background', 'moon-bedroom-v1')
  await expect(scene().locator('.companion-art')).toHaveAttribute(
    'data-wardrobe',
    'pajamas-duck-v1',
  )
  await expect(scene().locator('.companion-art')).toHaveAttribute('data-companion', 'duck')
  if (localSample) {
    await expect(scene().locator('.pet-picture')).toHaveAttribute(
      'data-asset',
      './rewards/tryon/pajamas-duck-tryon-v1.png',
    )
    await expect(scene()).toHaveCSS('background-position', '100% 50%')
    await expect(scene().locator('svg image')).toHaveAttribute('width', '2048')
  }
}

async function motionPreference(value: string) {
  await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
  await page.getByLabel('伙伴动画偏好', { exact: true }).selectOption(value)
  await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
  await shop()
}
test.afterEach(async () => {
  await app?.close().catch(() => {})
})

test('sample look previews before ownership, exchanges separately once, applies from wardrobe without interrupting timers, and restores after restart', async () => {
  test.setTimeout(180000)
  const profile = 'reward-tryon-' + Date.now()
  await mkdir(dir, { recursive: true })
  await launch(profile)
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('requestfailed', (request) =>
    failures.push(request.url() + ': ' + request.failure()?.errorText),
  )
  await shop()
  const policy = await rows('rewardPolicy'),
    wardrobeBefore = await rows('rewardWardrobe'),
    preferencesBefore = await rows('preferences')
  await expectPair()
  await expect(page.locator('.reward-balance strong')).toHaveText('0')
  for (const [state, label] of Object.entries({
    idle: '陪伴',
    study: '学习',
    rest: '休息',
    celebrate: '结束',
  })) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await scene().scrollIntoViewIfNeeded()
    await expect(scene().locator('.companion-art')).toHaveAttribute('data-state', state)
    const frame = await scene().locator('svg').getAttribute('data-frame')
    await expect.poll(() => scene().locator('svg').getAttribute('data-frame')).not.toBe(frame)
    if (localSample) {
      const sequence = await scene()
        .locator('svg')
        .evaluate(
          (svg) =>
            new Promise<number[]>((resolve, reject) => {
              const values = [Number(svg.getAttribute('data-frame'))]
              const timeout = setTimeout(() => {
                observer.disconnect()
                reject(Error('Animation did not complete a cycle'))
              }, 8000)
              const observer = new MutationObserver(() => {
                const value = Number(svg.getAttribute('data-frame'))
                if (value === values.at(-1)) return
                values.push(value)
                if (values.length === 6) {
                  observer.disconnect()
                  clearTimeout(timeout)
                  resolve(values)
                }
              })
              observer.observe(svg, { attributes: true, attributeFilter: ['data-frame'] })
            }),
        )
      for (let i = 1; i < sequence.length; i++) expect(sequence[i]).toBe((sequence[i - 1] + 1) % 4)
      expect(sequence.some((n, i) => n === 3 && sequence[i + 1] === 0)).toBe(true)
    }
    if (state === 'rest') await expect(scene().locator('.dog-sleep-z')).toHaveCount(4)
    await scene().screenshot({ path: `${dir}/preview-${state}.png` })
  }
  await page.getByRole('button', { name: '预览月光卧室', exact: true }).click()
  await expectPair()
  await page.getByRole('button', { name: '学习总览', exact: true }).click()
  await expect(page.locator('.reward-home-background')).toHaveCount(0)
  expect(await rows('rewardWardrobe')).toEqual(wardrobeBefore)
  expect(await rows('preferences')).toEqual(preferencesBefore)
  expect(await rows('rewardLedger')).toEqual([])
  expect(await rows('rewardOwnership')).toEqual([])
  if (localSample) {
    await motionPreference('off')
    for (const [state, label] of Object.entries({
      idle: '陪伴',
      study: '学习',
      rest: '休息',
      celebrate: '结束',
    })) {
      await page.getByRole('button', { name: label, exact: true }).click()
      await scene().scrollIntoViewIfNeeded()
      await expect(scene().locator('svg')).toHaveAttribute('data-frame', '0')
      await expect(scene().locator('.pet-motion')).toHaveCSS('animation-name', 'none')
      await page.waitForTimeout(900)
      await expect(scene().locator('svg')).toHaveAttribute('data-frame', '0')
      await scene().screenshot({ path: `${dir}/static-${state}.png` })
    }
    await motionPreference('system')
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
  }

  await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
  await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
  await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
  await page.getByRole('button', { name: '学习记录与计时', exact: true }).click()
  for (let i = 0; i < 10; i++) {
    await page.getByRole('button', { name: '手动记录学习', exact: true }).click()
    await page.getByLabel('实际时间记录方式', { exact: true }).selectOption('duration')
    await page.getByLabel('实际学习日期', { exact: true }).fill(shiftDate(todayKey(), -i))
    await page.getByLabel('实际学习分钟', { exact: true }).fill('100')
    await page
      .getByRole('checkbox', {
        name: '仅时长无法检查重叠，我确认没有重复补录已记录的学习时间',
        exact: true,
      })
      .check()
    await page.getByRole('button', { name: '保存实际学习记录', exact: true }).click()
    await expect(page.getByRole('form', { name: '手动记录实际学习', exact: true })).toHaveCount(0)
  }
  await shop()
  await expect(page.locator('.reward-balance strong')).toHaveText('200')
  await page.getByRole('button', { name: '兑换这套服装', exact: true }).click()
  await page
    .getByRole('button', { name: '确认兑换', exact: true })
    .evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
  await expect(page.locator('.reward-balance strong')).toHaveText('100')
  expect((await rows('rewardOwnership')).map((x) => x.itemId)).toEqual(['pajamas-duck-v1'])
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await expect(page.getByRole('tab', { name: '搭配衣橱', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByLabel('试穿服装', { exact: true })).toHaveValue('pajamas-duck-v1')
  await expect(
    page.getByLabel('试穿背景', { exact: true }).locator('option[value="moon-bedroom-v1"]'),
  ).toHaveCount(0)
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await page.getByRole('button', { name: '查看试穿背景商品', exact: true }).click()
  await expectPair()
  await page.getByRole('button', { name: '兑换这张背景', exact: true }).click()
  await page
    .getByRole('button', { name: '确认兑换', exact: true })
    .evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
  await expect(page.locator('.reward-balance strong')).toHaveText('20')
  expect(await rows('rewardOwnership')).toHaveLength(2)
  expect(
    (await rows('rewardLedger'))
      .filter((x) => x.kind === 'purchase')
      .map((x) => x.amount)
      .sort(),
  ).toEqual([-100, -80])
  await page.getByRole('button', { name: '预览阿鸭 · 星星睡衣', exact: true }).click()
  await expect(page.getByRole('button', { name: '兑换这套服装', exact: true })).toHaveCount(0)
  expect(await rows('rewardWardrobe')).toEqual(wardrobeBefore)

  // Start a real UI timer, then keep it running through trial, failure and successful application.
  await page.getByRole('button', { name: '学习记录与计时', exact: true }).click()
  await page.getByRole('button', { name: '开启陪伴倒计时', exact: true }).click()
  await page.getByRole('button', { name: '开始学习', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  const runningBefore = await timer(),
    sessionsBefore = await rows('studySessions')
  await shop()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await expectPair()
  const failedLookBefore = await rows('rewardWardrobe')
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore['put']>) {
      if (this.name === 'rewardWardrobe') {
        IDBObjectStore.prototype.put = original
        throw new DOMException('试穿保存失败测试', 'QuotaExceededError')
      }
      return Reflect.apply(original, this, args)
    }
  })
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('本机存储空间不足')
  expect(await rows('rewardWardrobe')).toEqual(failedLookBefore)
  await expectPair()
  await page
    .getByRole('button', { name: '应用这套搭配', exact: true })
    .evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
  await expect(page.locator('.hero-pet>.companion-art')).toHaveAttribute(
    'data-wardrobe',
    'pajamas-duck-v1',
  )
  await expect(page.locator('.hero-pet>.companion-art')).toHaveAttribute('data-state', 'study')
  await expect(page.locator('.reward-home-background img')).toHaveAttribute('src', backgroundAsset)
  await expect.poll(async () => elapsed(await timer())).toBeGreaterThan(elapsed(runningBefore))
  const runningAfter = await timer()
  expect(runningAfter.status).toBe('running')
  expect(runningAfter.id).toBe(runningBefore.id)
  expect(runningAfter.createdAt).toBe(runningBefore.createdAt)
  expect(runningAfter.targetSeconds).toBe(runningBefore.targetSeconds)
  expect(await rows('studySessions')).toEqual(sessionsBefore)
  await page.locator('.hero-card').screenshot({ path: dir + '/home-running.png' })
  await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
  await page.getByRole('button', { name: '暂停休息', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  const pausedBefore = await timer()
  await shop()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await page.getByLabel('试穿背景', { exact: true }).selectOption('free-bg:summer')
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  expect(await timer()).toEqual(pausedBefore)
  await shop()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  expect(await timer()).toEqual(pausedBefore)
  await page.locator('.hero-card').screenshot({ path: dir + '/home-paused.png' })
  expect(await rows('rewardPolicy')).toEqual(policy)
  const purchases = (await rows('rewardLedger')).filter((x) => x.kind === 'purchase')
  expect(purchases).toHaveLength(2)

  await app.close()
  await launch(profile)
  await expect(page.locator('.hero-pet>.companion-art')).toHaveAttribute(
    'data-wardrobe',
    'pajamas-duck-v1',
  )
  await expect(page.locator('.reward-home-background img')).toHaveAttribute('src', backgroundAsset)
  const restored = await timer()
  expect(restored.id).toBe(pausedBefore.id)
  expect(restored.status).toBe('review')
  expect(restored.intervals).toEqual(pausedBefore.intervals)
  expect(restored.targetSeconds).toBe(pausedBefore.targetSeconds)
  await shop()
  await expect(page.locator('.reward-balance strong')).toHaveText('20')
  expect((await rows('rewardLedger')).filter((x) => x.kind === 'purchase')).toEqual(purchases)
  await page.getByRole('button', { name: '预览月光卧室', exact: true }).click()
  await expectPair()
  await page.getByRole('button', { name: '陪伴', exact: true }).click()
  for (const [mode, width] of [
    ['day', 1440],
    ['night', 390],
  ] as const) {
    await app.evaluate(
      ({ BrowserWindow }, width) =>
        BrowserWindow.getAllWindows()[0].setContentSize(width, width === 390 ? 900 : 1000),
      width,
    )
    await page.getByRole('button', { name: mode === 'day' ? '白天' : '夜间', exact: true }).click()
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `${dir}/shop-${mode}-${width}.png`, fullPage: true })
    const html = await page.evaluate(() => {
      const copy = document.documentElement.cloneNode(true) as HTMLElement
      copy.querySelectorAll('script').forEach((el) => el.remove())
      return (
        '<!doctype html>' +
        copy.outerHTML
          .replaceAll('"./', '"/out/renderer/')
          .replaceAll('url(&quot;./', 'url(&quot;/out/renderer/')
      )
    })
    await mkdir(dir + '/audit', { recursive: true })
    await writeFile(`${dir}/audit/${mode}.html`, html)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (localSample)
      for (const [state, label] of Object.entries({
        idle: '陪伴',
        study: '学习',
        rest: '休息',
        celebrate: '结束',
      })) {
        await page.getByRole('button', { name: label, exact: true }).click()
        await scene().scrollIntoViewIfNeeded()
        await scene().screenshot({ path: `${dir}/crop-${width}-${state}.png` })
        const bounds = await scene().locator('.companion-art').boundingBox(),
          parent = await scene().boundingBox()
        expect(bounds!.x).toBeGreaterThanOrEqual(parent!.x)
        expect(bounds!.y).toBeGreaterThanOrEqual(parent!.y)
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(parent!.x + parent!.width)
        expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(parent!.y + parent!.height)
      }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await scene().scrollIntoViewIfNeeded()
  await expect.poll(() => scene().locator('svg').getAttribute('data-frame')).toBe('0')
  expect(failures).toEqual([])
  if (localSample) {
    await app.close()
    await launch(profile, false)
    await expect(page.locator('.hero-pet .pet-picture')).toHaveAttribute(
      'data-asset',
      './rewards/pajamas-duck-v1.png',
    )
    await expect(page.locator('.reward-home-background img')).toHaveAttribute(
      'src',
      './rewards/moon-bedroom-v1.png',
    )
    expect((await rows('rewardLedger')).filter((x) => x.kind === 'purchase')).toEqual(purchases)
    await app.close()
    await launch(profile, true)
    await expect(page.locator('.hero-pet .pet-picture')).toHaveAttribute(
      'data-asset',
      './rewards/tryon/pajamas-duck-tryon-v1.png',
    )
    expect((await rows('rewardLedger')).filter((x) => x.kind === 'purchase')).toEqual(purchases)
    expect((await rows('rewardOwnership')).map((x) => x.itemId).sort()).toEqual([
      'moon-bedroom-v1',
      'pajamas-duck-v1',
    ])
  }
  await writeFile(
    dir + '/flow-verification.json',
    JSON.stringify(
      {
        profile,
        localSample,
        issuedOwnershipPreservedAcrossArtVariants: localSample,
        fullCyclesAndMotionOffChecked: localSample,
        previewBeforeOwnership: true,
        previewPreservesHome: true,
        fourAnimatedStates: true,
        restZCount: 4,
        independentPrices: [100, 80],
        balance: 20,
        duplicateClicksDeduplicated: true,
        wardrobeAtomicFailureRetried: true,
        runningTimerContinued: true,
        pausedTimerUnchanged: true,
        restartLookRestored: true,
        restartPendingTimerPreserved: true,
        policyUnchanged: true,
        errors: failures,
      },
      null,
      2,
    ),
  )
})
