import type { Entity } from '../domain/models'
import type { Season } from '../appearance/seasons'
export const REWARD_TABLES = [
  'rewardPolicy',
  'rewardLedger',
  'rewardOwnership',
  'rewardWardrobe',
  'rewardWishlist',
  'rewardNotes',
  'rewardMilestones',
  'rewardMemories',
  'rewardCoupons',
] as const
export interface RewardPolicy extends Entity {
  activatedAt: string
  studyMinutes: number
  studyCoins: number
  dailyMinutes: number
  summaryCoins: number
  mistakeCoins: number
  weeklyCoins: number
  passCoins: number
  regularPrice: number
  specialPrice: number
  backgroundPrice: number
}
export const DEFAULT_POLICY = {
  studyMinutes: 25,
  studyCoins: 5,
  dailyMinutes: 100,
  summaryCoins: 5,
  mistakeCoins: 5,
  weeklyCoins: 20,
  passCoins: 100,
  regularPrice: 100,
  specialPrice: 150,
  backgroundPrice: 80,
}
export const rewardStamp = (id: string, at = new Date().toISOString()): Entity => ({
  id,
  createdAt: at,
  updatedAt: at,
  revision: 1,
})
export const initialPolicy = (at: string): RewardPolicy => ({
  ...rewardStamp('policy', at),
  activatedAt: at,
  ...DEFAULT_POLICY,
})
export interface RewardLedger extends Entity {
  kind: 'study' | 'summary' | 'mistake' | 'week' | 'pass' | 'purchase'
  date: string
  amount: number
  description: string
  sourceId: string
  policy: RewardPolicy
}
export interface RewardOwnership extends Entity {
  itemId: string
  origin: 'purchase' | 'gift'
  sourceId: string
}
export interface RewardWardrobe extends Entity {
  outfits: Record<string, string>
  backgroundId: string | null
}
/** Local try-on selection; only an explicit wardrobe action persists it. */
export interface RewardLook {
  outfitId: string
  backgroundId: string
}
export interface RewardWishlist extends Entity {
  itemId: string
}
export type NoteKind = 'summary' | 'week' | 'mock' | 'understood' | 'stage'
export interface RewardNote extends Entity {
  kind: NoteKind
  date: string
  cycleId: string | null
  sourceId: string | null
  text: string
  adjustment: string
  subjects: string[]
}
export type MilestoneKind =
  'first-round' | 'mock' | 'attended' | 'pass' | 'stage' | 'sticker' | 'week'
export type GiftPool = 'pass' | 'scholar' | 'graduation' | 'laurel'
export interface RewardMilestone extends Entity {
  kind: MilestoneKind
  subjectId: string | null
  cycleId: string | null
  date: string
  system: 'cpa' | 'tax' | null
  year: number
  title: string
  active: boolean
  pool: GiftPool | null
  claimedItemId: string | null
}
export interface RewardMemory extends Entity {
  sourceId: string
  date: string
  system: 'cpa' | 'tax' | null
  year: number
  subject: string
  title: string
  companionId: string
  outfitId: string
  backgroundId: string | null
  outfitName: string
  backgroundName: string
  text: string
}
export interface RewardCoupon extends Entity {
  title: string
  condition: string
  matchKind: MilestoneKind | 'manual'
  subjectId: string | null
  status: 'waiting' | 'ready' | 'redeemed'
  matchedId: string | null
  redeemedAt: string | null
}
export interface RewardAtlasSheet {
  path: string
  width: number
  height: number
  columns: number
  rows: number
  framesPerState: number
  duration: number
  /** Row-major cells containing an unwanted translucent dark halo; original PNG stays intact. */
  darkHaloFrames?: number[]
  /** Suppress near-zero alpha noise from the exported transparent sheet while rendering. */
  alphaFloor?: number
  /** Approved per-pose timing; omitted sheets retain their uniform frame rate. */
  frameDurationsMs?: number[]
  /** Optional entry poses, played once before the normal loop while animations are enabled. */
  intro?: {
    frameDurationsMs: number[]
    frames: { sourceFrame: number; sourceClip: number[]; x: number; y: number; scale: number }[]
  }
  /** Optional complete source windows, registered to a 512px stage without editing pixels. */
  frames?: {
    sourceClip: number[]
    x: number
    y: number
    scale: number
  }[]
}
export interface RewardItem {
  id: string
  name: string
  shortName?: string
  series?: string
  tierLabel?: string
  kind: 'outfit' | 'background'
  companionId?: string
  /** Keep the artwork's painted outline without adding scene lighting or rim shadows. */
  naturalOutline?: boolean
  season?: Season
  ready: boolean
  /** Removed from storefront and public try-on choices; old ownership and backups remain valid. */
  hiddenFromShop?: boolean
  free?: boolean
  special?: boolean
  /** Explicit price for items whose price must not follow the configurable tier. */
  price?: number
  pool?: GiftPool[]
  /** Full-set gift; cannot be purchased or selected from an individual gift pool. */
  unlockGate?: 'tax-all-passed' | 'cpa-all-passed'
  recommended?: string
  description: string
  image?: string
  nightImage?: string
  imagePosition?: string
  /** Lightweight ambient layer, independent of the painting and companion. */
  sceneMotion?: string
  /** Rest poses in the main atlas, including the first pose when motion is off. */
  restFrames?: number[]
  /** Separate full-pose sheets where the source is not a regular four-state grid. */
  stateAtlases?: Partial<Record<'idle' | 'study' | 'rest' | 'celebrate', RewardAtlasSheet>>
  /** Optional complete study-pose sheet, read left-to-right then top-to-bottom. */
  studyAtlas?: RewardAtlasSheet
  atlas?: RewardAtlasSheet
}
