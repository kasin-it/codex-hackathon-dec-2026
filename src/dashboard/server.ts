import { readActivity } from '../activity.ts'
import {createServer} from 'node:http'
import {Readable} from 'node:stream'
import {reviewEndpoint} from './reviews.ts'
import {followupEndpoint} from './followups.ts'
import {readFileSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import {warsawDay} from '../pipeline.ts'

// Serve only the generated report, never the surrounding directory or credentials.
const root=resolve(process.env.WATERFLOW_DIR||'.waterflow')
const file=resolve(root,'dashboard.html')
const mirror=process.env.WATERFLOW_MIRROR==='1'
const port=Number(process.env.WATERFLOW_PORT||3030)
const hosts=new Set(['127.0.0.1:'+port,'localhost:'+port])
const pages=new Set(['/','/dashboard','/dashboard/sygnaly','/dashboard/leady','/dashboard/crm',
  '/dashboard/szkice','/dashboard/przypomnienia','/dashboard/narzedzia','/dashboard/instrukcja'])
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'}
const server=createServer(async(req,res)=>{
  const reply=(status:number,text:string,type='text/plain')=>{
    res.writeHead(status,{...headers,'Content-Type':type+'; charset=utf-8'})
    res.end(text)
  }
  if(!hosts.has(req.headers.host||'')||req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate')
    return reply(403,'Forbidden')
  try{
    if(req.url==='/dashboard/reviews'||req.url==='/dashboard/followups'){
      if(req.method!=='GET'&&req.method!=='POST')return reply(405,'Method not allowed')
      const request=new Request('http://'+req.headers.host+req.url,{
        method:req.method,headers:req.headers as Record<string,string>,
        ...(req.method==='POST'?{body:Readable.toWeb(req) as ReadableStream<Uint8Array>,duplex:'half'}:{})
      })
      const endpoint=req.url==='/dashboard/reviews'?reviewEndpoint:followupEndpoint
      const response=await endpoint(request,mirror?undefined:root)
      return reply(response.status,await response.text(),'application/json')
    }
    if(req.method!=='GET'&&req.method!=='HEAD')return reply(405,'Method not allowed')
    if(req.url==='/dashboard/version'){
      const activity=await readActivity(mirror?undefined:root)
      const version=mirror?await (await import('../storage.ts')).latestVersion():statSync(file).mtimeMs
      return reply(200,JSON.stringify({version,activity,day:warsawDay()}),'application/json')
    }
    if(!pages.has(req.url?.split('?',1)[0]??''))return reply(404,'Not found')
    if(mirror){
      const {dashboardQueue}=await import('../service.ts')
      const {dashboardData,renderDashboard}=await import('./render.ts')
      const batch=await dashboardQueue()
      if(!batch)return reply(503,'Oczekiwanie na pierwszy skan')
      const view={...dashboardData(batch,false,undefined,true),localVersion:batch.created}
      return reply(200,renderDashboard(view,true),'text/html')
    }
    const version=statSync(file).mtimeMs
    reply(200,readFileSync(file,'utf8').replace('"hosted":false}', '"hosted":true,"localVersion":'+version+'}'),'text/html')
  }catch{reply(503,'Brak raportu. Uruchom npm run gtm -- dashboard')}
})
server.listen(port,'127.0.0.1',()=>console.log('Waterflow http://127.0.0.1:'+port+'/dashboard'))
