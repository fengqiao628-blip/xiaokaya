const smooth = (t) => {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}
const bezier = (a, b, c, d, t) =>
  [0, 1].map(
    (i) =>
      (1 - t) ** 3 * a[i] +
      3 * (1 - t) ** 2 * t * b[i] +
      3 * (1 - t) * t * t * c[i] +
      t ** 3 * d[i],
  )
export function readingRigPose(rig, u) {
  u = ((u % 1) + 1) % 1
  const [cx, cy] = rig.book,
    at = (x, y) => [cx + x, cy + y],
    S = rig.shoulder,
    R = at(72, 22),
    G = at(32.5, -13.5),
    L = at(-32.5, -13.5),
    [l1, l2] = rig.lengths
  let P,
    angle = 0,
    opacity = 0,
    label = '安静阅读'
  if (u < 0.12) P = R
  else if (u < 0.25) {
    P = bezier(R, at(90, 40), at(60, 35), G, smooth((u - 0.12) / 0.13))
    label = '伸手捏住右页'
    opacity = smooth((u - 0.21) / 0.04)
  } else if (u < 0.68) {
    angle = Math.PI * smooth((u - 0.25) / 0.43)
    P = at(32.5 * Math.cos(angle), -13.5 - 22.5 * Math.sin(angle))
    opacity = 1
    label = angle < Math.PI / 2 ? '抬起右页' : '越过书脊，落向左页'
  } else if (u < 0.75) {
    angle = Math.PI
    P = at(-32.5, -13.5 + 2 * Math.sin((Math.PI * (u - 0.68)) / 0.07))
    opacity = 1
    label = '压平左页'
  } else if (u < 0.95) {
    angle = Math.PI
    P = bezier(L, at(-13, -30), at(100, 65), R, smooth((u - 0.75) / 0.2))
    opacity = 1 - smooth((u - 0.75) / 0.06)
    label = '松开书页，收手'
  } else P = R
  const dx = P[0] - S[0],
    dy = P[1] - S[1],
    d = Math.hypot(dx, dy),
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - a * a)),
    E = [S[0] + (a * dx) / d + (h * dy) / d, S[1] + (a * dy) / d - (h * dx) / d]
  const a1 = (Math.atan2(E[1] - S[1], E[0] - S[0]) * 180) / Math.PI,
    a2 = (Math.atan2(P[1] - E[1], P[0] - E[0]) * 180) / Math.PI
  const dxp = 65 * Math.cos(angle),
    lift = -45 * Math.sin(angle),
    curl = 5 * Math.sin(angle),
    x = cx + dxp,
    y = cy - 27 + lift,
    pageHeight = 11 + 40 * Math.sin(angle)
  const path = `M${cx} ${cy} C${cx + dxp * 0.4 + curl} ${cy - 13.5 + lift * 0.45} ${x + curl} ${y - 2} ${x} ${y} L${x} ${y + pageHeight} C${x - curl} ${y + pageHeight + 2} ${cx + dxp * 0.4} ${cy - 3 + lift * 0.4} ${cx} ${cy + 11} Z`
  return {
    u,
    shoulder: S,
    elbow: E,
    hand: P,
    angle,
    opacity,
    label,
    path,
    upperTransform: `translate(${S}) rotate(${a1}) scale(${l1 / rig.upper.pinDistance})`,
    foreTransform: `translate(${P}) rotate(${a2})`,
    towelTransform: `translate(${E[0] + (P[0] - E[0]) * 0.65} ${E[1] + (P[1] - E[1]) * 0.65 + 3}) rotate(${Math.sin(angle) * 3})`,
    upperLength: Math.hypot(E[0] - S[0], E[1] - S[1]),
    foreLength: Math.hypot(P[0] - E[0], P[1] - E[1]),
    reach: d,
  }
}
export function rigImageMarkup(part, uri, sheet) {
  const [x, y, w, h] = part.bounds,
    [px, py] = part.pin
  return `<svg x="${-px}" y="${-py}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><image href="${uri}" width="${sheet.width}" height="${sheet.height}"/></svg>`
}
export function readingRigMarkup(rig, body, arms, prefix) {
  const [x, y, s] = rig.bodyTransform,
    id = prefix + '-paper',
    clip = prefix + '-fore',
    handPart = { ...rig.fore, pin: rig.fore.handPin }
  const bodyMarkup = `<image data-rig-body="true" href="${body}" width="${rig.bodyWidth}" height="${rig.bodyHeight}" transform="translate(${x} ${y}) scale(${s})"/>`
  const upperMarkup = `<g data-rig-upper="true">${rigImageMarkup(rig.upper, arms, rig.armSheet)}</g>`
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".2"><stop stop-color="#fff8e6"/><stop offset=".65" stop-color="#f9e8c9"/><stop offset="1" stop-color="#e8cea5"/></linearGradient><clipPath id="${clip}"><rect x="${-rig.lengths[1] - 8}" y="-45" width="${rig.lengths[1] + 40}" height="90"/></clipPath></defs>${upperMarkup}${bodyMarkup}<path data-rig-page="true" fill="url(#${id})" stroke="#a97951" stroke-width=".85" stroke-linejoin="round"/>${rig.towel ? `<g data-rig-towel="true"><g transform="scale(${rig.towel.scale})">${rigImageMarkup(rig.towel, arms, rig.armSheet)}</g></g>` : ''}<g data-rig-fore="true"><g clip-path="url(#${clip})"><g transform="scale(${rig.fore.handScale})">${rigImageMarkup(handPart, arms, rig.armSheet)}</g></g></g>`
}
export function updateReadingRig(svg, rig, u) {
  const p = readingRigPose(rig, u)
  svg.querySelector('[data-rig-upper]').setAttribute('transform', p.upperTransform)
  svg.querySelector('[data-rig-fore]').setAttribute('transform', p.foreTransform)
  svg.querySelector('[data-rig-page]').setAttribute('d', p.path)
  svg.querySelector('[data-rig-page]').setAttribute('opacity', p.opacity)
  svg.querySelector('[data-rig-towel]')?.setAttribute('transform', p.towelTransform)
  svg.dataset.motionMode = 'coupled-reading-rig'
  svg.dataset.time = String(p.u)
  svg.dataset.phase = p.label
  svg.dataset.hand = JSON.stringify(p.hand)
  svg.dataset.elbow = JSON.stringify(p.elbow)
  return p
}
