import { Companion } from '../companions/Companion'
import { rewardItem, ownsItem } from './catalog'
import { taxGraduationProgress, TAX_GRADUATION_ITEMS, TAX_GRADUATION_TITLE } from './graduation'
import { rewards } from './service'
import type { RewardProps, RewardsData } from './RewardsWorkspace'
import { ExamBackgroundGift } from './ExamBackgroundGift'

export function TaxGraduationGift({
  result,
  data,
  run,
  busy,
  onWardrobe,
}: Pick<RewardProps, 'data' | 'run' | 'busy'> & { result: RewardsData; onWardrobe: () => void }) {
  const progress = taxGraduationProgress(data.cycles, data.cycleStatuses)
  const received = TAX_GRADUATION_ITEMS.filter((id) => ownsItem(id, result.owned)).length
  const complete = received === TAX_GRADUATION_ITEMS.length
  return (
    <section className="reward-entitlement tax-graduation-gift" aria-label={TAX_GRADUATION_TITLE}>
      <div className="reward-graduation-heading">
        <h3>{TAX_GRADUATION_TITLE}</h3>
        <strong>{complete ? '已领取 7/7 套' : `已通过 ${progress.count}/5 科`}</strong>
      </div>
      <p className="reward-note">
        每一科的努力，都在靠近这场毕业礼。在「我的科目」将五科正式考试结果记为通过后，
        一次免费领取七位伙伴的学士服，跨年度累计，领取后永久保留。
      </p>
      <progress max={5} value={progress.count} aria-label="税务师五科正式通过进度" />
      <ul className="reward-graduation-subjects" aria-label="五科通过状态">
        {progress.subjects.map((s) => (
          <li key={s.id} data-passed={s.passed}>
            {s.passed ? '✓' : '○'} {s.name} · {s.passed ? '已通过' : '待通过'}
          </li>
        ))}
      </ul>
      <div className="reward-actions">
        {complete ? (
          <button className="button primary" onClick={onWardrobe}>
            去衣橱穿戴学士服
          </button>
        ) : (
          <button
            className="button primary"
            disabled={busy || !progress.eligible}
            onClick={() =>
              run(
                () => rewards.claimTaxGraduation(),
                '恭喜税务师全科通关！七套学士服已免费收入衣橱',
              )
            }
          >
            {progress.eligible
              ? '免费领取全部7套学士服'
              : `还差 ${5 - progress.count} 科，继续加油`}
          </button>
        )}
        <span className="reward-note">
          {complete ? '七位伙伴都准备好，陪你开启下一程。' : '专属通关礼 · 不消耗小鸭币'}
        </span>
      </div>
      <ExamBackgroundGift id="theme-bg-graduation-v1" eligible={progress.eligible} result={result} run={run} busy={busy}/>
      <div className="reward-graduation-outfits" aria-label="星光毕业季七套学士服">
        {TAX_GRADUATION_ITEMS.map((id) => {
          const item = rewardItem(id)!
          return (
            <figure key={id}>
              <Companion id={item.companionId!} outfitId={id} preview still />
              <figcaption>
                {item.shortName}
                <small>{ownsItem(id, result.owned) ? '已拥有' : '全科通过后领取'}</small>
              </figcaption>
            </figure>
          )
        })}
      </div>
    </section>
  )
}
