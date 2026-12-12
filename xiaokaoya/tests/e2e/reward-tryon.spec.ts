import { test, expect, _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { seedLegacyRewardFixture, rewardRows } from './reward-legacy-fixtures'

let app: ElectronApplication, page: Page
async function launch(profile: string, variant = '') {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key, value]) =>
    value !== undefined && !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL', 'XIAOKAOYA_REWARD_TRYON'].includes(key),
  )) as Record<string, string>
  app = await electron.launch({ executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'], env: { ...env, XIAOKAOYA_E2E_PROFILE: profile, XIAOKAOYA_REWARD_TRYON: variant } })
  page = await app.firstWindow()
  await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
  expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
}
async function wardrobe() {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '搭配衣橱', exact: true }).click()
  await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('duck')
  await page.getByRole('button', { name: '预览阿鸭 · 星星睡衣', exact: true }).click()
}
async function states() {
  const scene = page.locator('.reward-detail .reward-scene')
  for (const [state, label] of Object.entries({ idle: '陪伴', study: '学习', rest: '休息', celebrate: '结束' })) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await scene.scrollIntoViewIfNeeded()
    await expect(scene.locator('.companion-art')).toHaveAttribute('data-state', state)
    const frame = await scene.locator('.reward-atlas > svg').getAttribute('data-frame')
    await expect.poll(() => scene.locator('.reward-atlas > svg').getAttribute('data-frame')).not.toBe(frame)
  }
}
test.afterEach(async () => { await app?.close().catch(() => {}) })

test('current shop preview animates all four states without changing ownership, wardrobe, preferences or learning', async () => {
  await launch('retired-stars-current-preview-' + Date.now())
  const tables = ['rewardLedger', 'rewardOwnership', 'rewardWardrobe', 'preferences', 'focusTimers', 'studySessions']
  const before = await Promise.all(tables.map(table => rewardRows(page, table)))
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await expect(page.locator('.reward-detail .companion-art')).toHaveAttribute('data-wardrobe', 'cozy-pajamas-duck-v1')
  await states()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const frame = page.locator('.reward-detail .reward-atlas > svg')
  await expect.poll(() => frame.getAttribute('data-frame')).toBe('0')
  await page.waitForTimeout(500)
  await expect(frame).toHaveAttribute('data-frame', '0')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => frame.getAttribute('data-frame')).not.toBe('0')
  expect(await Promise.all(tables.map(table => rewardRows(page, table)))).toEqual(before)
})

test('owned legacy outfit keeps four animated states across original and approved art variants without reappearing in the shop', async () => {
  test.setTimeout(90000)
  const profile = 'retired-stars-art-compatibility-' + Date.now()
  await launch(profile)
  await seedLegacyRewardFixture(page, true)
  const owned = await rewardRows(page, 'rewardOwnership'), ledger = await rewardRows(page, 'rewardLedger')
  for (const variant of ['', 'issued-v1', 'stars-v1']) {
    if (variant) { await app.close(); await launch(profile, variant) }
    await wardrobe()
    await states()
    await expect(page.locator('.reward-detail .pet-picture')).toHaveAttribute('data-asset',
      variant === 'issued-v1' ? './rewards/pajamas-duck-v1.png' : './rewards/tryon/pajamas-duck-tryon-v1.png')
    await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
    await expect(page.getByRole('button', { name: '预览阿鸭 · 星星睡衣', exact: true })).toHaveCount(0)
    expect(await rewardRows(page, 'rewardOwnership')).toEqual(owned)
    expect(await rewardRows(page, 'rewardLedger')).toEqual(ledger)
  }
})
