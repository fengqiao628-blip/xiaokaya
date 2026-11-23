import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { SPRING_PREVIEW_LABEL, SPRING_PREVIEW_ID } from '../src/appearance/preview.ts'

// A reusable review window. This development-only profile cannot reach installed user data.
const root = resolve(import.meta.dirname, '..')
const landing = process.argv.find((arg) => arg.startsWith('--page='))?.slice('--page='.length)
if (landing && !['overview', 'companions', 'diary', 'rewards'].includes(landing))
  throw new Error('Unknown preview page')
const season = process.argv.find((arg) => arg.startsWith('--season='))?.slice('--season='.length)
if (season && !['spring', 'summer', 'autumn', 'winter'].includes(season))
  throw new Error('Unknown preview season')
const reuseProfile = process.argv
  .find((arg) => arg.startsWith('--profile='))
  ?.slice('--profile='.length)
const profile = reuseProfile ?? `spring-sample-review-${SPRING_PREVIEW_ID}`
if (!/^spring-sample-review-[a-zA-Z0-9-]+$/.test(profile))
  throw new Error('Expected an isolated spring review profile')
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([k, v]) => k !== 'ELECTRON_RUN_AS_NODE' && k !== 'ELECTRON_RENDERER_URL' && v !== undefined,
  ),
)
const app = await electron.launch({
  executablePath: electronPath,
  args: [root],
  env: { ...env, XIAOKAOYA_E2E_PROFILE: profile },
})
try {
  const page = await app.firstWindow()
  await page.getByRole('heading', { name: '今天，也向前一小步。' }).waitFor()
  const info = await page.evaluate(() => window.desktop.getInfo())
  if (info.environment !== 'test' || info.userData !== resolve(root, '.runtime/e2e', profile))
    throw new Error('Review profile isolation failed')
  const records = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open('XiaokaoyaStudy')
          r.onerror = () => reject(r.error)
          r.onsuccess = () => {
            const db = r.result,
              names = ['tasks', 'focusTimers', 'studySessions', 'timeSegments']
            const tx = db.transaction(names, 'readonly'),
              result = {}
            for (const name of names) {
              const read = tx.objectStore(name).getAll()
              read.onsuccess = () => {
                result[name] = read.result
              }
            }
            tx.oncomplete = () => {
              db.close()
              resolve(result)
            }
            tx.onerror = () => {
              db.close()
              reject(tx.error)
            }
          }
        }),
    )
  const before = reuseProfile ? JSON.stringify(await records()) : null
  await app.evaluate(
    ({ BrowserWindow }, label) =>
      BrowserWindow.getAllWindows()[0].setTitle(`小考鸭 · ${label}（独立体验数据）`),
    SPRING_PREVIEW_LABEL,
  )
  if (!reuseProfile) {
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    await page.getByRole('button', { name: '选择小狗布丁', exact: true }).click()
    await page.getByLabel('伙伴动画偏好').selectOption('on')
    await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    if (await page.getByRole('button', { name: '选择我的科目', exact: true }).isVisible()) {
      await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
      await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
      await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
    }
    const title = '读完会计第一章'
    if (
      !(await page.getByRole('button', { name: `开始学习：${title}`, exact: true }).isVisible())
    ) {
      await page.getByRole('button', { name: '新建学习任务', exact: true }).click()
      await page.getByLabel('任务内容', { exact: true }).fill(title)
      await page.getByRole('button', { name: '保存学习任务', exact: true }).click()
    }
    await page.getByRole('button', { name: '白天', exact: true }).click()
  } else {
    // Reopen the same review data without resetting its companion, settings or pending timer.
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
  }
  if (season) await page.getByLabel('季节主题', { exact: true }).selectOption(season)
  if (landing === 'overview')
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
  if (landing === 'diary') await page.getByRole('button', { name: '学习日记', exact: true }).click()
  if (landing === 'rewards')
    await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  const recordsPreserved = before === null || before === JSON.stringify(await records())
  if (!recordsPreserved) throw new Error('Review launch changed existing learning records')
  await mkdir(resolve(root, '.runtime/spring-sample'), { recursive: true })
  await writeFile(
    resolve(root, '.runtime/spring-sample/review-ready.json'),
    JSON.stringify(
      {
        readyAt: new Date().toISOString(),
        previewRevision: SPRING_PREVIEW_ID,
        season: await page.getByLabel('季节主题', { exact: true }).inputValue(),
        page: landing ?? 'companions',
        recordsPreserved,
        ...info,
      },
      null,
      2,
    ),
  )
  console.log('季节主题已就绪，窗口使用独立体验数据。关闭窗口即可结束预览。')
  console.log(info.userData)
  await new Promise((resolve) => app.once('close', resolve))
} finally {
  await app.close().catch(() => {})
}
