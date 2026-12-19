import {createServer} from 'node:http'
import {readFileSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import {warsawDay} from '../pipeline.ts'

// Serve only the generated report, never the surrounding directory or credentials.
const root=resolve(process.env.WATERFLOW_DIR||'.waterflow')
const file=resolve(root,'dashboard.html')
const port=Number(process.env.WATERFLOW_PORT||3030)
const hosts=new Set(['127.0.0.1:'+port,'localhost:'+port])
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'}
const server=createServer((req,res)=>{
  const reply=(status:number,text:string,type='text/plain')=>{
    res.writeHead(status,{...headers,'Content-Type':type+'; charset=utf-8'})
    res.end(text)
  }
  if(!hosts.has(req.headers.host||'')||req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate')
    return reply(403,'Forbidden')
  if(req.method!=='GET'&&req.method!=='HEAD')return reply(405,'Method not allowed')
  try{
    if(req.url==='/dashboard/version')
      return reply(200,JSON.stringify({version:statSync(file).mtimeMs,day:warsawDay()}),'application/json')
    if(req.url!=='/'&&req.url!=='/dashboard')return reply(404,'Not found')
    const version=statSync(file).mtimeMs
    reply(200,readFileSync(file,'utf8').replace('"hosted":false}', '"hosted":true,"localVersion":'+version+'}'),'text/html')
  }catch{reply(503,'Brak raportu. Uruchom npm run gtm -- dashboard')}
})
server.listen(port,'127.0.0.1',()=>console.log('Waterflow http://127.0.0.1:'+port+'/dashboard'))
