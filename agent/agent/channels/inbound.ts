import { defineChannel, POST } from 'eve/channels'
import { receiveResend } from '../../../src/inbound/resend.ts'

export default defineChannel({
  routes:[
    POST('/inbound/resend',request=>receiveResend(request,async input=>{
      const { ingest }=await import('../../../src/inbound/service.ts')
      await ingest(input)
    }))
  ]
})
