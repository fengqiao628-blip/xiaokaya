import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { RewardAtlas } from '../../src/rewards/RewardArt'
import manifest from '../../docs/design/中秋赏月-四位伙伴/manifest.json'
import './midautumn-four.css'

const stateNames = { idle: '日常', study: '学习', rest: '休息', celebrate: '结束' }
const actions = {
  bear: '开食盒 · 展示月饼',
  dog: '轻提兔灯 · 耳尾轻动',
  pig: '吹凉桂花茶',
  panda: '移扇探头 · 轻轻一笑',
}
const items = manifest.characters.map((c) => ({
  id: `art-review-${c.id}`,
  name: `${c.name} · 中秋赏月 · ${c.title}`,
  kind: 'outfit',
  companionId: c.id,
  ready: false,
  stateAtlases: Object.fromEntries(
    Object.entries(c.states).map(([state, sheet]) => [
      state,
      { ...sheet, path: `../../../public/${sheet.path}` },
    ]),
  ),
}))
window.__midautumnReview = { draft: true, catalogChanged: false, manifest }

function Still({ sheet, frame }) {
  const pose = sheet.frames[frame],
    clip = `still-${sheet.path.split('/').slice(-2).join('-')}-${frame}`
  return (
    <svg viewBox="0 0 512 512" role="img" aria-label={`第${frame + 1}帧`}>
      <defs>
        <clipPath id={clip} clipPathUnits="userSpaceOnUse">
          <rect
            x={pose.sourceClip[0]}
            y={pose.sourceClip[1]}
            width={pose.sourceClip[2]}
            height={pose.sourceClip[3]}
          />
        </clipPath>
      </defs>
      <g
        transform={`translate(${pose.x} ${pose.y}) scale(${pose.scale})`}
        clipPath={`url(#${clip})`}
      >
        <image href={`./${sheet.path}`} width={sheet.width} height={sheet.height} />
      </g>
    </svg>
  )
}
function Preview() {
  const [state, setState] = useState('all'),
    [animal, setAnimal] = useState('all')
  const [active, setActive] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [backdrop, setBackdrop] = useState('paper')
  const shownStates = state === 'all' ? Object.keys(stateNames) : [state]
  const shownItems = items.filter((item) => animal === 'all' || item.companionId === animal)
  return (
    <main data-backdrop={backdrop} className={active ? '' : 'paused'}>
      <header>
        <div>
          <p className="eyebrow">小考鸭 · 中秋赏月</p>
          <h1>四位新伙伴，陪你慢慢学。</h1>
          <p className="intro">竹竹笑脸黑眼圈修正版 · 其余动作已确认 · 每组8帧，3.2秒循环</p>
        </div>
        <span className="draft">竹竹局部修正</span>
      </header>
      <nav aria-label="动作预览设置">
        <div role="tablist" aria-label="动作状态">
          {[['all', '四态总览'], ...Object.entries(stateNames)].map(([key, label]) => (
            <button
              role="tab"
              key={key}
              aria-selected={state === key}
              onClick={() => setState(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="options">
          <label>
            伙伴
            <select
              aria-label="筛选伙伴"
              value={animal}
              onChange={(e) => setAnimal(e.target.value)}
            >
              <option value="all">四位一起</option>
              {manifest.characters.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            底色
            <select
              aria-label="预览底色"
              value={backdrop}
              onChange={(e) => setBackdrop(e.target.value)}
            >
              <option value="paper">米白纸面</option>
              <option value="meadow">浅秋草地</option>
              <option value="night">夜色</option>
            </select>
          </label>
          <button
            className="motion-toggle"
            aria-pressed={!active}
            onClick={() => setActive((v) => !v)}
          >
            {active ? '关闭动画' : '开启动画'}
          </button>
        </div>
      </nav>
      <p className="hint">
        {active ? '正在循环播放。' : '动画已关闭，显示每种状态的首帧。'}{' '}
        展开卡片下方「查看8帧」可核对翻页、闭眼和双爪接触。
      </p>
      {shownStates.map((s) => (
        <section key={s} aria-label={`${stateNames[s]}动作`}>
          <div className="section-heading">
            <h2>{stateNames[s]}</h2>
            <span>
              {s === 'idle'
                ? '各有一个小小的中秋仪式'
                : s === 'study'
                  ? '捏起右页 → 越过书脊 → 左侧压平'
                  : s === 'rest'
                    ? '全程闭眼 · 头饰保留 · 道具放在身边'
                    : '双爪张开、合拢 · 一起庆祝'}
            </span>
          </div>
          <div className={shownItems.length === 1 ? 'cards single' : 'cards'}>
            {shownItems.map((item) => (
              <article key={item.id} data-animal={item.companionId} data-state={s}>
                <div className="stage">
                  <RewardAtlas item={item} state={s} active={active} />
                </div>
                <div className="caption">
                  <h3>
                    {item.name.split(' · ')[0]}
                    <small>{item.name.split(' · ')[2]}</small>
                  </h3>
                  <p>
                    {s === 'idle'
                      ? actions[item.companionId]
                      : s === 'study'
                        ? '亲手翻书'
                        : s === 'rest'
                          ? '软垫小憩'
                          : '双爪鼓掌'}
                  </p>
                </div>
                <details>
                  <summary>查看8帧</summary>
                  <div className="frames">
                    {Array.from({ length: 8 }, (_, i) => (
                      <figure key={i}>
                        <Still sheet={item.stateAtlases[s]} frame={i} />
                        <figcaption>{i + 1}</figcaption>
                      </figure>
                    ))}
                  </div>
                </details>
              </article>
            ))}
          </div>
        </section>
      ))}
      <footer>
        沿用实际图集播放器 ·
        本页只展示素材，不读取或写入正式学习存档，也不开放商品兑换。阿鸭、糯糯和奶糖保持现状。
      </footer>
    </main>
  )
}
createRoot(document.getElementById('root')).render(<Preview />)
