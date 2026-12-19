import { readFileSync } from 'node:fs'
import { isAbsolute } from 'node:path'
import { parseEnv } from 'node:util'
import { validWorkspace } from '../workspace.ts'

function productionEnv(){
  const local=parseEnv(readFileSync(new URL('../../agent/.env.local',import.meta.url),'utf8'))
  const prod=parseEnv(readFileSync(new URL('../../.waterflow/production.env',import.meta.url),'utf8'))
  if(prod.WATERFLOW_WORKSPACE!=='waterflow-prod'||local.WATERFLOW_STORAGE!=='cloud')throw Error('Missing production workspace')
  // Never import unrelated API keys, auth secrets or provider feature flags.
  for(const key of ['DATABASE_URL','BLOB_READ_WRITE_TOKEN','WATERFLOW_CLIENTS_JSON','WATERFLOW_STORAGE','WATERFLOW_WORKSPACE']){
    const value=prod[key]??local[key]
    if(value===undefined)delete process.env[key]
    else process.env[key]=value
  }
  if(process.env.WATERFLOW_STORAGE!=='cloud')throw Error('Invalid production storage')
}

export function configure(args:string[]){
  const [mode,flag]=args
  if(args.length>2||(flag!==undefined&&flag!=='--reviewer'))throw Error('Unexpected option')
  if(mode==='--production')productionEnv()
  else if(mode!=='--env'&&mode!=='--demo')throw Error('Choose a workspace')
  process.env.WATERFLOW_DEMO=mode==='--demo'?'1':'0'
  if(mode!=='--demo'){
    const {WATERFLOW_WORKSPACE:workspace,WATERFLOW_STORAGE:storage,WATERFLOW_DIR:dir,DATABASE_URL:url,BLOB_READ_WRITE_TOKEN:token}=process.env
    if(!validWorkspace(workspace))throw Error('Missing workspace')
    if(storage==='cloud'&&(!url||!token))throw Error('Missing cloud credentials')
    if(storage==='local'&&(!dir||!isAbsolute(dir)))throw Error('Missing absolute data directory')
    if(storage!=='local'&&storage!=='cloud')throw Error('Missing storage')
  }
  return {reviewer:flag==='--reviewer',demo:mode==='--demo'}
}
