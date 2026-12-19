import { defineChannel, GET, POST } from 'eve/channels'
import { canRead, dashboardPages, html, loginForm, login, logout } from '../../lib/dashboard.ts'
import { warsawDay } from '../../../src/pipeline.ts'

async function reviews(request:Request){
  if(!await canRead(request))return new Response(null,{status:401,headers:{'Cache-Control':'private, no-store'}})
  const {reviewEndpoint}=await import('../../../src/dashboard/reviews.ts')
  return reviewEndpoint(request)
}

async function followups(request:Request){
  if(!await canRead(request))return new Response(null,{status:401,headers:{'Cache-Control':'private, no-store'}})
  const {followupEndpoint}=await import('../../../src/dashboard/followups.ts')
  return followupEndpoint(request)
}

async function sales(request:Request){
  if(!await canRead(request))return new Response(null,{status:401,headers:{'Cache-Control':'private, no-store'}})
  const {salesEndpoint}=await import('../../../src/dashboard/sales.ts')
  return salesEndpoint(request)
}

async function icp(request:Request){
  if(!await canRead(request))return new Response(null,{status:401,headers:{'Cache-Control':'private, no-store'}})
  const {icpEndpoint}=await import('../../../src/dashboard/icp-store.ts')
  return icpEndpoint(request)
}

export default defineChannel({
  routes:[
    POST('/dashboard/login',login),
    POST('/dashboard/logout',async()=>logout()),
    GET('/dashboard/reviews',reviews),
    POST('/dashboard/reviews',reviews),
    GET('/dashboard/followups',followups),
    POST('/dashboard/followups',followups),
    GET('/dashboard/sales',sales),
    POST('/dashboard/sales',sales),
    GET('/dashboard/icp',icp),
    POST('/dashboard/icp',icp),
    ...dashboardPages.map(path=>GET(path,async request=>{
      if(!await canRead(request))return loginForm(false,path+new URL(request.url).search)
      try{
        const {dashboardQueue}=await import('../../../src/service.ts')
        const {dashboardData,hostedDashboard}=await import('../../../src/dashboard/render.ts')
        const batch=await dashboardQueue()
        if(!batch)return html('<meta charset="utf-8"><p>Oczekiwanie na pierwszy skan. Odśwież stronę po zakończeniu pobierania.</p>')
        return html(await hostedDashboard(dashboardData(batch,false,undefined,true)))
      }catch{return html('<meta charset="utf-8"><p>Nie można pobrać skanu. Spróbuj ponownie.</p>',503)}
    })),
    GET('/dashboard/version',async request=>{
      const headers={'Cache-Control':'private, no-store'}
      if(!await canRead(request))return new Response(null,{status:401,headers})
      const {latestVersion}=await import('../../../src/storage.ts')
      const {readActivity}=await import('../../../src/activity.ts')
      const [created,activity]=await Promise.all([latestVersion(),readActivity()])
      return Response.json({created,activity,day:warsawDay()},{headers})
    })
  ]
})
