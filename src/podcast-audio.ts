import { z } from 'zod'

// Every billable request is bounded independently by MPEG frame duration and bytes.
// PCSS publishes MPEG-1 Layer III. Reject other formats instead of guessing timing.
export type Recording={id:string,audio:string,etag:string,size:number,prefix:Buffer}
const maxBytes=3_000_000

export function mp3Part(bytes:Buffer,first:boolean,last:boolean,seconds:number){
  let start=0
  if(first&&bytes.toString('ascii',0,3)==='ID3'){
    if(bytes.length<10||bytes[3]<2||bytes[3]>4||bytes.subarray(6,10).some(b=>b>=128))
      throw Error('Unsupported ID3 header')
    start=10+bytes.subarray(6,10).reduce((n,b)=>n*128+b,0)
    if(bytes[3]===4&&(bytes[5]&16))start+=10
  }
  let end=start,duration=0
  const limit=last&&bytes.toString('ascii',bytes.length-128,bytes.length-125)==='TAG'?bytes.length-128:bytes.length
  while(end+4<=limit){
    const header=bytes.readUInt32BE(end)
    if((header>>>17)!==0x7ffd)throw Error('Unsupported MPEG audio')
    const kbps=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0][header>>>12&15]
    const rate=[44100,48000,32000,0][header>>>10&3]
    if(!kbps||!rate)throw Error('Invalid MPEG frame')
    const length=Math.floor(144000*kbps/rate)+(header>>>9&1)
    if(end+length>limit||duration+1152/rate>seconds)break
    end+=length
    duration+=1152/rate
  }
  if(end===start||end-start>maxBytes)throw Error('Missing complete MPEG frames')
  return {audio:bytes.subarray(start,end),consumed:end===limit&&last?bytes.length:end,duration}
}

export async function readPart(recording:Recording,offset:number,seconds:number,signal:AbortSignal){
  const {audio,size,etag}=recording
  if(!/^https:\/\/www\.pcss\.pl\/files\/\d{4}\/\d{2}\/(?:pcss|psnc)-podcast-[\d-]+\.mp3$/.test(audio))
    throw Error('Invalid audio host')
  const last=Math.min(size,offset+maxBytes)-1
  const expected=last-offset+1
  const res=await fetch(audio,{signal,redirect:'error',headers:{Range:'bytes='+offset+'-'+last,'If-Range':etag}})
  if(!res.body||res.status!==206||res.headers.get('etag')!==etag||
      !/^audio\/(mpeg|mp3)\b/i.test(res.headers.get('content-type')??'')||
      res.headers.get('content-range')!=='bytes '+offset+'-'+last+'/'+size){
    await res.body?.cancel()
    throw Error('Changed podcast or unsupported range')
  }
  const bytes=Buffer.alloc(expected)
  let length=0
  for await(const part of res.body){
    if(length+part.length>expected)throw Error('Oversized audio range')
    bytes.set(part,length)
    length+=part.length
  }
  if(length!==expected)throw Error('Incomplete audio range')
  return mp3Part(bytes,offset===0,last===size-1,seconds)
}

const output=z.object({text:z.string().max(40_000),segments:z.array(z.object({
  text:z.string().max(4000),startSecond:z.number().min(0).max(121)
})).max(1500).optional()})

// One call with no SDK retries. The caller must reserve the full rounded cost first.
export async function transcribePart(audio:Buffer,key:string,signal:AbortSignal){
  const res=await fetch('https://ai-gateway.vercel.sh/v4/ai/transcription-model',{
    method:'POST',signal,redirect:'error',headers:{
      Authorization:'Bearer '+key,'Content-Type':'application/json',
      ...(process.env.AI_GATEWAY_API_KEY?{'ai-gateway-auth-method':'api-key'}:
        {'ai-gateway-auth-method':'oidc','x-vercel-oidc-token':key}),
      'ai-model-id':'openai/whisper-1','ai-gateway-protocol-version':'0.0.1',
      'ai-transcription-model-specification-version':'4'
    },
    body:JSON.stringify({audio:audio.toString('base64'),mediaType:'audio/mpeg',
      providerOptions:{gateway:{only:['openai']},openai:{language:'pl',timestampGranularities:['segment']}}})
  })
  if(!res.ok)throw Error('Audio transcription HTTP '+res.status)
  const result=output.parse(await res.json())
  return result.segments?.length?result.segments:[{text:result.text,startSecond:0}]
}
