import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { z } from 'zod'
import type { Season } from '../appearance/seasons'
import type { MusicLibrary } from '../shared/music'
export const musicSeason = z.enum(['spring','summer','autumn','winter'])
const record = z.object({ file: z.string().regex(/^[a-f0-9]{64}\.(?:mp3|ogg|wav|m4a|flac)$/), name:z.string().min(1).max(240) }).strict()
const librarySchema = z.partialRecord(musicSeason,record)
export const musicTypes: Record<string,string> = { '.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.m4a':'audio/mp4','.flac':'audio/flac' }
type Stored = z.infer<typeof librarySchema>
function validHeader(bytes: Buffer, ext: string) {
  return ext === '.mp3' ? bytes.subarray(0,3).toString()==='ID3' || (bytes[0]===255&&(bytes[1]&224)===224)
    : ext === '.wav' ? bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WAVE'
    : ext === '.ogg' ? bytes.subarray(0,4).toString()==='OggS'
    : ext === '.flac' ? bytes.subarray(0,4).toString()==='fLaC'
    : ext === '.m4a' && bytes.subarray(4,8).toString()==='ftyp'
}
/** Only user-selected audio is copied here; private music never enters the app package. */
export class LocalMusicLibrary {
  private pending: Promise<unknown> = Promise.resolve()
  readonly directory: string
  constructor(userData: string) { this.directory = path.join(userData,'music') }
  private async stored(): Promise<Stored> {
    try { return librarySchema.parse(JSON.parse(await fs.readFile(path.join(this.directory,'library.json'),'utf8'))) }
    catch(error) { if((error as NodeJS.ErrnoException).code==='ENOENT')return {}; throw Error('本地音乐目录暂时无法读取，请保留音乐文件后重试。') }
  }
  async list(): Promise<MusicLibrary> {
    const values = await this.stored(),result: MusicLibrary = {}
    for(const [key,value] of Object.entries(values)) {
      const season=musicSeason.parse(key)
      try {
        const info=await fs.lstat(path.join(this.directory,value.file))
        if(info.isFile()&&!info.isSymbolicLink()) result[season]={season,name:value.name,url:`app://xiaokaoya/local-music/${season}/${value.file}`}
      } catch(error) { if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error }
    }
    return result
  }
  async importFile(season: Season, source: string): Promise<MusicLibrary> {
    musicSeason.parse(season)
    const run=this.pending.catch(()=>{}).then(async()=>{
      const ext=path.extname(source).toLowerCase(),info=await fs.lstat(source)
      if(!musicTypes[ext]||!info.isFile()||info.isSymbolicLink()||info.size<12||info.size>80*1024*1024)
        throw Error('请选择80MB以内的MP3、OGG、WAV、M4A或FLAC音频文件。')
      const bytes=await fs.readFile(source)
      if(bytes.length!==info.size||!validHeader(bytes,ext))throw Error('文件内容与音频格式不符，请重新选择原始音频。')
      await fs.mkdir(this.directory,{recursive:true})
      const file=crypto.createHash('sha256').update(bytes).digest('hex')+ext
      try { await fs.writeFile(path.join(this.directory,file),bytes,{flag:'wx'}) }
      catch(error) { if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error }
      const stored=await this.stored()
      stored[season]={file,name:path.basename(source).slice(0,240)}
      const temp=path.join(this.directory,`library-${crypto.randomUUID()}.tmp`)
      await fs.writeFile(temp,JSON.stringify(stored,null,2)+'\n',{flag:'wx'})
      await fs.rename(temp,path.join(this.directory,'library.json'))
      return this.list()
    })
    this.pending=run
    return run
  }
  async resolve(urlString: string): Promise<string|null> {
    try {
      const url=new URL(urlString)
      if(url.protocol!=='app:'||url.hostname!=='xiaokaoya'||url.port||url.username||url.password)return null
      const match=/^\/local-music\/(spring|summer|autumn|winter)\/([a-f0-9]{64}\.(?:mp3|ogg|wav|m4a|flac))$/.exec(url.pathname)
      if(!match)return null
      const stored=await this.stored(),entry=stored[musicSeason.parse(match[1])]
      if(!entry||entry.file!==match[2])return null
      const target=path.join(this.directory,entry.file),info=await fs.lstat(target)
      return info.isFile()&&!info.isSymbolicLink()?target:null
    } catch { return null }
  }
}
