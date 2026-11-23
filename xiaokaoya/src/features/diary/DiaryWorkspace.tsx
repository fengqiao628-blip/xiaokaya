import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Search, Save, Trash2, RotateCcw, List, NotebookPen, FileText } from 'lucide-react'
import { db } from '../../data/database'
import { diary } from '../../services/diary'
import {
  DIARY_MOODS,
  DIARY_OUTLINE,
  diaryTitle,
  meaningfulDiary,
  type DiaryEntry,
} from '../../domain/diary'
import { DiaryEditor, readDiaryDraft } from './editor'
import './diary.css'
import { rewards } from '../../rewards/service'

export function DiaryWorkspace() {
  const entries = useLiveQuery(() => db.diaryEntries.toArray(), [])
  const dataset = useLiveQuery(() => db.datasetMeta.get('dataset'), [])
  const session = useRef<DiaryEditor | null>(null),
    mounted = useRef(false)
  const [, redraw] = useState(0),
    [search, setSearch] = useState(''),
    [date, setDate] = useState(''),
    [trash, setTrash] = useState(false),
    [mobileView, setMobileView] = useState<'list' | 'editor'>('editor'),
    [switching, setSwitching] = useState(false),
    [confirmTrash, setConfirmTrash] = useState(false)
  const [rewardMessage, setRewardMessage] = useState('')
  const body = useRef<HTMLTextAreaElement>(null)
  const notify = () => {
    if (mounted.current) redraw((n) => n + 1)
  }
  const makeEditor = (entry: DiaryEntry | null = null) => {
    let storage: Storage | null = null
    try {
      storage = window.localStorage
    } catch {}
    return new DiaryEditor(
      diary,
      storage,
      'xiaokaoya.diary-draft.' + dataset!.datasetId,
      notify,
      entry,
    )
  }
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      const current = session.current
      current?.cancel()
      if (current && !current.recovered) void current.flush()
    }
  }, [])
  useEffect(() => {
    if (!entries || !dataset || session.current) return
    let storage: Storage | null = null
    try {
      storage = window.localStorage
    } catch {}
    const key = 'xiaokaoya.diary-draft.' + dataset.datasetId,
      draft = readDiaryDraft(storage, key)
    const source = draft ? entries.find((e) => e.id === draft.id) : undefined
    const latest = [...entries]
      .filter((e) => !e.deletedAt)
      .sort(
        (a, b) => b.entryDate.localeCompare(a.entryDate) || b.updatedAt.localeCompare(a.updatedAt),
      )[0]
    const recovered =
      draft && source?.deletedAt ? { ...draft, id: crypto.randomUUID(), revision: 0 } : draft
    session.current = new DiaryEditor(
      diary,
      storage,
      key,
      notify,
      draft ? (source?.deletedAt ? null : (source ?? null)) : (latest ?? null),
      recovered,
    )
    setMobileView('editor')
    notify()
  }, [entries, dataset])
  const editor = session.current
  const choose = async (entry: DiaryEntry | null) => {
    if (!editor || switching) return
    setSwitching(true)
    try {
      if (!(await editor.flush())) return
      editor.cancel()
      session.current = makeEditor(entry)
      if (!entry) {
        setSearch('')
        setDate('')
        setTrash(false)
      }
      setConfirmTrash(false)
      setMobileView('editor')
      notify()
    } finally {
      setSwitching(false)
    }
  }
  const showList = async () => {
    if (editor && (await editor.flush())) setMobileView('list')
  }
  const moveTrash = async () => {
    if (!editor || switching) return
    setSwitching(true)
    try {
      if (!(await editor.flush()) || !editor.entry) return
      await diary.setTrashed(editor.entry, true)
      editor.clearMirror()
      editor.cancel()
      session.current = makeEditor()
      setConfirmTrash(false)
      setMobileView('list')
      notify()
    } catch (error) {
      editor.error = error instanceof Error ? error.message : '移入回收站失败'
      editor.state = 'error'
      notify()
    } finally {
      setSwitching(false)
    }
  }
  const restore = async () => {
    if (!editor?.entry || switching) return
    setSwitching(true)
    try {
      const restored = await diary.setTrashed(editor.entry, false)
      session.current = makeEditor(restored)
      setTrash(false)
      setSearch('')
      setDate('')
      notify()
    } catch (error) {
      editor.error = error instanceof Error ? error.message : '恢复失败'
      editor.state = 'error'
      notify()
    } finally {
      setSwitching(false)
    }
  }
  const saveAs = async () => {
    if (!editor) return
    const value = { ...editor.value }
    editor.cancel()
    const fresh = makeEditor()
    session.current = fresh
    fresh.update(value)
    await fresh.flush()
    notify()
  }
  const list = (entries ?? [])
    .filter(
      (e) =>
        Boolean(e.deletedAt) === trash &&
        (!date || e.entryDate === date) &&
        (!search.trim() ||
          (e.title + '\n' + e.content)
            .toLocaleLowerCase()
            .includes(search.trim().toLocaleLowerCase())),
    )
    .sort(
      (a, b) => b.entryDate.localeCompare(a.entryDate) || b.updatedAt.localeCompare(a.updatedAt),
    )
  const count = (entries ?? []).filter((e) => !e.deletedAt).length,
    trashCount = (entries ?? []).filter((e) => e.deletedAt).length
  const stateLabel = !editor
    ? '正在读取日记…'
    : editor.recovered
      ? '已恢复未保存草稿，可继续编辑。'
      : editor.state === 'saving'
        ? '正在保存…'
        : editor.state === 'saved'
          ? '已保存到本机'
          : editor.state === 'error'
            ? editor.draftWarning
              ? '保存未完成，请保留编辑内容'
              : '保存未完成，草稿已保留'
            : editor.state === 'pending'
              ? '正在等待自动保存…'
              : '开始写下今天的想法'
  return (
    <div
      className="diary-workspace"
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault()
          if (editor && !editor.readonly) void editor.flush()
        }
      }}
    >
      <div className="diary-toolbar">
        <p>
          <NotebookPen size={19} />
          <span>
            共 <strong>{count}</strong> 篇日记
          </span>
        </p>
        <div className="diary-toolbar-actions">
          <button
            className="button outline diary-mobile-list"
            onClick={showList}
            disabled={switching}
          >
            <List size={16} />
            日记列表
          </button>
          <button
            className="button primary"
            onClick={() => void choose(null)}
            disabled={!editor || switching}
          >
            <Plus size={17} />
            新建日记
          </button>
        </div>
      </div>
      <div className="diary-layout">
        <section
          className="diary-master"
          aria-label="日记列表"
          data-mobile-hidden={mobileView !== 'list'}
        >
          <div className="diary-list-tabs">
            <button aria-pressed={!trash} onClick={() => setTrash(false)}>
              我的日记 <span>{count}</span>
            </button>
            <button aria-pressed={trash} onClick={() => setTrash(true)}>
              回收站 <span>{trashCount}</span>
            </button>
          </div>
          <label className="diary-search">
            <Search size={16} />
            <span className="diary-sr-only">搜索日记</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索标题或正文"
            />
          </label>
          <label className="diary-date-filter">
            按日期查找
            <input
              type="date"
              aria-label="筛选日记日期"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          {(search || date) && (
            <button
              className="text-button diary-clear"
              onClick={() => {
                setSearch('')
                setDate('')
              }}
            >
              清除筛选
            </button>
          )}
          <div className="diary-entry-list">
            {entries === undefined ? (
              <p role="status">正在读取日记…</p>
            ) : list.length === 0 ? (
              <div className="diary-empty">
                <NotebookPen size={30} />
                <p>
                  {search || date
                    ? '没有找到匹配的日记'
                    : trash
                      ? '回收站是空的'
                      : '还没有日记，写下今天的第一篇吧。'}
                </p>
              </div>
            ) : (
              list.map((entry) => {
                const mood = DIARY_MOODS.find((m) => m.id === entry.mood)
                return (
                  <button
                    key={entry.id}
                    className="diary-list-entry"
                    aria-label={'打开日记：' + diaryTitle(entry)}
                    aria-pressed={editor?.id === entry.id}
                    onClick={() => void choose(entry)}
                    disabled={switching}
                  >
                    <span className="diary-list-date">
                      {entry.entryDate}
                      {mood && (
                        <span>
                          {mood.emoji} {mood.label}
                        </span>
                      )}
                    </span>
                    <strong>{diaryTitle(entry)}</strong>
                    <span className="diary-excerpt">
                      {entry.content.trim() || '今天的心情，也值得记录。'}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </section>
        <section
          className="diary-editor"
          aria-label="日记编辑区"
          data-mobile-hidden={mobileView !== 'editor'}
        >
          {!editor ? (
            <p role="status">正在准备日记本…</p>
          ) : (
            <>
              <div className="diary-editor-top">
                <span className="diary-save-status" role="status" data-save-state={editor.state}>
                  {editor.readonly ? '回收站中的日记，可恢复后继续编辑。' : stateLabel}
                </span>
                {!editor.readonly && (
                  <button
                    className={`button ${editor.state === 'saved' ? 'outline' : 'primary'}`}
                    onClick={() => void editor.flush()}
                    disabled={
                      switching ||
                      editor.state === 'saving' ||
                      (!editor.entry && !meaningfulDiary(editor.value))
                    }
                  >
                    <Save size={16} />
                    保存日记
                  </button>
                )}
              </div>
              {editor.draftWarning && (
                <p className="diary-error" role="alert">
                  {editor.draftWarning}
                </p>
              )}
              {editor.error && (
                <div className="diary-error" role="alert">
                  <p>{editor.error}</p>
                  {editor.conflict && (
                    <button className="button outline" onClick={() => void saveAs()}>
                      另存为新日记
                    </button>
                  )}
                </div>
              )}
              <fieldset disabled={editor.readonly || switching} className="diary-fields">
                <label className="field">
                  日记标题
                  <input
                    className="diary-title-input"
                    aria-label="日记标题"
                    maxLength={160}
                    value={editor.value.title}
                    placeholder="给这一天起个名字（选填）"
                    onChange={(e) => editor.update({ title: e.target.value })}
                  />
                </label>
                <div className="diary-date-row">
                  <label className="field">
                    日记日期
                    <input
                      type="date"
                      aria-label="日记日期"
                      value={editor.value.entryDate}
                      onChange={(e) => editor.update({ entryDate: e.target.value })}
                    />
                  </label>
                  <button
                    className="button outline"
                    onClick={() => {
                      const previous = editor.value.content
                      const prefix = previous ? previous + '\n\n' : ''
                      const firstAnswer = prefix.length + DIARY_OUTLINE.indexOf('\n') + 1
                      editor.update({
                        content: prefix + DIARY_OUTLINE,
                      })
                      requestAnimationFrame(() => {
                        body.current?.focus()
                        body.current?.setSelectionRange(firstAnswer, firstAnswer)
                        if (!previous && body.current) body.current.scrollTop = 0
                      })
                    }}
                    aria-label="插入学习复盘提纲"
                  >
                    <FileText size={16} />
                    复盘提纲
                  </button>
                </div>
                <label className="field diary-body-label">
                  正文
                  <textarea
                    ref={body}
                    aria-label="日记正文"
                    maxLength={30000}
                    value={editor.value.content}
                    placeholder="写下今天的学习心情、收获，或想对自己说的话…"
                    onChange={(e) => editor.update({ content: e.target.value })}
                    onCompositionStart={() => editor.compose(true)}
                    onCompositionEnd={() => editor.compose(false)}
                  />
                </label>
                <div className="diary-mood">
                  <span>
                    今天的心情 <small>选填</small>
                  </span>
                  <div role="group" aria-label="今天的心情">
                    {DIARY_MOODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={editor.value.mood === m.id}
                        onClick={() =>
                          editor.update({ mood: editor.value.mood === m.id ? null : m.id })
                        }
                      >
                        <span aria-hidden="true">{m.emoji}</span>
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </fieldset>
              <div className="diary-editor-footer">
                <span>{editor.value.content.length.toLocaleString()} / 30,000 字</span>
                {!editor.readonly && (
                  <button
                    className="text-button"
                    disabled={switching || !editor.value.content.trim()}
                    onClick={async () => {
                      setSwitching(true)
                      try {
                        if (await editor.flush()) {
                          await rewards.summary(editor.id)
                          setRewardMessage(
                            '学习小结已确认，可在奖励与纪念的钱包中查看；每天奖励一次。',
                          )
                        }
                      } catch (e) {
                        setRewardMessage(e instanceof Error ? e.message : '小结保存失败，请重试')
                      } finally {
                        setSwitching(false)
                      }
                    }}
                  >
                    记为学习小结
                  </button>
                )}
                {editor.readonly ? (
                  <button
                    className="button outline"
                    onClick={() => void restore()}
                    disabled={switching}
                  >
                    <RotateCcw size={16} />
                    恢复日记
                  </button>
                ) : (
                  editor.entry && (
                    <button
                      className="text-button diary-trash"
                      onClick={() => setConfirmTrash(true)}
                      disabled={switching}
                    >
                      <Trash2 size={15} />
                      移入回收站
                    </button>
                  )
                )}
              </div>
              {confirmTrash && (
                <div className="diary-delete-confirm" role="group" aria-label="确认移入回收站">
                  <p>将这篇日记移入回收站？之后仍可恢复。</p>
                  <button className="button outline" onClick={() => setConfirmTrash(false)}>
                    取消
                  </button>
                  <button
                    className="button primary"
                    onClick={() => void moveTrash()}
                    disabled={switching}
                  >
                    确认移入回收站
                  </button>
                </div>
              )}
              <p className="diary-local-note">
                输入后自动保存到本机。日记和回收站会随完整备份一起导出。
              </p>
              {rewardMessage && (
                <p className="diary-local-note" role="status">
                  {rewardMessage}
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
