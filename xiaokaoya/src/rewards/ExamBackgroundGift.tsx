import { ownsItem, rewardItem } from './catalog'
import { rewards } from './service'
import type { RewardProps, RewardsData } from './RewardsWorkspace'

export function ExamBackgroundGift({ id, eligible, result, run, busy }: Pick<RewardProps, 'run' | 'busy'> & { id: string; eligible: boolean; result: RewardsData }) {
  const item = rewardItem(id)!
  const received = ownsItem(id, result.owned)
  return <div className="reward-actions reward-exam-background" aria-label={`${item.series}配套背景`}>
    <span className="reward-note">配套动态背景 · {item.name} · 全科通关免费</span>
    <button className="button outline" disabled={busy || !eligible || received}
      onClick={() => run(() => rewards.claimThemeBackground(id), '配套背景已免费收入衣橱')}>
      {received ? '配套背景已领取' : '免费领取配套背景'}
    </button>
  </div>
}
