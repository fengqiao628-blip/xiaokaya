import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { Flower2, Leaf, Waves, Moon, Sun, Wind, Snowflake } from 'lucide-react'
import { seasonDetails, type Season } from './seasons'
import './spring.css'
import './summer.css'
import './autumn.css'
import './winter.css'
import './seasons.css'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/database'
import { rewardItem } from '../rewards/catalog'

type ColorMode = 'day' | 'night'
type Appearance = {
  colorMode: ColorMode
  season: Season
  petals: boolean
  waves: boolean
  leaves: boolean
  snow: boolean
  backgroundMotion: boolean
}
const key = 'xiaokaoya.appearance.spring.v1'
const defaults: Appearance = {
  colorMode: 'day',
  season: 'spring',
  petals: true,
  waves: true,
  leaves: true,
  snow: true,
  backgroundMotion: true,
}
function readAppearance(): Appearance {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    return {
      colorMode: saved?.colorMode === 'night' ? 'night' : 'day',
      season:
        saved?.season === 'winter'
          ? 'winter'
          : saved?.season === 'autumn'
            ? 'autumn'
            : saved?.season === 'summer'
              ? 'summer'
              : 'spring',
      petals: typeof saved?.petals === 'boolean' ? saved.petals : true,
      waves: typeof saved?.waves === 'boolean' ? saved.waves : true,
      leaves: typeof saved?.leaves === 'boolean' ? saved.leaves : true,
      snow: typeof saved?.snow === 'boolean' ? saved.snow : true,
      backgroundMotion: typeof saved?.backgroundMotion === 'boolean' ? saved.backgroundMotion : true,
    }
  } catch {
    return defaults
  }
}
const AppearanceContext = createContext({
  ...defaults,
  update: (_change: Partial<Appearance>) => {},
  error: '',
})
export const useAppearance = () => useContext(AppearanceContext)

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState(readAppearance)
  const [error, setError] = useState('')
  useLayoutEffect(() => {
    document.documentElement.dataset.season = appearance.season
    document.documentElement.dataset.colorMode = appearance.colorMode
    document.documentElement.style.colorScheme = appearance.colorMode === 'night' ? 'dark' : 'light'
  }, [appearance.colorMode, appearance.season])
  const update = (change: Partial<Appearance>) => {
    const next = { ...appearance, ...change }
    setAppearance(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setError('')
    } catch {
      setError('外观已切换，暂时无法记住本次选择。')
    }
  }
  return (
    <AppearanceContext.Provider value={{ ...appearance, update, error }}>
      {children}
    </AppearanceContext.Provider>
  )
}

export function AppearanceControls() {
  const { colorMode, season, petals, waves, leaves, snow, backgroundMotion, update, error } = useAppearance()
  const wardrobe = useLiveQuery(() => db.rewardWardrobe.get('wardrobe'), [])
  const customMotion = Boolean(rewardItem(wardrobe?.backgroundId)?.sceneMotion)
  const effectsEnabled =
    customMotion ? backgroundMotion : season === 'winter' ? snow : season === 'summer' ? waves : season === 'autumn' ? leaves : petals
  const effectLabel =
    customMotion ? '背景动态' : season === 'winter'
      ? '新岁飘雪与夜间烟花'
      : season === 'summer'
        ? '海浪动效'
        : season === 'autumn'
          ? '飘落枫叶'
          : '飘落花瓣'
  const SeasonIcon =
    season === 'winter'
      ? Snowflake
      : season === 'summer'
        ? Waves
        : season === 'autumn'
          ? Leaf
          : Flower2
  const EffectIcon =
    season === 'winter'
      ? Snowflake
      : season === 'summer'
        ? Waves
        : season === 'autumn'
          ? Leaf
          : Wind
  return (
    <div className="appearance-controls" aria-label="主题外观">
      <label className="season-label season-choice" data-season={season}>
        <SeasonIcon size={15} aria-hidden="true" />
        <select
          aria-label="季节主题"
          value={season}
          onChange={(event) => update({ season: event.target.value as Season })}
        >
          {Object.entries(seasonDetails).map(([value, detail]) => (
            <option key={value} value={value}>
              {detail.label}
            </option>
          ))}
        </select>
      </label>
      <div className="color-mode-switch" role="group" aria-label="日间与夜间模式">
        <span
          className="color-mode-indicator"
          data-night={colorMode === 'night'}
          aria-hidden="true"
        />
        <button aria-pressed={colorMode === 'day'} onClick={() => update({ colorMode: 'day' })}>
          <Sun size={14} />
          白天
        </button>
        <button aria-pressed={colorMode === 'night'} onClick={() => update({ colorMode: 'night' })}>
          <Moon size={14} />
          夜间
        </button>
      </div>
      <button
        className="petals-toggle"
        aria-label={effectLabel}
        aria-pressed={effectsEnabled}
        title={`${effectsEnabled ? '关闭' : '开启'}${effectLabel}`}
        onClick={() =>
          update(
            customMotion ? { backgroundMotion: !backgroundMotion } : season === 'winter'
              ? { snow: !snow }
              : season === 'summer'
                ? { waves: !waves }
                : season === 'autumn'
                  ? { leaves: !leaves }
                  : { petals: !petals },
          )
        }
      >
        <EffectIcon size={15} />
        <span>
          {customMotion ? '背景动态' : season === 'winter'
            ? '飘雪'
            : season === 'summer'
              ? '海浪'
              : season === 'autumn'
                ? '枫叶'
                : '花瓣'}
        </span>
      </button>
      {error && (
        <span className="appearance-error" role="status">
          {error}
        </span>
      )}
    </div>
  )
}
