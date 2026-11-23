import {
  test,
  expect,
  _electron as electron,
  type ElectronApplication,
  type Page,
} from '@playwright/test'
import electronPath from 'electron'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { todayKey, shiftDate } from '../../src/domain/dates'
import { inspectBackup, parseBackup } from '../../src/shared/backup'
import type { FocusTimer } from '../../src/domain/models'

const ID = 'midautumn-duck-v2',
  NAME = '阿鸭 · 中秋赏月 · 捧月饼',
  dir = '.runtime/midautumn-duck-v2'
let app: ElectronApplication, page: Page
const hero = () => page.locator('.hero-pet>.companion-art')
const scene = () => page.locator('.reward-detail .reward-scene')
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
async function shop(candidate = true) {
  await page.getByRole('button', { name: '奖励与纪念', exact: true }).click()
  await page.getByRole('tab', { name: '奖励商店', exact: true }).click()
  if (await page.getByRole('button', { name: '筛选商品', exact: true }).isVisible())
    await page.getByRole('button', { name: '筛选商品', exact: true }).click()
  await page.getByLabel('查看奖励伙伴', { exact: true }).selectOption('duck')
  if (candidate) {
    await page.getByLabel('商品上架状态', { exact: true }).selectOption('all')
    await page.getByRole('button', { name: '预览' + NAME, exact: true }).click()
  }
}
async function apply() {
  await shop()
  await page.getByRole('button', { name: '去衣橱搭配', exact: true }).click()
  await page.getByRole('button', { name: '应用这套搭配', exact: true }).click()
  await expect(hero()).toHaveAttribute('data-wardrobe', ID)
}
async function contactSheet(background: string) {
  await scene()
    .locator('svg')
    .evaluate((svg, background) => {
      const panel = document.createElement('div')
      panel.id = 'qa-contact-sheet'
      panel.style.cssText = `position:fixed;left:0;top:0;width:2048px;z-index:30000;display:grid;grid-template-columns:repeat(8,256px);background:${background};color:${background === '#fff' ? '#222' : '#fff'}`
      for (let row = 0; row < 4; row++)
        for (let col = 0; col < 8; col++) {
          const cell = document.createElement('div'),
            label = document.createElement('div'),
            copy = svg.cloneNode(true) as SVGElement
          cell.dataset.qaFrame = `${['idle', 'study', 'rest', 'celebrate'][row]}-${col + 1}`
          label.textContent = `${['idle', 'study', 'rest', 'celebrate'][row]} R${row + 1} C${col + 1}`
          label.style.cssText = 'font:16px sans-serif;height:24px'
          copy.setAttribute('viewBox', `${col * 512} ${row * 512} 512 512`)
          copy.style.cssText = 'display:block;width:256px;height:256px'
          cell.append(label, copy)
          panel.append(cell)
        }
      document.body.append(panel)
    }, background)
  await page
    .locator('#qa-contact-sheet')
    .screenshot({ path: `${dir}/contact-${background === '#fff' ? 'light' : 'dark'}.png` })
  if (background !== '#fff')
    await page
      .locator('[data-qa-frame="study-7"]')
      .screenshot({ path: `${dir}/issue-study-frame-7.png` })
  await page.locator('#qa-contact-sheet').evaluate((e) => e.remove())
}
test.beforeAll(async () => {
  await mkdir(dir, { recursive: true })
})

test.afterEach(async () => {
  await app?.close().catch(() => {})
})
test('published outfit previews all states with correct loops, crops and motion-off poses', async () => {
  test.setTimeout(150000)
  await launch('midautumn-duck-art-' + Date.now())
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('requestfailed', (r) => errors.push(r.url()))
  await expect(hero()).not.toHaveAttribute('data-wardrobe', ID)
  await shop()
  await expect(page.locator('.reward-detail h2')).toHaveText(NAME)
  await expect(page.locator('.reward-detail .reward-price')).toContainText('150')
  await expect(page.getByRole('button', { name: '兑换这套服装', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '确认兑换', exact: true })).toHaveCount(0)
  const cycles: Record<string, number[]> = {}
  for (const [state, label] of Object.entries({
    idle: '陪伴',
    study: '学习',
    rest: '休息',
    celebrate: '结束',
  })) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await scene().scrollIntoViewIfNeeded()
    await expect(scene().locator('.companion-art')).toHaveAttribute('data-state', state)
    const svg = scene().locator('.reward-atlas svg')
    await expect(svg).toHaveAttribute('data-frames', '8')
    const sequence = await svg.evaluate(
      (svg) =>
        new Promise<number[]>((resolve, reject) => {
          const values = [Number(svg.getAttribute('data-frame'))]
          const observer = new MutationObserver(() => {
            const v = Number(svg.getAttribute('data-frame'))
            if (v === values.at(-1)) return
            values.push(v)
            if (values.length >= 10) {
              observer.disconnect()
              clearTimeout(timeout)
              resolve(values)
            }
          })
          const timeout = setTimeout(() => {
            observer.disconnect()
            reject(Error('Frame loop stalled'))
          }, 8000)
          observer.observe(svg, { attributes: true, attributeFilter: ['data-frame'] })
        }),
    )
    for (let i = 1; i < sequence.length; i++) expect(sequence[i]).toBe((sequence[i - 1] + 1) % 8)
    expect(sequence.some((v, i) => v === 7 && sequence[i + 1] === 0)).toBe(true)
    cycles[state] = sequence
    await scene().screenshot({ path: `${dir}/animated-${state}.png` })
  }
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(2150, 1200),
  )
  await contactSheet('#fff')
  await contactSheet('#27334b')
  for (const width of [1440, 390]) {
    await app.evaluate(
      ({ BrowserWindow }, width) =>
        BrowserWindow.getAllWindows()[0].setContentSize(width, width === 390 ? 900 : 1000),
      width,
    )
    for (const [state, label] of Object.entries({
      idle: '陪伴',
      study: '学习',
      rest: '休息',
      celebrate: '结束',
    })) {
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
  }
  await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
  await page.getByLabel('伙伴动画偏好', { exact: true }).selectOption('off')
  await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
  await shop()
  for (const [state, label] of Object.entries({
    idle: '陪伴',
    study: '学习',
    rest: '休息',
    celebrate: '结束',
  })) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await scene().scrollIntoViewIfNeeded()
    const svg = scene().locator('.reward-atlas svg')
    await expect(svg).toHaveAttribute('data-frame', '0')
    await page.waitForTimeout(500)
    await expect(svg).toHaveAttribute('data-frame', '0')
    await scene().screenshot({ path: `${dir}/static-${state}.png` })
  }
  expect(await rows('rewardOwnership')).toHaveLength(0)
  expect(await rows('rewardLedger')).toHaveLength(0)
  expect(errors).toEqual([])
  await writeFile(
    `${dir}/playback-verification.json`,
    JSON.stringify(
      { ready: true, cycles, motionOff: true, containerChecks: true, artApproved: false, errors },
      null,
      2,
    ),
  )
})

test('hand-drawn reading poses keep a stable seated anchor and contain no separately animated page', async () => {
  test.setTimeout(60000)
  const evidence = `${dir}/hand-turn`
  await mkdir(evidence, { recursive: true })
  await launch('midautumn-duck-hand-' + Date.now())
  await shop()
  await page.getByRole('button', { name: '学习', exact: true }).click()
  await scene().scrollIntoViewIfNeeded()
  const svg = scene().locator('.reward-atlas svg')
  await expect(svg).toHaveAttribute('data-hand-page-turn', 'true')
  await expect(svg.locator('image')).toHaveAttribute(
    'href',
    './rewards/midautumn/midautumn-duck-study-hand-v4.png',
  )
  await expect(svg.locator('path')).toHaveCount(0)
  await expect(scene().locator('.pet-motion')).toHaveCSS('transform', 'none')
  await expect(scene().locator('.pet-motion')).toHaveCSS('animation-name', 'none')
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].setContentSize(2150, 1200),
  )
  const observed = await svg.evaluate(
    (svg) =>
      new Promise<{ frame: number; viewBox: string | null }[]>((resolve, reject) => {
        const panel = document.createElement('div')
        panel.id = 'hand-turn-frames'
        panel.style.cssText =
          'position:fixed;left:0;top:0;width:2048px;z-index:30000;display:grid;grid-template-columns:repeat(4,512px);background:#27334b'
        document.body.append(panel)
        const poses = new Map<number, SVGElement>(),
          observed: { frame: number; viewBox: string | null }[] = []
        const record = () => {
          const frame = Number(svg.getAttribute('data-frame'))
          if (poses.has(frame)) return
          const copy = svg.cloneNode(true) as SVGElement
          copy.id = `hand-turn-frame-${frame}`
          copy.style.cssText = 'display:block;width:512px;height:512px;background:#27334b'
          poses.set(frame, copy)
          observed.push({ frame, viewBox: svg.getAttribute('viewBox') })
          if (poses.size === 8) {
            for (let i = 0; i < 8; i++) panel.append(poses.get(i)!)
            observer.disconnect()
            clearTimeout(timeout)
            resolve(observed)
          }
        }
        const observer = new MutationObserver(record),
          timeout = setTimeout(() => {
            observer.disconnect()
            reject(Error('Hand-turn cycle stalled'))
          }, 7000)
        observer.observe(svg, { attributes: true, attributeFilter: ['data-frame'] })
        record()
      }),
  )
  for (const pose of observed)
    expect(pose.viewBox).toBe(
      `${(pose.frame % 4) * 443.5} ${Math.floor(pose.frame / 4) * 443.5} 443.5 443.5`,
    )
  await page
    .locator('#hand-turn-frames')
    .screenshot({ path: `${evidence}/eight-poses.png`, scale: 'css' })
  for (const index of [1, 3, 4, 5])
    await page
      .locator(`#hand-turn-frame-${index}`)
      .screenshot({ path: `${evidence}/pose-${index + 1}.png`, scale: 'css' })
  await page.locator('#hand-turn-frames').evaluate((e) => e.remove())
  const { inspectDuckStudyReading } = await import(
    pathToFileURL(resolve('scripts/check-midautumn-duck.mjs')).href
  )
  const asset = inspectDuckStudyReading()
  expect(asset.headHorizontalDrift).toBeLessThanOrEqual(2)
  expect(asset.baselineDrift).toBeLessThanOrEqual(2)
  await writeFile(
    `${evidence}/verification.json`,
    JSON.stringify(
      { ready: true, poses: observed, asset, noFloatingPageLayer: true, noCssBodyMovement: true },
      null,
      2,
    ),
  )
})
test('rest eyes stay closed for two cycles and motion-off shows the first closed-eye pose', async () => {
  await launch('midautumn-duck-sleep-' + Date.now())
  await shop()
  await page.getByRole('button', { name: '休息', exact: true }).click()
  await scene().scrollIntoViewIfNeeded()
  const svg = scene().locator('.reward-atlas svg')
  const frames = await svg.evaluate(
    (svg) =>
      new Promise<{ frame: number; source: number }[]>((resolve, reject) => {
        const values: { frame: number; source: number }[] = []
        const record = () => {
          const frame = Number(svg.getAttribute('data-frame'))
          if (values.at(-1)?.frame === frame) return
          values.push({ frame, source: Number(svg.getAttribute('data-source-frame')) })
          if (values.length === 18) {
            observer.disconnect()
            clearTimeout(timeout)
            resolve(values)
          }
        }
        const observer = new MutationObserver(record),
          timeout = setTimeout(() => {
            observer.disconnect()
            reject(Error('Rest cycle stalled'))
          }, 10000)
        observer.observe(svg, { attributes: true, attributeFilter: ['data-frame'] })
        record()
      }),
  )
  const order = [2, 3, 4, 5, 5, 4, 3, 2]
  for (const f of frames) {
    expect(f.source).toBe(order[f.frame])
    expect([2, 3, 4, 5]).toContain(f.source)
  }
  await scene().screenshot({ path: `${dir}/rest-eyes-closed.png` })
  await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
  await page.getByLabel('伙伴动画偏好', { exact: true }).selectOption('off')
  await page.getByRole('button', { name: '保存体验设置', exact: true }).click()
  await shop()
  await page.getByRole('button', { name: '休息', exact: true }).click()
  await scene().scrollIntoViewIfNeeded()
  await expect(svg).toHaveAttribute('data-frame', '0')
  await expect(svg).toHaveAttribute('data-source-frame', '2')
  await expect(svg).toHaveAttribute('viewBox', '1024 1024 512 512')
  await page.waitForTimeout(900)
  await expect(svg).toHaveAttribute('data-source-frame', '2')
  await scene().screenshot({ path: `${dir}/rest-eyes-closed-static.png` })
  await writeFile(
    `${dir}/rest-eyes-closed.json`,
    JSON.stringify({ order, frames, cycles: 2, motionOffClosed: true, ready: true }, null, 2),
  )
})

test('normal build lists the published 150-coin outfit and requires ownership before wardrobe use', async () => {
  await launch('midautumn-duck-normal-' + Date.now())
  await shop(false)
  await expect(page.getByRole('button', { name: '预览' + NAME, exact: true })).toBeVisible()
  await page.getByRole('button', { name: '预览' + NAME, exact: true }).click()
  await expect(page.locator('.reward-detail h2')).toHaveText(NAME)
  await expect(page.locator('.reward-detail .reward-price')).toContainText('150')
  await expect(page.getByRole('button', { name: '还差150币', exact: true })).toBeDisabled()
  await page.getByRole('tab', { name: '搭配衣橱', exact: true }).click()
  await expect(page.getByRole('button', { name: '预览' + NAME, exact: true })).toHaveCount(0)
  await writeFile(
    `${dir}/release-gate.json`,
    JSON.stringify(
      { ready: true, listedAsReady: true, requires150Coins: true, wardrobeRequiresOwnership: true },
      null,
      2,
    ),
  )
})
test('production-default outfit buys once, equips and unequips without resetting timer, reopens and restores', async () => {
  test.setTimeout(180000)
  const profile = 'midautumn-duck-commerce-' + Date.now()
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
  await apply()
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
  await apply()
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
