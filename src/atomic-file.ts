import { randomUUID } from 'node:crypto'
import { renameSync, rmSync, writeFileSync } from 'node:fs'

export function writeAtomic(path:string,data:string|Buffer){
  const tmp=path+'.'+randomUUID()
  try{
    writeFileSync(tmp,data,{mode:0o600,flag:'wx'})
    renameSync(tmp,path)
  }finally{rmSync(tmp,{force:true})}
}
