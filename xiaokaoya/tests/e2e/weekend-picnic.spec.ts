import {
  test,
  expect,
  _electron as electron,
  type ElectronApplication,
  type Page,
} from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { todayKey, shiftDate } from '../../src/domain/dates'
import { inspectBackup, parseBackup } from '../../src/shared/backup'
import type { FocusTimer } from '../../src/domain/models'
import art from '../../src/rewards/weekend-picnic.manifest.json'

let app: ElectronApplication, page: Page
const states = { idle: '陪伴', study: '学习', rest: '休息', celebrate: '结束' }
const hero = () => page.locator('.hero-pet>.companion-art')
const scene = () => page.locator('.reward-detail .reward-scene')
const svg = () => scene().locator('.reward-atlas svg')
async function rows(table: string) {
  return page.evaluate(
    (table) =>
      new Promise<Record<string, unknown>[]>((resolve, reject) => {
        const q = indexedDB.open('XiaokaoyaStudy')
        q.onerror = () => reject(q.error)
        q.onsuccess = () => {
          const d = q.result,
            t = d.transaction(table, 'readonly'),
            r = t.objectStore(table).getAll()
          r.onsuccess = () => resolve(r.result)
          t.oncomplete = () => d.close()
        }
      }),
    table,
  )
}
const timer = async () => (await rows('focusTimers'))[0] as unknown as FocusTimer
const elapsed = (t: FocusTimer) =>
  t.intervals.reduce((n, i) => n + Date.parse(i.endedAt) - Date.parse(i.startedAt), 0)
async function launch(profile: string) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k, v]) =>
        !['ELECTRON_RUN_AS_NODE', 'ELECTRON_RENDERER_URL', 'XIAOKAOYA_REWARD_TRYON'].includes(k) &&
        v !== undefined,
    ),
  ) as Record<string, string>
  app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: profile },
  })
  page = await app.firstWindow()
  await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
  const info = await page.evaluate(() => window.desktop.getInfo())
  expect(info.environment).toBe('test')
  expect(info.userData).toBe(resolve('.runtime/e2e', profile))
  expect(page.url()).toBe('app://xiaokaoya/')
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0]
    w.setContentSize(1440, 1000)
    w.setPosition(-20000, 0)
    w.showInactive()
  })
}
async function shop(pet: string, name: string) {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  if (await page.getByRole('button', { name: '筛选商品', exact: true }).isVisible())
    await page.getByRole('button', { name: '筛选商品', exact: true }).click()
  await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption(pet)
  await page.getByLabel('商品上架状态', { exact: true }).selectOption('ready')
  await page.getByRole('button', { name: '预览' + name, exact: true }).click()
}
test.afterEach(async () => {
  await app?.close().catch(() => {})
})

for (const character of art.characters)
  test(`published ${character.id}: four-state art, preview, purchase, wardrobe, timer and restore`, async () => {
    test.setTimeout(240000)
    const pet = character.id,
      id = character.itemId,
      name = `${character.name} · 周末野餐团 · ${character.title}`
    const profile = `weekend-picnic-${pet}-${Date.now()}`,
      dir = `.runtime/weekend-picnic-published-0.10.23/${pet}`
    await mkdir(dir, { recursive: true })
    await launch(profile)
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => {
      if (r.failure()?.errorText === 'net::ERR_ABORTED' && r.url().includes('/companions/')) return
      errors.push(r.url())
    })
    await shop(pet, name)
    await expect(page.locator('.reward-detail h2')).toHaveText(name)
    await expect(page.locator('.reward-product-status')).toHaveText('待兑换')
    await expect(page.locator('.reward-detail .reward-price')).toContainText('100')
    await expect(page.getByRole('button', { name: '确认兑换', exact: true })).toHaveCount(0)
    const loops: Record<string, unknown> = {}
    for (const [state, label] of Object.entries(states)) {
      await page.getByRole('button', { name: label, exact: true }).click()
      await scene().scrollIntoViewIfNeeded()
      await expect(scene().locator('.companion-art')).toHaveAttribute('data-wardrobe', id)
      await expect(scene().locator('.companion-art')).toHaveAttribute('data-state', state)
      await expect(scene().locator('.pet-motion')).toHaveCSS('animation-name', 'none')
      await expect(scene().locator('.pet-motion')).toHaveCSS('transform', 'none')
      const sheet = character.states[state as keyof typeof character.states]
      await expect(svg().locator('image')).toHaveAttribute('href', './' + sheet.path)
      const entries = await svg().evaluate(
        (el, duration: number) =>
          new Promise<string[]>((resolve, reject) => {
            const values: string[] = []
            const draws: { clip: string | null; transform: string | null }[] = []
            let samples = 0
            const t = setInterval(() => {
              const frame = el.getAttribute('data-phase') + ':' + el.getAttribute('data-frame')
              if (frame !== values.at(-1)) {
                values.push(frame)
                draws.push({
                  clip: el.getAttribute('data-source-clip'),
                  transform: el.querySelector('g')?.getAttribute('transform') ?? null,
                })
              }
              if (++samples * 50 >= duration) {
                clearInterval(t)
                el.setAttribute('data-verified-draws', JSON.stringify(draws))
                values.length >= 17 ? resolve(values) : reject(Error('Playback stalled'))
              }
            }, 50)
          }),
        sheet.duration * 2000 +
          (state === 'study'
            ? character.states.study.intro.frameDurationsMs.reduce((a, b) => a + b, 0)
            : 0) +
          650,
      )
      const values = entries
        .filter((value) => value.startsWith('loop:'))
        .map((value) => Number(value.split(':')[1]))
      if (state === 'study') {
        const intro = entries
          .filter((value) => value.startsWith('intro:'))
          .map((value) => Number(value.split(':')[1]))
        expect(intro).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
      }
      expect([...new Set(values)].sort((a, b) => a - b)).toEqual(
        Array.from({ length: sheet.framesPerState }, (_, i) => i),
      )
      for (let i = 1; i < values.length; i++)
        expect(values[i]).toBe((values[i - 1] + 1) % sheet.framesPerState)
      expect(
        values.filter((f, i) => i > 0 && f === 0 && values[i - 1] === sheet.framesPerState - 1)
          .length,
      ).toBeGreaterThanOrEqual(2)
      loops[state] = entries
      if (pet === 'panda' && state === 'idle') {
        const draws = JSON.parse((await svg().getAttribute('data-verified-draws'))!) as {
          clip: string
        }[]
        const approvedClips = new Set(
          character.states.idle.frames.map((f) => f.sourceClip.join(' ')),
        )
        expect(draws.every((d) => approvedClips.has(d.clip))).toBe(true)
        expect(new Set(draws.map((d) => d.clip)).size).toBe(approvedClips.size)
      }
      if (state === 'rest') {
        const draws = JSON.parse((await svg().getAttribute('data-verified-draws'))!) as {
          clip: string
          transform: string
        }[]
        expect(new Set(draws.map((d) => d.clip)).size).toBe(1)
        const positions = draws.map((d) =>
          d.transform.match(/translate\(([-\d.e]+) ([-\d.e]+)\) scale\(([-\d.e]+)\)/)!,
        )
        expect(positions.every(Boolean)).toBe(true)
        expect(new Set(positions.map((p) => p[1])).size).toBe(1)
        expect(new Set(positions.map((p) => p[3])).size).toBe(1)
        const ys = positions.map((p) => Number(p[2]))
        expect(Math.max(...ys) - Math.min(...ys)).toBeLessThanOrEqual(0.350001)
      }
      await scene().screenshot({ path: `${dir}/preview-${state}.png` })
      if (state === 'rest') await expect(scene().locator('.dog-sleep-z')).toHaveCount(4)
    }
    expect(await rows('rewardOwnership')).toHaveLength(0)
    expect(await rows('rewardLedger')).toHaveLength(0)
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    await page.getByLabel('伙伴动画偏好', { exact: true }).selectOption('off')
    await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
    await shop(pet, name)
    for (const width of [1440, 390]) {
      await app.evaluate(
        ({ BrowserWindow }, width) => BrowserWindow.getAllWindows()[0].setContentSize(width, 1000),
        width,
      )
      for (const [state, label] of Object.entries(states)) {
        await page.getByRole('button', { name: label, exact: true }).click()
        await scene().scrollIntoViewIfNeeded()
        await expect(svg()).toHaveAttribute('data-frame', '0')
        await page.waitForTimeout(450)
        await expect(svg()).toHaveAttribute('data-frame', '0')
        const parent = await scene().boundingBox(),
          child = await scene().locator('.companion-art').boundingBox()
        expect(child!.x).toBeGreaterThanOrEqual(parent!.x)
        expect(child!.y).toBeGreaterThanOrEqual(parent!.y)
        expect(child!.x + child!.width).toBeLessThanOrEqual(parent!.x + parent!.width)
        expect(child!.y + child!.height).toBeLessThanOrEqual(parent!.y + parent!.height)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        )
        await scene().screenshot({ path: `${dir}/static-${width}-${state}.png` })
      }
    }
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].setContentSize(1440, 1000),
    )
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    await page.getByLabel('伙伴动画偏好', { exact: true }).selectOption('on')
    await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
    await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
    await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
    await page.getByRole('button', { name: '学习记录与计时', exact: true }).click()
    for (let i = 0; i < 20; i++) {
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
      await expect(page.getByRole('form', { name: '手动记录实际学习', exact: true })).toHaveCount(0)
    }
    await page.getByRole('button', { name: '开启陪伴倒计时', exact: true }).click()
    await page.getByRole('button', { name: '开始学习', exact: true }).click()
    await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
    const before = await timer(),
      sessions = await rows('studySessions')
    await shop(pet, name)
    await expect(page.locator('.reward-balance strong')).toHaveText('400')
    await page.getByRole('button', { name: '兑换这套服装', exact: true }).click()
    await page
      .getByRole('button', { name: '确认兑换', exact: true })
      .evaluate((b: HTMLButtonElement) => {
        b.click()
        b.click()
      })
    await expect(page.locator('.reward-balance strong')).toHaveText('300')
    const apply = async () => {
      await shop(pet, name)
      await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
      await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
      await expect(hero()).toHaveAttribute('data-wardrobe', id)
    }
    await apply()
    await expect(hero()).toHaveAttribute('data-companion', pet)
    await expect(hero()).toHaveAttribute('data-state', 'study')
    expect((await timer()).id).toBe(before.id)
    expect((await timer()).targetSeconds).toBe(before.targetSeconds)
    await expect.poll(async () => elapsed(await timer())).toBeGreaterThan(elapsed(before))
    expect(await rows('studySessions')).toEqual(sessions)
    await page.locator('.hero-card').screenshot({ path: `${dir}/home-study.png` })
    await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
    await page.getByRole('button', { name: '暂停休息', exact: true }).click()
    await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
    await expect(hero()).toHaveAttribute('data-state', 'rest')
    const paused = await timer()
    await page.locator('.hero-card').screenshot({ path: `${dir}/home-rest.png` })
    await shop(pet, name)
    await page.getByRole('tab', { name: '搭配衣橱', exact: true }).click()
    await page.getByRole('button', { name: '服装跟随季节', exact: true }).click()
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    await expect(hero()).not.toHaveAttribute('data-wardrobe', id)
    expect(await timer()).toEqual(paused)
    await apply()
    expect(await timer()).toEqual(paused)
    await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
    await page.getByRole('button', { name: '继续本次', exact: true }).click()
    await page.getByRole('button', { name: '结束本段', exact: true }).click()
    await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
    await expect(hero()).toHaveAttribute('data-state', 'celebrate')
    await expect
      .poll(() => hero().locator('svg').getAttribute('data-frame'), {
        intervals: [20],
        timeout: 2200,
      })
      .toBe('2')
    await page.locator('.hero-card').screenshot({ path: `${dir}/home-celebrate.png` })
    await expect
      .poll(() => hero().locator('svg').getAttribute('data-frame'), {
        intervals: [20],
        timeout: 4000,
      })
      .toBe(String(character.states.celebrate.framesPerState - 1))
    await page.locator('.hero-card').screenshot({ path: `${dir}/home-celebrate-last.png` })
    await expect(hero()).toHaveAttribute('data-state', 'idle')
    await page.locator('.hero-card').screenshot({ path: `${dir}/home-idle.png` })
    const look = await rows('rewardWardrobe'),
      ledger = await rows('rewardLedger'),
      owned = await rows('rewardOwnership')
    expect(owned).toHaveLength(1)
    expect(ledger.filter((x) => x.sourceId === id)).toHaveLength(1)
    await app.close()
    await launch(profile)
    await expect(hero()).toHaveAttribute('data-wardrobe', id)
    expect(await rows('rewardWardrobe')).toEqual(look)
    expect(await rows('rewardLedger')).toEqual(ledger)
    const backupPath = resolve(dir, 'commerce-backup.json')
    await app.evaluate(({ dialog }, file) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: file })
    }, backupPath)
    await page.getByRole('button', { name: '数据与备份', exact: true }).click()
    await page.getByRole('button', { name: '导出完整 JSON', exact: true }).click()
    await expect(page.getByText(/完整 JSON 已导出并回读校验/)).toBeVisible()
    const backup = await inspectBackup(await parseBackup(await readFile(backupPath, 'utf8')))
    expect(backup.data.rewardOwnership).toHaveLength(1)
    await shop(pet, name)
    await page.getByRole('tab', { name: '搭配衣橱', exact: true }).click()
    await page.getByRole('button', { name: '服装跟随季节', exact: true }).click()
    await app.evaluate(({ dialog }, file) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] })
    }, backupPath)
    await page.getByRole('button', { name: '数据与备份', exact: true }).click()
    await page.getByRole('button', { name: '选择 JSON 预检', exact: true }).click()
    await page.getByRole('checkbox', { name: '确认整体替换当前数据', exact: true }).check()
    await page.getByRole('button', { name: '先备份，再恢复', exact: true }).click()
    await expect(page.locator('.backup-result')).toContainText('完整恢复成功')
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    await expect(hero()).toHaveAttribute('data-wardrobe', id)
    expect(await rows('rewardLedger')).toEqual(ledger)
    expect(await rows('rewardOwnership')).toEqual(owned)
    expect(errors).toEqual([])
    await writeFile(
      `${dir}/verification.json`,
      JSON.stringify(
        {
          profile,
          id,
          name,
          price: 100,
          approvedPreviewVersion: 1,
          approvedCostumeVersion: 5,
          quietRestVerified: true,
          fixtureOnly: false,
          productionReady: true,
          loops,
          desktopAndMobile: true,
          staticFirstFrame: true,
          deduplicated: true,
          equipUnequip: true,
          timerPreserved: true,
          reopened: true,
          backupRestored: true,
          completeEnding: true,
          errors,
        },
        null,
        2,
      ),
    )
  })
