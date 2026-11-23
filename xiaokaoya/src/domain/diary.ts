import type { Entity } from './models'
import { todayKey } from './dates'

export const DIARY_MOODS = [
  { id: 'happy', label: '开心', emoji: '😊' },
  { id: 'calm', label: '平静', emoji: '😌' },
  { id: 'fulfilled', label: '充实', emoji: '🌟' },
  { id: 'tired', label: '疲惫', emoji: '😴' },
  { id: 'down', label: '低落', emoji: '🌧️' },
] as const
export type DiaryMood = (typeof DIARY_MOODS)[number]['id']
export interface DiaryInput {
  entryDate: string
  title: string
  content: string
  mood: DiaryMood | null
}
export interface DiaryEntry extends Entity, DiaryInput {
  deletedAt: string | null
}
export const blankDiary = (): DiaryInput => ({
  entryDate: todayKey(),
  title: '',
  content: '',
  mood: null,
})
export const diarySignature = (value: DiaryInput) =>
  JSON.stringify([value.entryDate, value.title, value.content, value.mood])
export const meaningfulDiary = (value: DiaryInput) =>
  Boolean(value.title.trim() || value.content.trim() || value.mood)
export function diaryTitle(value: DiaryInput) {
  return (
    value.title.trim() ||
    Number(value.entryDate.slice(5, 7)) +
      '月' +
      Number(value.entryDate.slice(8, 10)) +
      '日的学习日记'
  )
}
export const DIARY_OUTLINE =
  '今天学到了什么\n\n\n学习时的心情\n\n\n遇到的问题与心得\n\n\n给今天的自己一句话\n\n\n明天想做的一件事\n'
