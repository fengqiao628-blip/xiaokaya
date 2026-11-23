import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/database'
import { rewards } from './service'
import type { RewardProps, RewardsData } from './RewardsWorkspace'
import type { RewardCoupon } from './models'
import './coupons.css'
export const MILESTONE_LABELS = {
  manual: '自定义条件，由我确认',
  'first-round': '首次完成某科首轮学习',
  mock: '首次整套模考并复盘',
  attended: '参加正式考试',
  pass: '正式通过一科',
  stage: '确认完成考试阶段',
  sticker: '终于弄懂了贴纸',
  week: '创建本周小记',
} as const
export function Coupons({ result, data, run, busy }: RewardProps & { result: RewardsData }) {
  const op = useRef(crypto.randomUUID()),
    [filter, setFilter] = useState('all'),
    [confirmed, setConfirmed] = useState<string | null>(null)
  return (
    <div className="reward-coupons">
      <details className="reward-settings">
        <summary>创建一张现实奖励券</summary>
        <p className="reward-note">
          自动匹配以所选里程碑为准；条件中还有其他要求时，请选「自定义条件，由我确认」。
        </p>
        <form
          aria-label="新建现实奖励券"
          onSubmit={async (e) => {
            e.preventDefault()
            const el = e.currentTarget,
              f = new FormData(el)
            if (
              await run(
                () =>
                  rewards.createCoupon(
                    {
                      title: String(f.get('title') ?? ''),
                      condition: String(f.get('condition') ?? ''),
                      matchKind: String(f.get('kind')) as RewardCoupon['matchKind'],
                      subjectId: String(f.get('subject') ?? '') || null,
                    },
                    op.current,
                  ),
                '奖励券已保存，不消耗小鸭币',
              )
            ) {
              op.current = crypto.randomUUID()
              el.reset()
            }
          }}
        >
          <div className="reward-config-grid">
            <label className="field">
              奖励内容
              <input
                name="title"
                aria-label="奖励内容"
                maxLength={160}
                required
                placeholder="周末去吃喜欢的甜品"
              />
            </label>
            <label className="field">
              匹配里程碑
              <select name="kind" aria-label="奖励券匹配里程碑">
                {Object.entries(MILESTONE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              关联科目（选填）
              <select name="subject">
                <option value="">不限科目</option>
                {data.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.system === 'cpa' ? 'CPA' : '税务师'} · {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="field">
            达成条件
            <textarea
              name="condition"
              aria-label="奖励券达成条件"
              required
              maxLength={2000}
              placeholder="完成第一次整套模考并复盘"
            />
          </label>
          <button className="button primary" disabled={busy}>
            保存奖励券
          </button>
        </form>
      </details>
      <div className="reward-filters">
        <label className="field">
          查看状态
          <select
            aria-label="奖励券状态"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">全部奖励券</option>
            <option value="waiting">尚未达成</option>
            <option value="ready">可兑现</option>
            <option value="redeemed">已兑现</option>
          </select>
        </label>
      </div>
      {result.coupons
        .filter((c) => filter === 'all' || c.status === filter)
        .map((c) => (
          <article className="reward-entitlement" key={c.id}>
            <small className="reward-note">
              {{ waiting: '尚未达成', ready: '可兑现', redeemed: '已兑现' }[c.status]} ·
              不消耗小鸭币
            </small>
            <h2>{c.title}</h2>
            <p>{c.condition}</p>
            <p className="reward-note">
              {MILESTONE_LABELS[c.matchKind]}
              {c.redeemedAt
                ? ' · 兑现于 ' + new Date(c.redeemedAt).toLocaleDateString('zh-CN')
                : ''}
            </p>
            {c.status === 'waiting' && c.matchKind === 'manual' && (
              <>
                <label className="reward-check">
                  <input
                    type="checkbox"
                    checked={confirmed === c.id}
                    onChange={(e) => setConfirmed(e.target.checked ? c.id : null)}
                  />
                  我已完成这张券的条件
                </label>
                <button
                  className="button outline"
                  disabled={busy || confirmed !== c.id}
                  onClick={() =>
                    run(() => rewards.readyCoupon(c.id), '奖励券已标记为可兑现，由你决定何时使用')
                  }
                >
                  确认条件已达成
                </button>
              </>
            )}
            {c.status === 'ready' && (
              <button
                className="button primary"
                disabled={busy}
                onClick={() =>
                  run(() => rewards.redeemCoupon(c.id), '奖励券已兑现，祝你好好享受这份奖励')
                }
              >
                标记为已兑现
              </button>
            )}
          </article>
        ))}
      {!result.coupons.length && (
        <p className="reward-empty">给自己的努力约定一份现实中的奖励，由你决定何时兑现。</p>
      )}
    </div>
  )
}
export function Understood({
  kind,
  id,
  run,
  busy,
}: {
  kind: 'chapter' | 'mistake'
  id: string
  run: RewardProps['run']
  busy: boolean
}) {
  const note = useLiveQuery(() => db.rewardNotes.get(`understood:${kind}:${id}`), [kind, id])
  return (
    <details className="reward-understood">
      <summary>{note ? '✓ 我现在会了 · ' + note.date : '我现在会了'}</summary>
      {note ? (
        <p>{note.text}</p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            await run(
              () => rewards.understood(kind, id, String(f.get('text') ?? '')),
              '已记录这次理解，每周首次标记会收到一张纪念贴纸',
            )
          }}
        >
          <label className="field">
            用自己的话说明现在的理解或原来的错因
            <textarea name="text" aria-label="我现在的理解" required maxLength={2000} />
          </label>
          <button className="button outline" disabled={busy}>
            确认我现在会了
          </button>
        </form>
      )}
    </details>
  )
}
