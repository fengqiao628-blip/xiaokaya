import { z } from 'zod'
import { db, type StudyDatabase } from '../data/database'
import { exclusive } from '../data/operation-gate'
import { validDate } from '../domain/dates'
import { diarySignature, meaningfulDiary, type DiaryInput, type DiaryEntry } from '../domain/diary'

const inputSchema = z
  .object({
    entryDate: z.string().refine(validDate, '请选择有效的日记日期'),
    title: z.string().max(160, '标题最多160字'),
    content: z.string().max(30000, '正文最多30000字'),
    mood: z.enum(['happy', 'calm', 'fulfilled', 'tired', 'down']).nullable(),
  })
  .strict()
export class DiaryConflictError extends Error {
  constructor() {
    super('这篇日记已在其他地方更新，请另存为新日记，或从列表重新打开。')
  }
}
export class DiaryService {
  constructor(public database: StudyDatabase = db) {}
  save(id: string, input: DiaryInput, expectedRevision: number): Promise<DiaryEntry> {
    const parsed = inputSchema.safeParse(input)
    if (!parsed.success) return Promise.reject(new Error(parsed.error.issues[0].message))
    if (!id || id.length > 200 || !Number.isInteger(expectedRevision) || expectedRevision < 0)
      return Promise.reject(new Error('日记标识或版本无效'))
    return exclusive(() =>
      this.database.transaction('rw', this.database.diaryEntries, async () => {
        const current = await this.database.diaryEntries.get(id)
        if (current?.deletedAt) throw new DiaryConflictError()
        if (current && diarySignature(current) === diarySignature(parsed.data)) return current
        if ((current?.revision ?? 0) !== expectedRevision) throw new DiaryConflictError()
        if (!current && !meaningfulDiary(parsed.data))
          throw new Error('先写一点内容，或选一个今天的心情吧')
        const now = new Date().toISOString()
        const entry: DiaryEntry = {
          ...parsed.data,
          id,
          createdAt: current?.createdAt ?? now,
          updatedAt: now,
          revision: (current?.revision ?? 0) + 1,
          deletedAt: null,
        }
        await this.database.diaryEntries.put(entry)
        return entry
      }),
    )
  }
  setTrashed(entry: DiaryEntry, trashed: boolean): Promise<DiaryEntry> {
    return exclusive(() =>
      this.database.transaction('rw', this.database.diaryEntries, async () => {
        const current = await this.database.diaryEntries.get(entry.id)
        if (!current || current.revision !== entry.revision) throw new DiaryConflictError()
        if (Boolean(current.deletedAt) === trashed) return current
        const now = new Date().toISOString(),
          updated = {
            ...current,
            deletedAt: trashed ? now : null,
            updatedAt: now,
            revision: current.revision + 1,
          }
        await this.database.diaryEntries.put(updated)
        return updated
      }),
    )
  }
}
export const diary = new DiaryService()
