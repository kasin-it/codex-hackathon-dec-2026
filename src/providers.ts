// Local, read-only diagnostics. Never print keys, vendor errors, identities or tables.
export async function checkProviders(env:NodeJS.ProcessEnv, request=fetch){
  const checks=[
    ['Zynt',env.ZYNT_API_KEY,'https://app.getzynt.com/api/v1/health'],
    ['BetterContact',env.BETTERCONTACT_API_KEY,'https://app.bettercontact.rocks/api/v2/account'],
    ['Loopster',env.LOOPSTER_API_KEY,'https://app.loopster.ai/api/v1/tables'],
  ] as const
  return Promise.all(checks.map(async ([provider,rawKey,url])=>{
    const key=rawKey?.trim()
    if(!key)return {provider,status:'unconfigured'}
    const headers=new Headers({Accept:'application/json'})
    try{
      if(provider==='BetterContact')headers.set('X-API-Key',key)
      else headers.set('Authorization','Bearer '+key)
      const res=await request(url,{method:'GET',headers,redirect:'error',signal:AbortSignal.timeout(10000)})
      if(!res.ok)return {provider,status:res.status}
      const data=await res.json()
      if(!data||typeof data!=='object'||data.success===false)return {provider,status:'unexpected response'}
      const credits=typeof data.credits_left==='string'&&data.credits_left.trim()?Number(data.credits_left):data.credits_left
      if(provider==='BetterContact'&&Number.isFinite(credits))return {provider,status:res.status,credits}
      return {provider,status:res.status}
    }catch{return {provider,status:'request failed'}}
  }))
}

if(import.meta.main){
  const results=await checkProviders(process.env)
  if(process.env.RESEND_API_KEY){
    const {checkResend}=await import('./resend-setup.ts')
    const mail=await checkResend()
    console.log('Resend',mail)
    if(!['restricted','domains'].includes(mail.access))process.exitCode=1
  }
  console.table(results)
  if(results.some(r=>r.status!==200&&r.status!=='unconfigured'))process.exitCode=1
}
