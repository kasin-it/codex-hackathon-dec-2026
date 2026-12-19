import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const runWhisper=async(audio:string,model:string,output:string)=>{
  // No shell interpolation. Keep application credentials out of the child process.
  const {PATH,HOME,TMPDIR}=process.env
  await promisify(execFile)('whisper-cli',[
    '-m',model,'-f',audio,'-l','pl','-ovtt','-of',output,'-np','-bs','1','-bo','1',
  ],{timeout:15*60*1000,maxBuffer:2_000_000,env:{PATH,HOME,TMPDIR}})
}

// One file per scan. Publisher-supplied transcripts take priority over ASR.
// Keep local subtitles independent of evidence, consent and speaker identity.
export async function transcribeLocal(root:string,model?:string,run=runWhisper):Promise<string|null>{
  const dir=resolve(root,'podcasts')
  if(!existsSync(dir))return null
  const files=readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile()&&/^[a-f0-9]{24}\.mp3$/.test(f.name))
  for(const file of files.sort((a,b)=>a.name.localeCompare(b.name))){
    const path=join(dir,file.name.slice(0,-4))
    if(existsSync(path+'.txt')||existsSync(path+'.vtt')||!existsSync(path+'.json'))continue
    const metadata=JSON.parse(readFileSync(path+'.json','utf8'))
    if(metadata.signal?.url!=='https://www.pcss.pl/podcast/'||
      metadata.signal?.id!=='podcast:'+file.name.slice(0,-4))continue
    const weights=resolve(model||process.env.WATERFLOW_WHISPER_MODEL||join(root,'models','ggml-base.bin'))
    if(!existsSync(weights))throw Error('Missing local Whisper model. See docs/podcasts.md.')
    if(statSync(path+'.mp3').size>120_000_000)throw Error('Audio exceeds the 120 MB limit')
    const scratch=mkdtempSync(join(dir,'.transcribe-'))
    try{
      const output=join(scratch,'captions')
      await run(path+'.mp3',weights,output)
      const captions=readFileSync(output+'.vtt','utf8')
      if(!captions.startsWith('WEBVTT')||!/^\d{2}:\d{2}:\d{2}\.\d{3} --> \d{2}:\d{2}:\d{2}\.\d{3}\r?\n[^\r\n]*\S/m.test(captions))
        throw Error('Whisper did not produce timestamped subtitles')
      chmodSync(output+'.vtt',0o600)
      renameSync(output+'.vtt',path+'.vtt')
      return path+'.vtt'
    }finally{
      rmSync(scratch,{recursive:true,force:true})
    }
  }
  return null
}

if(import.meta.main)transcribeLocal(process.env.WATERFLOW_DIR||'.waterflow').then(file=>{
  console.log(file??'No pending PCSS recordings.')
}).catch(error=>{console.error(error.message);process.exitCode=1})
