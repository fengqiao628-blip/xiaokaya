import { renderToStaticMarkup } from 'react-dom/server'
import { SceneEffects } from '../src/rewards/ThemeBackground'
import { rewardItem } from '../src/rewards/catalog'
export function decoration(id: string) {
  return renderToStaticMarkup(<SceneEffects item={rewardItem(id)}/>)
}
