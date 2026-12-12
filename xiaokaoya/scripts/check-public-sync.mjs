import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'../..'),proof=path.join(root,'xiaokaoya/.runtime/delivery-0.10.38')
const names=execFileSync('git',['ls-files','-z'],{cwd:root,maxBuffer:32*1024**2}).toString().split('\0').filter(Boolean)
const forbidden=names.filter(n=>/(?:^|\/)(?:私人备份|\.runtime|node_modules|release|out|tmp|交付包)(?:\/|$)|\.mp3$|(?:^|\/)\.env(?:\.|$)|\.(pem|key)$/i.test(n))
assert.deepEqual(forbidden,[])
const suspicious=[],backups=[],tooLarge=[]
const keyPatterns=[/gh[pousr]_[A-Za-z0-9]{30,}/,/github_pat_[A-Za-z0-9_]{50,}/,/sk-proj-[A-Za-z0-9_-]{30,}/,/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/]
for(const n of names){
 const full=path.join(root,n),s=fs.statSync(full)
 if(s.size>100*1024**2&&!/\.(?:png|jpg|jpeg|webp|pdf|html)$/i.test(n))tooLarge.push(n)
 if(s.size>5*1024**2||! /\.(?:md|json|ya?ml|[cm]?js|tsx?|txt|html|py|ps1|npmrc)$/i.test(n))continue
 const text=fs.readFileSync(full,'utf8')
 if(keyPatterns.some(p=>p.test(text)))suspicious.push(n)
 if(n.endsWith('.json')){try{const j=JSON.parse(text);if(j.data?.subjects&&j.data?.studySessions&&j.datasetId)backups.push(n)}catch{}}
}
assert.deepEqual(suspicious,[]);assert.deepEqual(backups,[]);assert.deepEqual(tooLarge,[])
const report={checkedAt:new Date().toISOString(),tracked:names.length,forbiddenPaths:forbidden,credentialCandidates:suspicious,rawUserBackups:backups,largeUnmanagedFiles:tooLarge}
fs.writeFileSync(path.join(proof,'public-sync-scan.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))
