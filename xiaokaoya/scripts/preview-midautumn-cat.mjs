import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..'),
  profile = 'midautumn-cat-preview-published',
  states = { idle: '陪伴', study: '学习', rest: '休息', celebrate: '结束' },
  state = process.argv.find((x) => x.startsWith('--state='))?.slice(8) ?? 'idle',
  env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key, value]) =>
        !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL', 'XIAOKAOYA_REWARD_TRYON'].includes(
          key,
        ) && value !== undefined,
    ),
  )
if (!Object.hasOwn(states, state)) throw Error('Unknown preview state')
const app = await electron.launch({
  executablePath: electronPath,
  args: [root, '--mute-audio'],
  env: { ...env, XIAOKAOYA_E2E_PROFILE: profile },
})
try {
  const page = await app.firstWindow()
  await page.getByRole('heading', { name: '今天，也向前一小步。' }).waitFor()
  const info = await page.evaluate(() => window.desktop.getInfo())
  if (
    info.environment !== 'test' ||
    info.userData !== resolve(root, '.runtime/e2e', profile) ||
    page.url() !== 'app://xiaokaoya/'
  )
    throw Error('Candidate preview profile isolation failed')
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('cat')
  await page.getByLabel('商品上架状态', { exact: true }).selectOption('ready')
  await page.getByRole('button', { name: '预览奶糖 · 中秋赏月 · 玉兔花灯', exact: true }).click()
  await page.getByRole('button', { name: states[state], exact: true }).click()
  await page.evaluate(() => {
    const banner = document.createElement('div')
    banner.textContent = '奶糖玉兔花灯 · 已正式上架 · 此窗口使用独立体验资料'
    banner.style.cssText =
      'position:fixed;bottom:8px;left:8px;z-index:10000;padding:7px 12px;border-radius:8px;background:#5b2936;color:white;font:13px sans-serif;pointer-events:none'
    document.body.append(banner)
  })
  await app.evaluate(({ BrowserWindow, screen }) => {
    const w = BrowserWindow.getAllWindows()[0],
      area = screen.getPrimaryDisplay().workAreaSize
    w.setTitle('小考鸭 · 奶糖玉兔花灯（已上架·独立体验）')
    w.setContentSize(Math.min(1440, area.width - 60), Math.min(1000, area.height - 60))
    w.center()
    w.show()
  })
  await page.locator('.reward-detail .reward-scene').scrollIntoViewIfNeeded()
  const report = {
    profile,
    environment: info.environment,
    userData: info.userData,
    id: 'midautumn-cat-naitang-v2',
    companionId: 'cat',
    price: 150,
    ready: true,
    purchasable: true,
    state,
    title: '小考鸭 · 奶糖玉兔花灯（已上架·独立体验）',
  }
  await mkdir(resolve(root, '.runtime/midautumn-cat-hand-v4'), { recursive: true })
  await writeFile(
    resolve(root, '.runtime/midautumn-cat-hand-v4/preview-window.json'),
    JSON.stringify(report, null, 2),
  )
  console.log(JSON.stringify(report))
  process.stdin.on('data', (data) => {
    if (data.toString().trim() === 'q') void app.close().catch(() => {})
  })
  await new Promise((resolve) => app.once('close', resolve))
} finally {
  await app.close().catch(() => {})
}
