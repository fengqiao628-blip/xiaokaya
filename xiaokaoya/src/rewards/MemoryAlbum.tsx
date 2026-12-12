import { useMemo, useRef, useState } from 'react'
import { BookHeart, Plus, Download, Search } from 'lucide-react'
import { Modal } from '../components/ui'
import { useAppearance } from '../appearance/AppearanceProvider'
import { companions } from '../companions/Companion'
import { todayKey, prettyDate } from '../domain/dates'
import { RewardScene, type RewardProps, type RewardsData } from './RewardsWorkspace'
import { rewardCatalog, rewardItem, ownsItem } from './catalog'
import type { RewardMemory } from './models'
import { rewards } from './service'
import { isPersonalMemory, memoryKind } from './memory-kind'
import { memoryPng } from './memory-image'
import './memory-album.css'

type Props = RewardProps & { result: RewardsData }
type View = { mode: 'new' | 'edit' | 'detail'; id: string }
export function MemoryAlbum(props: Props) {
  const { result, busy } = props
  const [system, setSystem] = useState('all'),
    [year, setYear] = useState('all'),
    [kind, setKind] = useState('all'),
    [search, setSearch] = useState(''),
    [page, setPage] = useState(0),
    [view, setView] = useState<View | null>(null)
  const rows = useMemo(
    () =>
      result.memories
        .filter(
          (m) =>
            (system === 'all' || m.system === system) &&
            (year === 'all' || String(m.year) === year) &&
            (kind === 'all' || (kind === 'personal') === isPersonalMemory(m.sourceId)) &&
            (!search.trim() ||
              `${m.title}\n${m.text}\n${m.subject}`
                .toLocaleLowerCase()
                .includes(search.trim().toLocaleLowerCase())),
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [result.memories, system, year, kind, search],
  )
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rows.length / 12) - 1)),
    visible = rows.slice(currentPage * 12, currentPage * 12 + 12),
    months = [...new Set(visible.map((m) => m.date.slice(0, 7)))],
    memory = result.memories.find((m) => m.id === view?.id)
  const update = (set: (value: string) => void, value: string) => {
    set(value)
    setPage(0)
  }
  const create = () => setView({ mode: 'new', id: 'personal-memory:' + crypto.randomUUID() })
  return (
    <div className="memory-album">
      <div className="memory-album-toolbar">
        <div>
          <h2>
            <BookHeart size={21} />
            成长时间线
          </h2>
          <p>
            已收藏 {result.memories.length} 个时刻 · 我的珍藏{' '}
            {result.memories.filter((m) => isPersonalMemory(m.sourceId)).length} 张
          </p>
        </div>
        <button className="button primary" onClick={create} disabled={busy}>
          <Plus size={17} />
          留下今天的纪念
        </button>
      </div>
      <div className="reward-filters memory-filters">
        <label className="field">
          考试类别
          <select
            aria-label="纪念册考试类别"
            value={system}
            onChange={(e) => update(setSystem, e.target.value)}
          >
            <option value="all">全部考试与小记</option>
            <option value="cpa">CPA</option>
            <option value="tax">税务师</option>
          </select>
        </label>
        <label className="field">
          备考年度
          <select
            aria-label="纪念册年度"
            value={year}
            onChange={(e) => update(setYear, e.target.value)}
          >
            <option value="all">全部年度</option>
            {[...new Set(result.memories.map((m) => m.year))]
              .sort((a, b) => b - a)
              .map((y) => (
                <option key={y}>{y}</option>
              ))}
          </select>
        </label>
        <label className="field">
          纪念来源
          <select
            aria-label="纪念来源"
            value={kind}
            onChange={(e) => update(setKind, e.target.value)}
          >
            <option value="all">全部时刻</option>
            <option value="personal">我的珍藏</option>
            <option value="automatic">成长纪念</option>
          </select>
        </label>
        <label className="field memory-search">
          <span>
            <Search size={14} />
            查找回忆
          </span>
          <input
            type="search"
            aria-label="纪念关键词"
            placeholder="标题、感想或科目"
            value={search}
            onChange={(e) => update(setSearch, e.target.value)}
          />
        </label>
      </div>
      {!rows.length && (
        <div className="memory-empty">
          <BookHeart size={36} />
          <h3>{result.memories.length ? '没有找到这一段回忆' : '从第一张纪念卡开始'}</h3>
          <p>
            {result.memories.length
              ? '换个关键词或清除筛选，再看看。'
              : '一次小突破、一句鼓励，都可以留下来。首轮学习、模考复盘和正式考试也会自动留下纪念。'}
          </p>
          <button
            className="button outline"
            onClick={
              result.memories.length
                ? () => {
                    setSystem('all')
                    setYear('all')
                    setKind('all')
                    setSearch('')
                    setPage(0)
                  }
                : create
            }
          >
            {result.memories.length ? '清除筛选' : '留下我的第一张纪念'}
          </button>
        </div>
      )}
      <div className="memory-timeline">
        {months.map((month) => (
          <section className="memory-month" key={month} aria-label={month + '的纪念'}>
            <h3 className="memory-month-title">
              {month.slice(0, 4)}
              <span>{Number(month.slice(5))}月</span>
            </h3>
            <div className="reward-memory-grid">
              {visible
                .filter((m) => m.date.startsWith(month))
                .map((m) => {
                  const milestone = result.milestones.find((x) => x.id === m.sourceId)
                  return (
                    <article key={m.id} className="reward-memory" aria-label={'纪念卡：' + m.title}>
                      <RewardScene
                        item={rewardItem(m.backgroundId)}
                        pet={m.companionId}
                        outfitId={m.outfitId}
                        still
                      />
                      <div className="memory-card-copy">
                        <div className="memory-card-meta">
                          <span className="memory-kind">{memoryKind(m.sourceId, milestone)}</span>
                          <time dateTime={m.date}>
                            {prettyDate(m.date, { month: 'long', day: 'numeric' })}
                          </time>
                          <small>
                            {m.system === 'cpa'
                              ? 'CPA'
                              : m.system === 'tax'
                                ? '税务师'
                                : '学习小记'}{' '}
                            · {m.year}年
                          </small>
                        </div>
                        <h2>{m.title}</h2>
                        <p className="memory-excerpt">{m.text || '给这段经历留下一句话吧。'}</p>
                        {milestone && !milestone.active && (
                          <p className="reward-note">来源记录已更正，这段纪念仍为你保留。</p>
                        )}
                        <div className="memory-card-actions">
                          <button
                            className="text-button"
                            onClick={() => setView({ mode: 'detail', id: m.id })}
                          >
                            翻开这张纪念
                          </button>
                          <button
                            className="text-button"
                            onClick={() => setView({ mode: 'edit', id: m.id })}
                          >
                            编辑这张纪念卡
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
            </div>
          </section>
        ))}
      </div>
      {rows.length > 12 && (
        <nav className="memory-pagination" aria-label="纪念册分页">
          <button
            className="button outline"
            disabled={!currentPage}
            onClick={() => setPage(currentPage - 1)}
          >
            上一页
          </button>
          <span>
            第 {currentPage + 1} / {Math.ceil(rows.length / 12)} 页 · 共 {rows.length} 张
          </span>
          <button
            className="button outline"
            disabled={(currentPage + 1) * 12 >= rows.length}
            onClick={() => setPage(currentPage + 1)}
          >
            下一页
          </button>
        </nav>
      )}
      {view &&
        (view.mode === 'new' || memory) &&
        (view.mode === 'detail' && memory ? (
          <MemoryDetail
            memory={memory}
            onClose={() => setView(null)}
            onEdit={() => setView({ mode: 'edit', id: memory.id })}
          />
        ) : (
          <MemoryEditor
            key={view.id}
            {...props}
            memory={memory}
            sourceId={view.mode === 'new' ? view.id : memory!.sourceId}
            onClose={() => setView(null)}
            onSaved={(id) => {
              if (view.mode === 'new') {
                setSystem('all')
                setYear('all')
                setKind('all')
                setSearch('')
                setPage(0)
              }
              setView({ mode: 'detail', id })
            }}
          />
        ))}
    </div>
  )
}

function MemoryDetail({
  memory: m,
  onClose,
  onEdit,
}: {
  memory: RewardMemory
  onClose: () => void
  onEdit: () => void
}) {
  const ref = useRef<HTMLDivElement>(null),
    [exporting, setExporting] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState('')
  async function download() {
    if (!ref.current || exporting) return
    setExporting(true)
    setMessage('')
    setError('')
    try {
      const content = await memoryPng(m, ref.current)
      if (!window.desktop.memories) throw Error('请重新打开最新版本后导出图片')
      const saved = await window.desktop.memories.exportImage(content, `${m.date}-${m.title}`)
      setMessage(saved ? `图片已保存并回读校验：${saved.path}` : '已取消导出，纪念卡仍保存在册中。')
    } catch {
      setError('图片未能导出，请检查保存位置和可用空间后重试，纪念卡仍保留。')
    } finally {
      setExporting(false)
    }
  }
  return (
    <Modal title="纪念卡详情" busy={exporting} onClose={onClose} className="memory-detail-modal">
      <div className="memory-detail" ref={ref}>
        <RewardScene
          item={rewardItem(m.backgroundId)}
          pet={m.companionId}
          outfitId={m.outfitId}
          still
        />
        <div className="memory-detail-meta">
          <time dateTime={m.date}>
            {prettyDate(m.date, { year: 'numeric', month: 'long', day: 'numeric' })}
          </time>
          <span>
            {m.system === 'cpa' ? 'CPA' : m.system === 'tax' ? '税务师' : '学习小记'} · {m.year}年 ·{' '}
            {m.subject}
          </span>
        </div>
        <h3>{m.title}</h3>
        <p className="memory-full-text">{m.text || '给这段经历留下一句话吧。'}</p>
        <small>
          {m.outfitName} · {m.backgroundName}
        </small>
      </div>
      <div className="memory-detail-actions">
        <button className="button primary" disabled={exporting} onClick={() => void download()}>
          <Download size={16} />
          {exporting ? '正在制作图片…' : '保存纪念卡图片'}
        </button>
        <button className="button outline" disabled={exporting} onClick={onEdit}>
          编辑这张纪念卡
        </button>
      </div>
      {message && (
        <p className="memory-export-result" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="memory-export-error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  )
}

function MemoryEditor({
  memory: m,
  sourceId,
  onClose,
  onSaved,
  ...props
}: Props & {
  memory?: RewardMemory
  sourceId: string
  onClose: () => void
  onSaved: (id: string) => void
}) {
  const { season } = useAppearance(),
    { result, data, busy, run } = props,
    personal = isPersonalMemory(sourceId),
    milestone = result.milestones.find((x) => x.id === sourceId),
    initialPet = m?.companionId ?? data.preferences?.companionId ?? 'duck'
  const [pet, setPet] = useState(initialPet),
    [outfit, setOutfit] = useState(
      m?.outfitId ?? result.wardrobe?.outfits[initialPet] ?? `free:${initialPet}:${season}`,
    ),
    [background, setBackground] = useState(
      m?.backgroundId ?? result.wardrobe?.backgroundId ?? `free-bg:${season}`,
    ),
    [text, setText] = useState(m?.text ?? ''),
    [title, setTitle] = useState(m?.title ?? ''),
    [date, setDate] = useState(m?.date ?? todayKey()),
    [cycleId, setCycleId] = useState(milestone?.cycleId ?? ''),
    [revision] = useState(m?.revision),
    [saveError, setSaveError] = useState('')
  const outfits = rewardCatalog.filter(
      (i) =>
        i.kind === 'outfit' && i.companionId === pet && i.ready && ownsItem(i.id, result.owned),
    ),
    backgrounds = rewardCatalog.filter(
      (i) => i.kind === 'background' && i.ready && ownsItem(i.id, result.owned),
    )
  return (
    <Modal title={m ? '编辑纪念卡' : '留下今天的纪念'} busy={busy} onClose={onClose}>
      <form
        className="reward-memory-editor memory-editor"
        aria-label="编辑纪念卡"
        onSubmit={async (e) => {
          e.preventDefault()
          setSaveError('')
          let failure = ''
          const ok = await run(async () => {
            try {
              return await (personal
                ? rewards.savePersonalMemory({
                    sourceId,
                    revision,
                    date,
                    title,
                    cycleId: cycleId || null,
                    pet,
                    outfitId: outfit,
                    backgroundId: background,
                    text,
                  })
                : rewards.saveMemory(sourceId, pet, outfit, background, text))
            } catch (error) {
              failure =
                error instanceof Error ? error.message : '保存未完成，刚才的内容仍保留，请重试'
              throw error
            }
          }, '纪念卡已保存，首页换装不会改写这张卡')
          if (ok) onSaved('memory:' + sourceId)
          else setSaveError(failure || '保存未完成，刚才的内容仍保留，请重试')
        }}
      >
        {personal ? (
          <>
            <div className="form-columns">
              <label className="field">
                纪念日期
                <input
                  type="date"
                  aria-label="纪念日期"
                  required
                  max={todayKey()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label className="field">
                关联科目
                <select
                  aria-label="纪念关联科目"
                  value={cycleId}
                  onChange={(e) => setCycleId(e.target.value)}
                >
                  <option value="">生活与学习小记</option>
                  {data.cycles.map((c) => {
                    const s = data.subjects.find((x) => x.id === c.subjectId),
                      p = data.plans.find((x) => x.id === c.annualPlanId)
                    return (
                      <option key={c.id} value={c.id}>
                        {p?.year} · {s?.system === 'cpa' ? 'CPA' : '税务师'} · {s?.name}
                        {c.archivedAt ? ' · 已归档' : ''}
                      </option>
                    )
                  })}
                </select>
              </label>
            </div>
            <label className="field">
              给这一刻起个名字
              <input
                aria-label="纪念标题"
                required
                maxLength={120}
                placeholder="例如：今天终于弄懂了合并报表"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
          </>
        ) : (
          <div className="memory-source">
            <strong>{m?.title}</strong>
            <p>
              {m?.date} · {m?.subject} · {m?.year}年
            </p>
          </div>
        )}
        <div className="reward-config-grid">
          <label className="field">
            纪念伙伴
            <select
              aria-label="纪念伙伴"
              value={pet}
              onChange={(e) => {
                setPet(e.target.value)
                setOutfit(`free:${e.target.value}:${season}`)
              }}
            >
              {companions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            纪念服装
            <select
              aria-label="纪念服装"
              value={outfit}
              onChange={(e) => setOutfit(e.target.value)}
            >
              {outfits.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            纪念背景
            <select
              aria-label="纪念背景"
              value={background}
              onChange={(e) => setBackground(e.target.value)}
            >
              {backgrounds.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <RewardScene item={rewardItem(background)} pet={pet} outfitId={outfit} still />
        <label className="field">
          留一句感想
          <textarea
            aria-label="纪念卡感想"
            maxLength={2000}
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="记下当时的心情，写一点点也很好。"
          />
        </label>
        <small className="memory-editor-hint">
          {text.length}/2000字 · 纪念卡免费保存，搭配会单独保留。
        </small>
        {saveError && (
          <p className="memory-save-error" role="alert">
            {saveError}
          </p>
        )}
        <div className="reward-actions">
          <button className="button primary" disabled={busy}>
            保存纪念卡
          </button>
          <button className="button outline" type="button" disabled={busy} onClick={onClose}>
            取消编辑
          </button>
        </div>
      </form>
    </Modal>
  )
}
