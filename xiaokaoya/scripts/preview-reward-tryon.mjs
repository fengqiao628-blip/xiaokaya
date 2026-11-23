import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { todayKey, shiftDate } from '../src/domain/dates.ts'

const root = resolve(import.meta.dirname, '..')
const profile = 'stars-tryon-local-v1'
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key, value]) =>
      !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL'].includes(key) && value !== undefined,
  ),
)
const app = await electron.launch({
  executablePath: electronPath,
  args: [root, '--mute-audio'],
  env: { ...env, XIAOKAOYA_E2E_PROFILE: profile, XIAOKAOYA_REWARD_TRYON: 'stars-v1' },
})
try {
  const page = await app.firstWindow()
  await page.getByRole('heading', { name: '今天，也向前一小步。' }).waitFor()
  const info = await page.evaluate(() => window.desktop.getInfo())
  if (
    info.environment !== 'test' ||
    info.rewardArtVariant !== 'stars-v1' ||
    info.userData !== resolve(root, '.runtime/e2e', profile)
  )
    throw Error('Local try-on profile or build identity mismatch; build current source first')
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0]
    w.setTitle('小考鸭 · 新版星星睡衣本地试穿（独立测试数据）')
    w.setContentSize(1440, 1000)
  })
  const counts = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const q = indexedDB.open('XiaokaoyaStudy')
        q.onerror = () => reject(q.error)
        q.onsuccess = () => {
          const d = q.result,
            tables = ['cycles', 'studySessions', 'rewardLedger']
          const t = d.transaction(tables, 'readonly'),
            result = []
          for (const name of tables) {
            const count = t.objectStore(name).count()
            count.onsuccess = () => result.push(count.result)
          }
          t.oncomplete = () => {
            d.close()
            resolve(result)
          }
        }
      }),
  )
  // Seed only a pristine dedicated demo through real learning writes. No rule changes or real data.
  if (counts.every((n) => n === 0)) {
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
      await page
        .getByRole('form', { name: '手动记录实际学习', exact: true })
        .waitFor({ state: 'detached' })
    }
  }
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await page
    .locator('.reward-detail .pet-picture[data-asset="./rewards/tryon/pajamas-duck-tryon-v1.png"]')
    .waitFor()
  await mkdir(resolve(root, '.runtime/rewards-tryon-r19'), { recursive: true })
  await writeFile(
    resolve(root, '.runtime/rewards-tryon-r19/local-preview.json'),
    JSON.stringify({ profile, ...info }, null, 2),
  )
  console.log(
    JSON.stringify({
      title: '新版星星睡衣本地试穿',
      profile,
      environment: info.environment,
      testCoins: await page.locator('.reward-balance strong').textContent(),
    }),
  )
  await new Promise((resolve) => app.once('close', resolve))
} finally {
  await app.close().catch(() => {})
}
