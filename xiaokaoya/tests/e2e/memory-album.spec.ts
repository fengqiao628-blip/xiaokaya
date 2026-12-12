import {
  test,
  expect,
  _electron as electron,
  type ElectronApplication,
  type Page,
} from '@playwright/test'
import electronPath from 'electron'
import { resolve, join } from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { inspectBackup, parseBackup } from '../../src/shared/backup'
import { todayKey, shiftDate } from '../../src/domain/dates'
import { rewardRows } from './reward-legacy-fixtures'
let app: ElectronApplication, page: Page, root: string
const dir = resolve('.runtime/memorial-v1')
async function launch(profile: string) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k, v]) => v !== undefined && !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL'].includes(k),
    ),
  ) as Record<string, string>
  app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio', '--use-mock-keychain', '--password-store=basic'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: profile },
  })
  page = await app.firstWindow()
  await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
  const info = await page.evaluate(() => window.desktop.getInfo())
  expect(info.environment).toBe('test')
  expect(info.userData).toContain('memories-v1-')
  root = info.userData
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(1440, 1000),
  )
  await mkdir(dir, { recursive: true })
}
async function album() {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '备考纪念册', exact: true }).click()
}
async function saveDialog(file: string | null) {
  await app.evaluate(({ dialog }, file) => {
    dialog.showSaveDialog = async () =>
      file ? { canceled: false, filePath: file } : { canceled: true, filePath: '' }
  }, file)
}
const detail = () => page.getByRole('dialog', { name: '纪念卡详情', exact: true })
const editor = () => page.getByRole('dialog', { name: '留下今天的纪念', exact: true })
async function draft(title = '今天终于弄懂了合并报表') {
  await page.getByRole('button', { name: '留下今天的纪念', exact: true }).click()
  await editor().getByLabel('纪念标题', { exact: true }).fill(title)
  await editor()
    .getByLabel('纪念卡感想', { exact: true })
    .fill('昨天还觉得很难，今天终于可以自己做出来了。\n慢慢来，也是在向前走。')
  await editor().getByLabel('纪念伙伴', { exact: true }).selectOption('panda')
  await editor().getByLabel('纪念服装', { exact: true }).selectOption('free:panda:summer')
  await editor().getByLabel('纪念背景', { exact: true }).selectOption('free-bg:summer')
}
test.afterEach(async () => {
  await app?.close().catch(() => {})
})

test('personal card creates, edits, exports a real PNG, survives restart and full restore without changing learning or currency', async () => {
  test.setTimeout(120000)
  const profile = 'memories-v1-main-' + Date.now()
  await launch(profile)
  await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
  await page.getByLabel('目标考试年份', { exact: true }).fill('2027')
  await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
  await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
  const tables = [
      'rewardLedger',
      'rewardOwnership',
      'rewardWardrobe',
      'studySessions',
      'focusTimers',
      'preferences',
    ],
    before = await Promise.all(tables.map((t) => rewardRows(page, t)))
  await album()
  await expect(page.getByRole('heading', { name: '从第一张纪念卡开始' })).toBeVisible()
  await page.screenshot({ path: join(dir, 'empty-desktop.png'), fullPage: true })
  await draft()
  await editor().getByLabel('纪念日期', { exact: true }).fill(shiftDate(todayKey(), -1))
  await editor().getByLabel('纪念关联科目', { exact: true }).selectOption({ index: 1 })
  await page.screenshot({ path: join(dir, 'editor-desktop.png'), fullPage: true })
  await editor().getByRole('button', { name: '保存纪念卡', exact: true }).click()
  await expect(
    detail().getByRole('heading', { name: '今天终于弄懂了合并报表', exact: true }),
  ).toBeVisible()
  await detail().screenshot({ path: join(dir, 'detail-desktop.png') })
  const png = join(dir, '纪念卡-合并报表.png')
  await saveDialog(png)
  await detail().getByRole('button', { name: '保存纪念卡图片', exact: true }).click()
  await expect(detail().getByRole('status')).toContainText('回读校验')
  const bytes = await readFile(png)
  expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  expect(bytes.readUInt32BE(16)).toBe(1200)
  expect(bytes.readUInt32BE(20)).toBeGreaterThan(1000)
  expect(
    await app.evaluate(({ nativeImage }, file) => nativeImage.createFromPath(file).isEmpty(), png),
  ).toBe(false)
  await saveDialog(null)
  await detail().getByRole('button', { name: '保存纪念卡图片', exact: true }).click()
  await expect(detail().getByRole('status')).toContainText('已取消')
  await saveDialog(join(root, 'missing-parent', 'card.png'))
  await detail().getByRole('button', { name: '保存纪念卡图片', exact: true }).click()
  await expect(detail().getByRole('alert')).toContainText('仍保留')
  await saveDialog(png)
  await detail().getByRole('button', { name: '保存纪念卡图片', exact: true }).click()
  await expect(detail().getByRole('status')).toContainText('回读校验')
  await detail().getByRole('button', { name: '关闭窗口', exact: true }).click()
  await expect(
    page.getByRole('article', { name: '纪念卡：今天终于弄懂了合并报表', exact: true }),
  ).toBeVisible()
  await page.screenshot({ path: join(dir, 'timeline-desktop.png'), fullPage: true })
  expect(await Promise.all(tables.map((t) => rewardRows(page, t)))).toEqual(before)
  const json = join(dir, 'full-backup.json')
  await saveDialog(json)
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await page.getByRole('button', { name: '导出完整 JSON', exact: true }).click()
  await expect(page.locator('.backup-result')).toContainText('已导出')
  const backup = await inspectBackup(await parseBackup(await readFile(json, 'utf8')))
  expect(backup.data.rewardMemories).toHaveLength(1)
  expect(backup.data.rewardMilestones[0].pool).toBeNull()
  await album()
  await page.getByRole('button', { name: '编辑这张纪念卡', exact: true }).click()
  const edit = page.getByRole('dialog', { name: '编辑纪念卡', exact: true })
  await edit.getByLabel('纪念标题', { exact: true }).fill('改成新的标题')
  await edit.getByRole('button', { name: '保存纪念卡', exact: true }).click()
  await expect(detail()).toContainText('改成新的标题')
  await detail().getByRole('button', { name: '关闭窗口', exact: true }).click()
  await app.close()
  await launch(profile)
  await album()
  await expect(
    page.getByRole('article', { name: '纪念卡：改成新的标题', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await app.evaluate(({ dialog }, file) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] })
  }, json)
  await page.getByRole('button', { name: '选择 JSON 预检', exact: true }).click()
  await page.getByLabel('确认整体替换当前数据', { exact: true }).check()
  await page.getByRole('button', { name: '先备份，再恢复', exact: true }).click()
  await expect(page.locator('.backup-result')).toContainText('完整恢复成功')
  await album()
  await expect(
    page.getByRole('article', { name: '纪念卡：今天终于弄懂了合并报表', exact: true }),
  ).toBeVisible()
  expect(await rewardRows(page, 'rewardMemories')).toEqual(backup.data.rewardMemories)
  await writeFile(
    join(dir, 'main-verification.json'),
    JSON.stringify(
      {
        passed: true,
        created: true,
        edited: true,
        pngDecoded: true,
        cancelHarmless: true,
        exportFailureRetried: true,
        fullBackupValidated: true,
        reopened: true,
        restored: true,
        noCoinOrLearningEffects: true,
        formalDataUsed: false,
      },
      null,
      2,
    ),
  )
})

test('card save failure retains the complete draft and retry writes exactly once', async () => {
  await launch('memories-v1-failure-' + Date.now())
  await album()
  await draft('第一次给自己写鼓励')
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore['put']>) {
      if (this.name === 'rewardMemories') {
        IDBObjectStore.prototype.put = original
        throw new DOMException('纪念卡测试保存失败', 'QuotaExceededError')
      }
      return original.apply(this, args)
    }
  })
  await editor().getByRole('button', { name: '保存纪念卡', exact: true }).click()
  await expect(editor().getByRole('alert')).toContainText('纪念卡测试保存失败')
  await expect(editor().getByLabel('纪念标题', { exact: true })).toHaveValue('第一次给自己写鼓励')
  await expect(editor().getByLabel('纪念伙伴', { exact: true })).toHaveValue('panda')
  expect(await rewardRows(page, 'rewardMemories')).toEqual([])
  expect(await rewardRows(page, 'rewardMilestones')).toEqual([])
  await editor().getByRole('button', { name: '保存纪念卡', exact: true }).click()
  await expect(detail()).toContainText('第一次给自己写鼓励')
  expect(await rewardRows(page, 'rewardMemories')).toHaveLength(1)
  expect(await rewardRows(page, 'rewardMilestones')).toHaveLength(1)
  await writeFile(
    join(dir, 'failure-verification.json'),
    JSON.stringify(
      {
        passed: true,
        draftRetained: true,
        sourceRolledBack: true,
        retryExactlyOnce: true,
        formalDataUsed: false,
      },
      null,
      2,
    ),
  )
})

test('month timeline, search, year and origin filters, pagination and long details work in day/night at desktop and narrow widths', async () => {
  test.setTimeout(90000)
  await launch('memories-v1-layout-' + Date.now())
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('XiaokaoyaStudy')
        request.onsuccess = () => {
          const d = request.result,
            t = d.transaction(['rewardMemories', 'rewardMilestones'], 'readwrite')
          for (let i = 0; i < 15; i++) {
            const sourceId = 'personal-memory:' + crypto.randomUUID(),
              date = i === 0 ? '2025-12-01' : `2026-11-${String(i + 1).padStart(2, '0')}`,
              stamp = {
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                revision: 1,
              },
              title = i === 0 ? '去年的一小步' : i === 14 ? '留住这段长长的回忆' : '小小进步 ' + i
            t.objectStore('rewardMilestones').add({
              ...stamp,
              id: sourceId,
              kind: 'sticker',
              subjectId: null,
              cycleId: null,
              date,
              system: null,
              year: Number(date.slice(0, 4)),
              title,
              active: true,
              pool: null,
              claimedItemId: null,
            })
            t.objectStore('rewardMemories').add({
              ...stamp,
              id: 'memory:' + sourceId,
              sourceId,
              date,
              system: null,
              year: Number(date.slice(0, 4)),
              subject: '我的珍藏',
              title,
              companionId: 'panda',
              outfitId: 'free:panda:summer',
              backgroundId: 'free-bg:summer',
              outfitName: '竹竹 · 夏日',
              backgroundName: '夏日原有风景',
              text: i === 14 ? '写给认真学习的自己。🌷\n'.repeat(85) : '今天向前走了一小步。',
            })
          }
          t.oncomplete = () => {
            d.close()
            resolve()
          }
          t.onerror = () => reject(t.error)
        }
      }),
  )
  await page.reload()
  await album()
  await expect(page.locator('.reward-memory')).toHaveCount(12)
  await page.getByLabel('纪念册年度', { exact: true }).selectOption('2025')
  await expect(page.locator('.reward-memory')).toHaveCount(1)
  await page.getByLabel('纪念册年度', { exact: true }).selectOption('all')
  await page.getByLabel('纪念关键词', { exact: true }).fill('去年的')
  await expect(page.locator('.reward-memory')).toHaveCount(1)
  await page.getByLabel('纪念关键词', { exact: true }).fill('')
  await page.getByLabel('纪念来源', { exact: true }).selectOption('automatic')
  await expect(page.getByRole('heading', { name: '没有找到这一段回忆' })).toBeVisible()
  await page.getByRole('button', { name: '清除筛选', exact: true }).click()
  await page.getByRole('button', { name: '下一页', exact: true }).click()
  await expect(page.locator('.reward-memory')).toHaveCount(3)
  await page.getByRole('button', { name: '上一页', exact: true }).click()
  for (const [width, mode, season] of [
    [1440, '白天', 'summer'],
    [420, '夜间', 'winter'],
  ] as const) {
    await app.evaluate(
      ({ BrowserWindow }, width) => BrowserWindow.getAllWindows()[0].setContentSize(width, 1000),
      width,
    )
    await page.getByLabel('季节主题', { exact: true }).selectOption(season)
    await page.getByRole('button', { name: mode, exact: true }).click()
    await page.screenshot({ path: join(dir, `timeline-${width}.png`), fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
      true,
    )
    await page
      .getByRole('article', { name: '纪念卡：留住这段长长的回忆', exact: true })
      .getByRole('button', { name: '翻开这张纪念', exact: true })
      .click()
    await detail().screenshot({ path: join(dir, `long-detail-${width}.png`) })
    await expect(
      detail().getByRole('button', { name: '保存纪念卡图片', exact: true }),
    ).toBeInViewport()
      await detail().locator('.memory-detail').evaluate(el => {el.scrollTop=el.scrollHeight})
      await expect(detail().locator('.memory-detail > small')).toBeInViewport()
      const textBounds=await detail().locator('.memory-full-text').boundingBox(), actionsBounds=await detail().locator('.memory-detail-actions').boundingBox()
      expect(textBounds!.y+textBounds!.height).toBeLessThanOrEqual(actionsBounds!.y)
      await detail().screenshot({path:join(dir,`long-detail-end-${width}.png`)})
    await detail().getByRole('button', { name: '关闭窗口', exact: true }).click()
  }
  await writeFile(
    join(dir, 'layout-verification.json'),
    JSON.stringify(
      {
        passed: true,
        filters: true,
        pagination: true,
        longText: true,
        narrowWidth: 420,
        dayNight: true,
        formalDataUsed: false,
      },
      null,
      2,
    ),
  )
})
