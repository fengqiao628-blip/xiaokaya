import { chromium, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { SPRING_PREVIEW_LABEL, SPRING_PREVIEW_ID } from '../src/appearance/preview.ts'

// Refresh an existing seasonal review window; never discard a live timer or form input.
const endpoint = process.argv[2]
const season = process.argv.find((arg) => arg.startsWith('--season='))?.slice('--season='.length)
if (season && !['spring', 'summer', 'autumn', 'winter'].includes(season))
  throw new Error('Unknown preview season')
const url = new URL(endpoint ?? '')
if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname))
  throw new Error('Expected a local review-window debugging endpoint')
const browser = await chromium.connectOverCDP(endpoint)
const page = browser
  .contexts()
  .flatMap((c) => c.pages())
  .find((p) => p.url().startsWith('app://xiaokaoya/'))
if (!page) throw new Error('Review renderer not found')
const info = await page.evaluate(() => window.desktop.getInfo())
if (info.environment !== 'test' || !/[\\/]spring-sample-review-[^\\/]+$/.test(info.userData))
  throw new Error('This tool can only refresh isolated spring review profiles')

async function records() {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('XiaokaoyaStudy')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result
          const names = ['tasks', 'focusTimers', 'studySessions', 'timeSegments'].filter((n) =>
            db.objectStoreNames.contains(n),
          )
          const tx = db.transaction(names, 'readonly')
          const result = {}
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
}
const before = await records()
// The companion page always shows a volume input. Only allow refreshing it
// when every draft preference matches the saved record; never discard edits.
const experienceDraftMatched = await page.evaluate(async () => {
  const form = document.querySelector('form[aria-label="保存体验偏好"]')
  if (!form) return false
  const saved = await new Promise((resolve, reject) => {
    const r = indexedDB.open('XiaokaoyaStudy')
    r.onerror = () => reject(r.error)
    r.onsuccess = () => {
      const db = r.result,
        tx = db.transaction('experienceSettings', 'readonly')
      const q = tx.objectStore('experienceSettings').get('experience')
      q.onsuccess = () => resolve(q.result)
      tx.oncomplete = () => db.close()
      tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
  if (!saved) return false
  const value = (label) => form.querySelector(`[aria-label="${label}"]`)?.value
  const checked = (label) => form.querySelector(`[aria-label="${label}"]`)?.checked
  return (
    Number(value('伙伴音量')) === Math.round(saved.volume * 100) &&
    checked('伙伴状态短音效') === saved.partnerSounds &&
    checked('倒计时到时提示音') === saved.dueSound &&
    value('伙伴动画偏好') === saved.motion &&
    value('每日一句偏好分类') === (saved.quoteCategory ?? '')
  )
})
const unsafe = await page.evaluate(
  (experienceDraftMatched) =>
    document.querySelectorAll('[role=dialog]').length > 0 ||
    document.querySelector('.saved-state')?.textContent.includes('正在保存') ||
    [
      ...document.querySelectorAll(
        'textarea,input:not([type=date]):not([type=checkbox]):not([type=radio])',
      ),
    ].some(
      (el) =>
        el.getBoundingClientRect().height > 0 &&
        !(
          experienceDraftMatched &&
          el.getAttribute('aria-label') === '伙伴音量' &&
          el.closest('form[aria-label="保存体验偏好"]')
        ),
    ),
  experienceDraftMatched,
)
if (unsafe || before.focusTimers.some((t) => t.status === 'running'))
  throw new Error('Review window has an open form or running timer; refresh was not performed')

if (process.argv.includes('--close-for-update')) {
  await mkdir('.runtime/summer-production-r7', { recursive: true })
  await writeFile(
    '.runtime/summer-production-r7/before-review-restart.json',
    JSON.stringify({ info, records: before, experienceDraftMatched }, null, 2),
  )
  const closed = page.waitForEvent('close', { timeout: 10000 })
  await page.close({ runBeforeUnload: true })
  await closed
  console.log(
    'Closed the isolated review window after confirming saved input and no running timer.',
  )
  process.exit(0)
}

await page.reload({ waitUntil: 'domcontentloaded' })
await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
await expect(
  page.locator(
    '.spring-canopy:not(.autumn-canopy) img,.summer-scenery-image,.autumn-scenery-image,.winter-scenery-image',
  ),
).toBeVisible()
await expect(page.getByLabel('当前预览版本')).toHaveText(SPRING_PREVIEW_LABEL)
if (season) await page.getByLabel('季节主题', { exact: true }).selectOption(season)
await expect
  .poll(() =>
    page.evaluate(() =>
      [...document.styleSheets].some((s) =>
        [...s.cssRules].some((r) => r.cssText.includes('dog-sleep-z-float')),
      ),
    ),
  )
  .toBe(true)
const after = await records()
expect(after).toEqual(before)
await page.evaluate((label) => {
  document.title = `小考鸭 · ${label} · 已原位更新`
  window.scrollTo(0, 0)
}, SPRING_PREVIEW_LABEL)
const windowVisible = await page.evaluate(
  async () =>
    !document.hidden && (await (window.desktop.visibility?.isVisible() ?? Promise.resolve(true))),
)
if (windowVisible) {
  await expect(page.locator('.hero-pet > .companion-art')).toHaveAttribute(
    'data-animation-paused',
    'false',
  )
  const visible = () =>
    page.locator('.hero-pet .dog-frame,.hero-pet .winter-frame').evaluateAll((frames) =>
      frames
        .filter((f) => Number(getComputedStyle(f).opacity) > 0.9)
        .map((f) => f.getAttribute('data-frame'))
        .join(','),
    )
  const first = await visible()
  await expect.poll(visible).not.toBe(first)
}
const revision = await page.evaluate(() => ({
  title: document.title,
  styles: [...document.styleSheets].map((s) => s.href),
  sleepAnimationLoaded: [...document.styleSheets].some((s) =>
    [...s.cssRules].some((r) => r.cssText.includes('dog-sleep-z-float')),
  ),
  renderer: document.querySelector('.hero-pet > .companion-art')?.getAttribute('data-renderer'),
}))
await mkdir('.runtime/spring-live-debug', { recursive: true })
const screenshotCaptured =
  windowVisible &&
  (await page
    .screenshot({ path: '.runtime/spring-live-debug/updated-current-window.png', timeout: 5000 })
    .then(
      () => true,
      () => false,
    ))
await writeFile(
  '.runtime/spring-live-debug/refresh-result.json',
  JSON.stringify(
    {
      ...revision,
      previewRevision: SPRING_PREVIEW_ID,
      windowVisible,
      screenshotCaptured,
      userData: info.userData,
      recordsPreserved: true,
      experienceDraftMatched,
      recordHashes: Object.fromEntries(
        Object.entries(after).map(([name, rows]) => [
          name,
          createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
        ]),
      ),
    },
    null,
    2,
  ),
)
console.log(JSON.stringify({ ...revision, recordsPreserved: true }, null, 2))
// Disconnect only. Closing this Browser instance would close the user's review app.
process.exit(0)
