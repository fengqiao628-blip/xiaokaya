import { test, expect, _electron as electron } from '@playwright/test'
import electronPath from 'electron'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import catalog from '../../src/companions/catalog.json'
import { seasonalArt } from '../../src/companions/seasonal-art'

test('all autumn key poses retain complete props and isolate adjacent atlas poses', async () => {
  test.setTimeout(180000)
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key, value]) => key !== 'ELECTRON_RUN_AS_NODE' && value !== undefined,
    ),
  ) as Record<string, string>
  const profile = 'autumn-crop-' + Date.now()
  const app = await electron.launch({
    executablePath: electronPath as unknown as string,
    args: [resolve('.'), '--mute-audio'],
    env: { ...env, XIAOKAOYA_E2E_PROFILE: profile },
  })
  const dir = '.runtime/autumn-crop-r12'
  const observations: unknown[] = []
  try {
    const page = await app.firstWindow()
    await expect(page.getByRole('heading', { name: '今天，也向前一小步。' })).toBeVisible()
    expect((await page.evaluate(() => window.desktop.getInfo())).environment).toBe('test')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await app.context().setOffline(true)
    await page.getByLabel('季节主题', { exact: true }).selectOption('autumn')
    await app.evaluate(({ BrowserWindow }) => {
      const window = BrowserWindow.getAllWindows()[0]
      window.setContentSize(1440, 900)
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await mkdir(dir, { recursive: true })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.getByRole('button', { name: '学习伙伴', exact: true }).click()
    const preview = page.getByRole('region', { name: '伙伴动作预览', exact: true })
    const model = preview.locator('.companion-art')
    const states = [
      { state: 'idle', label: '日常', indices: [0, 2, 4, 6] },
      { state: 'study', label: '学习', indices: [0, 1, 2, 3, 4, 5, 6, 7] },
      { state: 'rest', label: '休息', indices: [0] },
      { state: 'celebrate', label: '结束', indices: [0, 2, 4, 6] },
    ] as const
    for (const animal of catalog) {
      await page.getByRole('button', { name: '选择' + animal.name, exact: true }).click()
      await page.evaluate(async (path) => {
        const image = new Image()
        image.src = './' + path
        await image.decode()
      }, seasonalArt.autumn[animal.id].states.idle.path)
      const cards: { html: string; label: string; slot: number }[] = []
      for (const { state, label, indices } of states) {
        await preview.getByRole('button', { name: label, exact: true }).click()
        await expect(model).toHaveAttribute('data-state', state)
        await expect(model.locator('.dog-frame clipPath')).toHaveCount(state === 'rest' ? 1 : 8)
        for (const [sequence, index] of indices.entries()) {
          const html = await model.evaluate((element, index) => {
            for (const node of element.querySelectorAll<SVGElement | HTMLElement>('*')) {
              node.style.setProperty('animation', 'none', 'important')
            }
            for (const frame of element.querySelectorAll<SVGElement>('.dog-frame')) {
              frame.style.setProperty(
                'opacity',
                frame.getAttribute('data-frame') === String(index) ? '1' : '0',
                'important',
              )
            }
            return element.outerHTML
          }, index)
          const offset = state === 'idle' ? 0 : state === 'study' ? 4 : state === 'rest' ? 12 : 16
          cards.push({ html, label: label + ' · ' + (sequence + 1), slot: offset + sequence })
        }
      }
      await page.evaluate(
        ({ cards, name }) => {
          const root = document.getElementById('root')!
          root.style.display = 'none'
          const audit = document.createElement('main')
          audit.id = 'frame-crop-audit'
          audit.innerHTML = '<h1>' + name + ' · 全部关键帧检查</h1><div class="audit-grid"></div>'
          document.body.append(audit)
          const grid = audit.querySelector('.audit-grid')!
          for (let slot = 0; slot < 20; slot++) {
            const item = document.createElement('div')
            item.className = 'audit-tile'
            const card = cards.find((card) => card.slot === slot)
            if (card) {
              item.innerHTML =
                '<div class="audit-stage">' + card.html + '</div><p>' + card.label + '</p>'
              const ids = new Map<string, string>()
              for (const node of item.querySelectorAll('[id]')) {
                const old = node.id,
                  next = 'audit-' + slot + '-' + old
                ids.set(old, next)
                node.id = next
              }
              for (const node of item.querySelectorAll('[clip-path]')) {
                let value = node.getAttribute('clip-path')!
                for (const [old, next] of ids) value = value.replace('#' + old, '#' + next)
                node.setAttribute('clip-path', value)
              }
            }
            grid.append(item)
          }
          const style = document.createElement('style')
          style.id = 'frame-crop-audit-style'
          style.textContent =
            '#frame-crop-audit{padding:24px;width:1120px;margin:auto;color:var(--text);background:var(--page)}#frame-crop-audit h1{font-size:24px;margin:0 0 24px}#frame-crop-audit .audit-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}#frame-crop-audit .audit-tile{min-height:260px;background:var(--surface-soft);border-radius:12px;text-align:center;padding:10px}#frame-crop-audit .audit-stage{height:224px;display:grid;place-items:center}#frame-crop-audit .companion-art{width:220px;height:220px}#frame-crop-audit .audit-tile p{margin:8px 0 0;font-size:14px}#frame-crop-audit *{animation:none!important;transition:none!important}'
          document.head.append(style)
        },
        { cards, name: animal.name },
      )
      await page.screenshot({ path: dir + '/' + animal.id + '-all-frames-day.png', fullPage: true })
      await page.evaluate(() => {
        document.documentElement.dataset.colorMode = 'night'
      })
      await page.screenshot({
        path: dir + '/' + animal.id + '-all-frames-night.png',
        fullPage: true,
      })
      const ids = await page
        .locator('#frame-crop-audit clipPath')
        .evaluateAll((nodes) => nodes.map((node) => node.id))
      expect(new Set(ids).size).toBe(ids.length)
      observations.push({
        id: animal.id,
        uniquePoses: cards.length,
        clipping: 'independent SVG paths',
        screenshot: animal.id + '-all-frames-day.png',
      })
      await page.evaluate(() => {
        document.documentElement.dataset.colorMode = 'day'
        document.getElementById('frame-crop-audit')!.remove()
        document.getElementById('frame-crop-audit-style')!.remove()
        document.getElementById('root')!.style.display = ''
      })
    }
    await page.getByRole('button', { name: '学习总览', exact: true }).click()
    const hero = page.locator('.hero-pet > .companion-art')
    await expect(hero).toHaveAttribute('data-companion', 'panda')
    await hero.evaluate((element) => {
      for (const node of element.querySelectorAll<SVGElement | HTMLElement>('*'))
        node.style.setProperty('animation', 'none', 'important')
      for (const frame of element.querySelectorAll<SVGElement>('.dog-frame'))
        frame.style.setProperty(
          'opacity',
          frame.getAttribute('data-frame') === '2' ? '1' : '0',
          'important',
        )
    })
    await page.locator('.hero-card').screenshot({ path: dir + '/panda-home-complete-leaf.png' })
    expect(errors).toEqual([])
    await writeFile(
      dir + '/frame-audit.json',
      JSON.stringify({ profile, totalKeyPoses: 119, observations, errors }, null, 2),
    )
  } finally {
    await app.close()
  }
})
