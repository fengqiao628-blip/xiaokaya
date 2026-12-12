import type { RewardMilestone } from './models'

// Personal mementos use the existing sticker schema, with no reward eligibility.
export const isPersonalMemory = (sourceId: string) => sourceId.startsWith('personal-memory:')
export function memoryKind(sourceId: string, milestone?: RewardMilestone) {
  if (isPersonalMemory(sourceId)) return '我的珍藏'
  return (
    {
      'first-round': '首轮学习',
      mock: '模考复盘',
      attended: '走进考场',
      pass: '正式通过',
      stage: '阶段纪念',
      sticker: '终于弄懂',
      week: '本周小记',
    } as const
  )[milestone?.kind ?? 'week']
}
