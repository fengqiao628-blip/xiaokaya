import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import {readRgbaPng} from './companion-png.mjs'
import {findAtlasCells} from './atlas-registration.ts'
const root=path.resolve(import.meta.dirname,'..'),design=path.join(root,'docs/design/雨天散步日-七位伙伴'),out=path.join(root,'.runtime/rainy-walk-v2')
const source=process.argv[2];assert.ok(source)
const target='assets/rabbit-home-hand-v2.png',file=path.join(design,target),im=readRgbaPng(source)
assert.equal(im.rgba[3],0,'Transparent corner required');assert.equal(findAtlasCells(im,4,6).length,24)
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
assert.ok(!fs.existsSync(file),'Refuse to overwrite generated asset');fs.copyFileSync(source,file)
assert.equal(hash(file),hash(source))
const configFile=path.join(design,'动作配置与提示词.json'),config=JSON.parse(fs.readFileSync(configFile,'utf8'))
const before=JSON.parse(fs.readFileSync(path.join(out,'before-config.json'),'utf8'))
assert.deepEqual(config,before)
config.characters.find(c=>c.id==='rabbit').idleFile=target
config.revision='糯糯主页收手修正 V2'
fs.writeFileSync(configFile,JSON.stringify(config,null,2)+'\n')
const record={mode:'内置 image_gen',version:2,correction:'补齐主页第四帧收回的爪子与相连前臂',id:'rabbit',state:'idle',source,target,sha256:hash(file),width:im.width,height:im.height,columns:4,rows:6,sourcePoses:24,usedPoses:8,sourcePixelsModified:false,promptFile:'糯糯收手修正提示词-V2.json',unchangedStates:27}
fs.writeFileSync(path.join(design,'糯糯收手修正-V2.json'),JSON.stringify(record,null,2)+'\n')
console.log(JSON.stringify(record))
