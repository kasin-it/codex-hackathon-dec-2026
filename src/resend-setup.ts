import { z } from 'zod'
import { digest } from './pipeline.ts'


const simulator='delivered@resend.dev'
const testSender='onboarding@resend.dev'
export function resendMode(env:NodeJS.ProcessEnv=process.env){
  if(!env.RESEND_API_KEY?.trim())return 'unconfigured'
  if(!env.RESEND_FROM||env.RESEND_FROM===testSender)return 'test'
  if(!z.email().safeParse(env.RESEND_FROM).success||/@(?:[\w-]+\.)*resend\.dev$/i.test(env.RESEND_FROM)||
    (env.RESEND_REPLY_TO!==undefined&&!z.email().safeParse(env.RESEND_REPLY_TO).success))return 'invalid'
  return 'manual'
}

// The read-only domain endpoint rejects sending-only keys. That response proves
// authentication, but does not establish access to a particular sender domain.
export async function checkResend(env:NodeJS.ProcessEnv=process.env,request=fetch){
  const mode=resendMode(env)
  if(mode==='unconfigured'||mode==='invalid')return {mode,access:'unchecked'}
  try{
    const res=await request('https://api.resend.com/domains?limit=1',{
      method:'GET',headers:{Authorization:'Bearer '+env.RESEND_API_KEY!.trim(),Accept:'application/json'},
      redirect:'error',signal:AbortSignal.timeout(8000)
    })
    const body=await res.json().catch(()=>null)
    if((res.status===401||res.status===403)&&body?.name==='restricted_api_key')return {mode,access:'restricted'}
    if(res.ok&&Array.isArray(body?.data))return {mode,access:'domains'}
    return {mode,access:'unconfirmed'}
  }catch{return {mode,access:'unavailable'}}
}

// No free-form recipients, messages, reply addresses or lead data for the smoke test.
export async function testResend(env:NodeJS.ProcessEnv=process.env,request=fetch){
  const mode=resendMode(env)
  if(mode!=='test'&&mode!=='manual')throw Error('Missing or invalid Resend configuration')
  const from=env.RESEND_FROM||testSender
  const {resend}=await import('./delivery.ts')
  const send=resend('simulator-'+digest([from,new Date().toISOString().slice(0,10)]),
    {RESEND_API_KEY:env.RESEND_API_KEY,RESEND_FROM:from},request)
  await send(simulator,{subject:'Waterflow · test integracji Resend',text:'Test techniczny Waterflow. Wiadomość nie zawiera danych klientów.'})
  return {status:'accepted',recipient:simulator,mode}
}

if(import.meta.main){
  const [action,flag,...extra]=process.argv.slice(2)
  try{
    if(action==='test'&&flag==='--confirm-test'&&!extra.length)console.log(await testResend())
    else if(!action||action==='status'&&!flag)console.log(await checkResend())
    else throw Error('Use npm run resend -- status or npm run resend -- test --confirm-test')
  }catch(error){console.error(error instanceof Error?error.message:'Resend unavailable');process.exitCode=1}
}
