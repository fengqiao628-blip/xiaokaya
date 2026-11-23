import type { DiaryEntry, DiaryInput } from '../../domain/diary'
import { blankDiary, diarySignature, meaningfulDiary } from '../../domain/diary'
import { DiaryService, DiaryConflictError } from '../../services/diary'

export interface LocalDiaryDraft {
  id: string
  value: DiaryInput
  revision: number
}
export function readDiaryDraft(storage: Storage | null, key: string): LocalDiaryDraft | null {
  try {
    const raw = storage?.getItem(key)
    if (!raw) return null
    const draft = JSON.parse(raw)
    if (
      typeof draft.id !== 'string' ||
      !draft.id ||
      draft.id.length > 200 ||
      !Number.isInteger(draft.revision) ||
      draft.revision < 0
    )
      return null
    const v = draft.value
    if (
      !v ||
      typeof v.entryDate !== 'string' ||
      v.entryDate.length > 10 ||
      typeof v.title !== 'string' ||
      v.title.length > 160 ||
      typeof v.content !== 'string' ||
      v.content.length > 30000 ||
      ![null, 'happy', 'calm', 'fulfilled', 'tired', 'down'].includes(v.mood)
    )
      return null
    return draft
  } catch {
    return null
  }
}

/** Each editor serializes writes; synchronous draft mirroring protects the debounce gap. */
export class DiaryEditor {
  id: string
  value: DiaryInput
  entry: DiaryEntry | null
  revision: number
  savedSignature: string
  state: 'empty' | 'pending' | 'saving' | 'saved' | 'error' = 'empty'
  error = ''
  draftWarning = ''
  recovered = false
  conflict = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private writing: Promise<boolean> | undefined
  private composing = false
  constructor(
    private service: DiaryService,
    private storage: Storage | null,
    private key: string,
    private notify: () => void,
    entry: DiaryEntry | null = null,
    draft: LocalDiaryDraft | null = null,
  ) {
    this.id = draft?.id ?? entry?.id ?? crypto.randomUUID()
    this.value =
      draft?.value ??
      (entry
        ? {
            entryDate: entry.entryDate,
            title: entry.title,
            content: entry.content,
            mood: entry.mood,
          }
        : blankDiary())
    this.entry = entry
    this.revision = draft?.revision ?? entry?.revision ?? 0
    this.savedSignature = diarySignature(entry ?? blankDiary())
    this.state = entry ? 'saved' : 'empty'
    if (draft && diarySignature(this.value) !== this.savedSignature) {
      this.recovered = true
      this.state = 'pending'
    }
    if (draft && entry && diarySignature(this.value) === this.savedSignature) {
      this.revision = entry.revision
      this.clearMirror()
    }
  }
  get dirty() {
    return diarySignature(this.value) !== this.savedSignature
  }
  get readonly() {
    return Boolean(this.entry?.deletedAt)
  }
  update(change: Partial<DiaryInput>) {
    if (this.readonly) return
    this.value = { ...this.value, ...change }
    this.recovered = false
    this.error = ''
    this.conflict = false
    this.state = this.dirty ? 'pending' : this.entry ? 'saved' : 'empty'
    this.mirror()
    this.schedule()
    this.notify()
  }
  private mirror() {
    try {
      if (!this.storage) throw Error('Draft storage unavailable')
      this.storage.setItem(
        this.key,
        JSON.stringify({ id: this.id, value: this.value, revision: this.revision }),
      )
      this.draftWarning = ''
    } catch {
      this.draftWarning = '草稿暂存失败，请等待日记保存成功后再离开。'
    }
  }
  clearMirror() {
    try {
      const draft = readDiaryDraft(this.storage, this.key)
      if (draft?.id === this.id && diarySignature(draft.value) === diarySignature(this.value))
        this.storage?.removeItem(this.key)
    } catch {}
  }
  cancel() {
    if (this.timer) clearTimeout(this.timer)
    this.timer = undefined
  }
  compose(active: boolean) {
    this.composing = active
    if (active) this.cancel()
    else this.schedule()
  }
  private schedule() {
    this.cancel()
    if (!this.composing && this.dirty && !this.readonly)
      this.timer = setTimeout(() => {
        void this.flush()
      }, 600)
  }
  async flush(): Promise<boolean> {
    this.cancel()
    if (this.writing) {
      const ok = await this.writing
      return ok ? this.flush() : false
    }
    if (this.readonly || !this.dirty || (!this.entry && !meaningfulDiary(this.value))) return true
    const value = { ...this.value },
      signature = diarySignature(value),
      revision = this.revision
    this.state = 'saving'
    this.notify()
    const operation = (async () => {
      try {
        const saved = await this.service.save(this.id, value, revision)
        this.entry = saved
        this.revision = saved.revision
        this.savedSignature = signature
        this.error = ''
        this.conflict = false
        this.recovered = false
        this.draftWarning = ''
        this.state = this.dirty ? 'pending' : 'saved'
        if (!this.dirty) this.clearMirror()
        else this.mirror()
        return true
      } catch (error) {
        this.state = 'error'
        this.error = error instanceof Error ? error.message : '保存失败，请重试'
        this.conflict = error instanceof DiaryConflictError
        return false
      }
    })()
    this.writing = operation
    let ok: boolean
    try {
      ok = await operation
    } finally {
      this.writing = undefined
      this.notify()
    }
    return ok && this.dirty ? this.flush() : ok
  }
}
