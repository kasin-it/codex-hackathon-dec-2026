import test from 'node:test'
import assert from 'node:assert/strict'
import demo from '../fixtures/demo.json' with {type:'json'}
import { generateLunaSdr } from '../src/luna-sdr.ts'
import { buildQueue, inputSchema, type Signal } from '../src/pipeline.ts'

const today='2026-12-19'
const apiKey='fixture-only'
const [retry,signed,intent,alert]=buildQueue(inputSchema.parse(demo),[],today)
function lead(changes:Partial<Signal>){
  return buildQueue({signals:[{...signed.signal!,...changes}],calls:[],clients:[]},[],today)[0]
}
function gateway(offer:string,cta='example',extra={}){
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({offer,cta,...extra})}}]})
}

test('Luna receives only categories and controls the choice of offer and CTA, never the delivery draft',async()=>{
  const privateText='Jan Przykładowy jan@example.org https://example.org 555123456'
  const row=lead({title:privateText,evidence:privateText,topics:[privateText]})
  row.draft!.text=privateText
  row.directory.push({org:row.org,contact:privateText,url:'https://example.org',email:'jan@example.org',role:privateText,phone:'555123456'})
  const related=[lead({id:'job:1',kind:'context',title:'Rekrutacja do grantów',applicationId:undefined})]
  const before=structuredClone(row)
  const requests:Parameters<typeof fetch>[]=[]
  const result=await generateLunaSdr({today,row,related,research:[
    {title:'Konsorcjum '+privateText,kind:'news'},{title:'',kind:privateText}
  ]},{
    apiKey,fetcher:async(url,init)=>{
      requests.push([url,init])
      return gateway('report','owner')
    }
  })
  assert.ok(result)
  assert.equal(requests.length,1)
  const [url,init]=requests[0]
  const body=JSON.parse(String(init?.body))
  assert.equal(url,'https://ai-gateway.vercel.sh/v1/chat/completions')
  assert.equal(init?.redirect,'error')
  assert.ok(init?.signal instanceof AbortSignal)
  assert.equal(new Headers(init?.headers).get('authorization'),'Bearer '+apiKey)
  assert.equal(body.model,'openai/gpt-6-luna')
  assert.deepEqual(body.providerOptions.gateway.only,['openai'])
  assert.equal(body.store,false)
  assert.ok(body.max_completion_tokens<=512)
  assert.equal(body.response_format.json_schema.strict,true)
  const data=JSON.parse(body.messages[1].content)
  assert.deepEqual(data.evidence.context,['jobs','news'])
  assert.ok(data.evidence.themes.includes('partner'))
  assert.ok(data.evidence.themes.includes('rekrutacja'))
  assert.doesNotMatch(JSON.stringify(body),/INTERMAG|FENG|2026|Jan |@|555123456|example.org|fixture-only/u)
  assert.doesNotMatch(JSON.stringify(result),/Jan |@|555123456|example.org|fixture-only/u)
  assert.match(result.draft.text,/FENG\.01\.01-IP\.02-0261\/26/)
  assert.match(result.draft.text,/osobie koordynującej projekty/)
  assert.match(result.brief,/dowodów/)
  assert.equal(row.status,'hold')
  assert.deepEqual(row,before)
  const other=await generateLunaSdr({today,row},{apiKey,fetcher:async()=>gateway('team','process')})
  assert.notEqual(other?.brief,result.brief)
  assert.match(other!.draft.text,/Jak dziś organizują/)
})

test('Polish SDR previews distinguish outcomes, partner deadlines and media context',async()=>{
  const cases=[
    [retry,'reuse',/2026-1-PL01-KA220-HED-000454557.+2027-03-09/,/odrzuc|odmow|gwarant/iu],
    [alert,'rules',/Granty na Eurogranty.+2027-03-31/,/spełniają Państwo/],
    [intent,'partner',/FEMP\.15\.02-IP\.01-086\/26/,/2026-12-23/],
    [lead({kind:'selected'}),'files',/wyboru projektu/,/podpisan[aeą] umow|raport/],
    [lead({kind:'context',id:'podcast:a'}),'team',/odcinek podcastu/,/otrzymali Państwo/],
    [lead({kind:'context',id:'zynt:b'}),'files',/jeśli planują/,/Zynt/],
    [lead({kind:'context',id:'job:a'}),'handover',/ogłoszenia/,/wiedzą Państwo/],
    [lead({kind:'rejected'}),'reuse',/wracają Państwo/,/Termin składania/]
  ] as const
  for(const [row,offer,positive,negative] of cases){
    const value=await generateLunaSdr({today,row},{apiKey,fetcher:async()=>gateway(offer)})
    assert.ok(value)
    assert.match(value.draft.text,positive)
    assert.doesNotMatch(value.draft.text,negative)
    assert.match(value.draft.text,/Jeśli nie chcą Państwo/)
    assert.doesNotMatch(value.draft.text,/@/)
  }
})

test('only allowlisted public grant links can enter a preview, with no arbitrary references',async()=>{
  const allowed=[retry.call!.url,'https://funduszeeuropejskie.gov.pl/nabory/123-test/',
    'https://erasmusplus.org.pl/konkurs-wnioskow-2027',alert.call!.url]
  const blocked=[allowed[0]+'?id=private',allowed[0]+'#page=1',allowed[1].replace('//','//user@'),
    allowed[1].replace('.pl/','.pl.example.org/'),allowed[1]+'../admin',allowed[0].replace('https:','http:'),
    'https://funduszeeuropejskie.gov.pl/nabory/test%40example.org','https://erasmusplus.org.pl/login']
  for(const url of [...allowed,...blocked]){
    const row={...retry,signal:{...retry.signal!,applicationId:'bad@id'},call:{...retry.call!,title:'Bad title',url}}
    const value=await generateLunaSdr({today,row},{apiKey,fetcher:async()=>gateway('reuse')})
    assert.ok(value)
    assert.equal(value.draft.text.includes('https:'),allowed.includes(url))
    assert.doesNotMatch(JSON.stringify(value),/bad@id|Bad title|http:/)
  }
})

test('suppressed, pilot, expired, unknown and ambiguous inputs make no Gateway call',async()=>{
  let calls=0
  const fetcher=async()=>{calls++;return gateway('files')}
  for(const row of [
    ...['opt-out','pilot profile','conflicting decision or identity'].map(reason=>({...signed,reasons:[reason]})),
    lead({expires:today}),lead({at:undefined}),lead({at:'2027-05-01'}),lead({kind:'reserve'}),
    lead({at:'2020-04-04'}),lead({kind:'context'}),{...retry,call:{...retry.call!,deadline:today}}
  ]){
    assert.equal(await generateLunaSdr({row,today},{apiKey,fetcher}),null)
  }
  assert.equal(await generateLunaSdr({row:signed,today},{apiKey:'',fetcher}),null)
  assert.equal(await generateLunaSdr({row:signed,today},{apiKey,fetcher,signal:AbortSignal.abort()}),null)
  assert.equal(calls,0)
})

test('refusals, truncation, injected text, wrong scenarios and transport errors fail closed',async()=>{
  const row=lead({kind:'selected'})
  const content=JSON.stringify({offer:'team',cta:'example'})
  for(const fetcher of [
    async()=>gateway('report'),async()=>gateway('team','example',{body:'send now'}),
    async()=>gateway('team','https://example.org'),async()=>new Response('not json'),
    async()=>Response.json({choices:[{finish_reason:'length',message:{content}}]}),
    async()=>Response.json({choices:[{finish_reason:'stop',message:{content,refusal:'no'}}]}),
    async()=>Response.json({choices:[{finish_reason:'stop',message:{content,tool_calls:[{}]}}]}),
    async()=>new Response('failure',{status:503}),async()=>{throw Error('offline')}
  ])assert.equal(await generateLunaSdr({today,row},{apiKey,fetcher}),null)
})
