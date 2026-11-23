import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/database'
import { companions } from '../companions/Companion'
import { RewardScene, type RewardProps, type RewardsData } from './RewardsWorkspace'
import { rewardCatalog, rewardItem, ownsItem } from './catalog'
import { rewards } from './service'
import type { RewardMemory } from './models'
import { STAGES, type RewardStage } from './milestones'
import { todayKey } from '../domain/dates'
export function Memories({ result, run, busy }: RewardProps & { result: RewardsData }) {
  const [system, setSystem] = useState('all'),
    [year, setYear] = useState('all'),
    [editing, setEditing] = useState<string | null>(null)
  const memory = result.memories.find((m) => m.id === editing),
    rows = result.memories
      .filter(
        (m) =>
          (system === 'all' || m.system === system) && (year === 'all' || String(m.year) === year),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  return (
    <>
      <div className="reward-filters">
        <label className="field">
          考试类别
          <select
            aria-label="纪念册考试类别"
            value={system}
            onChange={(e) => setSystem(e.target.value)}
          >
            <option value="all">全部考试与周记</option>
            <option value="cpa">CPA</option>
            <option value="tax">税务师</option>
          </select>
        </label>
        <label className="field">
          备考年度
          <select aria-label="纪念册年度" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="all">全部年度</option>
            {[...new Set(result.memories.map((m) => m.year))]
              .sort((a, b) => b - a)
              .map((y) => (
                <option key={y}>{y}</option>
              ))}
          </select>
        </label>
      </div>
      {memory && (
        <MemoryEditor
          key={memory.id + memory.revision}
          memory={memory}
          result={result}
          run={run}
          busy={busy}
          done={() => setEditing(null)}
        />
      )}
      <div className="reward-memory-grid">
        {rows.map((m) => (
          <article key={m.id} className="reward-memory">
            <RewardScene
              item={rewardItem(m.backgroundId)}
              pet={m.companionId}
              outfitId={m.outfitId}
              still
            />
            <div>
              <small>
                {m.date} · {m.system === 'cpa' ? 'CPA' : m.system === 'tax' ? '税务师' : '学习周记'}{' '}
                · {m.year}年
              </small>
              <h2>{m.title}</h2>
              {!result.milestones.find((x) => x.id === m.sourceId)?.active && (
                <p className="reward-note">成绩或来源已更正，保留纪念与奖励历史供核对。</p>
              )}
              <p>{m.text || '给这段经历留下一句话吧。'}</p>
              <small>
                {m.outfitName} · {m.backgroundName}
              </small>
              <button className="text-button" onClick={() => setEditing(m.id)}>
                编辑这张纪念卡
              </button>
            </div>
          </article>
        ))}
      </div>
      {!rows.length && (
        <p className="reward-empty">
          首轮学习、整套模考复盘和正式考试都会留下纪念；完成周复盘后也能创建本周小记。
        </p>
      )}
    </>
  )
}
function MemoryEditor({
  memory,
  result,
  run,
  busy,
  done,
}: {
  memory: RewardMemory
  result: RewardsData
  run: RewardProps['run']
  busy: boolean
  done: () => void
}) {
  const [pet, setPet] = useState(memory.companionId),
    [outfit, setOutfit] = useState(memory.outfitId),
    [background, setBackground] = useState(memory.backgroundId ?? 'free-bg:spring'),
    [text, setText] = useState(memory.text)
  return (
    <form
      className="reward-memory-editor"
      aria-label="编辑纪念卡"
      onSubmit={async (e) => {
        e.preventDefault()
        if (
          await run(
            () => rewards.saveMemory(memory.sourceId, pet, outfit, background, text),
            '纪念卡已保存，首页换装不会改写这张卡',
          )
        )
          done()
      }}
    >
      <h2>{memory.title}</h2>
      <div className="reward-config-grid">
        <label className="field">
          纪念伙伴
          <select
            aria-label="纪念伙伴"
            value={pet}
            onChange={(e) => {
              setPet(e.target.value)
              setOutfit(`free:${e.target.value}:spring`)
            }}
          >
            {companions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          纪念服装
          <select aria-label="纪念服装" value={outfit} onChange={(e) => setOutfit(e.target.value)}>
            {rewardCatalog
              .filter(
                (i) =>
                  i.kind === 'outfit' &&
                  i.companionId === pet &&
                  i.ready &&
                  ownsItem(i.id, result.owned),
              )
              .map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
          </select>
        </label>
        <label className="field">
          纪念背景
          <select
            aria-label="纪念背景"
            value={background}
            onChange={(e) => setBackground(e.target.value)}
          >
            {rewardCatalog
              .filter((i) => i.kind === 'background' && i.ready && ownsItem(i.id, result.owned))
              .map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      <RewardScene item={rewardItem(background)} pet={pet} outfitId={outfit} still />
      <label className="field">
        留一句感想
        <textarea
          aria-label="纪念卡感想"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
        />
      </label>
      <div className="reward-actions">
        <button className="button primary" disabled={busy}>
          保存纪念卡
        </button>
        <button className="button outline" type="button" onClick={done}>
          收起编辑
        </button>
      </div>
    </form>
  )
}
export function Gifts({ result, data, run, busy }: RewardProps & { result: RewardsData }) {
  const [stage, setStage] = useState<RewardStage>('professional'),
    [applicable, setApplicable] = useState<string[]>(
      data.subjects.filter((s) => s.stage === 'professional').map((s) => s.id),
    ),
    [confirm, setConfirm] = useState(false)
  const subjects = data.subjects.filter((s) => s.stage === stage),
    passed = new Set(
      data.cycles
        .filter((c) => data.cycleStatuses.some((s) => s.id === c.id && s.examResult === 'passed'))
        .map((c) => c.subjectId),
    )
  return (
    <div className="reward-gifts">
      <h2>我的通关礼资格</h2>
      <p className="reward-note">
        正式通过每科只奖励一次。成绩更正保留历史，重新确认同一科不会重复发币；素材待上线时，资格一直保留。
      </p>
      {result.milestones
        .filter((m) => m.pool)
        .map((m) => (
          <section className="reward-entitlement" key={m.id}>
            <h3>{m.title}</h3>
            <p className="reward-note">
              {m.date} ·{' '}
              {!m.active
                ? '成绩已更正，资格暂不可领取'
                : m.claimedItemId
                  ? `已领取「${rewardItem(m.claimedItemId)?.name}」`
                  : '一份免费自选礼，尚未领取'}
            </p>
            {m.active && !m.claimedItemId && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const f = new FormData(e.currentTarget)
                  await run(
                    () => rewards.claim(m.id, String(f.get('item'))),
                    '通关礼领取成功，已免费收入衣橱',
                  )
                }}
              >
                <label className="field">
                  选择通关礼
                  <select
                    name="item"
                    aria-label={'选择通关礼：' + m.title}
                    defaultValue=""
                    required
                  >
                    <option value="" disabled>
                      选择一件尚未拥有的礼物
                    </option>
                    {rewardCatalog
                      .filter((i) => i.pool?.includes(m.pool!))
                      .map((i) => (
                        <option
                          key={i.id}
                          value={i.id}
                          disabled={!i.ready || ownsItem(i.id, result.owned)}
                        >
                          {i.name}
                          {!i.ready ? ' · 待上线' : ownsItem(i.id, result.owned) ? ' · 已拥有' : ''}
                        </option>
                      ))}
                  </select>
                </label>
                <button
                  className="button outline"
                  disabled={
                    busy ||
                    !rewardCatalog.some(
                      (i) => i.ready && i.pool?.includes(m.pool!) && !ownsItem(i.id, result.owned),
                    )
                  }
                >
                  确认领取本次通关礼
                </button>
              </form>
            )}
          </section>
        ))}
      <details className="reward-settings">
        <summary>确认已有正式通过记录</summary>
        <p className="reward-note">
          旧记录不自动发放学习奖励；你可以在这里核对正式通过的科目并领取通关奖励。
        </p>
        {data.cycles
          .filter(
            (c) =>
              data.cycleStatuses.some((s) => s.id === c.id && s.examResult === 'passed') &&
              data.subjects.find((s) => s.id === c.subjectId)?.stage !== 'comprehensive',
          )
          .map((c) => (
            <div className="reward-actions" key={c.id}>
              <span>
                {data.plans.find((p) => p.id === c.annualPlanId)?.year} ·{' '}
                {data.subjects.find((s) => s.id === c.subjectId)?.name}
              </span>
              <button
                className="button outline"
                disabled={busy || result.milestones.some((m) => m.id === 'pass:' + c.subjectId)}
                onClick={() =>
                  run(() => rewards.confirmPass(c.id), '已核对通关奖励，同一科目不会重复发放')
                }
              >
                确认这科已正式通过
              </button>
            </div>
          ))}
      </details>
      <section className="reward-stage">
        <h2>确认阶段完成</h2>
        <form
          key={stage}
          onSubmit={async (e) => {
            e.preventDefault()
            if (!confirm) return
            const f = new FormData(e.currentTarget)
            await run(
              () =>
                rewards.confirmStage(
                  stage,
                  applicable,
                  String(f.get('exemption') ?? ''),
                  String(f.get('date')),
                ),
              '阶段完成已确认，专属礼资格已保留',
            )
          }}
        >
          <label className="field">
            考试阶段
            <select
              aria-label="确认考试阶段"
              value={stage}
              onChange={(e) => {
                const s = e.target.value as RewardStage
                setStage(s)
                setApplicable(data.subjects.filter((x) => x.stage === s).map((x) => x.id))
                setConfirm(false)
              }}
            >
              {Object.entries(STAGES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="reward-stage-subjects">
            {subjects.map((s) => (
              <label key={s.id}>
                <input
                  type="checkbox"
                  checked={applicable.includes(s.id)}
                  disabled={stage !== 'tax'}
                  onChange={(e) =>
                    setApplicable(
                      e.target.checked
                        ? [...applicable, s.id]
                        : applicable.filter((id) => id !== s.id),
                    )
                  }
                />
                {s.name} · {passed.has(s.id) ? '已录入通过' : '尚未录入通过'}
              </label>
            ))}
          </div>
          <p className="reward-note">
            跨年度核对全部适用科目。CPA 综合阶段按整体发奖，试卷一、二仍保留在该阶段档案中。
          </p>
          <label className="field">
            阶段完成日期
            <input name="date" type="date" defaultValue={todayKey()} max={todayKey()} required />
          </label>
          <label className="field">
            不适用或免试科目说明（如有）
            <textarea name="exemption" maxLength={2000} />
          </label>
          <label className="reward-check">
            <input
              type="checkbox"
              checked={confirm}
              onChange={(e) => setConfirm(e.target.checked)}
            />
            我已核对正式成绩与适用科目，确认完成此阶段
          </label>
          <button className="button primary" disabled={busy || !confirm}>
            确认阶段完成
          </button>
        </form>
      </section>
    </div>
  )
}
export function MockReview({
  examId,
  run,
  busy,
}: {
  examId: string
  run: RewardProps['run']
  busy: boolean
}) {
  const note = useLiveQuery(() => db.rewardNotes.get('mock-review:' + examId), [examId])
  return (
    <details className="reward-settings">
      <summary>整套模考复盘与纪念</summary>
      <form
        key={note?.revision ?? 0}
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          await run(
            () => rewards.mockReview(examId, String(f.get('text') ?? ''), f.get('whole') === 'on'),
            '模考复盘已保存，首次整套完成已收入纪念册',
          )
        }}
      >
        <label className="field">
          本次模考复盘
          <textarea
            name="text"
            aria-label="本次模考复盘"
            defaultValue={note?.text}
            maxLength={30000}
            required
          />
        </label>
        <label className="reward-check">
          <input name="whole" type="checkbox" required defaultChecked={Boolean(note)} />
          我已完成整套试卷，并写下复盘；分数不影响纪念
        </label>
        <button className="button outline" disabled={busy}>
          保存模考复盘
        </button>
      </form>
    </details>
  )
}
