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
import { todayKey, shiftDate } from '../../src/domain/dates'
let app: ElectronApplication, page: Page
const dir = '.runtime/rewards-r17'
async function launch(profile: string) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k, v]) => !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL'].includes(k) && v !== undefined,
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
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(1440, 1000),
  )
}
test.afterEach(async () => {
  await app?.close().catch(() => {})
})
test('phase 1: new study earns coins, costume and background exchange independently, wear preserves paused timer and survives restart', async () => {
  test.setTimeout(120000)
  const profile = 'rewards-phase1-' + Date.now()
  await launch(profile)
  await mkdir(dir, { recursive: true })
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
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await expect(page.locator('.reward-balance strong')).toHaveText('200')
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await expect(page.locator('.reward-detail .reward-atlas svg')).toBeVisible()
  await page.getByRole('button', { name: '兑换这套服装', exact: true }).click()
  await page.getByRole('button', { name: '确认兑换', exact: true }).click()
  await expect(page.locator('.reward-balance strong')).toHaveText('100')
  await page.getByRole('button', { name: '看看配套的月光卧室 →', exact: true }).click()
  await page.getByRole('button', { name: '兑换这张背景', exact: true }).click()
  await page.getByRole('button', { name: '确认兑换', exact: true }).click()
  await expect(page.locator('.reward-balance strong')).toHaveText('20')
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  await expect(page.locator('.reward-home-background img')).toBeVisible()
  await page.getByRole('button', { name: '学习记录与计时', exact: true }).click()
  await page.getByRole('button', { name: '开启陪伴倒计时', exact: true }).click()
  await page.getByRole('button', { name: '开始学习', exact: true }).click()
  await page.getByRole('button', { name: '暂停休息', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  const before = await timerRows()
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '搭配衣橱', exact: true }).click()
  await page.getByRole('button', { name: '预览阿鸭 · 晚安软梦 · 云朵晚安', exact: true }).click()
  await page.getByLabel('试穿背景', { exact: true }).selectOption('free-bg:summer')
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  expect(await timerRows()).toEqual(before)
  await expect(page.locator('.hero-pet>.companion-art')).toHaveAttribute(
    'data-wardrobe',
    'cozy-pajamas-duck-v1',
  )
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '搭配衣橱', exact: true }).click()
  await page.getByLabel('试穿背景', { exact: true }).selectOption('moon-bedroom-v1')
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  await page.screenshot({ path: dir + '/phase1-home.png', fullPage: true })
  await app.close()
  await launch(profile)
  await expect(page.locator('.reward-home-background img')).toBeVisible()
  await expect(page.locator('.hero-pet>.companion-art')).toHaveAttribute(
    'data-wardrobe',
    'cozy-pajamas-duck-v1',
  )
  const after = await timerRows()
  expect(after).toHaveLength(1)
  expect(after[0].status).toBe('review')
  expect(after[0].reason).toBe('interrupted')
  expect(after[0].intervals).toEqual(before[0].intervals)
  expect(after[0].targetSeconds).toBe(before[0].targetSeconds)
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await expect(page.locator('.reward-balance strong')).toHaveText('20')
  await writeFile(
    dir + '/phase1.json',
    JSON.stringify({
      coinsEarned: 200,
      costumePrice: 100,
      backgroundPrice: 80,
      balance: 20,
      pausedTimerPreserved: true,
      restartRestored: true,
    }),
  )
})
async function timerRows() {
  return page.evaluate(
    () =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const q = indexedDB.open('XiaokaoyaStudy')
        q.onerror = () => reject(q.error)
        q.onsuccess = () => {
          const d = q.result,
            t = d.transaction('focusTimers', 'readonly'),
            r = t.objectStore('focusTimers').getAll()
          r.onsuccess = () => resolve(r.result)
          t.oncomplete = () => d.close()
        }
      }),
  )
}
test('phase 3: wishlist gaps, weekly memory, understanding sticker and automatic/manual real-world coupons work with responsive layouts', async () => {
  test.setTimeout(120000)
  await launch('rewards-phase3-' + Date.now())
  await mkdir(dir, { recursive: true })
  await mkdir(dir + '/final', { recursive: true })
  await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
  await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
  await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await page.getByRole('button', { name: '加入心愿单', exact: true }).click()
  await expect(page.getByText('离这个心愿还差 100 币', { exact: true })).toBeVisible()
  await page.getByRole('tab', { name: '小鸭币钱包', exact: true }).click()
  await page
    .getByLabel('本周收获与复盘', { exact: true })
    .fill('本周梳理了概念，知道自己哪里还不熟悉。')
  await page.getByLabel('下一周的调整', { exact: true }).fill('下周先复习薄弱点，再做整套题。')
  await page.getByRole('button', { name: '完成周复盘', exact: true }).click()
  await expect(page.locator('.reward-balance strong')).toHaveText('20')
  await page.getByRole('button', { name: '创建本周小记', exact: true }).click()
  await page.locator('.nav-item[data-workspace="curriculum"]').click()
  await page.getByRole('button', { name: '添加章节', exact: true }).click()
  await page.getByLabel('章节名称', { exact: true }).fill('理解合并范围')
  await page.getByRole('button', { name: '保存学习章节', exact: true }).click()
  await page.getByText('我现在会了', { exact: true }).click()
  await page
    .getByLabel('我现在的理解', { exact: true })
    .fill('控制权需要结合实质权利判断，不只是看持股比例。')
  await page.getByRole('button', { name: '确认我现在会了', exact: true }).click()
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '备考纪念册', exact: true }).click()
  await expect(page.getByRole('heading', { name: '终于弄懂了 · 会计', exact: true })).toBeVisible()
  await page.getByRole('tab', { name: '现实奖励券', exact: true }).click()
  await page.getByText('创建一张现实奖励券', { exact: true }).click()
  await page.getByLabel('奖励内容', { exact: true }).fill('周末吃甜品')
  await page.getByLabel('奖励券达成条件', { exact: true }).fill('完成本周复盘，创建本周小记')
  await page.getByLabel('奖励券匹配里程碑', { exact: true }).selectOption('week')
  await page.getByRole('button', { name: '保存奖励券', exact: true }).click()
  await page.getByRole('button', { name: '标记为已兑现', exact: true }).click()
  await expect(page.getByText(/已兑现 · 不消耗小鸭币/)).toBeVisible()
  await page.getByLabel('奖励内容', { exact: true }).fill('散步半小时')
  await page.getByLabel('奖励券达成条件', { exact: true }).fill('完成自己安排的练习')
  await page.getByRole('button', { name: '保存奖励券', exact: true }).click()
  await page.getByRole('checkbox', { name: '我已完成这张券的条件', exact: true }).check()
  await page.getByRole('button', { name: '确认条件已达成', exact: true }).click()
  await page.getByRole('button', { name: '标记为已兑现', exact: true }).click()
  await expect(page.locator('.reward-balance strong')).toHaveText('20')
  for (const tab of ['小鸭币钱包', '奖励商店', '搭配衣橱', '备考纪念册', '通关礼', '现实奖励券']) {
    await page.getByRole('tab', { name: tab, exact: true }).click()
    for (const width of [1440, 390]) {
      await app.evaluate(({ BrowserWindow }, width) => {
        const w = BrowserWindow.getAllWindows()[0]
        w.setMinimumSize(320, 400)
        w.setContentSize(width, 1000)
      }, width)
      await page.setViewportSize({ width, height: 1000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
        false,
      )
      await page.evaluate(() => window.scrollTo(0, 0))
      if (tab === '奖励商店' && width === 390) {
        for (const selector of [
          '.reward-detail-heading',
          '.reward-price',
          '.reward-main-actions',
          '.reward-product-grid',
        ]) {
          const box = await page.locator(selector).boundingBox()
          expect(box).not.toBeNull()
          expect(box!.y + box!.height).toBeLessThan(900)
        }
      }
      if (tab === '奖励商店' || tab === '备考纪念册' || tab === '现实奖励券') {
        const mode = width === 390 ? 'night' : 'day'
        await page
          .getByRole('button', { name: mode === 'day' ? '白天' : '夜间', exact: true })
          .click()
        await page.screenshot({
          path:
            dir +
            '/final' +
            '/' +
            { 奖励商店: 'shop', 备考纪念册: 'memories', 现实奖励券: 'coupons' }[tab] +
            '-' +
            mode +
            '-' +
            width +
            '.png',
          fullPage: true,
        })
        if (tab === '奖励商店') await snapshot(mode)
      }
    }
  }
  await writeFile(
    dir + '/phase3.json',
    JSON.stringify({
      wishlistGap: true,
      weeklyReflection: 20,
      weeklyMemory: true,
      understoodSticker: true,
      couponsRedeemed: 2,
      coinsUnchanged: true,
      responsive: true,
    }),
  )
})
async function snapshot(mode: string) {
  const html = await page.evaluate(() => {
    const root = document.documentElement.cloneNode(true) as HTMLElement
    root.querySelectorAll('script').forEach((n) => n.remove())
    const originals = document.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >('input,textarea,select')
    root
      .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
        'input,textarea,select',
      )
      .forEach((n, i) => {
        if (n.tagName === 'TEXTAREA') n.textContent = originals[i].value
        else n.setAttribute('value', originals[i].value)
      })
    for (const n of root.querySelectorAll('[src],[href]'))
      for (const attr of ['src', 'href']) {
        const v = n.getAttribute(attr)
        if (v?.startsWith('./')) n.setAttribute(attr, '/out/renderer/' + v.slice(2))
        else if (v?.startsWith('app://xiaokaoya/'))
          n.setAttribute(attr, '/out/renderer/' + v.slice('app://xiaokaoya/'.length))
      }
    return '<!doctype html>' + root.outerHTML
  })
  await mkdir(dir + '/audit', { recursive: true })
  await writeFile(dir + '/audit/' + mode + '.html', html)
}
test('phase 2: completed mock review creates memory, formal pass creates coins and a claimable gift, corrections stay idempotent', async () => {
  await launch('rewards-phase2-' + Date.now())
  await mkdir(dir, { recursive: true })
  await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
  await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
  await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
  await page.getByRole('button', { name: '练习、错题与模拟', exact: true }).click()
  await page.getByRole('tab', { name: '模拟考试', exact: true }).click()
  await page.getByLabel('练习与模拟年度科目', { exact: true }).selectOption({ index: 1 })
  await page.getByRole('button', { name: '新建模拟考试', exact: true }).click()
  await page.getByLabel('试卷名称', { exact: true }).fill('第一套完整模考')
  await page.getByLabel('模拟状态', { exact: true }).selectOption('completed')
  await page.getByLabel('成绩（留空表示未记录）', { exact: true }).fill('0')
  await page.getByRole('button', { name: '保存模拟考试', exact: true }).click()
  await page.getByRole('button', { name: '模拟计时与试题', exact: true }).click()
  await page.getByText('整套模考复盘与纪念', { exact: true }).click()
  await page
    .getByLabel('本次模考复盘', { exact: true })
    .fill('完成了整套试卷，下一次先梳理合并范围，再计算抵销分录。')
  await page
    .getByRole('checkbox', { name: '我已完成整套试卷，并写下复盘；分数不影响纪念', exact: true })
    .check()
  await page.getByRole('button', { name: '保存模考复盘', exact: true }).click()
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '备考纪念册', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: '首次整套模考并复盘 · 会计', exact: true }),
  ).toBeVisible()
  const setResult = async (value: string) => {
    await page.locator('.nav-item[data-workspace="curriculum"]').click()
    await page.getByLabel('考试结果', { exact: true }).selectOption(value)
    await page.getByRole('button', { name: '保存独立状态', exact: true }).click()
    await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  }
  await setResult('passed')
  await expect(page.locator('.reward-balance strong')).toHaveText('100')
  await page.getByRole('tab', { name: '通关礼', exact: true }).click()
  await page
    .getByLabel('选择通关礼：正式通过 · 会计', { exact: true })
    .selectOption('pajamas-duck-v1')
  await page.getByRole('button', { name: '确认领取本次通关礼', exact: true }).click()
  await expect(page.getByText('已领取「阿鸭 · 星星睡衣」', { exact: false })).toBeVisible()
  await setResult('failed')
  await expect(page.locator('.reward-balance strong')).toHaveText('100')
  await page.getByRole('tab', { name: '通关礼', exact: true }).click()
  await expect(page.getByText(/成绩已更正，资格暂不可领取/)).toBeVisible()
  await setResult('passed')
  await expect(page.locator('.reward-balance strong')).toHaveText('100')
  await page.getByRole('tab', { name: '备考纪念册', exact: true }).click()
  await page.screenshot({ path: dir + '/phase2-memories.png', fullPage: true })
  const file = resolve(dir + '/phase2-backup.json')
  await app.evaluate(({ dialog }, file) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: file })
  }, file)
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await page.getByRole('button', { name: '导出完整 JSON', exact: true }).click()
  await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
  const backup = await inspectBackup(await parseBackup(await readFile(file, 'utf8')))
  expect(backup.data.rewardOwnership).toHaveLength(1)
  expect(backup.data.rewardMemories).toHaveLength(2)
  expect(backup.data.rewardLedger.filter((r) => r.kind === 'pass')).toHaveLength(1)
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await page.getByRole('button', { name: '预览月光卧室', exact: true }).click()
  await page.getByRole('button', { name: '兑换这张背景', exact: true }).click()
  await page.getByRole('button', { name: '确认兑换', exact: true }).click()
  await expect(page.locator('.reward-balance strong')).toHaveText('20')
  await app.evaluate(({ dialog }, file) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] })
  }, file)
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await page.getByRole('button', { name: '选择 JSON 预检', exact: true }).click()
  await page.getByRole('checkbox', { name: '确认整体替换当前数据', exact: true }).check()
  await page.getByRole('button', { name: '先备份，再恢复', exact: true }).click()
  await expect(page.locator('.backup-result')).toContainText('完整恢复成功')
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await expect(page.locator('.reward-balance strong')).toHaveText('100')
  await page.getByRole('tab', { name: '通关礼', exact: true }).click()
  await expect(page.getByText(/已领取「阿鸭 · 星星睡衣」/)).toBeVisible()
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await page.getByRole('button', { name: '选择 JSON 预检', exact: true }).click()
  await expect(
    page.getByText('内容与本机一致，无需恢复；没有新增或重复任何记录。', { exact: true }),
  ).toBeVisible()
  await writeFile(
    dir + '/phase2.json',
    JSON.stringify({
      mockReviewAtZeroScore: true,
      formalPassCoins: 100,
      giftClaimed: true,
      correctionDeduplicated: true,
      completeBackup: true,
      restoreWithoutDuplicateReward: true,
    }),
  )
})
