import { subjects } from '../data/catalog'
import type { StudyCycle, CycleExamStatus } from '../domain/models'

export const CPA_HONOR_TITLE = 'CPA全科通关礼 · 星曜荣誉殿堂'
export const CPA_HONOR_ITEMS = ['duck', 'cat', 'bear', 'rabbit', 'dog', 'pig', 'panda'].map(
  (pet) => `cpa-honor-${pet}-v1`,
)
export const cpaHonorReceiptId = (itemId: string) => `cpa-honor:${itemId}`
export const isCpaHonorReceipt = (id: string) => id.startsWith('cpa-honor:')

/** Personal gift progress uses recorded official passes across all stored years. */
export function cpaHonorProgress(
  cycles: Pick<StudyCycle, 'id' | 'subjectId'>[],
  statuses: Pick<CycleExamStatus, 'id' | 'examResult'>[],
) {
  const passedCycles = new Set(statuses.filter((s) => s.examResult === 'passed').map((s) => s.id))
  const passed = new Set(cycles.filter((c) => passedCycles.has(c.id)).map((c) => c.subjectId))
  const rows = subjects
    .filter((s) => s.system === 'cpa')
    .map((s) => ({ ...s, passed: passed.has(s.id) }))
  const professionalCount = rows.filter((s) => s.stage === 'professional' && s.passed).length
  const comprehensivePassed = rows.some((s) => s.stage === 'comprehensive' && s.passed)
  return {
    subjects: rows,
    professionalCount,
    comprehensivePassed,
    count: rows.filter((s) => s.passed).length,
    total: rows.length,
    eligible: professionalCount === 6 && comprehensivePassed,
  }
}
