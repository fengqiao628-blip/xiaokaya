import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {chromium} from '@playwright/test'

const root = path.resolve(import.meta.dirname, '..')
const design = path.join(root, 'docs/design/复古侦探社-七位伙伴')
const folder = path.join(design, '背景')
const output = path.join(root, '.runtime/vintage-detectives-background-v2')
fs.mkdirSync(output, {recursive:true})
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const manifest = read(path.join(design, 'manifest.json'))
const record = read(path.join(folder, '背景设计与提示词-V2.json'))
assert.equal(hash(path.join(design, 'manifest.json')), record.sourceManifestSha256)
assert.equal(hash(path.join(root, 'src/rewards/catalog.ts')), record.formalCatalogSha256)
assert.equal(hash(record.savedPath), record.sha256)
assert.equal(record.published, false)
const png = fs.readFileSync(record.savedPath)
assert.ok(png.readUInt32BE(16)>=1536 && png.readUInt32BE(20)>=1024)
const browser = await chromium.launch({channel:'msedge', headless:true})
try {
  const page = await browser.newPage({viewport:{width:1380,height:1080},reducedMotion:'no-preference'})
  const errors=[],network=[]
  page.on('pageerror', e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url().slice(0,150)+': '+r.failure()?.errorText))
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(record.previewPath).href)
  await page.waitForSelector('body[data-ready=true]')
  const animationBefore = await page.locator('.effects').evaluate(e=>e.getAnimations({subtree:true}).map(a=>a.currentTime))
  assert.equal(animationBefore.length,13)
  await page.waitForTimeout(180)
  const animationAfter = await page.locator('.effects').evaluate(e=>e.getAnimations({subtree:true}).map(a=>a.currentTime))
  assert.ok(animationAfter.every((t,i)=>t>animationBefore[i]))
  await page.locator('#play').click()
  const stopped = await page.evaluate(()=>window.detectiveBackgroundPreview.getState().elapsed)
  await page.waitForTimeout(100)
  assert.equal(await page.evaluate(()=>window.detectiveBackgroundPreview.getState().elapsed), stopped)
  assert.ok(await page.locator('.effects').evaluate(e=>e.getAnimations({subtree:true}).every(a=>a.playState==='paused')))
  let states=0
  for(const c of manifest.characters)for(const [state,sheet]of Object.entries(c.stateAtlases)){
    await page.evaluate(({id,state})=>{const p=window.detectiveBackgroundPreview;p.setPet(id);p.setState(state);p.seek(0)}, {id:c.id,state})
    assert.equal(await page.locator('.companion').getAttribute('data-pet'), c.id)
    assert.equal(await page.locator('.companion').getAttribute('data-state'), state)
    assert.equal(await page.locator('.companion').getAttribute('data-phase'), state==='study'?'intro':'loop')
    assert.equal(await page.locator('.companion').evaluate(c=>c.getContext('2d').getImageData(0,0,512,512).data.some((n,i)=>i%4===3&&n>127)), true)
    if(state==='study'){
      await page.evaluate(time=>window.detectiveBackgroundPreview.seek(time), sheet.intro.frameDurationsMs.reduce((a,b)=>a+b,0)+10)
      assert.equal(await page.locator('.companion').getAttribute('data-phase'), 'loop')
    }
    states++
  }
  assert.equal(states,28)
  await page.evaluate(()=>{const p=window.detectiveBackgroundPreview;p.setPet('cat');p.setState('idle');p.seek(0)})
  await page.screenshot({path:path.join(output,'desktop.png'),fullPage:true})
  await page.locator('#show-pet').uncheck()
  assert.equal(await page.locator('.companion').isVisible(),false)
  await page.locator('.scene').screenshot({path:path.join(output,'background-only.png')})
  await page.locator('#background-motion').uncheck()
  assert.equal(await page.locator('.effects').isVisible(),false)
  await page.locator('#background-motion').check()
  await page.locator('#show-pet').check()
  await page.locator('#night').click()
  assert.equal(await page.locator('.scene').getAttribute('data-night'),'true')
  await page.screenshot({path:path.join(output,'night.png'),fullPage:true})
  await page.locator('#night').click()
  await page.locator('#show-copy').check()
  await page.screenshot({path:path.join(output,'home-copy.png'),fullPage:true})
  await page.setViewportSize({width:390,height:844})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await page.screenshot({path:path.join(output,'mobile.png'),fullPage:true})
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await page.locator('.effects').isVisible(),false)
  assert.equal(await page.evaluate(()=>window.detectiveBackgroundPreview.getState().playing),false)
  assert.deepEqual(errors,[])
  assert.deepEqual(network,[])
  const report={passed:true,published:false,paintingWidth:png.readUInt32BE(16),paintingHeight:png.readUInt32BE(20),approvedOutfitStatesRendered:states,approvedManifestUnchanged:true,formalCatalogUnchanged:true,animationCount:animationBefore.length,animatedLightAndDust:true,pause:true,backgroundToggle:true,backgroundOnly:true,dayAndNight:true,mobileNoHorizontalOverflow:true,reducedMotion:true,offline:true,errors,network}
  fs.writeFileSync(path.join(output,'verification.json'),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report,null,2))
} finally {await browser.close()}
