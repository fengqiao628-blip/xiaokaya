import { createContext,useContext,useEffect,useRef,useState,type ReactNode } from 'react'
import type { Snapshot } from '../features/dashboard/readDashboard'
import { useAppearance } from '../appearance/AppearanceProvider'
import type { Season } from '../appearance/seasons'
import { defaultMusic,musicPreferences,seasonSongs,type MusicLibrary,type MusicPreferences } from '../shared/music'
import { MusicPlayer,type MusicState } from './music-player'
import { watchVoiceActivity } from './audio-focus'
const preferenceKey='xiaokaoya.learning-music.v1'
function readPreferences() {try{return musicPreferences(JSON.parse(localStorage.getItem(preferenceKey)??'null'))}catch{return {...defaultMusic}}}
const MusicContext=createContext({
  preferences:defaultMusic,library:{} as MusicLibrary,selected:'spring' as Season,state:'idle' as MusicState,error:'',
  update:(_change:Partial<MusicPreferences>)=>{},importTrack:async(_season:Season)=>{},toggle:()=>{},silence:()=>{},
})
export const useMusic=()=>useContext(MusicContext)
export function MusicProvider({data,epoch,suppressed,children}:{data:Snapshot;epoch:number;suppressed:boolean;children:ReactNode}) {
  const {season}=useAppearance()
  const [preferences,setPreferences]=useState(readPreferences),[library,setLibrary]=useState<MusicLibrary>({}),[state,setState]=useState<MusicState>('idle'),[error,setError]=useState('')
  const player=useRef<MusicPlayer|null>(null)
  if(!player.current)player.current=new MusicPlayer(undefined,(state,message)=>{setState(state);if(message)setError(message)})
  const [armed,setArmed]=useState(false),[manual,setManual]=useState(false)
  const previous=useRef<{epoch:number;running:string|null}|null>(null)
  const running=data.focusTimers.find(t=>t.status==='running')?.id??null
  const selected=preferences.selection==='season'?season:preferences.selection
  const url=library[selected]?.url
  const allowed=data.experienceSettings?.soundEnabled===true&&preferences.enabled&&!suppressed
  useEffect(()=>{void window.desktop.music?.list().then(setLibrary).catch(()=>setError('本地音乐目录暂时无法读取。'))},[])
  useEffect(()=>{
    const old=previous.current
    previous.current={epoch,running}
    if(!old||old.epoch!==epoch){setArmed(false);setManual(false);player.current?.stop();return}
    if(old.running!==running){setArmed(Boolean(running));setManual(false)}
  },[epoch,running])
  useEffect(()=>{
    player.current?.configure(preferences.volume)
    if(allowed&&url&&(manual||(armed&&running))) {
      setError('');player.current?.play(url)
    } else player.current?.pause(!(!allowed||suppressed))
  },[allowed,url,manual,armed,running])
  useEffect(()=>{player.current?.configure(preferences.volume)},[preferences.volume])
  useEffect(()=>watchVoiceActivity(value=>player.current?.duck(value)),[])
  useEffect(()=>{
    const remove=window.desktop.lifecycle?.listen(()=>{setArmed(false);setManual(false);player.current?.stop()})
    return()=>{remove?.();player.current?.stop()}
  },[])
  function update(change:Partial<MusicPreferences>) {
    const next=musicPreferences({...preferences,...change})
    if(change.enabled===false){player.current?.pause(false);setManual(false)}
    setPreferences(next)
    try{localStorage.setItem(preferenceKey,JSON.stringify(next));setError('')}catch{setError('本次设置已生效，暂时无法记住下次偏好。')}
  }
  async function importTrack(value:Season) {
    try {
      const next=await window.desktop.music?.importFile(value)
      if(next){setLibrary(next);setError('')}
    } catch{setError('导入未完成，请选择80MB以内可播放的本地音频；原曲目仍保留。')}
  }
  function toggle() {
    if(state==='playing'){setManual(false);setArmed(false);player.current?.pause();return}
    if(!data.experienceSettings?.soundEnabled){setError('请先在学习伙伴中开启声音总开关。');return}
    if(!url){setError(`请先在学习伙伴中导入${seasonSongs[selected].label}季音乐。`);return}
    if(!preferences.enabled)update({enabled:true})
    setError('');setManual(true)
  }
  function silence(){setManual(false);setArmed(false);player.current?.pause(false)}
  return <MusicContext.Provider value={{preferences,library,selected,state,error,update,importTrack,toggle,silence}}>{children}</MusicContext.Provider>
}
