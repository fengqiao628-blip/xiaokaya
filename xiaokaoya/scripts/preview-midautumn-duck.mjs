import { _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { startDuckTrialServer } from './midautumn-duck-trial.mjs'

const root = resolve(import.meta.dirname, '..'),
  states = { idle: '陪伴', study: '学习', rest: '休息', celebrate: '结束' },
  requestedState = process.argv.find((arg) => arg.startsWith('--state='))?.slice(8) ?? 'study',
  profile = 'midautumn-duck-preview-v2',
  { server, url } = await startDuckTrialServer(),
  env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key, value]) =>
        !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL', 'XIAOKAOYA_REWARD_TRYON'].includes(
          key,
        ) && value !== undefined,
    ),
  )
let app
try {
  if (!Object.hasOwn(states, requestedState)) throw Error('Unknown preview state')
  app = await electron.launch({
    executablePath: electronPath,
    args: [root, '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: profile, ELECTRON_RENDERER_URL: url },
  })
  const page = await app.firstWindow()
  await page.getByRole('heading', { name: '今天，也向前一小步。' }).waitFor()
  const info = await page.evaluate(() => window.desktop.getInfo())
  if (info.environment !== 'test' || info.userData !== resolve(root, '.runtime/e2e', profile))
    throw Error('Trial profile isolation failed')
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('duck')
  await page.getByLabel('商品上架状态', { exact: true }).selectOption('all')
  await page.getByRole('button', { name: '预览阿鸭 · 中秋赏月 · 捧月饼', exact: true }).click()
  await page.getByRole('button', { name: states[requestedState], exact: true }).click()
  await app.evaluate(({ BrowserWindow, screen }) => {
    const w = BrowserWindow.getAllWindows()[0],
      area = screen.getPrimaryDisplay().workAreaSize
    w.setTitle('小考鸭 · 阿鸭中秋服装（已上架·独立体验资料）')
    w.setContentSize(Math.min(1440, area.width - 60), Math.min(1000, area.height - 60))
    w.center()
    w.show()
  })
  await page.locator('.reward-detail .reward-scene').scrollIntoViewIfNeeded()
  console.log(
    JSON.stringify({
      profile,
      environment: info.environment,
      ready: true,
      purchasable: true,
      previewState: requestedState,
      title: '阿鸭中秋服装（已上架·独立体验资料）',
    }),
  )
  await new Promise((resolve) => app.once('close', resolve))
} finally {
  await app?.close().catch(() => {})
  await server.close()
}
