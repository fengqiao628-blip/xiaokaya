import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/长安游园会-七位伙伴'),runtime=path.join(root,'.runtime/changan-garden-v1')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),before=read(path.join(runtime,'before-quiet-cat-manifest.json')),after=read(path.join(design,'manifest.json'))
let unchanged=0
for(const c of after.characters)for(const [state,sheet]of Object.entries(c.stateAtlases)){
 if(c.id==='cat'&&state==='rest')continue
 assert.deepEqual(sheet,before.characters.find(x=>x.id===c.id).stateAtlases[state]);unchanged++
}
assert.equal(unchanged,27)
const sheet=after.characters.find(c=>c.id==='cat').stateAtlases.rest
assert.deepEqual(sheet.frames.map(f=>f.sourceFrame),[0,1,2,4,5,6,7,0])
assert.deepEqual(sheet.frames[0],sheet.frames.at(-1))
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.equal(hash(path.join(root,'src/rewards/catalog.ts')),after.formalCatalogSha256)
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'})
 await page.goto(pathToFileURL(path.join(design,'动态预览.html')).href);await page.waitForSelector('body[data-ready=true]');await page.evaluate(()=>{const a=window.changanGardenPreview;a.setPet('cat');a.setMode('rest');a.restart()})
 const seen=await page.evaluate(async()=>{const a=[],start=performance.now();await new Promise(done=>{function scan(){const n=Number(document.querySelector('.cards canvas').dataset.frame);if(n!==a.at(-1))a.push(n);performance.now()-start<5400?requestAnimationFrame(scan):done()}scan()});return a})
 assert.deepEqual([...new Set(seen)].sort((a,b)=>a-b),Array.from({length:8},(_,i)=>i));for(let i=1;i<seen.length;i++)assert.equal(seen[i],(seen[i-1]+1)%8)
 await page.locator('#play').click();await page.evaluate(()=>{window.changanGardenPreview.setMode('all');window.changanGardenPreview.seek('rest',0,false)})
 await page.locator('.cards .card[data-state=rest] .stage').screenshot({path:path.join(runtime,'screenshots/cat-rest-overview.png')})
 const report={passed:true,changedState:'cat/rest',unchangedStates:27,reason:'排除左右闭眼弧线不一致的一帧',sourceFrames:sheet.frames.map(f=>f.sourceFrame),observed:seen,formalCatalogUnchanged:true,sourcePixelsModified:false}
 fs.writeFileSync(path.join(runtime,'final-rest-verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2))
}finally{await browser.close()}
