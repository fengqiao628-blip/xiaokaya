export type MusicState = 'idle' | 'playing' | 'paused' | 'error'
/** A single local player, with cancellable fades so late play promises cannot restart music. */
export class MusicPlayer {
  private audio?: HTMLAudioElement
  private generation = 0
  private fadeTimer?: ReturnType<typeof setTimeout>
  private volume = .18
  private ducked = false
  private state: MusicState = 'idle'
  constructor(private create: ()=>HTMLAudioElement=()=>new Audio(),private report:(state:MusicState,message?:string)=>void=()=>{}) {}
  private notify(state: MusicState,message?:string) {this.state=state;this.report(state,message)}
  private cancelFade() { if(this.fadeTimer!==undefined)clearTimeout(this.fadeTimer);this.fadeTimer=undefined }
  private fade(to: number,ms: number,done?:()=>void) {
    this.cancelFade()
    const audio=this.audio
    if(!audio)return done?.()
    const from=audio.volume,at=performance.now()
    const step=()=>{
      const progress=Math.min(1,Math.max(0,(performance.now()-at)/ms))
      audio.volume=from+(to-from)*progress
      if(progress<1)this.fadeTimer=setTimeout(step,25)
      else {this.fadeTimer=undefined;done?.()}
    }
    step()
  }
  private level() {return this.volume*(this.ducked?.22:1)}
  configure(volume: number) {
    this.volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):0
    if(this.audio&&this.state==='playing')this.fade(this.level(),180)
  }
  duck(value: boolean) {
    this.ducked=value
    if(this.audio&&this.state==='playing')this.fade(this.level(),value?120:450)
  }
  play(url: string) {
    if(!/^app:\/\/xiaokaoya\/local-music\/(?:spring|summer|autumn|winter)\/[a-f0-9]{64}\.(?:mp3|ogg|wav|m4a|flac)$/.test(url)) {
      this.stop();this.notify('error','音乐地址无效，请重新导入本地音频。');return
    }
    const generation=++this.generation
    this.cancelFade()
    const start=async()=>{
      if(generation!==this.generation)return
      let audio=this.audio
      if(!audio||audio.src!==url) {
        audio?.pause()
        audio=this.create();audio.src=url;audio.loop=true;audio.preload='auto';audio.volume=0
        this.audio=audio
      }
      audio.onerror=()=>{
        if(this.audio!==audio)return
        this.stop();this.notify('error','这首音乐暂时无法播放，请检查音频文件和系统输出设备。')
      }
      try {
        await audio.play()
        if(generation!==this.generation) {if(audio!==this.audio)audio.pause();return}
        this.notify('playing');this.fade(this.level(),800)
      } catch {
        if(generation!==this.generation)return
        this.stop();this.notify('error','音乐未能启动，请点击试听重试；学习计时不受影响。')
      }
    }
    if(this.audio&&!this.audio.paused&&this.audio.src!==url)this.fade(0,300,()=>void start())
    else void start()
  }
  pause(fade=true) {
    const generation=++this.generation
    this.cancelFade()
    this.notify('paused')
    const done=()=>{if(generation===this.generation)this.audio?.pause()}
    if(fade&&this.audio&&!this.audio.paused)this.fade(0,600,done);else done()
  }
  stop() {
    ++this.generation;this.cancelFade()
    if(this.audio){this.audio.onerror=null;this.audio.pause();this.audio.removeAttribute('src');this.audio.load()}
    this.audio=undefined;this.notify('idle')
  }
}
