import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const result = JSON.parse(
  await readFile(resolve(root, '.runtime/midautumn-rabbit-v2/flow-verification.json'), 'utf8'),
)
const profile = result.profile
if (
  !/^midautumn-flow-\d+$/.test(profile) ||
  !result.restartRestored ||
  !result.duplicateExchangeDebitedOnce
)
  throw Error('Run the isolated Mid-Autumn flow check before opening its review profile')
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key, value]) =>
      !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL', 'XIAOKAOYA_REWARD_TRYON'].includes(key) &&
      value !== undefined,
  ),
)
const app = await electron.launch({
  executablePath: electronPath,
  args: [root, '--mute-audio'],
  env: { ...env, XIAOKAOYA_E2E_PROFILE: profile },
})
try {
  const page = await app.firstWindow()
  await page.getByRole('heading', { name: '今天，也向前一小步。' }).waitFor()
  const info = await page.evaluate(() => window.desktop.getInfo())
  if (info.environment !== 'test' || info.userData !== resolve(root, '.runtime/e2e', profile))
    throw Error('Review profile isolation failed')
  await app.evaluate(({ BrowserWindow, screen }) => {
    const w = BrowserWindow.getAllWindows()[0],
      area = screen.getPrimaryDisplay().workAreaSize
    w.setTitle('小考鸭 · 糯糯中秋赏月（独立测试数据）')
    w.setContentSize(Math.min(1440, area.width - 60), Math.min(1000, area.height - 60))
    w.center()
    w.show()
  })
  await page.locator('.hero-pet>.companion-art[data-wardrobe="midautumn-rabbit-v2"]').waitFor()
  console.log(
    JSON.stringify({
      profile,
      environment: info.environment,
      title: '糯糯中秋赏月（独立测试数据）',
      outfit: '糯糯 · 中秋赏月 · 玉兔捣药',
    }),
  )
  await new Promise((resolve) => app.once('close', resolve))
} finally {
  await app.close().catch(() => {})
}
