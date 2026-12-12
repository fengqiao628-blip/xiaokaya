import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Coins, Gift, Clock3, Check, BookHeart } from 'lucide-react'
import { db } from '../data/database'
import { Companion, type CompanionState } from '../companions/Companion'
import { todayKey, weekStart } from '../domain/dates'
import type { Snapshot, Runner } from '../features/dashboard/readDashboard'
import { rewards } from './service'
import { REWARD_TABLES, type RewardItem, type RewardPolicy, type RewardLook } from './models'
import './rewards.css'
import { Memories, Gifts } from './Memories'
import { Coupons } from './Coupons'
import { Shop } from './Shop'
import { useRewardArtResolver } from './RewardArt'
import { useAppearance } from '../appearance/AppearanceProvider'
import { ThemeBackground } from './ThemeBackground'
type Tab = 'wallet' | 'shop' | 'wardrobe' | 'memories' | 'gifts' | 'coupons'
export const useRewards = () =>
  useLiveQuery(
    () =>
      db.transaction(
        'r',
        REWARD_TABLES.map((n) => db.table(n)),
        async () => ({
          policy: await db.rewardPolicy.get('policy'),
          ledger: await db.rewardLedger.toArray(),
          owned: await db.rewardOwnership.toArray(),
          wardrobe: await db.rewardWardrobe.get('wardrobe'),
          wishlist: await db.rewardWishlist.toArray(),
          notes: await db.rewardNotes.toArray(),
          milestones: await db.rewardMilestones.toArray(),
          memories: await db.rewardMemories.toArray(),
          coupons: await db.rewardCoupons.toArray(),
        }),
      ),
    [],
  )
export type RewardsData = NonNullable<ReturnType<typeof useRewards>>
export type RewardProps = { data: Snapshot; run: Runner; busy: boolean; onOverview: () => void }
const input = (f: FormData, k: string) => String(f.get(k) ?? '')
export function RewardScene({
  item,
  pet,
  outfitId,
  state = 'idle',
  still = false,
}: {
  item?: RewardItem
  pet: string
  outfitId?: string
  state?: CompanionState
  still?: boolean
}) {
  const resolveArt = useRewardArtResolver(),
    art = resolveArt(item)
  const { colorMode } = useAppearance()
  const backgroundImage = colorMode === 'night' ? (art?.nightImage ?? art?.image) : art?.image
  return (
    <div
      className="reward-scene"
      role="group"
      aria-label="伙伴与背景预览"
      data-background={item?.id}
      data-outfit={outfitId}
      style={
        backgroundImage
          ? {
              backgroundImage: `url("./${backgroundImage}")`,
              backgroundPosition: art?.imagePosition,
            }
          : undefined
      }
    >
      {art?.image && <ThemeBackground item={art} still={still} />}
      <Companion id={pet} outfitId={outfitId} state={state} preview still={still} />
    </div>
  )
}
export function RewardsWorkspace(props: RewardProps) {
  const result = useRewards(),
    [tab, setTab] = useState<Tab>('wallet'),
    [wardrobeLook, setWardrobeLook] = useState<RewardLook>()
  if (!result?.policy) return <p role="status">正在打开奖励与纪念…</p>
  const balance = result.ledger.reduce((n, e) => n + e.amount, 0)
  return (
    <div className="rewards-workspace">
      <div className="reward-topline">
        <div className="reward-balance">
          <Coins size={23} />
          <span>
            小鸭币<strong>{balance.toLocaleString()}</strong>
          </span>
          <small>七位伙伴共用 · 跨年度保留</small>
        </div>
        <button className="text-button" onClick={() => setTab('wallet')}>
          查看收支明细
        </button>
      </div>
      <div className="reward-tabs" role="tablist" aria-label="奖励与纪念功能">
        {Object.entries({
          wallet: '小鸭币钱包',
          shop: '奖励商店',
          wardrobe: '搭配衣橱',
          memories: '备考纪念册',
          gifts: '通关礼',
          coupons: '现实奖励券',
        }).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setWardrobeLook(undefined)
              setTab(id as Tab)
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'wallet' ? (
        <Wallet {...props} result={result} />
      ) : tab === 'memories' ? (
        <Memories {...props} result={result} />
      ) : tab === 'gifts' ? (
        <Gifts {...props} result={result} onWardrobe={() => setTab('wardrobe')} />
      ) : tab === 'coupons' ? (
        <Coupons {...props} result={result} />
      ) : (
        <Shop
          key={tab}
          {...props}
          result={result}
          balance={balance}
          wardrobe={tab === 'wardrobe'}
          initialLook={wardrobeLook}
          onWardrobe={(look) => {
            setWardrobeLook(look)
            setTab('wardrobe')
          }}
        />
      )}
    </div>
  )
}
function Wallet({ result, run, busy }: RewardProps & { result: RewardsData }) {
  const [date, setDate] = useState(todayKey()),
    [page, setPage] = useState(0),
    p = result.policy!,
    start = weekStart(date),
    note = result.notes.find((n) => n.id === `week:${start}`)
  const ledger = [...result.ledger].sort(
    (a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id),
  )
  return (
    <div className="reward-wallet">
      <div className="reward-rules">
        <p>
          <Clock3 size={18} />
          <span>
            学习每满{p.studyMinutes}分钟 <strong>+{p.studyCoins}</strong> 币
            <small>每天奖励前{p.dailyMinutes}分钟，短时学习可累计</small>
          </span>
        </p>
        <p>
          <BookHeart size={18} />
          <span>
            学习小结 <strong>+{p.summaryCoins}</strong> 币
            <small>每日一次，在日记中确认或随学习记录保存</small>
          </span>
        </p>
        <p>
          <Check size={18} />
          <span>
            复习错题并记录错因 <strong>+{p.mistakeCoins}</strong> 币<small>每日一次</small>
          </span>
        </p>
        <p>
          <Gift size={18} />
          <span>
            周复盘与下周调整 <strong>+{p.weeklyCoins}</strong> 币
            <small>每周一次，周一开始计算</small>
          </span>
        </p>
      </div>
      <p className="reward-note">
        从 {todayKey(new Date(p.activatedAt))}{' '}
        启用后的新学习记录计奖；按学习所属日期入账，暂停不计时，休息不扣币。
      </p>
      <div className="reward-wallet-columns">
        <section>
          <h2>获得与支出明细</h2>
          {!ledger.length ? (
            <p className="reward-empty">从下一次学习开始，慢慢攒下第一枚小鸭币。</p>
          ) : (
            <>
              <ol className="reward-ledger">
                {ledger.slice(page * 20, (page + 1) * 20).map((e) => (
                  <li key={e.id}>
                    <span>
                      <strong>{e.description}</strong>
                      <small>
                        {e.date} · {e.kind === 'purchase' ? '支出' : '获得'}
                      </small>
                    </span>
                    <b>
                      {e.amount > 0 ? '+' : ''}
                      {e.amount}
                    </b>
                  </li>
                ))}
              </ol>
              <div className="reward-actions">
                <button
                  className="button outline"
                  disabled={!page}
                  onClick={() => setPage(page - 1)}
                >
                  上一页
                </button>
                <span>第{page + 1}页</span>
                <button
                  className="button outline"
                  disabled={(page + 1) * 20 >= ledger.length}
                  onClick={() => setPage(page + 1)}
                >
                  下一页
                </button>
              </div>
            </>
          )}
        </section>
        <section>
          <h2>本周复盘</h2>
          <label className="field">
            复盘所属日期
            <input
              type="date"
              aria-label="复盘所属日期"
              value={date}
              max={todayKey()}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <small>本周从 {start} 开始</small>
          <form
            key={start + ':' + (note?.revision ?? 0)}
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              await run(
                () => rewards.weekly(date, input(f, 'text'), input(f, 'adjustment')),
                '周复盘已保存，奖励每周只记入一次',
              )
            }}
          >
            <label className="field">
              本周收获与复盘
              <textarea
                name="text"
                aria-label="本周收获与复盘"
                maxLength={30000}
                required
                defaultValue={note?.text}
              />
            </label>
            <label className="field">
              下一周的调整
              <textarea
                name="adjustment"
                aria-label="下一周的调整"
                maxLength={2000}
                required
                defaultValue={note?.adjustment}
              />
            </label>
            <button className="button primary" disabled={busy}>
              完成周复盘
            </button>
            {note && (
              <button
                className="button outline"
                type="button"
                disabled={busy}
                onClick={() => run(() => rewards.weekMemory(note.id), '本周小记已收入纪念册')}
              >
                创建本周小记
              </button>
            )}
          </form>
        </section>
      </div>
      <PolicyEditor policy={p} run={run} busy={busy} />
    </div>
  )
}
function PolicyEditor({ policy, run, busy }: { policy: RewardPolicy; run: Runner; busy: boolean }) {
  return (
    <details className="reward-settings">
      <summary>试行规则与商品价格</summary>
      <p className="reward-note">
        调整只作用于尚未入账的奖励与以后的兑换。已入账记录保留当时规则，同一天已开始的日常奖励沿用该日规则。
      </p>
      <form
        key={policy.revision}
        onSubmit={async (e: FormEvent<HTMLFormElement>) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget),
            changes = Object.fromEntries([...f.keys()].map((k) => [k, Number(f.get(k))]))
          await run(
            () => rewards.savePolicy(changes, policy.revision),
            '试行规则已保存，历史记录保留原值',
          )
        }}
      >
        <div className="reward-config-grid">
          {Object.entries({
            studyMinutes: '每档学习分钟',
            studyCoins: '每档学习发币',
            dailyMinutes: '每日奖励分钟上限',
            summaryCoins: '每日小结发币',
            mistakeCoins: '每日错题复习发币',
            weeklyCoins: '每周复盘发币',
            passCoins: '每科通过发币',
            regularPrice: '普通服装价格',
            specialPrice: '特别服装价格',
            backgroundPrice: '背景价格',
          }).map(([key, label]) => (
            <label key={key} className="field">
              {label}
              <input
                name={key}
                type="number"
                min={key.includes('Minutes') ? 1 : 0}
                max={key.includes('Minutes') ? 1440 : 100000}
                step="1"
                required
                defaultValue={policy[key as keyof RewardPolicy] as number}
              />
            </label>
          ))}
        </div>
        <button className="button outline" disabled={busy}>
          保存试行规则
        </button>
      </form>
    </details>
  )
}
