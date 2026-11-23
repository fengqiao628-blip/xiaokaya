import { test, expect, _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'

test('season changes preserve a live and paused timer, with independent effects and persisted appearance', async () => {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k, v]) => k !== 'ELECTRON_RUN_AS_NODE' && v !== undefined),
  ) as Record<string, string>
  const app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: `season-switch-${Date.now()}` },
  })
  try {
    const page = await app.firstWindow()
    await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
    expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
    await app.context().setOffline(true)
    const snapshot = () =>
      page.evaluate(
        () =>
          new Promise<Record<string, any[]>>((resolve) => {
            const r = indexedDB.open('XiaokaoyaStudy')
            r.onsuccess = () => {
              const d = r.result,
                names = ['tasks', 'focusTimers', 'studySessions', 'timeSegments'],
                tx = d.transaction(names, 'readonly'),
                result: Record<string, any[]> = {}
              for (const name of names) {
                const q = tx.objectStore(name).getAll()
                q.onsuccess = () => {
                  result[name] = q.result
                }
              }
              tx.oncomplete = () => {
                d.close()
                resolve(result)
              }
            }
          }),
      )
    const theme = page.getByLabel('季节主题', { exact: true })
    await page.getByRole('button', { name: '飘落花瓣', exact: true }).click()
    await theme.selectOption('summer')
    await expect(page.locator('.summer-wavefront')).toHaveCount(3)
    await page.getByRole('button', { name: '海浪动效', exact: true }).click()
    await theme.selectOption('spring')
    await expect(page.getByRole('button', { name: '飘落花瓣', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    await page.getByRole('button', { name: '飘落花瓣', exact: true }).click()
    await theme.selectOption('summer')
    await expect(page.getByRole('button', { name: '海浪动效', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    await page.getByRole('button', { name: '夜间', exact: true }).click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(theme).toHaveValue('summer')
    await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'night')
    await expect(page.getByRole('button', { name: '海浪动效', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    const empty = await snapshot()
    expect(Object.values(empty).every((rows) => rows.length === 0)).toBe(true)
    await theme.selectOption('winter')
    await expect(page.locator('.winter-scenery-image')).toBeVisible()
    await page.getByRole('button', { name: '新岁飘雪与夜间烟花', exact: true }).click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(theme).toHaveValue('winter')
    await expect(
      page.getByRole('button', { name: '新岁飘雪与夜间烟花', exact: true }),
    ).toHaveAttribute('aria-pressed', 'false')
    await theme.selectOption('autumn')
    await expect(page.locator('.autumn-leaf')).toHaveCount(24)
    await page.getByRole('button', { name: '飘落枫叶', exact: true }).click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(theme).toHaveValue('autumn')
    await expect(page.getByRole('button', { name: '飘落枫叶', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    await theme.selectOption('spring')
    await expect(page.getByRole('button', { name: '飘落花瓣', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await theme.selectOption('summer')
    await expect(page.getByRole('button', { name: '海浪动效', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    await page.getByRole('button', { name: '选择小狗布丁', exact: true }).click()
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
    await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
    await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
    await page.getByRole('button', { name: '新建学习任务', exact: true }).click()
    await page.getByLabel('任务内容', { exact: true }).fill('海风下读完一页')
    await page.getByRole('button', { name: '保存学习任务', exact: true }).click()
    await page.getByRole('button', { name: '开始今天的学习', exact: true }).click()
    const panel = page.getByRole('dialog', { name: '学习陪伴倒计时', exact: true })
    await panel.getByLabel('倒计时分钟', { exact: true }).fill('10')
    await panel.getByRole('button', { name: '开始学习', exact: true }).click()
    const pet = page.locator('.hero-pet > .companion-art')
    await expect(pet).toHaveAttribute('data-state', 'study')
    await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
    const running = await snapshot()
    expect(running.focusTimers[0].status).toBe('running')
    await theme.selectOption('winter')
    await expect(pet).toHaveAttribute('data-wardrobe', 'winter')
    await expect(pet).toHaveAttribute('data-state', 'study')
    await expect(pet.locator('.winter-frame')).toHaveCount(8)
    await theme.selectOption('autumn')
    await expect(pet).toHaveAttribute('data-wardrobe', 'autumn')
    await expect(pet).toHaveAttribute('data-state', 'study')
    await theme.selectOption('spring')
    await expect(pet).toHaveAttribute('data-wardrobe', 'spring')
    await expect(pet).toHaveAttribute('data-state', 'study')
    await theme.selectOption('summer')
    await expect(pet).toHaveAttribute('data-wardrobe', 'summer')
    await expect(pet).toHaveAttribute('data-state', 'study')
    const switched = await snapshot()
    expect(switched.focusTimers[0].id).toBe(running.focusTimers[0].id)
    expect(switched.focusTimers[0].status).toBe('running')
    expect(switched.tasks).toEqual(running.tasks)
    expect(switched.studySessions).toHaveLength(0)
    expect(switched.timeSegments).toHaveLength(0)
    await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
    await panel.getByRole('button', { name: '暂停休息', exact: true }).click()
    await expect(pet).toHaveAttribute('data-state', 'rest')
    await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
    const paused = await snapshot()
    await theme.selectOption('winter')
    await expect(pet).toHaveAttribute('data-state', 'rest')
    await expect(pet.locator('.winter-frame')).toHaveCount(4)
    await expect(pet.locator('.dog-sleep-z')).toHaveCount(4)
    expect(await snapshot()).toEqual(paused)
    await theme.selectOption('autumn')
    await expect(pet).toHaveAttribute('data-wardrobe', 'autumn')
    await expect(pet).toHaveAttribute('data-state', 'rest')
    await theme.selectOption('spring')
    await theme.selectOption('summer')
    await expect(pet).toHaveAttribute('data-state', 'rest')
    await expect(pet.locator('.dog-sleep-z')).toHaveCount(4)
    expect(await snapshot()).toEqual(paused)
    await theme.selectOption('winter')
    await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
    await panel.getByRole('button', { name: '继续本次', exact: true }).click()
    await panel.getByRole('button', { name: '结束本段', exact: true }).click()
    await expect(pet).toHaveAttribute('data-state', 'celebrate')
    await expect(pet).toHaveAttribute('data-state', 'idle')
    expect((await snapshot()).studySessions).toHaveLength(0)
  } finally {
    await app.close()
  }
})
