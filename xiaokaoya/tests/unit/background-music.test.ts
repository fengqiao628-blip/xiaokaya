import { it,expect,vi,afterEach } from 'vitest'
import fs from 'node:fs/promises'
import path from 'node:path'
import { LocalMusicLibrary } from '../../src/main/music'
import { serveAudio } from '../../src/main/audio'
import { MusicPlayer } from '../../src/companions/music-player'
import { voiceActivity,watchVoiceActivity } from '../../src/companions/audio-focus'
import { musicPreferences } from '../../src/shared/music'

afterEach(()=>vi.useRealTimers())
const url=(season='spring')=>`app://xiaokaoya/local-music/${season}/${'a'.repeat(64)}.wav`
function harness() {
  const files:any[]=[], report=vi.fn()
  const create=()=>{
    const audio:any={src:'',volume:0,loop:false,paused:true,onerror:null,play:vi.fn(async()=>{audio.paused=false}),pause:vi.fn(()=>{audio.paused=true}),removeAttribute:vi.fn(()=>{audio.src=''}),load:vi.fn()}
    files.push(audio);return audio
  }
  return {files,report,player:new MusicPlayer(create,report)}
}
it('defaults to opt-in, validates persisted volume and selection, and has no launch-time audio',()=>{
  expect(musicPreferences(null)).toEqual({enabled:false,volume:.18,selection:'season'})
  expect(musicPreferences({enabled:true,volume:NaN,selection:'invalid'})).toEqual({enabled:true,volume:.18,selection:'season'})
  expect(musicPreferences({volume:8})).toMatchObject({volume:1})
  expect(harness().files).toHaveLength(0)
})
it('fades in, ducks for narration, restores the music level, and finishes pausing even if volume changes',async()=>{
  vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']})
  const {player,files}=harness()
  player.configure(.2);player.play(url());await Promise.resolve()
  await vi.advanceTimersByTimeAsync(825)
  expect(files[0].loop).toBe(true);expect(files[0].volume).toBeCloseTo(.2)
  player.duck(true);await vi.advanceTimersByTimeAsync(150)
  expect(files[0].volume).toBeCloseTo(.044)
  player.duck(false);await vi.advanceTimersByTimeAsync(475)
  expect(files[0].volume).toBeCloseTo(.2)
  player.pause();player.configure(.9);player.duck(true)
  await vi.advanceTimersByTimeAsync(625)
  expect(files[0].paused).toBe(true);expect(files[0].volume).toBe(0)
  player.stop()
})
it('a stop cancels pending playback, and a rapid seasonal switch cannot start an obsolete song',async()=>{
  vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']})
  const {player,files}=harness()
  player.play(url());await Promise.resolve();await vi.advanceTimersByTimeAsync(825)
  player.play(url('summer'));player.play(url('winter'))
  await vi.advanceTimersByTimeAsync(1125)
  expect(files).toHaveLength(2);expect(files[1].src).toBe(url('winter'));expect(files[0].paused).toBe(true)
  player.stop();await vi.advanceTimersByTimeAsync(1000)
  expect(files.every(a=>a.paused)).toBe(true)
  player.play('https://example.com/remote.mp3')
  expect(files).toHaveLength(2)
})
it('narration only releases ducking after every active voice ends',()=>{
  const states:boolean[]=[],remove=watchVoiceActivity(v=>states.push(v))
  voiceActivity('test-serena',true);voiceActivity('test-windows',true)
  voiceActivity('test-serena',false);expect(states.at(-1)).toBe(true)
  voiceActivity('test-windows',false);expect(states.at(-1)).toBe(false);remove()
})
it('imports selected audio privately and serializes four updates; resolves only registered, confined files with byte ranges',async()=>{
  const dir=await fs.mkdtemp(path.resolve('.runtime/music-unit-'))
  try {
    const source=path.join(dir,'my.wav'),bytes=Buffer.alloc(120)
    bytes.write('RIFF',0);bytes.write('WAVE',8);await fs.writeFile(source,bytes)
    const music=new LocalMusicLibrary(path.join(dir,'profile'))
    expect(await music.list()).toEqual({})
    await Promise.all((['spring','summer','autumn','winter'] as const).map(s=>music.importFile(s,source)))
    const tracks=await music.list();expect(Object.keys(tracks)).toHaveLength(4)
    const file=await music.resolve(tracks.spring!.url);expect(file).toBeTruthy()
    // The imported original is disposable: only the private copy is registered.
    if(!path.resolve(source).startsWith(path.resolve('.runtime')+path.sep))throw Error('Source removal outside test workspace')
    await fs.unlink(source)
    await expect(fs.stat(source)).rejects.toMatchObject({code:'ENOENT'})
    const newSession=new LocalMusicLibrary(path.join(dir,'profile'));expect(await newSession.list()).toEqual(tracks)
    for(const track of Object.values(tracks)) {
      const copy=await newSession.resolve(track.url)
      expect(copy).not.toBe(source)
      expect(await fs.readFile(copy!)).toEqual(bytes)
    }
    expect(await music.resolve('app://xiaokaoya/local-music/spring/../../my.wav')).toBeNull()
    expect(await music.resolve('app://other/local-music/spring/'+path.basename(file!))).toBeNull()
    expect(await music.resolve(tracks.spring!.url.replace(/[a-f0-9]{64}/,'b'.repeat(64)))).toBeNull()
    const response=await serveAudio(file!,new Request(tracks.spring!.url,{headers:{range:'bytes=0-15'}}),'audio/wav')
    expect(response.status).toBe(206);expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes.subarray(0,16))
    await fs.writeFile(path.join(dir,'bad.mp3'),'not audio content')
    await expect(music.importFile('spring',path.join(dir,'bad.mp3'))).rejects.toThrow('文件内容')
    expect(await music.list()).toEqual(tracks)
  } finally {
    if(!path.resolve(dir).startsWith(path.resolve('.runtime')+path.sep))throw Error('Test cleanup outside workspace')
    await fs.rm(dir,{recursive:true,force:true})
  }
})
