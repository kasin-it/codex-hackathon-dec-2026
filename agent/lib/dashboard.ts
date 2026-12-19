import { waterflowLogo } from '../../src/dashboard/logo.ts'
import { scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { SignJWT, jwtVerify } from 'jose'
import { issuer, signingKey, validWorkspace } from './auth.ts'

const audience='waterflow-dashboard'
const cookie='__Host-waterflow-view'
const ttl=12*3600
const headers={'Cache-Control':'private, no-store','X-Frame-Options':'DENY',
  'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
export const dashboardPages=['/dashboard','/dashboard/sygnaly','/dashboard/leady','/dashboard/crm',
  '/dashboard/szkice','/dashboard/przypomnienia','/dashboard/analityka','/dashboard/narzedzia','/dashboard/instrukcja']

// The hidden login field is untrusted. Rebuild only supported internal paths
// and opaque identifiers, never a caller-provided origin or free-form query.
function destination(value:string|null){
  const [path,query]=(value??'').split('?',2)
  if(!dashboardPages.includes(path))return '/dashboard'
  const params=new URLSearchParams(query),safe=new URLSearchParams()
  const filter=params.get('filtr'),key=params.get('klucz')
  if(filter&&/^[a-z]{1,32}$/.test(filter))safe.set('filtr',filter)
  if(key&&/^[a-f0-9]{20}$/.test(key))safe.set('klucz',key)
  return safe.size?path+'?'+safe:path
}

export function html(body:string,status=200){
  return new Response(body,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
}
export function loginForm(error=false,returnTo:string|null=null){
  const target=destination(returnTo).replaceAll('&','&amp;')
  return html(`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'">
  <title>Waterflow GTM engine · Logowanie</title>
  <style>*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;
    background:radial-gradient(ellipse at 30% 0%,#17324d,#0a131d 75%);color:#0d1824;font:16px/1.5 system-ui}
  main{width:min(390px,90vw)}svg{display:block;width:178px;margin:0 auto 32px}
  form{padding:32px;background:white;border-radius:20px}h1{font-size:26px;letter-spacing:-.7px;margin:0 0 20px}
  label{font-size:14px}input,button{display:block;width:100%;border-radius:8px;padding:13px;font:inherit;border:1px solid #bdcce0;margin:6px 0 18px}
  button{cursor:pointer;background:#5bc9dd;color:#0a131d;border:0;font-weight:650;margin-bottom:0}button:hover{background:#68e3e9}
  :focus-visible{outline:3px solid #2b6db5;outline-offset:3px}p{color:#99333b;font-size:14px}</style>
  <main>${waterflowLogo}
  <form method="post" action="/dashboard/login"><h1>Waterflow GTM engine</h1><label>Hasło do panelu<input required maxlength="256" type="password" name="password" autocomplete="current-password"></label>
  <input type="hidden" name="returnTo" value="${target}">
  ${error?'<p role="alert">Nie udało się zalogować. Sprawdź hasło.</p>':''}<button>Otwórz panel</button></form></main></html>`,error?401:200)
}

function credentials(){
  const hash=process.env.WATERFLOW_DASHBOARD_HASH
  const workspace=process.env.WATERFLOW_WORKSPACE
  if(!hash||!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(hash)||!validWorkspace(workspace))return
  const [salt,digest]=hash.split('.')
  return {workspace,salt,digest}
}

function redirect(token:string,returnTo:string|null=null){
  return new Response(null,{status:303,headers:{...headers,Location:destination(returnTo),
    'Set-Cookie':cookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+(token?ttl:0)}})
}
export const logout=()=>redirect('')

export async function login(request:Request){
  const cfg=credentials()
  if(!cfg||!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||
    Number(request.headers.get('content-length'))>4096)return loginForm(true)
  const form=new URLSearchParams(await request.text())
  const password=form.get('password')?.trim(),returnTo=form.get('returnTo')
  if(!password||password.length>256)return loginForm(true,returnTo)
  const attempt=await promisify(scrypt)(password,cfg.salt,32) as Buffer
  if(!timingSafeEqual(attempt,Buffer.from(cfg.digest,'hex')))return loginForm(true,returnTo)
  const token=await new SignJWT({workspace:cfg.workspace,version:cfg.salt})
    .setProtectedHeader({alg:'HS256'}).setAudience(audience).setIssuer(issuer)
    .setIssuedAt().setExpirationTime(Math.floor(Date.now()/1000)+ttl).sign(signingKey())
  return redirect(token,returnTo)
}

export async function canRead(request:Request){
  const cfg=credentials()
  const token=request.headers.get('cookie')?.split(/;\s*/).find(item=>item.startsWith(cookie+'='))?.slice(cookie.length+1)
  if(!cfg||!token)return false
  try{
    const {payload}=await jwtVerify(token,signingKey(),{issuer,audience,algorithms:['HS256'],requiredClaims:['exp']})
    return payload.workspace===cfg.workspace&&payload.version===cfg.salt
  }catch{return false}
}
