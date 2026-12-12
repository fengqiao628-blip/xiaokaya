import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
const stage=process.argv[2]
assert.ok(['before','after'].includes(stage))
const root=path.resolve(import.meta.dirname,'..'), directory=path.join(root,'.runtime/update-0.10.34')
const source=path.join(process.env.APPDATA,'Xiaokaoya/music')
const files={}
for(const name of fs.readdirSync(source).sort()){
 const file=path.join(source,name)
 if(fs.statSync(file).isFile()){
  const digest=crypto.createHash('sha256')
  for await(const chunk of fs.createReadStream(file))digest.update(chunk)
  files[name]={bytes:fs.statSync(file).size,sha256:digest.digest('hex')}
 }
}
assert.equal(Object.keys(files).filter(n=>n.endsWith('.mp3')).length,4)
assert.ok(files['library.json'])
if(stage==='after')assert.deepEqual(files,JSON.parse(fs.readFileSync(path.join(directory,'music-before.json'),'utf8')).files)
fs.writeFileSync(path.join(directory,`music-${stage}.json`),JSON.stringify({source,files,unchanged:stage==='after',sourceWritten:false},null,2)+'\n')
console.log(`Verified ${Object.keys(files).length} private music files (${stage})`)
