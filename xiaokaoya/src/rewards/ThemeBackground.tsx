import { useId, type CSSProperties } from 'react'
import { useAppearance } from '../appearance/AppearanceProvider'
import { useAnimationVisibility } from '../appearance/useAnimationVisibility'
import { useCompanionExperience } from '../companions/ExperienceProvider'
import type { RewardItem } from './models'
import './theme-backgrounds.css'

/** Small decoration stays separate from the painting and the companion. */
function Motif({ effect }: { effect: string }) {
  if (effect === 'ming-tassel') return <svg viewBox="0 0 36 88"><path d="M18 0V15" fill="none" stroke="#c77f63" strokeWidth="1.7"/><circle cx="18" cy="25" r="10" fill="currentColor" stroke="#d8b57b" strokeWidth="1.3"/><circle cx="18" cy="25" r="3.4" fill="#f8edd0"/><path d="M18 35V45M12 43Q18 37 24 43L18 48Z" fill="#da9a7c" stroke="#b88059" strokeWidth="1"/><path d="M13 48L10 79Q18 85 26 79L23 48Z" fill="#dda885"/><path d="M14 51L13 78M18 51V80M22 51L23 78" fill="none" stroke="#f8d7a0" strokeWidth="1.1"/></svg>
  if (effect === 'ming-leaf') return <svg viewBox="0 0 42 20"><path d="M2 17Q10-2 40 2Q27 20 2 17Z" fill="currentColor"/><path d="M3 16L34 5" fill="none" stroke="#ecedc1" strokeWidth="1"/></svg>
  if (effect === 'kingdom-banner') return <svg viewBox="0 0 40 64"><path d="M7 6H33V58L20 48 7 58Z" fill="currentColor" stroke="#e6bc68" strokeWidth="1.2"/><path d="M13 22L17 26 20 18 23 26 28 22 26 34H15Z" fill="#ffe5a0" stroke="#c99a46" strokeWidth=".8"/><rect x="3" y="2" width="34" height="4" rx="2" fill="#e6bc68"/><circle cx="3" cy="4" r="2" fill="#f5d58a"/><circle cx="37" cy="4" r="2" fill="#f5d58a"/></svg>
  if (effect === 'dunhuang-ribbon') return <svg viewBox="0 0 56 116"><path d="M22 2Q43 15 30 35T26 71Q41 94 17 114L12 103Q28 84 15 68T18 32Q29 17 14 8Z" fill="currentColor" stroke="#e7bd73" strokeWidth="1.1"/><path d="M20 7Q35 18 23 35T21 70Q35 91 16 108" fill="none" stroke="#fff0be" strokeWidth="1" opacity=".7"/></svg>
  if (effect === 'kite') return <svg viewBox="0 0 40 60"><path d="M2 17L14 10 20 2 26 10 38 17 26 20 20 28 14 20Z" fill="#648da6" stroke="#d1a558" strokeWidth="1.1"/><path d="M20 3L20 27M3 17L37 17" fill="none" stroke="#f8dda1" strokeWidth=".9"/><path d="M16 24Q8 35 18 42T13 58" fill="none" stroke="#e5b066" strokeWidth="1.5"/><path d="M24 23Q31 34 22 42T28 57" fill="none" stroke="#d9a09c" strokeWidth="1.3"/></svg>
  if (effect === 'notes') return <svg viewBox="0 0 24 28"><path d="M9 21V6L22 3V18M9 9L22 6" fill="none" stroke="currentColor" strokeWidth="2.2"/><ellipse cx="5" cy="22" rx="4" ry="3" fill="currentColor"/><ellipse cx="18" cy="19" rx="4" ry="3" fill="currentColor"/></svg>
  if (effect === 'butterflies') return <svg viewBox="0 0 32 24"><path d="M16 12C5-6-5 6 8 14-1 23 11 27 16 14 21 27 33 23 24 14 37 6 27-6 16 12Z" fill="currentColor"/><path d="M16 8V20" stroke="#725545" strokeWidth="1.4"/></svg>
  if (effect === 'balloons') return <svg viewBox="0 0 30 64"><ellipse cx="15" cy="18" rx="12" ry="16" fill="currentColor"/><path d="M15 34Q7 44 16 49T14 63" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M11 35L15 29 19 35Z" fill="currentColor"/></svg>
  if (effect === 'steam') return <svg viewBox="0 0 30 70"><path d="M16 65C-4 44 34 37 14 18 8 12 12 6 16 2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg>
  if (effect === 'pennants') return <svg viewBox="0 0 24 28"><path d="M3 2V27" stroke="#a77b52" strokeWidth="1.5"/><path d="M4 3L23 10 4 18Z" fill="currentColor"/></svg>
  if (effect === 'leaves') return <svg viewBox="0 0 28 22"><path d="M2 19C-2 2 15-3 27 2 24 16 12 25 2 19Z" fill="currentColor"/><path d="M3 19L22 6" stroke="#fff8" strokeWidth="1.2"/></svg>
  if (effect === 'petals' || effect === 'osmanthus') return <svg viewBox="0 0 24 24"><path d={effect==='petals'?'M3 19C-3 7 9-4 14 4 25 0 29 15 17 20 10 25 8 22 3 19Z':'M12 10C-2-5-7 12 10 12-5 26 14 31 12 15 27 31 31 12 15 12 31-3 12-6 12 10Z'} fill="currentColor"/></svg>
  if (effect === 'dandelions') return <svg viewBox="0 0 30 32"><path d="M15 13L7 29M15 13L3 8M15 13L9 2M15 13L21 2M15 13L28 9M15 13V1" fill="none" stroke="currentColor" strokeWidth="1.2"/><circle cx="15" cy="13" r="2" fill="currentColor"/></svg>
  if (effect === 'starlight' || effect === 'dreams') return <svg viewBox="0 0 24 24"><path d="M12 1L15 8 23 12 15 15 12 23 9 15 1 12 9 8Z" fill="currentColor"/></svg>
  return null
}

/** The light layer uses the painting's coordinates so lamps stay aligned when cropped. */
function DetectiveEffects() {
  const gradient = useId()
  return <svg className="detective-lighting" viewBox="0 0 1536 1024" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id={gradient}><stop stopColor="#fff7b4" stopOpacity=".36"/><stop offset=".28" stopColor="#ffd47b" stopOpacity=".18"/><stop offset="1" stopColor="#ffce64" stopOpacity="0"/></radialGradient>
      <radialGradient id={`${gradient}-window`}><stop stopColor="#b9d6f1" stopOpacity=".17"/><stop offset="1" stopColor="#b9d6f1" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse className="detective-effect detective-wall-glow" cx="160" cy="215" rx="161" ry="184" fill={`url(#${gradient})`}/>
    <ellipse className="detective-effect detective-desk-glow" cx="845" cy="399" rx="184" ry="195" fill={`url(#${gradient})`}/>
    <ellipse className="detective-effect detective-window-light" cx="580" cy="338" rx="223" ry="286" fill={`url(#${gradient}-window)`}/>
    {[7,15,28,45,50,56,65,84,91,96].map((x,i)=><circle key={i} className="detective-effect detective-dust" cx={x*15.36} cy={(10+i*13%58)*10.24} r={2+i%2} style={{'--scene-time':`${9+i*.37}s`,'--scene-delay':`${-i*1.31}s`} as CSSProperties}/>)}
  </svg>
}

export function SceneEffects({ item, still = false }: { item?: RewardItem; still?: boolean }) {
  const { settings } = useCompanionExperience()
  const { backgroundMotion } = useAppearance()
  const { ref, active } = useAnimationVisibility<HTMLDivElement>()
  const effect = item?.sceneMotion
  if (!effect) return null
  const count = effect === 'kingdom' ? 9 : ['changan', 'dunhuang', 'ming'].includes(effect) ? 8 : ['rain', 'snow'].includes(effect) ? 22 : ['balloons', 'steam', 'ripples', 'lanterns', 'pennants'].includes(effect) ? 4 : 12
  return <div ref={ref} className="theme-effects" aria-hidden="true" data-effect={effect}
    data-enabled={backgroundMotion && !still} data-motion={settings?.motion ?? 'system'} data-animation-paused={!active}>
    {effect === 'detective' ? <DetectiveEffects/> : Array.from({ length: count }, (_, i) => {
      // Keep decoration away from the middle of the quotation and the companion's face.
      const x = effect === 'ming' ? [5,94,4,12,18,87,94,98][i] : effect === 'kingdom' ? [4,12,91,20,33,69,81,89,97][i] : effect === 'dunhuang' ? [6,92,10,22,34,68,82,95][i] : effect === 'changan' && i < 2 ? [72,88][i] : i % 2 ? 87 + (i * 7 % 12) : 2 + (i * 11 % 35)
      const y = effect === 'ming' ? [0,0,5,12,3,8,15,2][i] : effect === 'kingdom' ? [0,0,0,12,21,13,24,35,18][i] : effect === 'dunhuang' ? [2,2,20,13,28,16,27,38][i] : effect === 'changan' && i < 2 ? [7,15][i] : ['steam', 'ripples'].includes(effect) ? 63 + (i * 7 % 23) : 6 + (i * 17 % 78)
      return <span className={`theme-particle${effect === 'ming' ? i < 2 ? ' ming-tassel' : ' ming-leaf' : effect === 'changan' ? i < 2 ? ' changan-kite' : ' changan-petal' : effect === 'dunhuang' ? i < 2 ? ' dunhuang-ribbon' : ' dunhuang-glint' : effect === 'kingdom' ? i < 3 ? ' kingdom-banner' : ' kingdom-glint' : ''}`} key={i} style={{
        '--scene-x': `${x}%`, '--scene-y': `${y}%`, '--scene-size': `${9 + (i * 7 % 11)}px`,
        '--scene-time': `${7 + (i * 13 % 70) / 10}s`, '--scene-delay': `${-i * 1.73}s`,
        '--scene-turn': `${i * 43 % 80 - 40}deg`, '--scene-color': effect === 'ming' ? i < 2 ? '#7db8a3' : ['#81a96c','#a3b77e','#729b6b'][i % 3] : effect === 'kingdom' ? i < 3 ? ['#77a9e0','#ec9ba3','#7cc4b0'][i] : '#e7bd73' : effect === 'dunhuang' ? i < 2 ? ['#60aeb1','#da8b79'][i] : '#e7bd73' : ['#f5afbb','#ffc66b','#a0c9b0','#a9b6e3'][i % 4],
      } as CSSProperties}><Motif effect={effect === 'ming' ? i < 2 ? 'ming-tassel' : 'ming-leaf' : effect === 'changan' ? i < 2 ? 'kite' : 'petals' : effect === 'dunhuang' ? i < 2 ? 'dunhuang-ribbon' : 'starlight' : effect === 'kingdom' ? i < 3 ? 'kingdom-banner' : 'starlight' : effect}/></span>
    })}
  </div>
}

export function ThemeBackground({ item, still = false, home = false }: { item: RewardItem; still?: boolean; home?: boolean }) {
  const { colorMode } = useAppearance()
  return <div className={`theme-background${home ? ' theme-background-home' : ''}`} data-scene={item.id} data-night={colorMode === 'night'} aria-hidden="true">
    <img className="theme-background-image" src={`./${colorMode === 'night' ? item.nightImage ?? item.image : item.image}`} alt="" style={{objectPosition:item.imagePosition ?? '50% 100%'}}/>
    <div className="theme-night-wash"/>
    <SceneEffects item={item} still={still}/>
  </div>
}
