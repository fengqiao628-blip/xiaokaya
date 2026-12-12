import { useState } from 'react'
import { Heart, Shirt, Image, Gift, Coins, SlidersHorizontal } from 'lucide-react'
import { Companion, companions, type CompanionState } from '../companions/Companion'
import { useAppearance } from '../appearance/AppearanceProvider'
import { RewardScene, type RewardProps, type RewardsData } from './RewardsWorkspace'
import { rewardCatalog, rewardItem, itemPrice, ownsItem } from './catalog'
import { rewards } from './service'
import type { RewardLook } from './models'
import { useRewardArtResolver } from './RewardArt'
import './shop.css'
import { taxGraduationProgress } from './graduation'
import { cpaHonorProgress } from './cpa-honor'
export function Shop({
  result,
  balance,
  wardrobe,
  run,
  busy,
  onOverview,
  data,
  initialLook,
  onWardrobe,
}: RewardProps & {
  result: RewardsData
  balance: number
  wardrobe: boolean
  initialLook?: RewardLook
  onWardrobe: (look: RewardLook) => void
}) {
  const { season } = useAppearance()
  const resolveArt = useRewardArtResolver()
  const savedLook = (pet: string): RewardLook => {
    const outfitId = result.wardrobe?.outfits[pet] ?? `free:${pet}:${season}`
    return {
      outfitId: !wardrobe && rewardItem(outfitId)?.hiddenFromShop
        ? pet === 'duck' ? 'cozy-pajamas-duck-v1' : `free:${pet}:${season}`
        : outfitId,
      backgroundId: result.wardrobe?.backgroundId ?? `free-bg:${season}`,
    }
  }
  const initialPet =
    rewardItem(initialLook?.outfitId)?.companionId ?? data.preferences?.companionId ?? 'duck'
  const saved = savedLook(initialPet)
  const startLook: RewardLook = wardrobe
    ? {
        outfitId:
          initialLook && ownsItem(initialLook.outfitId, result.owned)
            ? initialLook.outfitId
            : saved.outfitId,
        backgroundId:
          initialLook && ownsItem(initialLook.backgroundId, result.owned)
            ? initialLook.backgroundId
            : saved.backgroundId,
      }
    : { outfitId: 'cozy-pajamas-duck-v1', backgroundId: 'moon-bedroom-v1' }
  const [look, setLook] = useState(startLook),
    [selected, setSelected] = useState(startLook.outfitId),
    [pet, setPet] = useState(rewardItem(startLook.outfitId)?.companionId ?? initialPet),
    [kind, setKind] = useState('all'),
    [availability, setAvailability] = useState('ready'),
    [state, setState] = useState<CompanionState>('idle'),
    [confirm, setConfirm] = useState(false),
    [wishOnly, setWishOnly] = useState(false),
    [filtersOpen, setFiltersOpen] = useState(false)
  const catalog = wardrobe ? rewardCatalog : rewardCatalog.filter((i) => !i.hiddenFromShop)
  const items = catalog.filter(
    (i) =>
      (!wishOnly || result.wishlist.some((w) => w.itemId === i.id)) &&
      (!wardrobe || ownsItem(i.id, result.owned)) &&
      (wardrobe || !i.free) &&
      (kind === 'all' || i.kind === kind) &&
      (i.kind === 'background' || i.companionId === pet) &&
      (wardrobe || availability === 'all' || i.ready),
  )
  const item = rewardItem(selected),
    usable = item && ownsItem(item.id, result.owned),
    price = item ? itemPrice(item, result.policy!) : 0,
    giftOnly = Boolean(item?.pool?.length && !item.pool.includes('pass')),
    wished = result.wishlist.some((w) => w.itemId === item?.id)
  const trialOutfit = rewardItem(look.outfitId)!,
    trialBackground = rewardItem(look.backgroundId)!,
    previewPet = trialOutfit.companionId!,
    allOwned = [trialOutfit, trialBackground].every((i) => i.ready && ownsItem(i.id, result.owned)),
    applied =
      (result.wardrobe?.outfits[previewPet] ?? `free:${previewPet}:${season}`) === look.outfitId &&
      (result.wardrobe?.backgroundId ?? `free-bg:${season}`) === look.backgroundId &&
      data.preferences?.companionId === previewPet
  const using =
    item &&
    (item.kind === 'outfit'
      ? result.wardrobe?.outfits[item.companionId!]
      : result.wardrobe?.backgroundId) === item.id
  const backgroundGift = item?.kind === 'background' && Boolean(item.unlockGate)
  const backgroundEligible = backgroundGift && (item?.unlockGate === 'cpa-all-passed'
    ? cpaHonorProgress(data.cycles, data.cycleStatuses).eligible
    : taxGraduationProgress(data.cycles, data.cycleStatuses).eligible)
  const pick = (id: string) => {
    const next = rewardItem(id)!
    if (!wardrobe && next.hiddenFromShop) return
    setSelected(id)
    setConfirm(false)
    if (!next.ready && !next.atlas) return
    if (next.kind === 'background') setLook((current) => ({ ...current, backgroundId: id }))
    else {
      setPet(next.companionId!)
      const recommended = rewardItem(next.recommended)
      setLook((current) => ({
        outfitId: id,
        backgroundId:
          recommended?.ready && (!wardrobe || ownsItem(recommended.id, result.owned))
            ? recommended.id
            : current.backgroundId,
      }))
    }
  }
  const viewItem = (id: string) => {
    if (!wardrobe && rewardItem(id)?.hiddenFromShop) return
    setSelected(id)
    setConfirm(false)
  }
  const options = catalog.filter(
    (i) => (i.ready || (!wardrobe && i.atlas)) && (!wardrobe || ownsItem(i.id, result.owned)),
  )
  const optionLabel = (id: string) => {
    const i = rewardItem(id)!
    return `${i.name} · ${ownsItem(id, result.owned) ? '已拥有' : `${itemPrice(i, result.policy!)} 币`}`
  }
  return (
    <>
      <button
        className="button outline reward-filter-toggle"
        aria-expanded={filtersOpen}
        onClick={() => setFiltersOpen(!filtersOpen)}
      >
        <SlidersHorizontal size={16} />
        筛选商品
      </button>
      <div className="reward-filters" data-mobile-open={filtersOpen}>
        <label className="field">
          伙伴
          <select
            aria-label="查看奖励伙伴"
            value={pet}
            onChange={(e) => {
              const next = savedLook(e.target.value)
              setPet(e.target.value)
              setLook((current) => ({ ...current, outfitId: next.outfitId }))
              viewItem(item?.kind === 'background' ? look.backgroundId : next.outfitId)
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
          物品
          <select aria-label="查看奖励类型" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="all">服装与背景</option>
            <option value="outfit">服装</option>
            <option value="background">背景</option>
          </select>
        </label>
        {!wardrobe && (
          <label className="field">
            上架状态
            <select
              aria-label="商品上架状态"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
            >
              <option value="ready">已上架</option>
              <option value="all">全部，含待上线</option>
            </select>
          </label>
        )}
        {!wardrobe && (
          <label className="reward-check">
            <input
              type="checkbox"
              checked={wishOnly}
              onChange={(e) => setWishOnly(e.target.checked)}
            />
            只看心愿单
          </label>
        )}
        {wardrobe && (
          <div className="reward-actions">
            <button
              className="button outline"
              disabled={busy}
              onClick={() => run(() => rewards.followSeason(pet), '这位伙伴的服装已恢复跟随季节')}
            >
              服装跟随季节
            </button>
            <button
              className="button outline"
              disabled={busy}
              onClick={() => run(() => rewards.followSeason(), '背景跟随季节')}
            >
              背景跟随季节
            </button>
          </div>
        )}
      </div>
      <div className="reward-browser">
        <div className="reward-product-grid" aria-label={wardrobe ? '已拥有的搭配' : '奖励商品'}>
          {!items.length && <p className="reward-empty">这个范围暂时没有物品。</p>}
          {items.map((i) => (
            <button
              key={i.id}
              className="reward-product"
              aria-label={`预览${i.name}`}
              aria-pressed={i.id === selected}
              onClick={() => pick(i.id)}
            >
              {i.ready || i.atlas ? (
                <span className="reward-product-thumbnail">
                  {i.kind === 'outfit' ? (
                    <Companion id={i.companionId!} outfitId={i.id} preview still />
                  ) : (
                    <img src={`./${resolveArt(i)?.image}`} alt="" />
                  )}
                </span>
              ) : (
                <span className="reward-product-icon">
                  {i.kind === 'outfit' ? <Shirt size={24} /> : <Image size={24} />}
                </span>
              )}
              {i.series && <small className="reward-series">{i.series}</small>}
              <strong>
                <span className={i.shortName ? 'reward-name-full' : undefined}>{i.name}</span>
                {i.shortName && <span className="reward-name-compact">{i.shortName}</span>}
              </strong>
              <small>
                {!i.ready
                  ? '待上线'
                  : ownsItem(i.id, result.owned)
                    ? '已拥有'
                    : i.unlockGate
                      ? '全科通关礼 · 免费'
                      : `${itemPrice(i, result.policy!)} 币`}
              </small>
              {i.recommended && (
                <small className="reward-product-recommend">
                  推荐 · {rewardItem(i.recommended)?.name}
                </small>
              )}
            </button>
          ))}
        </div>
        <aside className="reward-detail" aria-label="商品预览">
          {item && (
            <>
              <div className="reward-product-status">
                {!item.ready
                  ? '待上线'
                  : using
                    ? '使用中'
                    : usable
                      ? '已拥有'
                      : item.unlockGate
                        ? '全科通过后领取'
                        : '待兑换'}
              </div>
              <div className="reward-detail-heading">
                <h2>{item.name}</h2>
                {!item.free && !giftOnly && (
                  <p className="reward-price">
                    <Coins size={16} />
                    {price} 币
                  </p>
                )}
              </div>
              {(item.series || item.tierLabel) && (
                <div className="reward-item-tags" aria-label="系列与档位">
                  {item.series && <span>{item.series}</span>}
                  {item.tierLabel && <span>{item.tierLabel}</span>}
                </div>
              )}
              {!usable && wished && (
                <p className="reward-note reward-wish-progress">
                  {price > balance
                    ? `离这个心愿还差 ${price - balance} 币`
                    : '小鸭币已攒够，按自己的节奏兑换吧。'}
                  {!item.ready ? ' · 素材待上线' : ''}
                </p>
              )}
              {giftOnly && (
                <p className="reward-note">
                  {backgroundGift ? '全科正式通过后，可在下方免费领取配套背景，七位伙伴共用。' : item.unlockGate
                    ? item.unlockGate === 'cpa-all-passed'
                      ? 'CPA专业六科及综合阶段正式通过后，到「通关礼」一次免费领取全部七套荣誉礼服，永久拥有。'
                      : '税务师五科正式通过后，到「通关礼」一次免费领取全部七套学士服，永久拥有。'
                    : '阶段专属礼 · 免费领取，请在「通关礼」中选择；素材就绪前资格会保留。'}
                </p>
              )}
              {!wardrobe && item.ready && (
                <p className="reward-note reward-tryon-summary">
                  试穿组合：{trialOutfit.name} ＋ {trialBackground.name}
                  <span>
                    {backgroundGift ? '背景随全科通关免费解锁，服装与背景可分别应用。' : item.unlockGate
                      ? '专属服装从通关礼免费领取，背景单独选择；拥有后到衣橱应用。'
                      : '服装与背景分别兑换，拥有后到衣橱应用。'}
                  </span>
                </p>
              )}
              <div className="reward-actions reward-main-actions">
                {backgroundGift && !usable && <button className="button primary" disabled={busy || !backgroundEligible}
                  onClick={() => run(() => rewards.claimThemeBackground(item.id), '配套背景已免费收入衣橱')}>
                  {backgroundEligible ? '免费领取通关背景' : '全科通过后免费领取背景'}
                </button>}
                {!item.free && !giftOnly && (
                  <button
                    className="button outline"
                    disabled={busy}
                    onClick={() => run(() => rewards.wishlist(item.id), '心愿单已更新')}
                  >
                    <Heart size={16} />
                    {wished ? '移出心愿单' : '加入心愿单'}
                  </button>
                )}
                {item.ready && !usable && !confirm && !giftOnly && (
                  <button
                    className="button primary"
                    disabled={busy || balance < price}
                    onClick={() => setConfirm(true)}
                  >
                    {balance < price
                      ? `还差${price - balance}币`
                      : `兑换这${item.kind === 'outfit' ? '套服装' : '张背景'}`}
                  </button>
                )}
                {usable && !wardrobe && (
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() => onWardrobe(look)}
                  >
                    去衣橱搭配
                  </button>
                )}
                {wardrobe && (
                  <button
                    className="button primary"
                    disabled={busy || !allOwned || applied}
                    onClick={async () => {
                      if (
                        await run(
                          () => rewards.wearLook(look.outfitId, look.backgroundId),
                          '搭配已应用，继续陪你学习',
                        )
                      )
                        onOverview()
                    }}
                  >
                    {applied ? '这套搭配使用中' : '应用这套搭配'}
                  </button>
                )}
              </div>
              {confirm && !usable && (
                <div className="reward-confirm" role="group" aria-label="确认兑换">
                  <p>
                    兑换「{item.name}」需 {price} 币，兑换后余额 {balance - price} 币。
                  </p>
                  <p>
                    本次仅兑换{item.kind === 'outfit' ? '服装' : '背景'}，搭配中的另一件需单独拥有。
                  </p>
                  <div className="reward-actions">
                    <button
                      className="button primary"
                      disabled={busy}
                      onClick={async () => {
                        if (
                          await run(() => rewards.buy(item.id, price), '兑换成功，已永久收入衣橱')
                        )
                          setConfirm(false)
                      }}
                    >
                      确认兑换
                    </button>
                    <button className="button outline" onClick={() => setConfirm(false)}>
                      取消
                    </button>
                  </div>
                </div>
              )}
              {item.ready || item.atlas ? (
                <RewardScene
                  item={trialBackground}
                  pet={previewPet}
                  outfitId={look.outfitId}
                  state={state}
                />
              ) : (
                <div className="reward-coming">
                  <Gift size={42} />
                  <p>素材准备中</p>
                  <small>完整动画或独立场景就绪后开放</small>
                </div>
              )}
              <div className="reward-state-tabs" aria-label="预览伙伴状态">
                {Object.entries({
                  idle: '陪伴',
                  study: '学习',
                  rest: '休息',
                  celebrate: '结束',
                }).map(([id, label]) => (
                  <button
                    key={id}
                    aria-pressed={state === id}
                    onClick={() => setState(id as CompanionState)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {(item.ready || item.atlas) && (
                <div className="reward-tryon" role="group" aria-label="试穿搭配">
                  <div className="reward-tryon-selects">
                    <label className="field">
                      试穿服装
                      <select
                        aria-label="试穿服装"
                        value={look.outfitId}
                        onChange={(e) => pick(e.target.value)}
                      >
                        {options
                          .filter((i) => i.kind === 'outfit' && i.companionId === pet)
                          .map((i) => (
                            <option key={i.id} value={i.id}>
                              {optionLabel(i.id)}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label className="field">
                      试穿背景
                      <select
                        aria-label="试穿背景"
                        value={look.backgroundId}
                        onChange={(e) => pick(e.target.value)}
                      >
                        {options
                          .filter((i) => i.kind === 'background')
                          .map((i) => (
                            <option key={i.id} value={i.id}>
                              {optionLabel(i.id)}
                            </option>
                          ))}
                      </select>
                    </label>
                  </div>
                  {!wardrobe && <p className="reward-note">试穿不改变首页搭配。</p>}
                  <div className="reward-actions reward-tryon-links">
                    <button className="text-button" onClick={() => viewItem(look.outfitId)}>
                      查看试穿服装商品
                    </button>
                    <button className="text-button" onClick={() => viewItem(look.backgroundId)}>
                      查看试穿背景商品
                    </button>
                  </div>
                </div>
              )}
              <p>{item.description}</p>
              {item.recommended && (
                <button className="text-button" onClick={() => pick(item.recommended!)}>
                  看看配套的{rewardItem(item.recommended)?.name} →
                </button>
              )}
            </>
          )}
        </aside>
      </div>
    </>
  )
}
