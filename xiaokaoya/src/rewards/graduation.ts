import { subjects } from '../data/catalog'
import type { StudyCycle, CycleExamStatus } from '../domain/models'

export const TAX_GRADUATION_TITLE = '税务师全科通关礼 · 星光毕业季'
export const TAX_GRADUATION_ITEMS = ['duck', 'cat', 'bear', 'rabbit', 'dog', 'pig', 'panda'].map(
  (pet) => `graduation-${pet}-v1`,
)
export const isGraduationReceipt = (id: string) => id.startsWith('tax-graduation:')
export const graduationReceiptId = (itemId: string) => `tax-graduation:${itemId}`

/** The full five-subject gift is independent of selected years and stage exemptions. */
export function taxGraduationProgress(
  cycles: Pick<StudyCycle, 'id' | 'subjectId'>[],
  statuses: Pick<CycleExamStatus, 'id' | 'examResult'>[],
) {
  const passedCycles = new Set(statuses.filter((s) => s.examResult === 'passed').map((s) => s.id))
  const passedSubjects = new Set(
    cycles.filter((c) => passedCycles.has(c.id)).map((c) => c.subjectId),
  )
  const rows = subjects
    .filter((s) => s.system === 'tax')
    .map((s) => ({ ...s, passed: passedSubjects.has(s.id) }))
  const count = rows.filter((s) => s.passed).length
  return { subjects: rows, count, total: rows.length, eligible: count === rows.length }
}
