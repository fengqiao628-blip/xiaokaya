import {
  test,
  expect,
  _electron as electron,
  type ElectronApplication,
  type Page,
} from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { parseBackup, inspectBackup } from '../../src/shared/backup'
let app: ElectronApplication, page: Page
const dir = '.runtime/diary-r16'
async function open() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k, v]) => k !== 'ELECTRON_RUN_AS_NODE' && k !== 'ELECTRON_RENDERER_URL' && v !== undefined,
    ),
  ) as Record<string, string>
  app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: 'diary-' + Date.now() },
  })
  page = await app.firstWindow()
  await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
  expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
  await app.context().setOffline(true)
  await page.getByRole('button', { name: '学习日记', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: '学习日记', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByLabel('日记正文', { exact: true })).toBeVisible()
}
const saved = () => expect(page.locator('.diary-save-status')).toHaveText('已保存到本机')
test.afterEach(async () => {
  await app?.close().catch(() => {})
})

test('diary supports autosave, edit, search, outline, recycle/restore and complete backup without learning records', async () => {
  test.setTimeout(120000)
  await open()
  await mkdir(dir + '/shots', { recursive: true })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.getByLabel('日记标题', { exact: true }).fill('理解矩阵的一天')
  await page.getByLabel('日记日期', { exact: true }).fill('2026-11-19')
  await page.getByRole('button', { name: '充实', exact: true }).click()
  await page
    .getByLabel('日记正文', { exact: true })
    .fill('今天学习了矩阵。\n  保留一点缩进 😊\n有收获，也有需要继续练习的地方。')
  await saved()
  await page.getByRole('button', { name: '新建日记', exact: true }).click()
  await page.getByLabel('日记标题', { exact: true }).fill('周末复盘')
  await page.getByLabel('日记日期', { exact: true }).fill('2026-11-15')
  await page.getByRole('button', { name: '插入学习复盘提纲', exact: true }).click()
  await expect(page.getByLabel('日记正文', { exact: true })).toHaveValue(/遇到的问题与心得/)
  await expect
    .poll(() =>
      page.getByLabel('日记正文', { exact: true }).evaluate((element: HTMLTextAreaElement) => ({
        firstPromptVisible: element.scrollTop === 0,
        caretAtFirstAnswer: element.selectionStart === element.value.indexOf('\n') + 1,
      })),
    )
    .toEqual({ firstPromptVisible: true, caretAtFirstAnswer: true })
  await page.getByRole('button', { name: '保存日记', exact: true }).click()
  await saved()
  await page.getByLabel('搜索日记', { exact: true }).fill('矩阵')
  await expect(page.locator('.diary-list-entry')).toHaveCount(1)
  await page.getByRole('button', { name: '打开日记：理解矩阵的一天', exact: true }).click()
  await expect(page.getByRole('button', { name: '充实', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByLabel('日记正文', { exact: true })).toHaveValue(/  保留一点缩进 😊/)
  await page.getByLabel('筛选日记日期', { exact: true }).fill('2026-11-15')
  await expect(page.getByText('没有找到匹配的日记', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '清除筛选', exact: true }).click()
  await page.getByRole('button', { name: '移入回收站', exact: true }).click()
  await page.getByRole('button', { name: '确认移入回收站', exact: true }).click()
  await expect(page.locator('.diary-list-entry')).toHaveCount(1)
  await page.getByRole('button', { name: /^回收站/ }).click()
  await page.getByRole('button', { name: '打开日记：理解矩阵的一天', exact: true }).click()
  await expect(page.getByLabel('日记正文', { exact: true })).toBeDisabled()
  await page.getByRole('button', { name: '恢复日记', exact: true }).click()
  await expect(page.getByLabel('日记正文', { exact: true })).toBeEnabled()
  await expect(page.locator('.diary-list-entry')).toHaveCount(2)
  await page.getByLabel('日记正文', { exact: true }).fill('最后的矩阵心得\n换页后仍然保留。')
  await page.getByRole('button', { name: '学习总览', exact: true }).click()
  await page.getByRole('button', { name: '学习日记', exact: true }).click()
  await expect(page.getByLabel('日记正文', { exact: true })).toHaveValue(
    '最后的矩阵心得\n换页后仍然保留。',
  )
  await saved()
  const file = resolve(dir + '/diary-export.json')
  await app.evaluate(({ dialog }, file) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: file })
  }, file)
  await page.getByRole('button', { name: '数据与备份', exact: true }).click()
  await page.getByRole('button', { name: '导出完整 JSON', exact: true }).click()
  await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
  const checked = await inspectBackup(await parseBackup(await readFile(file, 'utf8')))
  expect(checked.data.diaryEntries).toHaveLength(2)
  expect(checked.data.studySessions).toHaveLength(0)
  expect(checked.data.tasks).toHaveLength(0)
  expect(checked.data.diaryEntries.some((r) => String(r.content).includes('最后的矩阵心得'))).toBe(
    true,
  )
  await page.getByRole('button', { name: '学习日记', exact: true }).click()
  for (const width of [1440, 390])
    for (const mode of ['day', 'night']) {
      await app.evaluate(({ BrowserWindow }, width) => {
        const w = BrowserWindow.getAllWindows()[0]
        w.setMinimumSize(320, 400)
        w.setContentSize(width, 1000)
      }, width)
      await page.setViewportSize({ width, height: 1000 })
      await page.getByLabel('季节主题', { exact: true }).selectOption('winter')
      await page
        .getByRole('button', { name: mode === 'day' ? '白天' : '夜间', exact: true })
        .click()
      await expect(page.getByLabel('日记正文', { exact: true })).toBeVisible()
      await page.waitForTimeout(280)
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
        false,
      )
      await page.screenshot({ path: dir + '/shots/' + mode + '-' + width + '.png', fullPage: true })
      if (width === 1440) {
        const snapshot = await page.evaluate(() => {
          const clone = document.documentElement.cloneNode(true) as HTMLElement
          clone.querySelectorAll('script').forEach((n) => n.remove())
          const original = document.querySelectorAll<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
          >('input,textarea,select')
          clone
            .querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
              'input,textarea,select',
            )
            .forEach((n, i) => {
              if (n.tagName === 'TEXTAREA') n.textContent = original[i].value
              else n.setAttribute('value', original[i].value)
            })
          for (const n of clone.querySelectorAll('[src],[href]'))
            for (const attr of ['src', 'href']) {
              const value = n.getAttribute(attr)
              if (value?.startsWith('app://xiaokaoya/'))
                n.setAttribute(attr, '/out/renderer/' + value.slice('app://xiaokaoya/'.length))
              else if (value?.startsWith('./'))
                n.setAttribute(attr, '/out/renderer/' + value.slice(2))
            }
          return '<!doctype html>' + clone.outerHTML
        })
        await mkdir(dir + '/audit', { recursive: true })
        await writeFile(dir + '/audit/' + mode + '.html', snapshot)
      }
      if (width === 390) {
        await page.getByRole('button', { name: '日记列表', exact: true }).click()
        await expect(page.locator('.diary-master')).toBeVisible()
        await page.getByRole('button', { name: '打开日记：理解矩阵的一天', exact: true }).click()
      }
    }
  expect(errors).toEqual([])
  await writeFile(
    dir + '/e2e.json',
    JSON.stringify(
      {
        completeBackup: true,
        recordCount: checked.data.diaryEntries.length,
        learningRecordsUnchanged: true,
        errors,
      },
      null,
      2,
    ),
  )
})

test('immediate reload recovers the debounce draft and write failures retain text for a successful retry', async () => {
  await open()
  await page.getByLabel('日记标题', { exact: true }).fill('还没来得及保存')
  await page.getByLabel('日记正文', { exact: true }).fill('刚写下的一句话，立即重开也不要丢失。')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: '学习日记', exact: true }).click()
  await expect(page.getByLabel('日记正文', { exact: true })).toHaveValue(
    '刚写下的一句话，立即重开也不要丢失。',
  )
  await page.getByRole('button', { name: '保存日记', exact: true }).click()
  await saved()
  await page.evaluate(() => {
    const w = window as any
    w.__diaryPut = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args: any[]) {
      if (this.name === 'diaryEntries') throw new Error('模拟写入失败')
      return w.__diaryPut.apply(this, args)
    }
  })
  await page.getByLabel('日记正文', { exact: true }).fill('保存出错时，这段新写的心得也要保留。')
  await page.getByRole('button', { name: '保存日记', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: '模拟写入失败' })).toBeVisible()
  await expect(page.getByLabel('日记正文', { exact: true })).toHaveValue(
    '保存出错时，这段新写的心得也要保留。',
  )
  expect(
    await page.evaluate(
      () => Object.keys(localStorage).filter((k) => k.startsWith('xiaokaoya.diary-draft.')).length,
    ),
  ).toBe(1)
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = (window as any).__diaryPut
  })
  await page.getByRole('button', { name: '保存日记', exact: true }).click()
  await saved()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: '学习日记', exact: true }).click()
  await expect(page.getByLabel('日记正文', { exact: true })).toHaveValue(
    '保存出错时，这段新写的心得也要保留。',
  )
})
