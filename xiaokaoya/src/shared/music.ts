import type { Season } from '../appearance/seasons'
export const seasonSongs = {
  spring: { label: '春', title: "Spring (It's A Big World Outside)" },
  summer: { label: '夏', title: "Summer (Nature's Crescendo)" },
  autumn: { label: '秋', title: 'Fall (The Smell Of Mushroom)' },
  winter: { label: '冬', title: 'Winter (Nocturne Of Ice)' },
} as const
export interface MusicTrack { season: Season; name: string; url: string }
export type MusicLibrary = Partial<Record<Season, MusicTrack>>
export interface MusicBridge {
  list(): Promise<MusicLibrary>
  importFile(season: Season): Promise<MusicLibrary | null>
  openFolder(): Promise<void>
}
export interface MusicPreferences {
  enabled: boolean
  volume: number
  selection: 'season' | Season
}
export const defaultMusic: MusicPreferences = { enabled: false, volume: 0.18, selection: 'season' }
export function musicPreferences(value: unknown): MusicPreferences {
  const p = value as Partial<MusicPreferences> | null
  return {
    enabled: p?.enabled === true,
    volume: typeof p?.volume === 'number' && Number.isFinite(p.volume) ? Math.max(0,Math.min(1,p.volume)) : .18,
    selection: p && ['season','spring','summer','autumn','winter'].includes(p.selection ?? '') ? p.selection! : 'season',
  }
}
