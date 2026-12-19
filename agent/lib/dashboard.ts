import { scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { SignJWT, jwtVerify } from 'jose'
import { issuer, signingKey, validWorkspace } from './auth.ts'

const audience='waterflow-dashboard'
const cookie='__Host-waterflow-view'
const ttl=12*3600
const headers={'Cache-Control':'private, no-store','X-Frame-Options':'DENY',
  'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
export function html(body:string,status=200){
  return new Response(body,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
}
export function loginForm(error=false){
  return html(`<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'">
  <title>Waterflow · Panel zespołu</title>
  <style>*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#f4f7fb;color:#172d48;font:16px/1.5 system-ui}
  main{width:min(380px,90vw)}b{color:#1355be;font-size:22px;letter-spacing:-.7px}h1{font-size:30px;letter-spacing:-1px;margin:26px 0 16px}
  label{font-size:14px}input,button{display:block;width:100%;border-radius:8px;padding:13px;font:inherit;border:1px solid #bdcce0;margin:6px 0 15px}
  button{cursor:pointer;background:#1355be;color:white;border:0;font-weight:600}p{color:#99333b;font-size:14px}</style>
  <main><b>≋ Waterflow</b><h1>Panel zespołu</h1>
  <form method="post" action="/dashboard/login"><label>Hasło do panelu<input required maxlength="256" type="password" name="password" autocomplete="current-password"></label>
  ${error?'<p role="alert">Nie udało się zalogować. Sprawdź hasło.</p>':''}<button>Otwórz panel</button></form></main></html>`,error?401:200)
}

function credentials(){
  const hash=process.env.WATERFLOW_DASHBOARD_HASH
  const workspace=process.env.WATERFLOW_WORKSPACE
  if(!hash||!/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(hash)||!workspace||!validWorkspace(workspace))return
  const [salt,digest]=hash.split('.')
  return {workspace,salt,digest}
}

function redirect(token:string){
  return new Response(null,{status:303,headers:{...headers,Location:'/dashboard',
    'Set-Cookie':cookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+(token?ttl:0)}})
}
export const logout=()=>redirect('')

export async function login(request:Request){
  const cfg=credentials()
  if(!cfg||!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||
    Number(request.headers.get('content-length'))>4096)return loginForm(true)
  const password=new URLSearchParams(await request.text()).get('password')?.trim()
  if(!password||password.length>256)return loginForm(true)
  const attempt=await promisify(scrypt)(password,cfg.salt,32) as Buffer
  if(!timingSafeEqual(attempt,Buffer.from(cfg.digest,'hex')))return loginForm(true)
  const token=await new SignJWT({workspace:cfg.workspace,version:cfg.salt})
    .setProtectedHeader({alg:'HS256'}).setAudience(audience).setIssuer(issuer)
    .setIssuedAt().setExpirationTime(Math.floor(Date.now()/1000)+ttl).sign(signingKey())
  return redirect(token)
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
