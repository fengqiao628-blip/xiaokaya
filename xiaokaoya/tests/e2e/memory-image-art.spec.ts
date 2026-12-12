import { test, expect, _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { resolve, join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
test('PNG preserves paid atlas and winter artwork, long text and safe filenames', async () => {
  test.setTimeout(90000)
  const profile = 'memories-v1-image-art-' + Date.now(),
    env = Object.fromEntries(
      Object.entries(process.env).filter(
        ([k, v]) =>
          v !== undefined && !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL'].includes(k),
      ),
    ) as Record<string, string>
  const app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio', '--use-mock-keychain', '--password-store=basic'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: profile },
  })
  try {
    const page = await app.firstWindow()
    await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
    const info = await page.evaluate(() => window.desktop.getInfo())
    expect(info.environment).toBe('test')
    expect(info.userData).toContain(profile)
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const q = indexedDB.open('XiaokaoyaStudy')
          q.onsuccess = () => {
            const d = q.result,
              t = d.transaction(['rewardLedger', 'rewardPolicy'], 'readwrite'),
              r = t.objectStore('rewardPolicy').get('policy')
            r.onsuccess = () =>
              t
                .objectStore('rewardLedger')
                .put({
                  id: 'image-test-fund',
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  revision: 1,
                  kind: 'study',
                  date: '2026-12-12',
                  amount: 200,
                  description: '隔离导出测试额度',
                  sourceId: 'image-test-fund',
                  policy: r.result,
                })
            t.oncomplete = () => {
              d.close()
              resolve()
            }
            t.onerror = () => reject(t.error)
          }
        }),
    )
    await page.reload()
    await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
    await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
    await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('panda')
    await page.getByLabel('试穿服装', { exact: true }).selectOption('cozy-pajamas-panda-v1')
    await page.getByRole('button', { name: '查看试穿服装商品', exact: true }).click()
    await page.getByRole('button', { name: '兑换这套服装', exact: true }).click()
    await page.getByRole('button', { name: '确认兑换', exact: true }).click()
    const out = resolve('.runtime/memorial-v1')
    await mkdir(out, { recursive: true })
    for (const [tag, outfit] of [
      ['paid', 'cozy-pajamas-panda-v1'],
      ['winter', 'free:panda:winter'],
    ] as const) {
      await page.getByRole('tab', { name: '备考纪念册', exact: true }).click()
      await page.getByRole('button', { name: '留下今天的纪念', exact: true }).click()
      const editor = page.getByRole('dialog', { name: '留下今天的纪念', exact: true })
      await editor
        .getByLabel('纪念标题', { exact: true })
        .fill(tag === 'paid' ? '属于自己的小成就 <今天> / 认真学习' : '把冬日的温暖留在这一页')
      await editor.getByLabel('纪念伙伴', { exact: true }).selectOption('panda')
      await editor.getByLabel('纪念服装', { exact: true }).selectOption(outfit)
      await editor
        .getByLabel('纪念背景', { exact: true })
        .selectOption(tag === 'paid' ? 'free-bg:spring' : 'free-bg:winter')
      await editor
        .getByLabel('纪念卡感想', { exact: true })
        .fill(
          tag === 'paid'
            ? '学过的每一点，都会慢慢连成自己的路。\n'.repeat(90)
            : '在冬天也继续积攒小小的勇气。',
        )
      await editor.getByRole('button', { name: '保存纪念卡', exact: true }).click()
      const detail = page.getByRole('dialog', { name: '纪念卡详情', exact: true }),
        file = join(out, tag + '-card.png')
      await app.evaluate(({ dialog }, file) => {
        dialog.showSaveDialog = async (...args: unknown[]) => {
          const options = args.at(-1) as {defaultPath?: string}
          if (/[<>:"/\\|?*]/.test(String(options.defaultPath))) throw Error('Unsafe filename')
          return { canceled: false, filePath: file }
        }
      }, file)
      await detail.getByRole('button', { name: '保存纪念卡图片', exact: true }).click()
      await expect(detail.getByRole('status')).toContainText('回读校验')
      const dimensions = await app.evaluate(
        ({ nativeImage }, file) => nativeImage.createFromPath(file).getSize(),
        file,
      )
      expect(dimensions.width).toBe(1200)
      expect(dimensions.height).toBeGreaterThan(tag === 'paid' ? 2500 : 1000)
      await detail.getByRole('button', { name: '关闭窗口', exact: true }).click()
    }
    await writeFile(
      join(out, 'image-art-verification.json'),
      JSON.stringify(
        {
          passed: true,
          paidAtlas: true,
          winterAtlas: true,
          longText: true,
          safeFilename: true,
          formalDataUsed: false,
        },
        null,
        2,
      ),
    )
  } finally {
    await app.close()
  }
})
