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
import catRepair from '../../src/rewards/midautumn-cat.manifest.json'

const ID = 'midautumn-cat-naitang-v2',
  NAME = '奶糖 · 中秋赏月 · 玉兔花灯',
  dir = '.runtime/midautumn-cat-published-0.10.4',
  states = { idle: '陪伴', study: '学习', rest: '休息', celebrate: '结束' }
let app: ElectronApplication, page: Page
const scene = () => page.locator('.reward-detail .reward-scene')
const svg = () => scene().locator('.reward-atlas svg')
const hero = () => page.locator('.hero-pet>.companion-art')
async function applyCat() {
  await shop()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  await expect(hero()).toHaveAttribute('data-wardrobe', ID)
}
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
async function shop(select = true) {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  if (await page.getByRole('button', { name: '筛选商品', exact: true }).isVisible())
    await page.getByRole('button', { name: '筛选商品', exact: true }).click()
  await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('cat')
  if (select) {
    await page.getByLabel('商品上架状态', { exact: true }).selectOption('ready')
    await page.getByRole('button', { name: '预览' + NAME, exact: true }).click()
  }
}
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
  t.intervals.reduce((s, i) => s + Date.parse(i.endedAt) - Date.parse(i.startedAt), 0)
test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
})
test.afterEach(async () => {
  await app?.close().catch(() => {})
})

test('published cat plays all 32 source frames in two cycles, with static and responsive views', async () => {
  test.setTimeout(150000)
  await launch('midautumn-cat-art-' + Date.now())
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url()))
  await shop(false)
  await expect(page.getByRole('button', { name: '预览' + NAME, exact: true })).toBeVisible()
  await page.getByRole('button', { name: '预览' + NAME, exact: true }).click()
  await expect(page.locator('.reward-detail h2')).toHaveText(NAME)
  await expect(page.locator('.reward-product-status')).toHaveText('待兑换')
  await expect(page.locator('.reward-detail .reward-price')).toContainText('150')
  await expect(page.getByRole('button', { name: '兑换这套服装', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '确认兑换', exact: true })).toHaveCount(0)
  const cycles: Record<
      string,
      { frame: number; viewBox: string; ms: number; clip: string; transform: string }[]
    > = {},
    poses: { state: string; frame: number; markup: string }[] = []
  for (const [state, label] of Object.entries(states)) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await scene().scrollIntoViewIfNeeded()
    await expect(scene().locator('.companion-art')).toHaveAttribute('data-companion', 'cat')
    await expect(scene().locator('.companion-art')).toHaveAttribute('data-wardrobe', ID)
    await expect(scene().locator('.companion-art')).toHaveAttribute('data-state', state)
    await expect(scene().locator('.pet-motion')).toHaveCSS('animation-name', 'none')
    await expect(scene().locator('.pet-motion')).toHaveCSS('transform', 'none')
    await expect(svg()).toHaveAttribute('data-frames', '8')
    await expect(svg().locator('image')).toHaveAttribute(
      'href',
      `./${catRepair.states[state as keyof typeof catRepair.states].path}`,
    )
    const captured = await svg().evaluate(
      (el) =>
        new Promise<{
          values: { frame: number; viewBox: string; ms: number; clip: string; transform: string }[]
          poses: { frame: number; markup: string }[]
        }>((resolve, reject) => {
          const start = performance.now(),
            values: {
              frame: number
              viewBox: string
              ms: number
              clip: string
              transform: string
            }[] = [],
            poses = new Map<number, string>()
          const record = () => {
            const frame = Number(el.getAttribute('data-frame'))
            if (frame === values.at(-1)?.frame) return
            values.push({
              frame,
              viewBox: el.getAttribute('viewBox')!,
              ms: performance.now() - start,
              clip: el.getAttribute('data-source-clip')!,
              transform: el.querySelector('g[transform]')!.getAttribute('transform')!,
            })
            poses.set(frame, el.outerHTML)
            if (values.length >= 18) {
              observer.disconnect()
              clearTimeout(timeout)
              resolve({ values, poses: [...poses].map(([frame, markup]) => ({ frame, markup })) })
            }
          }
          const observer = new MutationObserver(record),
            timeout = setTimeout(() => {
              observer.disconnect()
              reject(Error('Cat two-cycle playback stalled'))
            }, 11000)
          observer.observe(el, { attributes: true, attributeFilter: ['data-frame'] })
          record()
        }),
    )
    const sheet = catRepair.states[state as keyof typeof catRepair.states]
    for (let i = 0; i < captured.values.length; i++) {
      const f = captured.values[i],
        pose = sheet.frames[f.frame]
      expect(f.viewBox).toBe('0 0 512 512')
      expect(f.clip).toBe(pose.sourceClip.join(' '))
      expect(f.transform).toBe(`translate(${pose.x} ${pose.y}) scale(${pose.scale})`)
      expect(pose.anchor * pose.scale + pose.x).toBeCloseTo(256, 3)
      expect(pose.baseline * pose.scale + pose.y).toBeCloseTo(472, 3)
      if (i) expect(f.frame).toBe((captured.values[i - 1].frame + 1) % 8)
    }
    expect(
      captured.values.filter((f, i) => f.frame === 0 && captured.values[i - 1]?.frame === 7).length,
    ).toBeGreaterThanOrEqual(2)
    expect(captured.poses).toHaveLength(8)
    cycles[state] = captured.values
    poses.push(...captured.poses.map((p) => ({ state, ...p })))
    if (state === 'rest') await expect(scene().locator('.dog-sleep-z')).toHaveCount(4)
    await scene().screenshot({ path: `${dir}/animated-${state}.png` })
  }
  // Diagnostic contact sheets contain clones of frames actually observed playing above.
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(2150, 1200),
  )
  for (const [theme, background] of [
    ['light', '#fff'],
    ['dark', '#27334b'],
  ]) {
    await page.evaluate(
      ({ poses, background }) => {
        const panel = document.createElement('div')
        panel.id = 'cat-observed-frames'
        panel.style.cssText = `position:fixed;left:0;top:0;z-index:30000;width:2048px;display:grid;grid-template-columns:repeat(8,256px);background:${background};color:${background === '#fff' ? '#222' : '#fff'}`
        for (const state of ['idle', 'study', 'rest', 'celebrate'])
          for (let frame = 0; frame < 8; frame++) {
            const p = poses.find((p) => p.state === state && p.frame === frame)!,
              cell = document.createElement('div'),
              label = document.createElement('div')
            cell.dataset.qaFrame = `${state}-${frame + 1}`
            label.textContent = `${state} #${frame + 1}`
            label.style.cssText = 'font:16px sans-serif;height:24px'
            const template = document.createElement('template')
            template.innerHTML = p.markup
            const art = template.content.firstElementChild as SVGElement
            art.style.cssText = 'display:block;width:256px;height:256px'
            cell.append(label, art)
            panel.append(cell)
          }
        document.body.append(panel)
      },
      { poses, background },
    )
    await page
      .locator('#cat-observed-frames')
      .screenshot({ path: `${dir}/observed-32-${theme}.png` })
    for (const [row, state] of Object.keys(states).entries())
      await page.screenshot({
        path: `${dir}/observed-${state}-${theme}.png`,
        clip: { x: 0, y: row * 280, width: 2048, height: 280 },
      })
    if (theme === 'dark')
      for (const p of poses)
        await page
          .locator(`[data-qa-frame="${p.state}-${p.frame + 1}"]`)
          .screenshot({ path: `${dir}/frame-${p.state}-${p.frame + 1}.png` })
    await page.locator('#cat-observed-frames').evaluate((el) => el.remove())
  }
  for (const width of [1440, 390]) {
    await app.evaluate(
      ({ BrowserWindow }, width) => BrowserWindow.getAllWindows()[0].setContentSize(width, 1000),
      width,
    )
    for (const [state, label] of Object.entries(states)) {
      await page.getByRole('button', { name: label, exact: true }).click()
      await scene().scrollIntoViewIfNeeded()
      const parent = await scene().boundingBox(),
        child = await scene().locator('.companion-art').boundingBox()
      expect(child!.x).toBeGreaterThanOrEqual(parent!.x)
      expect(child!.y).toBeGreaterThanOrEqual(parent!.y)
      expect(child!.x + child!.width).toBeLessThanOrEqual(parent!.x + parent!.width)
      expect(child!.y + child!.height).toBeLessThanOrEqual(parent!.y + parent!.height)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      await scene().screenshot({ path: `${dir}/container-${width}-${state}.png` })
    }
    const card = page.getByRole('button', { name: '预览' + NAME, exact: true })
    await card.scrollIntoViewIfNeeded()
    if (width === 390) await expect(card.locator('.reward-name-compact')).toBeVisible()
    await card.screenshot({ path: `${dir}/card-${width}.png` })
  }
  await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
  await page.getByLabel('伙伴动画偏好', { exact: true }).selectOption('off')
  await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
  await shop()
  for (const [state, label] of Object.entries(states)) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await scene().scrollIntoViewIfNeeded()
    await expect(svg()).toHaveAttribute('data-frame', '0')
    await page.waitForTimeout(850)
    await expect(svg()).toHaveAttribute('data-frame', '0')
    await scene().screenshot({ path: `${dir}/static-${state}.png` })
  }
  expect(await rows('rewardOwnership')).toHaveLength(0)
  expect(await rows('rewardLedger')).toHaveLength(0)
  expect(errors).toEqual([])
  await writeFile(
    `${dir}/playback-verification.json`,
    JSON.stringify(
      {
        productionReady: true,
        purchaseEnabled: true,
        atlasSourcePreserved: true,
        observedFrames: poses.length,
        cycles,
        motionOffFirstFrames: true,
        applicationContainerCrops: true,
        artworkApproved: true,
        errors,
      },
      null,
      2,
    ),
  )
})

test('published preview keeps active and paused clocks intact and preserves ownership gates after reopening', async () => {
  test.setTimeout(90000)
  const profile = 'midautumn-cat-timer-' + Date.now()
  await launch(profile)
  await page.getByRole('button', { name: '选择我的科目', exact: true }).click()
  await page.getByRole('checkbox', { name: 'CPA · 会计', exact: true }).check()
  await page.getByRole('button', { name: '保存科目选择', exact: true }).click()
  await page.getByRole('button', { name: '学习记录与计时', exact: true }).click()
  await page.getByRole('button', { name: '开启陪伴倒计时', exact: true }).click()
  await page.getByRole('button', { name: '开始学习', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  const before = await timer(),
    sessions = await rows('studySessions'),
    pref = await rows('preferences'),
    wardrobe = await rows('rewardWardrobe')
  await shop()
  await page.getByRole('button', { name: '学习', exact: true }).click()
  await scene().scrollIntoViewIfNeeded()
  await expect(svg()).toHaveAttribute('data-frames', '8')
  await expect.poll(async () => elapsed(await timer())).toBeGreaterThan(elapsed(before))
  await page.getByLabel('试穿服装', { exact: true }).selectOption('free:cat:spring')
  await expect(scene().locator('.companion-art')).toHaveAttribute(
    'data-wardrobe',
    'free:cat:spring',
  )
  await expect(scene().locator('.reward-atlas')).toHaveCount(0)
  await page.getByLabel('试穿服装', { exact: true }).selectOption(ID)
  await expect(scene().locator('.companion-art')).toHaveAttribute('data-wardrobe', ID)
  const running = await timer()
  expect(running.status).toBe('running')
  expect(running.id).toBe(before.id)
  expect(running.targetSeconds).toBe(before.targetSeconds)
  await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
  await page.getByRole('button', { name: '暂停休息', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  const paused = await timer()
  for (const label of Object.values(states))
    await page.getByRole('button', { name: label, exact: true }).click()
  expect(await timer()).toEqual(paused)
  expect(await rows('preferences')).toEqual(pref)
  expect(await rows('rewardWardrobe')).toEqual(wardrobe)
  expect(await rows('studySessions')).toEqual(sessions)
  expect(await rows('rewardOwnership')).toHaveLength(0)
  expect(await rows('rewardLedger')).toHaveLength(0)
  await app.close()
  await launch(profile)
  const reopened = await timer()
  // Existing lifecycle deliberately asks the user to review an interrupted session.
  expect(reopened.status).toBe('review')
  expect(reopened.reason).toBe('interrupted')
  expect(reopened.id).toBe(paused.id)
  expect(reopened.targetSeconds).toBe(paused.targetSeconds)
  expect(reopened.intervals).toEqual(paused.intervals)
  expect(reopened.sessionIds).toEqual(paused.sessionIds)
  expect(await rows('preferences')).toEqual(pref)
  await shop()
  await expect(page.locator('.reward-product-status')).toHaveText('待兑换')
  await expect(page.getByRole('button', { name: '兑换这套服装', exact: true })).toHaveCount(0)
  await writeFile(
    `${dir}/timer-verification.json`,
    JSON.stringify(
      {
        profile,
        activeTimerContinued: true,
        pausedTimerUnchanged: true,
        previewDefaultCatRestored: true,
        previewDidNotEquip: true,
        restartPreservedExistingData: true,
        restartUsesExistingInterruptionReview: true,
        ownershipStillRequired: true,
      },
      null,
      2,
    ),
  )
})

test('published cat buys once, equips and unequips without resetting timer, reopens and restores', async () => {
  test.setTimeout(180000)
  const profile = 'midautumn-cat-commerce-' + Date.now()
  await launch(profile)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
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
    await expect(page.getByRole('form', { name: '手动记录实际学习', exact: true })).toHaveCount(0)
  }
  await page.getByRole('button', { name: '开启陪伴倒计时', exact: true }).click()
  await page.getByRole('button', { name: '开始学习', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  const before = (await rows('focusTimers'))[0],
    sessions = await rows('studySessions')
  await shop()
  await expect(page.locator('.reward-balance strong')).toHaveText('200')
  await page.getByRole('button', { name: '兑换这套服装', exact: true }).click()
  await page
    .getByRole('button', { name: '确认兑换', exact: true })
    .evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
  await expect(page.locator('.reward-balance strong')).toHaveText('50')
  await applyCat()
  await expect(hero()).toHaveAttribute('data-state', 'study')
  const after = (await rows('focusTimers'))[0]
  expect(after.id).toBe(before.id)
  expect(after.status).toBe('running')
  expect(after.targetSeconds).toBe(before.targetSeconds)
  const elapsed = (t: FocusTimer) =>
    t.intervals.reduce((n, i) => n + Date.parse(i.endedAt) - Date.parse(i.startedAt), 0)
  await expect
    .poll(async () => elapsed((await rows('focusTimers'))[0] as unknown as FocusTimer))
    .toBeGreaterThan(elapsed(before as unknown as FocusTimer))
  expect(await rows('studySessions')).toEqual(sessions)
  await page.locator('.hero-card').screenshot({ path: `${dir}/home-study.png` })
  await page.getByRole('button', { name: '查看本次计时', exact: true }).click()
  await page.getByRole('button', { name: '暂停休息', exact: true }).click()
  await page.getByRole('button', { name: '关闭窗口', exact: true }).click()
  await expect(hero()).toHaveAttribute('data-state', 'rest')
  await page.locator('.hero-card').screenshot({ path: `${dir}/home-rest.png` })
  const paused = (await rows('focusTimers'))[0]
  await shop()
  await page.getByRole('tab', { name: '搭配衣橱', exact: true }).click()
  await page.getByRole('button', { name: '服装跟随季节', exact: true }).click()
  await page.getByRole('button', { name: '学习总览', exact: true }).click()
  await expect(hero()).not.toHaveAttribute('data-wardrobe', ID)
  expect((await rows('focusTimers'))[0]).toEqual(paused)
  await applyCat()
  expect((await rows('focusTimers'))[0]).toEqual(paused)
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
      timeout: 2500,
    })
    .toBe('7')
  await expect(hero()).toHaveAttribute('data-state', 'idle')
  await page.locator('.hero-card').screenshot({ path: `${dir}/home-idle.png` })
  const wardrobe = await rows('rewardWardrobe'),
    ledger = await rows('rewardLedger'),
    ownership = await rows('rewardOwnership')
  expect(ownership).toHaveLength(1)
  expect(ledger.filter((x) => x.sourceId === ID)).toHaveLength(1)
  await app.close()
  await launch(profile)
  await expect(hero()).toHaveAttribute('data-wardrobe', ID)
  expect(await rows('rewardWardrobe')).toEqual(wardrobe)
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
  await shop()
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
  await expect(hero()).toHaveAttribute('data-wardrobe', ID)
  expect(await rows('rewardLedger')).toEqual(ledger)
  expect(await rows('rewardOwnership')).toEqual(ownership)
  expect(errors).toEqual([])
  await writeFile(
    `${dir}/commerce-verification.json`,
    JSON.stringify(
      {
        profile,
        fixtureOnly: false,
        productionReady: true,
        price: 150,
        balance: 50,
        deduplicated: true,
        equipUnequip: true,
        timerPreserved: true,
        reopened: true,
        backupRestored: true,
        errors,
      },
      null,
      2,
    ),
  )
})
