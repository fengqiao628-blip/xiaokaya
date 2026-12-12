import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'docs/design/全主题动态背景')
const plan=JSON.parse(fs.readFileSync(path.join(dir,'制作清单与提示词-V1.json'),'utf8'))
const [key,source]=process.argv.slice(2),theme=plan.themes.find(t=>t.key===key&&!t.existing)
if(!theme||!source)throw Error('Unknown theme or missing image')
const target=path.join(root,'public',theme.image), bytes=fs.readFileSync(source)
if(bytes.subarray(1,4).toString()!=='PNG')throw Error('Expected PNG')
fs.mkdirSync(path.dirname(target),{recursive:true})
if(fs.existsSync(target)&&!fs.readFileSync(target).equals(bytes))throw Error('Preserve existing version')
fs.writeFileSync(target,bytes)
const recordFile=path.join(dir,'生成文件记录-V1.json')
const records=fs.existsSync(recordFile)?JSON.parse(fs.readFileSync(recordFile,'utf8')):[]
const record={key,source,target:theme.image,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),tool:'built-in image_gen'}
const i=records.findIndex(r=>r.key===key);if(i<0)records.push(record);else records[i]=record
fs.writeFileSync(recordFile,JSON.stringify(records,null,2)+'\n');console.log(JSON.stringify(record))
