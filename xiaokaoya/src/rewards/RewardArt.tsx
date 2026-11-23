import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/database'
import { useAppearance } from '../appearance/AppearanceProvider'
import { rewardItem } from './catalog'
import type { RewardItem } from './models'
import type { CompanionState } from '../companions/Companion'
import { resolveRewardArt } from './art'

const CurrentArtContext = createContext(true)
export function RewardArtProvider({ children }: { children: ReactNode }) {
  const [currentArt, setCurrentArt] = useState(true)
  useEffect(() => {
    let disposed = false
    void window.desktop
      .getInfo()
      .then((info) => {
        if (!disposed)
          setCurrentArt(!(info.environment === 'test' && info.rewardArtVariant === 'issued-v1'))
      })
      .catch(() => {})
    return () => {
      disposed = true
    }
  }, [])
  return <CurrentArtContext.Provider value={currentArt}>{children}</CurrentArtContext.Provider>
}
export function useRewardArtResolver() {
  const currentArt = useContext(CurrentArtContext)
  return (item: RewardItem | undefined) => resolveRewardArt(item, currentArt)
}
export function useRewardWardrobe() {
  return useLiveQuery(() => db.rewardWardrobe.get('wardrobe'), [])
}
export function RewardAtlas({
  item,
  state,
  active,
}: {
  item: RewardItem
  state: CompanionState
  active: boolean
}) {
  const stateSheet =
      item.stateAtlases?.[state] ?? (state === 'study' ? item.studyAtlas : undefined),
    sheet = stateSheet ?? item.atlas!,
    clipPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, ''),
    [frame, setFrame] = useState(0)
  useEffect(() => {
    setFrame(0)
    if (!active) return
    const t = setInterval(
      () => setFrame((i) => (i + 1) % sheet.framesPerState),
      (sheet.duration * 1000) / sheet.framesPerState,
    )
    return () => clearInterval(t)
  }, [item.id, state, active, sheet.path, sheet.duration, sheet.framesPerState])
  const visibleFrame = active ? frame % sheet.framesPerState : 0,
    sourceFrame =
      state === 'rest' && item.restFrames?.length
        ? item.restFrames[visibleFrame % item.restFrames.length]
        : visibleFrame,
    column = stateSheet ? sourceFrame % sheet.columns : sourceFrame,
    row = stateSheet
      ? Math.floor(sourceFrame / sheet.columns)
      : ['idle', 'study', 'rest', 'celebrate'].indexOf(state),
    w = sheet.width / sheet.columns,
    h = sheet.height / sheet.rows,
    pose = sheet.frames?.[sourceFrame],
    clipId = `${clipPrefix}-${state}-${sourceFrame}`
  return (
    <span className="reward-atlas" aria-hidden="true">
      <svg
        viewBox={pose ? '0 0 512 512' : `${column * w} ${row * h} ${w} ${h}`}
        data-frames={sheet.framesPerState}
        data-frame={visibleFrame}
        data-source-frame={sourceFrame}
        data-hand-page-turn={state === 'study' && stateSheet ? 'true' : undefined}
        data-registration={pose ? 'true' : undefined}
        data-source-clip={pose?.sourceClip.join(' ')}
      >
        {pose ? (
          <>
            <defs>
              <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                <rect
                  x={pose.sourceClip[0]}
                  y={pose.sourceClip[1]}
                  width={pose.sourceClip[2]}
                  height={pose.sourceClip[3]}
                />
              </clipPath>
            </defs>
            <g
              transform={`translate(${pose.x} ${pose.y}) scale(${pose.scale})`}
              clipPath={`url(#${clipId})`}
            >
              <image href={`./${sheet.path}`} width={sheet.width} height={sheet.height} />
            </g>
          </>
        ) : (
          <image href={`./${sheet.path}`} width={sheet.width} height={sheet.height} />
        )}
      </svg>
      {state === 'rest' && (
        <span className="dog-sleep-signs">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="dog-sleep-z"
              style={{ '--sleep-delay': `${-i * 0.75}s`, '--z-index': i } as CSSProperties}
            >
              Z
            </span>
          ))}
        </span>
      )}
    </span>
  )
}
export function useRewardBackground() {
  const wardrobe = useRewardWardrobe()
  const resolveArt = useRewardArtResolver()
  return resolveArt(rewardItem(wardrobe?.backgroundId))
}
export function RewardHomeBackground({ item }: { item: RewardItem }) {
  const { colorMode } = useAppearance()
  return (
    <div className="reward-home-background">
      <img
        src={`./${colorMode === 'night' ? (item.nightImage ?? item.image) : item.image}`}
        alt=""
        style={item.imagePosition ? { objectPosition: item.imagePosition } : undefined}
      />
    </div>
  )
}
