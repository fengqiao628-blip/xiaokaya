import Dexie from 'dexie'
import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import { safetyContext } from './safety-helpers'
import { DiaryService } from '../../src/services/diary'
import { DiaryEditor, readDiaryDraft } from '../../src/features/diary/editor'
import { StudyDatabase } from '../../src/data/database'
import { V7_SCHEMA, V7_TABLES } from '../../src/data/schema'
import { DATABASE_VERSION } from '../../src/shared/identity'
import { initializeDatabase } from '../../src/data/backup/bootstrap'
import { readNativeDatabase } from '../../src/data/backup/native-reader'
import { readPayload, makeBackup, replacePayload } from '../../src/data/backup/payload'
import { inspectBackup, parseBackup, validateData, sealBackup } from '../../src/shared/backup'
import type { DiaryInput } from '../../src/domain/diary'

let ctx: Awaited<ReturnType<typeof safetyContext>>, service: DiaryService
const extra: StudyDatabase[] = []
beforeEach(async () => {
  ctx = await safetyContext()
  service = new DiaryService(ctx.database)
})
afterEach(async () => {
  vi.restoreAllMocks()
  for (const d of [...extra.splice(0), ctx.database]) {
    d.close()
    await d.delete()
  }
})
const value = (content = '今天理解了合并报表。\n心情逐渐平静。'): DiaryInput => ({
  entryDate: '2026-11-19',
  title: '学习的小收获',
  content,
  mood: 'fulfilled',
})
function storage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v)
    },
    removeItem: (k) => {
      data.delete(k)
    },
    clear: () => data.clear(),
    key: (i) => [...data.keys()][i] ?? null,
  }
}
it('saves, edits and reopens exact multi-line text without changing learning records', async () => {
  const before = await readPayload(ctx.database),
    id = crypto.randomUUID()
  const first = await service.save(id, value(), 0)
  const updated = await service.save(
    id,
    { ...value(), content: '保留缩进\n  一点点进步 😊' },
    first.revision,
  )
  expect(updated.createdAt).toBe(first.createdAt)
  expect(updated.revision).toBe(2)
  expect((await ctx.database.diaryEntries.get(id))?.content).toBe('保留缩进\n  一点点进步 😊')
  const after = await readPayload(ctx.database)
  for (const t of V7_TABLES) expect(after[t]).toEqual(before[t])
})
it('deduplicates retries and rejects a stale edit instead of overwriting newer writing', async () => {
  const id = crypto.randomUUID(),
    first = await service.save(id, value(), 0)
  expect((await service.save(id, value(), 0)).revision).toBe(1)
  await service.save(id, value('新的内容'), first.revision)
  await expect(service.save(id, value('过时的内容'), first.revision)).rejects.toThrow('其他地方')
  expect((await ctx.database.diaryEntries.get(id))?.content).toBe('新的内容')
})
it('keeps trashed text, rejects accidental resurrection, and restores the exact entry', async () => {
  const first = await service.save(crypto.randomUUID(), value(), 0)
  const trashed = await service.setTrashed(first, true)
  expect(trashed.deletedAt).toBeTruthy()
  expect(trashed.content).toBe(first.content)
  await expect(service.save(first.id, value('不能悄悄复活'), trashed.revision)).rejects.toThrow()
  const restored = await service.setTrashed(trashed, false)
  expect(restored.id).toBe(first.id)
  expect(restored.content).toBe(first.content)
  expect(restored.deletedAt).toBeNull()
})
it('validates dates and limits, allows mood-only writing and multiple entries on the same day', async () => {
  await expect(
    service.save(crypto.randomUUID(), { ...value(), entryDate: '2026-02-30' }, 0),
  ).rejects.toThrow('日期')
  await expect(service.save(crypto.randomUUID(), value('x'.repeat(30001)), 0)).rejects.toThrow(
    '30000',
  )
  await expect(
    service.save(crypto.randomUUID(), { ...value(), title: '', content: '', mood: null }, 0),
  ).rejects.toThrow()
  await service.save(crypto.randomUUID(), { ...value(), title: '', content: '', mood: 'calm' }, 0)
  await service.save(crypto.randomUUID(), value(), 0)
  expect(await ctx.database.diaryEntries.count()).toBe(2)
})
it('retains text synchronously through a failed write and clears the draft only after retry succeeds', async () => {
  const local = storage(),
    editor = new DiaryEditor(service, local, 'draft', () => {})
  editor.update(value())
  editor.cancel()
  expect(readDiaryDraft(local, 'draft')?.value.content).toBe(value().content)
  const put = vi
    .spyOn(ctx.database.diaryEntries, 'put')
    .mockRejectedValueOnce(new Error('模拟写入失败'))
  expect(await editor.flush()).toBe(false)
  expect(editor.value.content).toBe(value().content)
  expect(local.getItem('draft')).toBeTruthy()
  put.mockRestore()
  expect(await editor.flush()).toBe(true)
  expect(local.getItem('draft')).toBeNull()
  expect((await ctx.database.diaryEntries.get(editor.id))?.content).toBe(value().content)
})
it('serializes rapid edits during a pending save so the latest paragraph wins', async () => {
  const local = storage(),
    editor = new DiaryEditor(service, local, 'draft', () => {})
  editor.update(value('第一段'))
  editor.cancel()
  const saving = editor.flush()
  editor.update({ content: '第一段\n最后补上的心得' })
  editor.cancel()
  expect(await saving).toBe(true)
  expect((await ctx.database.diaryEntries.get(editor.id))?.content).toBe('第一段\n最后补上的心得')
  expect(await ctx.database.diaryEntries.count()).toBe(1)
  expect(local.getItem('draft')).toBeNull()
})
it('round-trips normal and trashed diaries in complete backups and rejects corrupt diary fields', async () => {
  const a = await service.save(crypto.randomUUID(), value(), 0),
    b = await service.save(crypto.randomUUID(), value('回收站的原文'), 0)
  await service.setTrashed(b, true)
  const envelope = await makeBackup(await readPayload(ctx.database), '0.9.0', 'export')
  const checked = await inspectBackup(await parseBackup(JSON.stringify(envelope)))
  expect(checked.counts.diaryEntries).toBe(2)
  await ctx.database.diaryEntries.clear()
  await replacePayload(ctx.database, checked.data)
  expect((await ctx.database.diaryEntries.get(a.id))?.content).toBe(a.content)
  expect((await ctx.database.diaryEntries.get(b.id))?.deletedAt).toBeTruthy()
  const bad = structuredClone(checked.data)
  bad.diaryEntries[0].mood = 'invalid'
  expect(() => validateData(bad, DATABASE_VERSION)).toThrow('diaryEntries')
})
async function legacy() {
  const raw = await readPayload(ctx.database),
    data = Object.fromEntries(V7_TABLES.map((t) => [t, structuredClone(raw[t])]))
  data.migrationHistory = data.migrationHistory.map((r) => ({ ...r, toVersion: 7 }))
  validateData(data, 7)
  const name = 'Test-Diary-V7-' + crypto.randomUUID(),
    old = new Dexie(name)
  old.version(7).stores(V7_SCHEMA)
  await old.open()
  await old.transaction('rw', old.tables, async () => {
    for (const t of V7_TABLES) if (data[t].length) await old.table(t).bulkAdd(data[t])
  })
  old.close()
  const next = new StudyDatabase(name)
  extra.push(next)
  return { name, next, data }
}
it('upgrades V7 only after verified protection and preserves every existing row and empty diary table', async () => {
  const { next, data } = await legacy()
  await initializeDatabase(next, ctx.desktop)
  const current = await readPayload(next)
  for (const t of V7_TABLES) if (t !== 'migrationHistory') expect(current[t]).toEqual(data[t])
  expect(current.diaryEntries).toEqual([])
  expect(current.migrationHistory).toHaveLength(data.migrationHistory.length + 1)
  expect(current.migrationHistory).toContainEqual(
    expect.objectContaining({ fromVersion: 7, toVersion: DATABASE_VERSION }),
  )
  const file = (await ctx.store.listSnapshots()).snapshots.find(
    (s) => s.purpose === 'pre-migration',
  )!
  expect(file.schemaVersion).toBe(7)
  expect((await parseBackup(await ctx.store.readSnapshot(file.id))).data).toEqual(data)
})
it('rolls back a partially written V8 migration and can import V7 backups into the new structure', async () => {
  const { name, next, data } = await legacy()
  await expect(next.open()).rejects.toThrow('快照')
  const broken = new StudyDatabase(
    name,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    async (tx) => {
      await tx.table('diaryEntries').add({ id: 'partial' })
      throw Error('V8 injected')
    },
  )
  extra.push(broken)
  await expect(initializeDatabase(broken, ctx.desktop)).rejects.toThrow('V8 injected')
  expect(await readNativeDatabase(name)).toEqual({ schemaVersion: 7, data })
  const file = await sealBackup({
    data,
    schemaVersion: 7,
    appVersion: '0.8.1',
    purpose: 'export',
    backupId: crypto.randomUUID(),
    datasetId: String(data.datasetMeta[0].datasetId),
    exportedAt: new Date().toISOString(),
  })
  const imported = await inspectBackup(file)
  expect(imported.data.diaryEntries).toEqual([])
  expect(imported.migrated).toBe(true)
})
