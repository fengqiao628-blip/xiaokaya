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
import { rewardItem } from './catalog'
import type { RewardItem } from './models'
import type { CompanionState } from '../companions/Companion'
import { resolveRewardArt } from './art'
import { atlasPlaybackAt } from './atlas-timing'
import { ThemeBackground } from './ThemeBackground'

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
    [position, setPosition] = useState({ frame: 0, intro: false })
  useEffect(() => {
    setPosition({ frame: 0, intro: active && !!sheet.intro })
    if (!active) return
    const durations =
      sheet.frameDurationsMs ??
      Array<number>(sheet.framesPerState).fill((sheet.duration * 1000) / sheet.framesPerState)
    const started = performance.now()
    let timer: ReturnType<typeof setTimeout>
    const advance = () => {
      const pose = atlasPlaybackAt(
        performance.now() - started,
        durations,
        sheet.intro?.frameDurationsMs,
      )
      setPosition({ frame: pose.frame, intro: pose.intro })
      timer = setTimeout(advance, Math.max(1, pose.remainingMs))
    }
    advance()
    return () => clearTimeout(timer)
  }, [
    item.id,
    state,
    active,
    sheet.path,
    sheet.duration,
    sheet.framesPerState,
    sheet.frameDurationsMs,
    sheet.intro,
  ])
  const intro = active && position.intro && !!sheet.intro,
    visibleFrame = active
      ? position.frame % (intro ? sheet.intro!.frames.length : sheet.framesPerState)
      : 0,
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
    pose = intro ? sheet.intro!.frames[visibleFrame] : sheet.frames?.[sourceFrame],
    clipId = `${clipPrefix}-${state}-${sourceFrame}`,
    cleanHalo = !intro && sheet.darkHaloFrames?.includes(row * sheet.columns + column),
    haloFilterId = `${clipPrefix}-dark-halo`,
    alphaFloorId = `${clipPrefix}-alpha-floor`,
    alphaFloor = sheet.alphaFloor ?? 0,
    imageFilter = cleanHalo
      ? `url(#${haloFilterId})`
      : alphaFloor
        ? `url(#${alphaFloorId})`
        : undefined
  return (
    <span className="reward-atlas" aria-hidden="true">
      <svg
        viewBox={pose ? '0 0 512 512' : `${column * w} ${row * h} ${w} ${h}`}
        data-frames={sheet.framesPerState}
        data-frame={visibleFrame}
        data-phase={intro ? 'intro' : 'loop'}
        data-source-frame={sourceFrame}
        data-hand-page-turn={state === 'study' && stateSheet ? 'true' : undefined}
        data-registration={pose ? 'true' : undefined}
        data-source-clip={pose?.sourceClip.join(' ')}
        data-dark-halo-cleanup={cleanHalo ? 'true' : undefined}
        data-alpha-floor={alphaFloor || undefined}
      >
        {alphaFloor > 0 && (
          <defs>
            <filter id={alphaFloorId} colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncA
                  type="linear"
                  slope={1 / (1 - alphaFloor)}
                  intercept={-alphaFloor / (1 - alphaFloor)}
                />
              </feComponentTransfer>
            </filter>
          </defs>
        )}
        {cleanHalo && (
          <defs>
            <filter
              id={haloFilterId}
              filterUnits="userSpaceOnUse"
              x={column * w}
              y={row * h}
              width={w}
              height={h}
              colorInterpolationFilters="sRGB"
            >
              {/* Only remove pixels with all RGB channels <90/255 and alpha <240/255.
                  Opaque eyes, painted outlines, and light translucent edges pass through. */}
              <feComponentTransfer in="SourceGraphic" result="darkTranslucentChannels">
                <feFuncR type="discrete" tableValues="1 1 1 1 1 1 0 0 0 0 0 0 0 0 0 0 0" />
                <feFuncG type="discrete" tableValues="1 1 1 1 1 1 0 0 0 0 0 0 0 0 0 0 0" />
                <feFuncB type="discrete" tableValues="1 1 1 1 1 1 0 0 0 0 0 0 0 0 0 0 0" />
                <feFuncA type="discrete" tableValues="1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 0" />
              </feComponentTransfer>
              <feColorMatrix
                in="darkTranslucentChannels"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 1 1 1 -3"
                result="darkHalo"
              />
              <feComposite in="SourceGraphic" in2="darkHalo" operator="out" />
            </filter>
          </defs>
        )}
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
              <image
                href={`./${sheet.path}`}
                width={sheet.width}
                height={sheet.height}
                filter={imageFilter}
              />
            </g>
          </>
        ) : (
          <image
            href={`./${sheet.path}`}
            width={sheet.width}
            height={sheet.height}
            filter={imageFilter}
          />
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
  return (
    <div className="reward-home-background">
      <ThemeBackground item={item} home />
    </div>
  )
}
