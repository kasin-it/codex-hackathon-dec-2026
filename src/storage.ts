import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { cloudSnapshots } from './storage/cloud.ts'

function required(name:string){
  const value=process.env[name]?.trim()
  if(!value)throw Error('Missing '+name)
  return value
}

function localSnapshots(file:string){
  function load():unknown|null{
    try {return JSON.parse(readFileSync(file,'utf8'))}
    catch(error){
      if((error as NodeJS.ErrnoException).code==='ENOENT')return null
      throw error
    }
  }
  return {
    load,
    save(text:string,created:string){
      const previous=load()
      if(previous){
        const start=createdAt(previous)
        if(start>created||(start===created&&JSON.stringify(previous)!==text))
          throw Error('A newer or conflicting scan already exists')
      }
      const tmp=file+'.'+randomUUID()
      mkdirSync(resolve(file,'..'),{recursive:true,mode:0o700})
      try {
        writeFileSync(tmp,text,{mode:0o600,flag:'wx'})
        renameSync(tmp,file)
      } finally { rmSync(tmp,{force:true}) }
    }
  }
}

function createdAt(batch:unknown){
  if(!batch||typeof batch!=='object'||!('created' in batch)||typeof batch.created!=='string'||
    !Number.isFinite(Date.parse(batch.created))||new Date(batch.created).toISOString()!==batch.created)
    throw Error('Snapshot requires an ISO UTC scan start time in created')
  return batch.created
}

async function store(){
  const workspace=required('WATERFLOW_WORKSPACE')
  if(!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(workspace))throw Error('Invalid WATERFLOW_WORKSPACE')
  const mode=required('WATERFLOW_STORAGE')
  if(mode==='local'){
    if(process.env.VERCEL||process.env.VERCEL_ENV)throw Error('Local storage is disabled on Vercel')
    return localSnapshots(resolve(required('WATERFLOW_DIR'),'snapshots',workspace+'.json'))
  }
  if(mode!=='cloud')throw Error('WATERFLOW_STORAGE must be cloud or local')
  const url=required('DATABASE_URL')
  required('BLOB_READ_WRITE_TOKEN')
  const [{neon},blobs]=await Promise.all([import('@neondatabase/serverless'),import('@vercel/blob')])
  return cloudSnapshots(workspace,neon(url),blobs)
}

export async function saveBatch(batch:unknown):Promise<void>{
  const created=createdAt(batch)
  await (await store()).save(JSON.stringify(batch),created)
}

export async function loadBatch():Promise<unknown|null>{
  return (await store()).load()
}

// A visible dashboard checks the pointer without repeatedly downloading the private file.
export async function latestVersion(){
  if(process.env.WATERFLOW_STORAGE!=='cloud')return (await loadBatch() as {created:string}|null)?.created??null
  const {neon}=await import('@neondatabase/serverless')
  const sql=neon(required('DATABASE_URL'))
  const [row]=await sql`SELECT scan_started_at FROM public.waterflow_latest_snapshot WHERE workspace=${required('WATERFLOW_WORKSPACE')}`
  return row?new Date(row.scan_started_at).toISOString():null
}
