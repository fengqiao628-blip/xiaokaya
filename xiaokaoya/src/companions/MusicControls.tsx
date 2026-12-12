import { useState } from 'react'
import { Music2,Play,Pause,FolderOpen } from 'lucide-react'
import { useMusic } from './MusicProvider'
import { seasonSongs } from '../shared/music'
import type { Season } from '../appearance/seasons'
import './music.css'
export function MusicMini() {
  const music=useMusic()
  return <div className="music-mini" aria-label="学习背景音乐">
    <button type="button" className="text-button" aria-pressed={music.state==='playing'} onClick={music.toggle}
      aria-label={music.state==='playing'?'暂停背景音乐':'播放背景音乐'}>
      {music.state==='playing'?<Pause size={14}/>:<Music2 size={14}/>}
      {music.state==='playing'?`正在播放 · ${seasonSongs[music.selected].label}`:'背景音乐'}
    </button>
    {music.error&&<span role="status">{music.error}</span>}
  </div>
}
export function MusicSettings() {
  const music=useMusic(),[busy,setBusy]=useState<Season|null>(null),[folderError,setFolderError]=useState('')
  async function importTrack(season:Season){setBusy(season);try{await music.importTrack(season)}finally{setBusy(null)}}
  return <section className="music-settings" aria-label="四季学习背景音乐">
    <h3>四季学习背景音乐</h3>
    <p className="modal-description">打开程序保持安静。开启声音总开关和下方开关后，开始或继续学习时播放，暂停与结束时淡出。朗读时自动降低音乐音量。</p>
    <label className="setting-toggle"><input type="checkbox" aria-label="学习时播放背景音乐" checked={music.preferences.enabled} onChange={e=>music.update({enabled:e.target.checked})}/>{' '}学习时播放背景音乐</label>
    <div className="form-columns">
      <label className="field">选曲方式<select aria-label="背景音乐选曲" value={music.preferences.selection} onChange={e=>music.update({selection:e.target.value as 'season'|Season})}>
        <option value="season">跟随当前季节</option>
        {Object.entries(seasonSongs).map(([key,song])=><option key={key} value={key}>{song.label}季 · {song.title}</option>)}
      </select></label>
      <label className="field">音乐音量 · {Math.round(music.preferences.volume*100)}%<input type="range" min="0" max="100" aria-label="背景音乐音量" value={Math.round(music.preferences.volume*100)} onChange={e=>music.update({volume:Number(e.target.value)/100})}/></label>
    </div>
    <div className="quote-actions"><button type="button" className="button outline" onClick={music.toggle}>{music.state==='playing'?<Pause size={15}/>:<Play size={15}/>}{music.state==='playing'?'暂停背景音乐':'试听当前季节音乐'}</button>
      <button type="button" className="text-button" onClick={()=>void window.desktop.music?.openFolder().catch(()=>setFolderError('音乐文件夹暂时无法打开。'))}><FolderOpen size={15}/>打开音乐文件夹</button></div>
    <div className="music-library">{Object.entries(seasonSongs).map(([key,song])=>{
      const season=key as Season,track=music.library[season]
      return <div className="music-track" key={key}>
        <div><strong>{song.label}季 · {song.title}</strong><small>{track?`已导入：${track.name}`:'尚未导入本地音频'}</small></div>
        <button type="button" className="button outline" aria-label={`导入${song.label}季音乐`} disabled={busy!==null} onClick={()=>void importTrack(season)}>{busy===season?'正在导入…':track?'更换音频':'导入音频'}</button>
      </div>
    })}</div>
    <p className="modal-description">支持 MP3、OGG、WAV、M4A、FLAC。选择已获取的音频即可离线播放。音乐文件与本机播放偏好单独保留；完整学习 JSON 不含音乐文件。</p>
    {(music.error||folderError)&&<p role="status">{music.error||folderError}</p>}
  </section>
}
