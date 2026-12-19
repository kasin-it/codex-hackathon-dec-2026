import { defineChannel, GET, POST } from 'eve/channels'
import { canRead, html, loginForm, login, logout } from '../../lib/dashboard.ts'
import { warsawDay } from '../../../src/pipeline.ts'

export default defineChannel({
  routes:[
    POST('/dashboard/login',async(request)=>login(request)),
    POST('/dashboard/logout',async()=>logout()),
    GET('/dashboard',async request=>{
      if(!await canRead(request))return loginForm()
      try{
        const {dashboardQueue}=await import('../../../src/service.ts')
        const {dashboardData,renderDashboard}=await import('../../../src/dashboard/render.ts')
        const batch=await dashboardQueue()
        if(!batch)return html('<meta charset="utf-8"><p>Oczekiwanie na pierwszy skan. Odśwież stronę po zakończeniu pobierania.</p>')
        return html(renderDashboard(dashboardData(batch,false),true))
      }catch{return html('<meta charset="utf-8"><p>Nie można pobrać skanu. Spróbuj ponownie.</p>',503)}
    }),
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
