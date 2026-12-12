import {
  test,
  expect,
  _electron as electron,
  type ElectronApplication,
  type Page,
} from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { todayKey, shiftDate } from '../../src/domain/dates'
import { inspectBackup, parseBackup } from '../../src/shared/backup'
import type { FocusTimer } from '../../src/domain/models'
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
async function rows(table: string) {
  return page.evaluate(
    (table) =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const q = indexedDB.open('XiaokaoyaStudy')
        q.onerror = () => reject(q.error)
        q.onsuccess = () => {
          const d = q.result,
            t = d.transaction(table, 'readonly'),
            r = t.objectStore(table).getAll()
          r.onsuccess = () => resolve(r.result)
          t.oncomplete = () => d.close()
        }
      }),
    table,
  )
}
const timer = async () => (await rows('focusTimers'))[0] as unknown as FocusTimer
const elapsed = (t: FocusTimer) =>
  t.intervals.reduce((s, i) => s + Date.parse(i.endedAt) - Date.parse(i.startedAt), 0)
const hero = () => page.locator('.hero-pet>.companion-art')
async function shop() {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
}
async function rabbit() {
  await shop()
  await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('rabbit')
  await page.getByRole('button', { name: '预览' + NAME, exact: true }).click()
}
async function doubleConfirm() {
  await page
    .getByRole('button', { name: '确认兑换', exact: true })
    .evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
}
async function applyRabbit() {
  await rabbit()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await expect(page.locator('.reward-detail h2')).toHaveText(NAME)
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  await expect(hero()).toHaveAttribute('data-wardrobe', ID)
}
test.afterEach(async () => {
  await app?.close().catch(() => {})
})
test('rabbit shop and home states, special exchange, running clock, old ownership and restart are preserved', async () => {
  test.setTimeout(180000)
  await mkdir(dir, { recursive: true })
  const profile = 'midautumn-flow-' + Date.now()
  await launch(profile)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url()))
  await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
  await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
  await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
  await page.getByRole('button', { name: '学习记录与计时', exact: true }).click()
  for (let i = 0; i < 20; i++) {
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
  await expect(page.locator('.reward-balance strong')).toHaveText('400')
  await page.getByRole('button', { name: '兑换这套服装', exact: true }).click()
  await doubleConfirm()
  await page.getByRole('button', { name: '预览月光卧室', exact: true }).click()
  await page.getByRole('button', { name: '兑换这张背景', exact: true }).click()
  await doubleConfirm()
  const oldOwnership = await rows('rewardOwnership'),
    oldPurchases = (await rows('rewardLedger')).filter((x) => x.kind === 'purchase'),
    policy = await rows('rewardPolicy')
  await expect(page.locator('.reward-balance strong')).toHaveText('220')
  await rabbit()
  await expect(page.locator('.reward-detail .reward-price')).toContainText('150')
  await expect(page.locator('[aria-label="系列与档位"]')).toContainText('节日特别服装')
  await page.getByRole('button', { name: '兑换这套服装', exact: true }).click()
  await doubleConfirm()
  await expect(page.locator('.reward-balance strong')).toHaveText('70')
  const owned = await rows('rewardOwnership'),
    purchases = (await rows('rewardLedger')).filter((x) => x.kind === 'purchase')
  expect(owned).toHaveLength(3)
  expect(purchases.filter((x) => x.sourceId === ID)).toHaveLength(1)
  for (const old of oldOwnership) expect(owned.find((x) => x.id === old.id)).toEqual(old)
  for (const old of oldPurchases) expect(purchases.find((x) => x.id === old.id)).toEqual(old)
  expect(await rows('rewardPolicy')).toEqual(policy)
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await expect(page.locator('.reward-detail h2')).toHaveText(NAME)
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  await expect(hero()).toHaveAttribute('data-wardrobe', ID)
  await expect(hero()).toHaveAttribute('data-state', 'idle')
  await page.locator('.hero-card').screenshot({ path: dir + '/home-idle.png' })
  await page.getByRole('button', { name: '学习记录与计时', exact: true }).click()
  await page.getByRole('button', { name: '开启陪伴倒计时', exact: true }).click()
  await page.getByRole('button', { name: '开始学习', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  const runningBefore = await timer(),
    sessionsBefore = await rows('studySessions')
  await shop()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  await expect(hero()).toHaveAttribute('data-wardrobe', 'cozy-pajamas-duck-v1')
  await applyRabbit()
  await expect(hero()).toHaveAttribute('data-state', 'study')
  await expect(hero().locator('svg')).toHaveAttribute('data-frames', '17')
  await expect.poll(async () => elapsed(await timer())).toBeGreaterThan(elapsed(runningBefore))
  const runningAfter = await timer()
  expect(runningAfter.status).toBe('running')
  expect(runningAfter.id).toBe(runningBefore.id)
  expect(runningAfter.targetSeconds).toBe(runningBefore.targetSeconds)
  expect(await rows('studySessions')).toEqual(sessionsBefore)
  await page.locator('.hero-card').screenshot({ path: dir + '/home-study.png' })
  await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
  await page.getByRole('button', { name: '暂停休息', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  await page.getByRole('button', { name: '学习总览', exact: true }).click()
  await expect(hero()).toHaveAttribute('data-state', 'rest')
  await expect(hero().locator('.dog-sleep-z')).toHaveCount(4)
  await page.locator('.hero-card').screenshot({ path: dir + '/home-rest.png' })
  const paused = await timer()
  await rabbit()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await page.getByLabel('试穿背景', { exact: true }).selectOption('free-bg:summer')
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  expect(await timer()).toEqual(paused)
  await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
  await page.getByRole('button', { name: '继续本次', exact: true }).click()
  await page.getByRole('button', { name: '结束本段', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  await expect(hero()).toHaveAttribute('data-state', 'celebrate')
  await expect
    .poll(() => hero().locator('svg').getAttribute('data-frame'), {
      intervals: [20],
      timeout: 2000,
    })
    .toBe('2')
  await expect(hero().locator('svg')).toHaveAttribute('viewBox', '0 0 512 512')
  await page.locator('.hero-card').screenshot({ path: dir + '/home-celebrate.png' })
  await expect
    .poll(() => hero().locator('svg').getAttribute('data-frame'), {
      intervals: [20],
      timeout: 2500,
    })
    .toBe('7')
  await expect(hero().locator('svg')).toHaveAttribute('viewBox', '0 0 512 512')
  await expect(hero()).toHaveAttribute('data-state', 'idle')
  const stopped = await timer()
  expect(stopped.status).toBe('review')
  expect(stopped.reason).toBe('stopped')
  await rabbit()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  const applyAgain = page.getByRole('button', { name: '应用这套搭配', exact: true })
  if (await applyAgain.count()) await applyAgain.click()
  else {
    await expect(page.getByRole('button', { name: '这套搭配使用中', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
  }
  for (const width of [1440, 390]) {
    await app.evaluate(
      ({ BrowserWindow }, width) =>
        BrowserWindow.getAllWindows()[0].setContentSize(width, width === 390 ? 900 : 1000),
      width,
    )
    await page.getByRole('button', { name: width === 1440 ? '白天' : '夜间', exact: true }).click()
    if (await page.getByRole('button', { name: '关闭提示', exact: true }).isVisible())
      await page.getByRole('button', { name: '关闭提示', exact: true }).click()
    await page.locator('.hero-card').screenshot({ path: `${dir}/home-${width}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  const finalWardrobe = await rows('rewardWardrobe')
  await app.close()
  await launch(profile)
  await expect(hero()).toHaveAttribute('data-wardrobe', ID)
  expect(await rows('rewardWardrobe')).toEqual(finalWardrobe)
  expect((await rows('rewardLedger')).filter((x) => x.kind === 'purchase')).toEqual(purchases)
  expect((await timer()).intervals).toEqual(stopped.intervals)
  await rabbit()
  await expect(page.locator('.reward-balance strong')).toHaveText('70')
  await expect(page.getByRole('button', { name: '兑换这套服装', exact: true })).toHaveCount(0)
  await page.screenshot({ path: dir + '/shop-final.png', fullPage: true })
  const backupPath = resolve(dir + '/flow-backup.json')
  await app.evaluate(({ dialog }, p) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: p })
  }, backupPath)
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await page.getByRole('button', { name: '导出完整 JSON', exact: true }).click()
  await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
  const backup = await inspectBackup(await parseBackup(await readFile(backupPath, 'utf8')))
  expect(backup.data.rewardOwnership).toHaveLength(3)
  expect(errors).toEqual([])
  await writeFile(
    dir + '/flow-verification.json',
    JSON.stringify(
      {
        profile,
        name: NAME,
        price: 150,
        balance: 70,
        originalOwnershipPreserved: true,
        policyUnchanged: true,
        duplicateExchangeDebitedOnce: true,
        homeStates: ['idle', 'study', 'rest', 'celebrate'],
        runningTimerContinued: true,
        pausedTimerUnchanged: true,
        restartRestored: true,
        backupValidated: true,
        errors,
      },
      null,
      2,
    ),
  )
})
