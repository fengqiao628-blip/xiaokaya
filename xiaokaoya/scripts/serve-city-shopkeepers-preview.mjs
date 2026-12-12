import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const root=path.resolve(import.meta.dirname,'../docs/design/城市小店员-七位伙伴')
const state=path.resolve(import.meta.dirname,'../.runtime/city-shopkeepers-v1/server.json')
const types={'.html':'text/html; charset=utf-8','.png':'image/png','.json':'application/json; charset=utf-8','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8'}
const server=http.createServer((req,res)=>{
 try{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return}
  const name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
  const file=path.resolve(root,'.'+(name==='/'?'/动态预览.html':name))
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res)
 }catch{res.writeHead(400);res.end()}
})
server.listen(0,'127.0.0.1',()=>{
 const port=server.address().port,url=`http://127.0.0.1:${port}/`
 fs.writeFileSync(state,JSON.stringify({pid:process.pid,url,root},null,2)+'\n')
 console.log(url)
})
