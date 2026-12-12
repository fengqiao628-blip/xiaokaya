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
import { inspectBackup, parseBackup } from '../../src/shared/backup'
import art from '../../src/rewards/cpa-honor.manifest.json'

let app: ElectronApplication, page: Page
const dir = '.runtime/cpa-honor-gift-0.10.18'
const names = [
  '会计',
  '审计',
  '财务成本管理',
  '公司战略与风险管理',
  '经济法',
  '税法',
  '职业能力综合测试',
]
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
async function gifts() {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '通关礼', exact: true }).click()
}
async function setResult(name: string, value: string) {
  await page.locator('.nav-item[data-workspace="curriculum"]').click()
  await page.locator(`[aria-label^="查看CPA · ${name} ·"]`).click()
  await page.getByLabel('考试结果', { exact: true }).selectOption(value)
  await page.getByRole('button', { name: '保存独立状态', exact: true }).click()
  await expect(page.getByRole('button', { name: '保存独立状态', exact: true })).toBeEnabled()
}
test.afterEach(async () => {
  await app?.close().catch(() => {})
})
test('CPA honor gift: real official-result entry, locked preview, full seven claim, playback, wear, reopen and restore', async () => {
  test.setTimeout(360000)
  const profile = 'cpa-honor-gift-' + Date.now(),
    errors: string[] = []
  await launch(profile)
  await mkdir(dir, { recursive: true })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => {
    // Switching companions cancels unused seasonal preloads; those are not failed reward assets.
    if (r.failure()?.errorText === 'net::ERR_ABORTED' && r.url().includes('/companions/')) return
    errors.push(r.url() + ': ' + r.failure()?.errorText)
  })
  await gifts()
  let card = page.getByRole('region', { name: 'CPA全科通关礼 · 星曜荣誉殿堂', exact: true })
  await expect(card).toContainText('专业阶段 0/6 科 · 综合阶段待通过')
  await expect(card.getByRole('button', { name: '专业阶段还差 6 科，继续加油' })).toBeDisabled()
  await expect(card.locator('figure')).toHaveCount(7)
  await card.screenshot({ path: dir + '/locked-desktop.png' })
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await page
    .getByRole('button', { name: '预览阿鸭 · 星曜荣誉殿堂 · 曙光领航', exact: true })
    .click()
  await expect(page.locator('.reward-detail')).toContainText('到「通关礼」一次免费领取全部七套')
  await expect(page.getByRole('button', { name: '兑换这套服装', exact: true })).toHaveCount(0)
  expect(await rows('rewardOwnership')).toHaveLength(0)
  await page.getByRole('button', { name: '学习总览', exact: true }).click()
  await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
  for (const name of names)
    await page.getByRole('checkbox', { name: 'CPA · ' + name, exact: true }).check()
  await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
  for (const name of names.slice(0, 6)) await setResult(name, 'passed')
  await gifts()
  await expect(card).toContainText('专业阶段 6/6 科 · 综合阶段待通过')
  await expect(card.getByRole('button', { name: '综合阶段通过后领取' })).toBeDisabled()
  await setResult(names[6], 'passed')
  await gifts()
  await expect(card).toContainText('专业阶段 6/6 科 · 综合阶段已通过')
  await card.screenshot({ path: dir + '/eligible-desktop.png' })
  for (const width of [390, 1440]) {
    await app.evaluate(
      ({ BrowserWindow }, width) => BrowserWindow.getAllWindows()[0].setContentSize(width, 1000),
      width,
    )
    await card.scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await card.screenshot({ path: dir + `/eligible-${width}.png` })
  }
  const ledger = await rows('rewardLedger'),
    wardrobe = await rows('rewardWardrobe'),
    preferences = await rows('preferences')
  await card
    .getByRole('button', { name: '免费领取全部7套荣誉礼服', exact: true })
    .evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
  await expect(card).toContainText('已领取 7/7 套')
  expect(await rows('rewardOwnership')).toHaveLength(7)
  expect(await rows('rewardLedger')).toEqual(ledger)
  expect(await rows('rewardWardrobe')).toEqual(wardrobe)
  expect(await rows('preferences')).toEqual(preferences)
  await card.screenshot({ path: dir + '/received-desktop.png' })
  await expect(
    page.locator('.reward-entitlement').filter({ hasText: '已领取 7/7 套' }),
  ).toHaveCount(1)
  await card.getByRole('button', { name: '去衣橱穿戴荣誉礼服', exact: true }).click()
  await expect(page.getByRole('tab', { name: '搭配衣橱', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  const loops: Record<string, Record<string, string[]>> = {}
  for (const c of art.characters) {
    await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
    await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
    if (await page.getByRole('button', { name: '筛选商品', exact: true }).isVisible())
      await page.getByRole('button', { name: '筛选商品', exact: true }).click()
    await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption(c.id)
    await page
      .getByRole('button', { name: `预览${c.name} · 星曜荣誉殿堂 · ${c.title}`, exact: true })
      .click()
    loops[c.id] = {}
    for (const [state, label] of Object.entries({
      idle: '陪伴',
      study: '学习',
      rest: '休息',
      celebrate: '结束',
    })) {
      await page.getByRole('button', { name: label, exact: true }).click()
      const scene = page.locator('.reward-detail .reward-scene')
      await scene.scrollIntoViewIfNeeded()
      const svg = scene.locator('svg')
      await expect(svg).toHaveAttribute('data-registration', 'true')
      const sheet = c.states[state as keyof typeof c.states]
      const entries = await scene.evaluate(
        (el, ms) =>
          new Promise<string[]>((resolve) => {
            const entries: string[] = []
            const read = () => {
              const s = el.querySelector('svg')!,
                v = s.getAttribute('data-phase') + ':' + s.getAttribute('data-frame')
              if (entries.at(-1) !== v) entries.push(v)
            }
            read()
            const interval = setInterval(read, 30)
            setTimeout(() => {
              clearInterval(interval)
              resolve(entries)
            }, ms)
          }),
        sheet.duration * 1000 +
          (state === 'study'
            ? c.states.study.intro.frameDurationsMs.reduce((a, b) => a + b, 0)
            : 0) +
          450,
      )
      expect(new Set(entries.filter((v) => v.startsWith('loop:'))).size).toBe(sheet.framesPerState)
      if (state === 'study')
        expect(entries.filter((v) => v.startsWith('intro:'))).toEqual([
          'intro:0',
          'intro:1',
          'intro:2',
          'intro:3',
          'intro:4',
          'intro:5',
          'intro:6',
          'intro:7',
        ])
      loops[c.id][state] = entries
      await scene.screenshot({ path: dir + `/${c.id}-${state}.png` })
    }
    await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
    await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
    await expect(page.locator('.hero-pet>.companion-art')).toHaveAttribute(
      'data-wardrobe',
      c.itemId,
    )
  }
  const owned = await rows('rewardOwnership'),
    look = await rows('rewardWardrobe')
  await app.close()
  await launch(profile)
  card = page.getByRole('region', { name: 'CPA全科通关礼 · 星曜荣誉殿堂', exact: true })
  page.on('pageerror', (e) => errors.push(e.message))
  expect(await rows('rewardOwnership')).toEqual(owned)
  expect(await rows('rewardWardrobe')).toEqual(look)
  const file = resolve(dir, 'full-gift-backup.json')
  await app.evaluate(({ dialog }, file) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: file })
  }, file)
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await page.getByRole('button', { name: '导出完整 JSON', exact: true }).click()
  await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
  const checked = await inspectBackup(await parseBackup(await readFile(file, 'utf8')))
  expect(checked.data.rewardOwnership).toHaveLength(7)
  await setResult(names[6], 'failed')
  await gifts()
  await expect(card).toContainText('已领取 7/7 套')
  await app.evaluate(({ dialog }, file) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] })
  }, file)
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await page.getByRole('button', { name: '选择 JSON 预检', exact: true }).click()
  await page.getByRole('checkbox', { name: '确认整体替换当前数据', exact: true }).check()
  await page.getByRole('button', { name: '先备份，再恢复', exact: true }).click()
  await expect(page.locator('.backup-result')).toContainText('完整恢复成功')
  expect(await rows('rewardOwnership')).toEqual(owned)
  expect(await rows('rewardLedger')).toEqual(ledger)
  await gifts()
  await expect(card).toContainText('已领取 7/7 套')
  expect(errors).toEqual([])
  await writeFile(
    dir + '/verification.json',
    JSON.stringify(
      {
        version: '0.10.18',
        profile,
        formalDataUsed: false,
        requiredPasses: 7,
        bundleSize: 7,
        price: 0,
        lockedBeforeAllPassed: true,
        officialResultEntry: true,
        atomicClaim: true,
        deduplicated: true,
        noCoinsDebited: true,
        noAutoWear: true,
        sevenFourStatePlayback: true,
        loops,
        desktopAndMobile: true,
        correctionRetainsOwnership: true,
        reopened: true,
        backupRestored: true,
        errors,
      },
      null,
      2,
    ),
  )
})
