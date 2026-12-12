import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'..')
const file=path.join(root,'scripts/pack-garden-preview.ps1')
if(fs.existsSync(file))throw Error('Package script already exists')
const brand=s=>s.replaceAll('厨师主题-七位伙伴','花间小园丁-七位伙伴').replaceAll('缤纷小厨房','花间小园丁').replaceAll('chef','garden').replaceAll('Chef','Garden').replaceAll('四态预览V2.zip','四态预览V1.zip')
fs.writeFileSync(file,brand(fs.readFileSync(path.join(root,'scripts/pack-chef-preview.ps1'),'utf8')))
