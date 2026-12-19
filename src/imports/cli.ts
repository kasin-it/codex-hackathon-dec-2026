import { readFileSync } from 'node:fs'
import { importSignals, importContacts } from './index.ts'

const [mode,provider,path,mapPath,...extra]=process.argv.slice(2)
try{
  if(!path || extra.length || (mode!=='signals' && mode!=='contacts'))
    throw Error('Usage: node src/imports/cli.ts signals|contacts PROVIDER FILE.csv [mapping.json]')
  const csv=readFileSync(path,'utf8')
  const map=mapPath?JSON.parse(readFileSync(mapPath,'utf8')):{}
  const batch=mode==='signals'?importSignals(csv,provider,map):importContacts(csv,provider,map)
  console.log(JSON.stringify(batch,null,2))
}catch(e){
  console.error(e instanceof Error?e.message:'Import failed')
  process.exitCode=1
}
