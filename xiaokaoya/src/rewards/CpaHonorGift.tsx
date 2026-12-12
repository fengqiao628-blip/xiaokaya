import { Companion } from '../companions/Companion'
import { rewardItem, ownsItem } from './catalog'
import { cpaHonorProgress, CPA_HONOR_ITEMS, CPA_HONOR_TITLE } from './cpa-honor'
import { rewards } from './service'
import type { RewardProps, RewardsData } from './RewardsWorkspace'
import { ExamBackgroundGift } from './ExamBackgroundGift'

export function CpaHonorGift({
  result,
  data,
  run,
  busy,
  onWardrobe,
}: Pick<RewardProps, 'data' | 'run' | 'busy'> & { result: RewardsData; onWardrobe: () => void }) {
  const progress = cpaHonorProgress(data.cycles, data.cycleStatuses)
  const complete = CPA_HONOR_ITEMS.every((id) => ownsItem(id, result.owned))
  return (
    <section className="reward-entitlement cpa-honor-gift" aria-label={CPA_HONOR_TITLE}>
      <div className="reward-graduation-heading">
        <h3>{CPA_HONOR_TITLE}</h3>
        <strong>
          {complete
            ? '已领取 7/7 套'
            : `专业阶段 ${progress.professionalCount}/6 科 · 综合阶段${progress.comprehensivePassed ? '已通过' : '待通过'}`}
        </strong>
      </div>
      <p className="reward-note">
        每一份坚持，都值得这场荣誉典礼。在「我的科目」录入专业阶段六科及综合阶段的正式通过结果后，一次免费领取七位伙伴的荣誉礼服。支持跨年度累计，领取后永久拥有。
      </p>
      <progress
        max={progress.total}
        value={progress.count}
        aria-label="CPA专业六科及综合阶段正式通过进度"
      />
      <ul className="reward-graduation-subjects" aria-label="CPA全科通过状态">
        {progress.subjects.map((s) => (
          <li key={s.id} data-passed={s.passed}>
            {s.passed ? '✓' : '○'} {s.name} · {s.passed ? '已通过' : '待通过'}
          </li>
        ))}
      </ul>
      <div className="reward-actions">
        {complete ? (
          <button className="button primary" onClick={onWardrobe}>
            去衣橱穿戴荣誉礼服
          </button>
        ) : (
          <button
            className="button primary"
            disabled={busy || !progress.eligible}
            onClick={() =>
              run(() => rewards.claimCpaHonor(), '恭喜CPA全科通关！七套荣誉礼服已免费收入衣橱')
            }
          >
            {progress.eligible
              ? '免费领取全部7套荣誉礼服'
              : progress.professionalCount < 6
                ? `专业阶段还差 ${6 - progress.professionalCount} 科，继续加油`
                : '综合阶段通过后领取'}
          </button>
        )}
        <span className="reward-note">
          {complete ? '七位伙伴陪你开启闪亮的新篇章。' : '专属通关礼 · 不消耗小鸭币'}
        </span>
      </div>
      <ExamBackgroundGift id="theme-bg-cpa-honor-v1" eligible={progress.eligible} result={result} run={run} busy={busy}/>
      <div className="reward-graduation-outfits" aria-label="星曜荣誉殿堂七套荣誉礼服">
        {CPA_HONOR_ITEMS.map((id) => {
          const item = rewardItem(id)!
          return (
            <figure key={id}>
              <Companion id={item.companionId!} outfitId={id} preview still />
              <figcaption>
                {item.shortName}
                <small>{ownsItem(id, result.owned) ? '已拥有' : 'CPA全科通过后领取'}</small>
              </figcaption>
            </figure>
          )
        })}
      </div>
    </section>
  )
}
