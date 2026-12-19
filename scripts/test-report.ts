import { spawn } from 'node:child_process'
import { createWriteStream, mkdirSync, writeFileSync } from 'node:fs'
import { finished } from 'node:stream/promises'
import { join } from 'node:path'

const startedAt=new Date().toISOString()
const directory=join('test-reports',startedAt.replaceAll(':','-'))
mkdirSync(directory,{recursive:true,mode:0o700})
const stages=[
  ['app-types','.','typecheck'],['app-unit','.','test'],
  ['playwright','.','e2e:playwright'],['waterflow','.','e2e:waterflow'],
  ['agent-types','agent','typecheck'],['agent-build','agent','build'],['agent-unit','agent','test'],
] as const
const results:{stage:string,command:string,cwd:string,exitCode:number,durationMs:number,log:string}[]=[]
console.log('Reports in '+directory)
for(const [stage,cwd,script] of stages){
  const start=Date.now()
  const log=stage+'.log'
  const output=createWriteStream(join(directory,log),{mode:0o600,flags:'wx'})
  console.log('Running '+stage)
  const child=spawn('npm',['run',script],{cwd,stdio:['ignore','pipe','pipe']})
  child.stdout.pipe(output,{end:false})
  child.stderr.pipe(output,{end:false})
  child.on('error',error=>output.write(error.message+'\n'))
  const exitCode=await new Promise<number>(resolve=>child.on('close',code=>resolve(code??1)))
  output.end()
  await finished(output)
  results.push({stage,command:'npm run '+script,cwd,exitCode,durationMs:Date.now()-start,log})
  writeFileSync(join(directory,'results.json'),JSON.stringify({startedAt,node:process.version,results},null,2)+'\n',{mode:0o600})
  if(exitCode!==0){
    process.exitCode=1
    console.error(stage+' failed. See '+join(directory,log))
  }
}
