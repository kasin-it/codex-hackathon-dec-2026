import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { cloudConnection } from '../activity.ts'
import { writeAtomic } from '../atomic-file.ts'
import { icpSchema, type Icp } from './icp.ts'
import { dashboardEndpoint, dashboardFile } from './reviews.ts'

// Null follows the app's defaults, including future changes to them.
const profile=icpSchema.nullable()
type Settings=Icp|null

export async function readIcp(root?:string):Promise<Settings>{
  const file=dashboardFile('icp',root)
  if(file){
    try{return profile.parse(JSON.parse(readFileSync(file,'utf8')))}
    catch(error){
      if(error instanceof Error&&'code' in error&&error.code==='ENOENT')return null
      throw error
    }
  }
  const {url,workspace}=cloudConnection()
  const {neon}=await import('@neondatabase/serverless')
  const [row]=await neon(url)`SELECT settings FROM public.waterflow_icp WHERE workspace=${workspace}`
  return profile.parse(row?.settings??null)
}

async function saveIcp(settings:Settings,root?:string){
  const file=dashboardFile('icp',root)
  if(file){
    mkdirSync(dirname(file),{recursive:true,mode:0o700})
    writeAtomic(file,JSON.stringify(settings))
  }else{
    const {url,workspace}=cloudConnection()
    const {neon}=await import('@neondatabase/serverless')
    const value=settings===null?null:JSON.stringify(settings)
    await neon(url)`INSERT INTO public.waterflow_icp (workspace,settings)
      VALUES (${workspace},${value}::jsonb)
      ON CONFLICT (workspace) DO UPDATE SET settings=EXCLUDED.settings,updated_at=now()`
  }
  return {settings}
}

export function icpEndpoint(request:Request,root?:string){
  return dashboardEndpoint(request,profile,async()=>({settings:await readIcp(root)}),value=>saveIcp(value,root),8192)
}
