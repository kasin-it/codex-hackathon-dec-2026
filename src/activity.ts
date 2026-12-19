import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { DashboardActivity } from './dashboard/render.ts'

const labels={
  decisions:'Decyzje grantowe',signed:'Podpisane umowy',calls:'Otwarte nabory',intent:'Plany i rekrutacje',
  jobs:'Oferty pracy',loopster:'Loopster',podcasts:'Podcasty i transkrypcje',
  zynt:'Zynt',contacts:'Kontakty publiczne',bettercontact:'BetterContact',resend:'Resend',save:'Zapis wyników'
}
type Stage=DashboardActivity['stages'][number]
export type Update=(id:keyof typeof labels,state:Stage['state'],count?:number,detail?:string,total?:number)=>void

export function cloudConnection(){
  const {WATERFLOW_WORKSPACE:workspace,DATABASE_URL:url,WATERFLOW_STORAGE:mode}=process.env
  if(!workspace||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(workspace)||!url||mode!=='cloud')throw Error('Missing cloud configuration')
  return {workspace,url}
}
function localPath(root?:string){
  return resolve(root||process.env.WATERFLOW_DIR||'.waterflow',root?'activity.json':'snapshots/'+process.env.WATERFLOW_WORKSPACE+'.activity.json')
}
export async function readActivity(root?:string):Promise<DashboardActivity|undefined>{
  try{
    let data:DashboardActivity|undefined
    if(!root&&process.env.WATERFLOW_STORAGE==='cloud'){
      const {workspace,url}=cloudConnection()
      const {neon}=await import('@neondatabase/serverless')
      const [row]=await neon(url)`SELECT activity FROM public.waterflow_scan_activity WHERE workspace=${workspace}`
      data=row?.activity
    }else data=JSON.parse(readFileSync(localPath(root),'utf8'))
    if(data?.state==='running'&&Date.now()-Date.parse(data.updated)>10*60_000){
      data.state='failed'
      for(const row of data.stages)if(row.state==='running'){row.state='failed';row.detail='Brak aktualizacji od 10 minut'}
    }
    return data
  }catch{return undefined}
}

async function persist(doc:DashboardActivity,root?:string){
  if(!root&&process.env.WATERFLOW_STORAGE==='cloud'){
    const {workspace,url}=cloudConnection()
    const {neon}=await import('@neondatabase/serverless')
    await neon(url)`INSERT INTO public.waterflow_scan_activity AS old (workspace,started,updated,activity)
      VALUES (${workspace},${doc.started},${doc.updated},${JSON.stringify(doc)})
      ON CONFLICT (workspace) DO UPDATE SET started=EXCLUDED.started,updated=EXCLUDED.updated,activity=EXCLUDED.activity
      WHERE (old.started,old.updated) <= (EXCLUDED.started,EXCLUDED.updated)`
  }else{
    const path=localPath(root)
    mkdirSync(resolve(path,'..'),{recursive:true,mode:0o700})
    const previous=await readActivity(root)
    if(previous&&previous.started>doc.started)return
    const tmp=path+'.'+randomUUID()
    writeFileSync(tmp,JSON.stringify(doc),{flag:'wx',mode:0o600})
    renameSync(tmp,path)
  }
}

export function startActivity(started:string,root?:string){
  const doc:DashboardActivity={state:'running',started,updated:started,
    stages:Object.entries(labels).map(([id,label])=>({id,label,state:'waiting',updated:started}))}
  let pending=Promise.resolve()
  const publish=()=>{
    const copy=structuredClone(doc)
    pending=pending.then(()=>persist(copy,root)).catch(()=>console.warn('Activity update unavailable'))
  }
  publish()
  const update:Update=(id,state,count,detail,total)=>{
    const row=doc.stages.find(r=>r.id===id)!
    doc.updated=new Date().toISOString()
    Object.assign(row,{state,count,detail,total,updated:doc.updated})
    publish()
  }
  async function finish(ok:boolean,count?:number){
    doc.state=ok?'complete':'failed'
    for(const row of doc.stages)if(row.state==='running'||row.state==='waiting'){
      row.state=row.state==='running'&&!ok?'failed':'disabled'
      row.updated=new Date().toISOString()
    }
    update('save',ok?'complete':'failed',count,ok?'Zapisano bieżący skan':'Zachowano poprzednie wyniki')
    await pending
    return doc
  }
  return {update,finish}
}
