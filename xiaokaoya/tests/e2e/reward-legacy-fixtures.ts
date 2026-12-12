import {expect,type Page} from '@playwright/test'
export async function seedLegacyRewardFixture(page:Page,owned:boolean){
 const info=await page.evaluate(()=>window.desktop.getInfo())
 expect(info.environment).toBe('test');expect(info.userData).toContain('retired-stars-')
 await page.evaluate(owned=>new Promise<void>((resolve,reject)=>{
  const q=indexedDB.open('XiaokaoyaStudy');q.onerror=()=>reject(q.error);q.onsuccess=()=>{
   const d=q.result,t=d.transaction(['rewardPolicy','rewardLedger','rewardOwnership','rewardWardrobe','rewardWishlist','preferences'],'readwrite'),stamp=(id:string)=>({id,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),revision:1})
   const policy=t.objectStore('rewardPolicy').get('policy')
   policy.onsuccess=()=>{
    t.objectStore('rewardLedger').put({...stamp('legacy-fixture-fund'),kind:'study',date:'2026-12-12',amount:200,description:'隔离旧存档测试额度',sourceId:'legacy-fixture-fund',policy:policy.result})
    const id='pajamas-duck-v1';t.objectStore('rewardWishlist').put({...stamp(id),itemId:id})
    if(owned){
     t.objectStore('rewardLedger').put({...stamp('purchase:'+id),kind:'purchase',date:'2026-12-12',amount:-100,description:'兑换「阿鸭 · 星星睡衣」',sourceId:id,policy:policy.result})
     t.objectStore('rewardOwnership').put({...stamp(id),itemId:id,origin:'purchase',sourceId:'purchase:'+id})
     t.objectStore('rewardWardrobe').put({...stamp('wardrobe'),outfits:{duck:id},backgroundId:null})
     const p=t.objectStore('preferences').get('preferences');p.onsuccess=()=>t.objectStore('preferences').put({...p.result,companionId:'duck'})
    }
   }
   t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)
  }
 }),owned)
 await page.reload();await expect(page.getByRole('heading',{name:'今天，也向前一小步。'})).toBeVisible()
}
export async function rewardRows(page:Page,table:string){
 return page.evaluate(table=>new Promise<Record<string,unknown>[]>((resolve,reject)=>{const q=indexedDB.open('XiaokaoyaStudy');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction(table,'readonly'),r=t.objectStore(table).getAll();r.onsuccess=()=>resolve(r.result);t.oncomplete=()=>d.close()}}),table)
}

