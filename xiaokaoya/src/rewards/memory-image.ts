import type { RewardMemory } from './models'

function image(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(Error('图片素材无法读取'))
    img.src = src
  })
}
async function embedded(src: string) {
  const response = await fetch(new URL(src, document.baseURI))
  if (!response.ok) throw Error('图片素材无法读取')
  const blob = await response.blob()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
function lines(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const result: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const { segment } of new Intl.Segmenter('zh-CN', { granularity: 'grapheme' }).segment(
      paragraph,
    )) {
      if (line && ctx.measureText(line + segment).width > width) {
        result.push(line)
        line = segment
      } else line += segment
    }
    result.push(line)
  }
  return result
}
/** Render existing static art and real text at print-friendly resolution, entirely offline. */
export async function memoryPng(memory: RewardMemory, detail: HTMLElement) {
  await document.fonts.ready
  await document.fonts.load('500 32px "Source Han Sans SC"')
  const scene = detail.querySelector<HTMLElement>('.reward-scene'),
    svg = scene?.querySelector<SVGSVGElement>('.pet-picture svg')
  if (!scene || !svg) throw Error('纪念场景尚未准备好')
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', '512')
  copy.setAttribute('height', '512')
  for (const el of copy.querySelectorAll<SVGElement>('.dog-frame,.winter-frame')) {
    if (el.getAttribute('data-first') !== 'true') {
      el.remove()
      continue
    }
    el.style.animation = 'none'
    el.style.opacity = '1'
  }
  for (const el of copy.querySelectorAll('image')) {
    const href = el.getAttribute('href') ?? el.getAttribute('xlink:href')
    if (href) {
      el.setAttribute('href', await embedded(href))
      el.removeAttribute('xlink:href')
    }
  }
  const pet = await image(
      'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(new XMLSerializer().serializeToString(copy)),
    ),
    background = getComputedStyle(scene).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1],
    backdrop = background ? await image(background) : null,
    canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')!
  canvas.width = 1200
  ctx.font = '700 54px "Source Han Sans SC"'
  const title = lines(ctx, memory.title, 1040)
  ctx.font = '400 32px "Source Han Sans SC"'
  const body = memory.text ? lines(ctx, memory.text, 1040) : []
  ctx.font = '400 24px "Source Han Sans SC"'
  const look = lines(ctx, `${memory.outfitName} · ${memory.backgroundName}`, 1040)
  canvas.height = 950 + title.length * 78 + body.length * 54 + look.length * 37
  ctx.fillStyle = '#fffaf0'
  ctx.fillRect(0, 0, 1200, canvas.height)
  ctx.fillStyle = '#526455'
  ctx.font = '500 26px "Source Han Sans SC"'
  ctx.fillText('小考鸭 · 备考纪念册', 80, 70)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(55, 110, 1090, 590, 30)
  ctx.clip()
  ctx.fillStyle = '#f0eddf'
  ctx.fillRect(55, 110, 1090, 590)
  if (backdrop) {
    const scale = Math.max(1090 / backdrop.width, 590 / backdrop.height),
      w = backdrop.width * scale,
      h = backdrop.height * scale
    ctx.drawImage(backdrop, 55 - (w - 1090) * 0.75, 110 - (h - 590) / 2, w, h)
  }
  ctx.drawImage(pet, 650, 190, 490, 490)
  ctx.restore()
  ctx.fillStyle = '#737568'
  ctx.font = '400 26px "Source Han Sans SC"'
  ctx.fillText(
    `${memory.date}  ·  ${memory.system === 'cpa' ? 'CPA' : memory.system === 'tax' ? '税务师' : '学习小记'}  ·  ${memory.year}年 · ${memory.subject}`,
    80,
    765,
  )
  let y = 835
  ctx.fillStyle = '#3e493e'
  ctx.font = '700 54px "Source Han Sans SC"'
  for (const line of title) {
    ctx.fillText(line, 80, y)
    y += 78
  }
  y += 14
  ctx.fillStyle = '#4b5147'
  ctx.font = '400 32px "Source Han Sans SC"'
  for (const line of body) {
    ctx.fillText(line, 80, y)
    y += 54
  }
  y += 32
  ctx.strokeStyle = '#ded9c8'
  ctx.beginPath()
  ctx.moveTo(80, y)
  ctx.lineTo(1120, y)
  ctx.stroke()
  y += 48
  ctx.fillStyle = '#78796e'
  ctx.font = '400 24px "Source Han Sans SC"'
  for (const line of look) {
    ctx.fillText(line, 80, y)
    y += 37
  }
  return canvas.toDataURL('image/png')
}
