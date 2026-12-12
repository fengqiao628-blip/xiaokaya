import type { CSSProperties } from 'react'
import catalog from './catalog.json'
import artwork from './artwork.generated.json'
import { seasonalArt } from './seasonal-art'
import { SeasonalCompanion } from './SeasonalCompanion'
import { useAppearance } from '../appearance/AppearanceProvider'
import { useAnimationVisibility } from '../appearance/useAnimationVisibility'
import { useReducedMotion } from '../appearance/useReducedMotion'
import { useCompanionExperience } from './ExperienceProvider'
import './motion.css'
import { useRewardWardrobe, RewardAtlas, useRewardArtResolver } from '../rewards/RewardArt'
import { rewardItem } from '../rewards/catalog'
export { catalog as companions }
export type CompanionState = 'idle' | 'study' | 'rest' | 'celebrate'
const drawings: Record<string, string> = artwork
export function Companion({
  id,
  state = 'idle',
  className = '',
  interactive = false,
  preview = false,
  outfitId,
  still = false,
}: {
  id: string
  state?: CompanionState
  className?: string
  interactive?: boolean
  preview?: boolean
  outfitId?: string
  still?: boolean
}) {
  const animal = catalog.find((item) => item.id === id) ?? catalog[0]
  const { season: themeSeason } = useAppearance()
  const wardrobe = useRewardWardrobe()
  const resolveArt = useRewardArtResolver()
  const outfit = resolveArt(rewardItem(outfitId ?? wardrobe?.outfits[animal.id]))
  const season = outfit?.season ?? themeSeason
  const illustrations = seasonalArt[season]
  const { ref, active } = useAnimationVisibility<HTMLSpanElement>()
  const reducedMotion = useReducedMotion()
  const { settings, event, interact } = useCompanionExperience()
  const reaction = !preview && event?.pet === animal.id ? event : null
  // Celebration is a short reaction to a new event, never a saved/history pose.
  const celebrating = reaction && ['complete', 'end', 'due'].includes(reaction.kind)
  const visibleState = preview
    ? state
    : celebrating
      ? 'celebrate'
      : state === 'celebrate'
        ? 'idle'
        : state
  const canInteract = interactive && !preview
  const illustrated = Boolean(illustrations[animal.id])
  const src = outfit?.stateAtlases?.[visibleState]
    ? outfit.stateAtlases[visibleState]!.path
    : visibleState === 'study' && outfit?.studyAtlas
      ? outfit.studyAtlas.path
      : outfit?.atlas
        ? outfit.atlas.path
        : illustrated
          ? illustrations[animal.id].states[visibleState].path
          : animal.assets[visibleState]
  const drawing = drawings[src] ?? drawings[catalog[0].assets.idle]
  return (
    <span
      ref={ref}
      className={`companion-art ${className} ${reaction ? 'pet-reaction' : ''}`}
      data-motion={settings?.motion ?? 'system'}
      data-state={visibleState}
      data-companion={animal.id}
      data-wardrobe={outfit?.id ?? (illustrated ? season : undefined)}
      data-clean-outline={
        outfit?.naturalOutline || outfit?.atlas?.darkHaloFrames?.length ? 'true' : undefined
      }
      data-registered-atlas={
        outfit?.stateAtlases?.[visibleState]?.frames?.length ? 'true' : undefined
      }
      data-renderer={illustrated ? 'illustration' : 'vector'}
      data-preview={preview || undefined}
      data-animation-paused={still || !active}
      data-reaction={reaction?.kind ?? ''}
      style={{ '--pet-duration': `${animal.motionDuration}s` } as CSSProperties}
      role={canInteract ? 'button' : undefined}
      tabIndex={canInteract ? 0 : undefined}
      aria-label={canInteract ? `和${animal.name}互动` : undefined}
      onClick={canInteract ? () => interact(animal.id) : undefined}
      onKeyDown={
        canInteract
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                interact(animal.id)
              }
            }
          : undefined
      }
    >
      <span className="pet-motion" key={reaction?.key ?? visibleState}>
        {/* Artwork is bundled locally; user text or imports never enter SVG markup. */}
        <span
          className={`pet-picture ${illustrated ? 'pet-illustration' : 'pet-vector'}`}
          data-asset={`./${src}`}
          role="img"
          aria-label={`${animal.name} · ${{ idle: '睁眼陪伴', study: '捧书阅读', rest: '闭眼睡觉', celebrate: '鼓掌庆祝' }[visibleState]}`}
          {...(!illustrated ? { dangerouslySetInnerHTML: { __html: drawing } } : {})}
        >
          {outfit && (outfit.atlas || outfit.stateAtlases?.[visibleState]) ? (
            <RewardAtlas
              item={outfit}
              state={visibleState}
              active={
                !still &&
                active &&
                settings?.motion !== 'off' &&
                (settings?.motion === 'on' ||
                  !reducedMotion)
              }
            />
          ) : illustrated ? (
            <SeasonalCompanion
              season={season}
              id={animal.id}
              state={visibleState}
              preload={interactive || preview}
            />
          ) : undefined}
        </span>
      </span>
    </span>
  )
}
