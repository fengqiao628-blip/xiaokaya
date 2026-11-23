import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ClassicalEuropeMotion, WholeFrame } from './classical-europe-whole-frame'
import defaultManifest from '../../docs/design/古典欧洲-七位伙伴/manifest.json'
import './classical-europe.css'

const stateNames = { idle: '日常', study: '学习', rest: '休息', celebrate: '结束' }
const manifest = window.__classicalEuropePreviewManifest ?? defaultManifest
const actions = {
  duck: '轻抬旗帜，左右轻摆后收回',
  cat: '抬起阳伞，轻转伞柄后回落',
  bear: '轻提佩剑，前倾示礼后回正',
  rabbit: '举起花束，轻歪头闻花',
  dog: '抬爪扶镜，再低头看书',
  pig: '向前展示甜点架，再轻轻收回',
  panda: '递出茶托，微躬身示礼后收回',
}
const items = manifest.characters.map((c) => ({
  ...c,
  id: c.itemId,
  kind: 'outfit',
  companionId: c.id,
  stateAtlases: c.states,
  ready: false,
}))
window.__classicalEuropeReview = {
  previewOnly: true,
  price: 300,
  catalogChanged: false,
  manifest,
  motionMode: manifest.motionMode ?? 'whole-frame',
}
function Preview() {
  const [animal, setAnimal] = useState(document.body.dataset.defaultPet || 'duck'),
    [state, setState] = useState(
      document.body.dataset.defaultPet === 'study-group' ? 'study' : 'all',
    )
  const [active, setActive] = useState(!matchMedia('(prefers-reduced-motion: reduce)').matches),
    [backdrop, setBackdrop] = useState('paper'),
    [frameOverride, setFrameOverride] = useState(null),
    [playbackRate, setPlaybackRate] = useState(1)
  const shownItems = items.filter(
      (i) =>
        animal === 'all' ||
        (animal === 'study-group'
          ? manifest.studyRedrawCompanions?.includes(i.companionId)
          : i.companionId === animal),
    ),
    shownStates = state === 'all' ? Object.keys(stateNames) : [state],
    checkFrames = Math.max(
      ...shownItems.flatMap((i) => shownStates.map((s) => i.stateAtlases[s].frames.length)),
    )
  useEffect(() => setFrameOverride(null), [animal, state])
  return (
    <main
      data-backdrop={backdrop}
      className={[active ? '' : 'paused', animal === 'study-group' ? 'study-compare' : ''].join(
        ' ',
      )}
    >
      <header>
        <div>
          <p className="eyebrow">小考鸭 · 古典欧洲</p>
          <h1>七位伙伴的古典欧洲衣橱</h1>
          <p className="intro">日常、学习、休息、结束 · 每套300小鸭币 · 动作预览稿</p>
        </div>
        <span className="draft">修正版V{manifest.version} · 整幅重绘翻书</span>
      </header>
      <nav aria-label="动作预览设置">
        <div className="partner-tabs" role="group" aria-label="查看伙伴">
          {manifest.characters.map((c) => (
            <button
              key={c.id}
              aria-pressed={animal === c.id}
              aria-label={`查看${c.name}动作`}
              onClick={() => setAnimal(c.id)}
            >
              {c.name}
              <small>{c.title}</small>
            </button>
          ))}
          <button aria-pressed={animal === 'all'} onClick={() => setAnimal('all')}>
            七位总览
          </button>
          {manifest.studyRedrawCompanions && (
            <button
              aria-pressed={animal === 'study-group'}
              onClick={() => {
                setAnimal('study-group')
                setState('study')
              }}
            >
              五位翻书对照
            </button>
          )}
        </div>
        <div className="preview-controls">
          <div role="tablist" aria-label="动作状态">
            {[['all', '四态总览'], ...Object.entries(stateNames)].map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={state === key}
                onClick={() => setState(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="options">
            <label>
              速度
              <select
                aria-label="播放速度"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
              >
                <option value="1">正常播放</option>
                <option value="0.5">慢速播放</option>
              </select>
            </label>
            <label>
              底色
              <select
                aria-label="预览底色"
                value={backdrop}
                onChange={(e) => setBackdrop(e.target.value)}
              >
                <option value="paper">暖白</option>
                <option value="rose">浅蔷薇</option>
                <option value="night">夜色</option>
              </select>
            </label>
            <button
              className="motion-toggle"
              aria-pressed={!active}
              onClick={() => {
                setFrameOverride(null)
                setActive((v) => !v)
              }}
            >
              {active ? '关闭动画' : '开启动画'}
            </button>
          </div>
        </div>
      </nav>
      <p className="hint">
        {frameOverride !== null
          ? `逐帧检查：第${frameOverride + 1}帧。`
          : active
            ? `正在循环播放，每轮${3.2 / playbackRate}秒。`
            : '动画已关闭，显示首帧。'}{' '}
        每个时刻显示一张完整角色画面。可暂停并逐帧检查手部、道具及人物位置。
        五位学习动作各有12张整幅重绘，按伸手、捏页、过书脊、压平、收手的顺序播放。
      </p>
      <div className="frame-controls" aria-label="逐帧播放控制">
        <span>检查帧</span>
        {Array.from({ length: checkFrames }, (_, i) => (
          <button
            key={i}
            aria-pressed={frameOverride === i}
            onClick={() => {
              setActive(false)
              setFrameOverride(i)
            }}
          >
            第{i + 1}帧
          </button>
        ))}
        <button
          onClick={() => {
            setFrameOverride(null)
            setActive(true)
          }}
        >
          连续播放
        </button>
      </div>
      {shownItems.map((item) => (
        <section key={item.id} aria-label={`${item.name}动作预览`}>
          <div className="collection-heading">
            <div>
              <p>古典欧洲</p>
              <h2>
                {item.name} · {item.title}
              </h2>
            </div>
            <span className="price">
              300<small>小鸭币 / 套</small>
            </span>
          </div>
          <div className={shownStates.length === 1 ? 'cards single' : 'cards'}>
            {shownStates.map((s) => (
              <article key={s} data-animal={item.companionId} data-state={s}>
                <div className="stage">
                  <ClassicalEuropeMotion
                    item={item}
                    state={s}
                    active={active}
                    frameOverride={frameOverride}
                    playbackRate={playbackRate}
                  />
                </div>
                <div className="caption">
                  <h3>{stateNames[s]}</h3>
                  <p>
                    {s === 'idle'
                      ? actions[item.companionId]
                      : s === 'study'
                        ? '亲手把右页翻到左侧并压平'
                        : s === 'rest'
                          ? '保留头饰，闭眼小憩'
                          : '放下道具，双爪合拢鼓掌'}
                  </p>
                </div>
                <details>
                  <summary>{`查看${item.stateAtlases[s].frames.length}帧`}</summary>
                  <div className="frames">
                    {Array.from({ length: item.stateAtlases[s].frames.length }, (_, i) => (
                      <figure key={i}>
                        <WholeFrame item={item} state={s} frame={i} />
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
        本页为古典欧洲动作预览。服装价格按每套300小鸭币记录，确认后再接入正式商城；预览不会购买、换装或修改学习存档。
      </footer>
    </main>
  )
}
createRoot(document.getElementById('root')).render(<Preview />)
