import spring from './spring.manifest.json'
import summer from './summer.manifest.json'
import autumn from './autumn.manifest.json'
import winter from './winter.manifest.json'
import type dogManifest from './spring-dog.manifest.json'
import type { Season } from '../appearance/seasons'

export const seasonalArt: Record<Season, Record<string, typeof dogManifest>> = {
  spring: spring.animals,
  summer: summer.animals,
  autumn: autumn.animals,
  winter: winter.animals,
}
