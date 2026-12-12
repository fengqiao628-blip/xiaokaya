import {it,expect} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import art from '../../src/rewards/medieval-kingdom.manifest.json'
import {rewardItem,itemPrice,rewardCatalog} from '../../src/rewards/catalog'
import {initialPolicy} from '../../src/rewards/models'
import {safetyContext} from './safety-helpers'
import {RewardService,walletBalance} from '../../src/rewards/service'
import {LearningService} from '../../src/services/learning'
import {shiftDate} from '../../src/domain/dates'
import {readPayload,makeBackup,replacePayload} from '../../src/data/backup/payload'
import {inspectBackup,parseBackup} from '../../src/shared/backup'

const root=path.resolve(import.meta.dirname,'../..'),design=path.join(root,'docs/design/中世纪小王国-七位伙伴')
const hash=(f:string)=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
it('issues exactly the approved V3 costumes and final source art and frame timings, including quiet rest selections and full learning entry',()=>{
 const source=JSON.parse(fs.readFileSync(path.join(design,'manifest.json'),'utf8'))
 expect(hash(path.join(design,'manifest.json'))).toBe(art.sourceManifestSha256)
 expect(art).toMatchObject({sourceVersion:3,artApproved:true,price:150,sourcePixelsModified:false})
 expect(art.characters).toHaveLength(7)
 const files=new Set<string>();let loops=0,intros=0
 for(const c of art.characters){
  const approved=source.characters.find((s:{id:string})=>s.id===c.id)
  for(const [state,sheet]of Object.entries(c.states)){
   const original=approved.stateAtlases[state]
   expect(hash(path.join(root,'public',sheet.path))).toBe(original.sha256)
   expect(sheet.alphaFloor).toBe(8/255)
   expect(sheet.frameDurationsMs).toEqual(original.frameDurationsMs)
   expect(sheet.duration).toBe(original.duration)
   expect(sheet.framesPerState).toBe(original.frames.length)
   const convert=(f:{sourceFrame:number;clip:number[];x:number;y:number;scale:number})=>({sourceFrame:f.sourceFrame,sourceClip:f.clip,x:f.x-f.clip[0]*f.scale,y:f.y-f.clip[1]*f.scale,scale:f.scale})
   expect(sheet.frames).toEqual(original.frames.map(convert))
   expect(sheet.frames[0]).toEqual(sheet.frames.at(-1))
   if('intro' in sheet){expect(sheet.intro.frames).toEqual(original.intro.frames.map(convert));expect(sheet.intro.frameDurationsMs).toEqual(original.intro.frameDurationsMs);intros+=sheet.intro.frames.length}
   files.add(sheet.path);loops+=sheet.frames.length
  }
  expect(rewardItem(c.itemId)).toMatchObject({kind:'outfit',ready:true,companionId:c.id,price:150,naturalOutline:true,recommended:'theme-bg-medieval-kingdom-v1',stateAtlases:c.states})
  expect(itemPrice(rewardItem(c.itemId)!,{...initialPolicy('2026-12-10'),regularPrice:999,specialPrice:888})).toBe(150)
 }
 expect([files.size,loops,intros]).toEqual([14,280,56])
 const cat=art.characters.find(c=>c.id==='cat')!
 expect(cat.states.rest.frames.map(f=>f.sourceFrame)).toEqual([0,1,2,3,4,5,6,7,0])
 const background=rewardItem('theme-bg-medieval-kingdom-v1')!
 expect(background).toMatchObject({kind:'background',name:'晴光王国庭院',ready:true,price:80,sceneMotion:'kingdom'})
 expect(background.unlockGate).toBeUndefined()
 const record=JSON.parse(fs.readFileSync(path.join(design,'背景/背景设计与提示词-V1.json'),'utf8'))
 expect(hash(path.join(root,'public',background.image!))).toBe(record.sha256)
})

it('charges 1130 coins once for all eight new items, retains prior ownership and learning, and restores the complete look from a V9 backup',async()=>{
 const ctx=await safetyContext(),d=ctx.database,service=new RewardService(d),originalCatalog=structuredClone(rewardCatalog)
 const ids=art.characters.map(c=>c.itemId),bg='theme-bg-medieval-kingdom-v1'
 try{
  const empty=await readPayload(d)
  await expect(service.buy(ids[0],150)).rejects.toThrow('小鸭币不足')
  await expect(service.wear(ids[0])).rejects.toThrow('请先解锁')
  expect(await readPayload(d)).toEqual(empty)
  const learning=new LearningService(d,()=>Date.parse('2027-06-20T08:00:00Z'))
  for(let i=0;i<70;i++)await learning.manual({cycleId:ctx.cycle.id,taskId:null,chapterId:null,notes:'',mode:'duration',date:shiftDate('2027-06-20',-i),seconds:6000,startedAt:'',endedAt:'',overlapAcknowledged:true},`kingdom-fund-${i}`)
  await service.buy('pajamas-duck-v1',100);await service.buy('moon-bedroom-v1',80)
  const old=await readPayload(d)
  for(const id of [...ids,bg]){
   const price=id===bg?80:150
   await expect(service.buy(id,999)).rejects.toThrow('价格已调整')
   await Promise.all([service.buy(id,price),service.buy(id,price),service.buy(id,price)])
  }
  expect(await walletBalance(d)).toBe(90)
  expect(await d.rewardOwnership.count()).toBe(10)
  for(const c of art.characters)await service.wearLook(c.itemId,bg)
  for(const row of old.rewardOwnership)expect(await d.rewardOwnership.get(String(row.id))).toEqual(row)
  expect(await d.studySessions.toArray()).toEqual(old.studySessions)
  const issued=await readPayload(d),backup=await inspectBackup(await parseBackup(JSON.stringify(await makeBackup(issued,'0.10.34','export'))))
  await replacePayload(d,old);await replacePayload(d,backup.data);d.close();await d.open()
  for(const id of [...ids,bg])await service.buy(id,id===bg?80:150)
  expect(await readPayload(d)).toEqual(issued)
  expect(rewardCatalog).toEqual(originalCatalog)
 }finally{d.close();await d.delete()}
})
