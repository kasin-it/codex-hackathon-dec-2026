import test from 'node:test'
import assert from 'node:assert/strict'
import { buildQueue, signalSchema } from '../src/pipeline.ts'
import { scrapeLoopster } from '../src/loopster.ts'

const key='mock-api-key'
const now=new Date('2026-12-19T13:00:00.000Z')
const fields={title:'Kierownik projektu UE',companyName:'Uniwersytet Przykładowy',
  companyDomain:'example.org',jobCity:'Poznań',firstPostedAt:'2026-12-15T10:00:00.000Z',
  jobCountry:'Polska',jobUrl:'https://example.org/jobs/87?utm_medium=ads#apply',
  postedAt:'2026-12-17T10:00:00.000Z',aiSummary:'Private applicant info hr@example.org, +48 500 123 456'}
const row=(n:number,changes:Record<string,unknown>={})=>({id:'job_'+n,fields:{...fields,...changes}})
function reply(records:unknown[],extra:Record<string,unknown>={}){
  return Response.json({success:true,entity:'jobs',windowDays:90,approximateTotal:25,totalIsLowerBound:false,
    nextCursor:null,records,usage:{charged:records.length,left:1000-records.length},...extra})
}

test('Loopster skips missing credentials and defaults to the free grant job count',async()=>{
  let calls=0
  const request:typeof fetch=async(url,init)=>{
    ++calls
    assert.equal(url,'https://app.loopster.ai/api/v1/search')
    assert.equal(init?.method,'POST')
    assert.equal(new Headers(init?.headers).get('authorization'),'Bearer '+key)
    assert.equal(init?.redirect,'error')
    const body=JSON.parse(String(init?.body))
    assert.equal(body.entity,'jobs')
    assert.equal(body.countOnly,true)
    assert.equal(body.limit,undefined)
    assert.equal(body.filters.hideStaffingAgencies,true)
    assert.deepEqual(body.filters.jobCountry.include,['PL'])
    assert.ok(body.filters.jobTitle.include.includes('project manager'))
    assert.ok(body.filters.jobDescription.include.includes('grant management'))
    assert.equal(body.filters.postedWithinDays.max,90)
    return reply([],{totalIsLowerBound:true})
  }
  assert.equal((await scrapeLoopster({apiKey:'',request})).mode,'disabled')
  assert.equal(calls,0)
  const before=process.env.WATERFLOW_LOOPSTER_MAX_RECORDS
  delete process.env.WATERFLOW_LOOPSTER_MAX_RECORDS
  try{
    const result=await scrapeLoopster({apiKey:key,request})
    assert.equal(result.mode,'count')
    assert.equal(result.approximateTotal,25)
    assert.equal(result.lowerBound,true)
    assert.equal(result.charged,0)
    assert.equal(result.retrieved,0)
    assert.equal(result.signals.length,0)
    assert.equal(calls,1)
  }finally{if(before!==undefined)process.env.WATERFLOW_LOOPSTER_MAX_RECORDS=before}
})

test('one bounded page, incremental day ceiling, metering and qualified monitor-only context',async()=>{
  let calls=0
  const request:typeof fetch=async(_url,init)=>{
    ++calls
    const body=JSON.parse(String(init?.body))
    assert.equal(body.filters.postedWithinDays.max,3)
    assert.equal(body.limit,2)
    assert.equal(body.countOnly,undefined)
    return reply([row(1),row(2,{title:'Project manager',jobUrl:'https://example.org/jobs/88'})],
      {nextCursor:'do-not-page',windowDays:3})
  }
  const result=await scrapeLoopster({apiKey:key,request,now,since:'2026-12-17T12:59:59Z',limit:2})
  assert.equal(calls,1)
  assert.equal(result.mode,'records')
  assert.equal(result.truncated,true)
  assert.equal(result.charged,2)
  assert.equal(result.left,998)
  assert.equal(result.retrieved,2)
  assert.equal(result.signals.length,2)
  const signal=signalSchema.parse(result.signals[0])
  assert.match(signal.id,/^job:loopster:/)
  assert.equal(signal.kind,'context')
  assert.equal(signal.at,'2026-12-17')
  assert.equal(signal.url,'https://example.org/jobs/87')
  assert.match(signal.evidence,/Loopster/)
  assert.doesNotMatch(JSON.stringify(signal),/@|Private|\+48|utm_/)
  const [lead]=buildQueue({clients:[],signals:[signal],calls:[]},[],'2026-12-19')
  assert.equal(lead.lane,'monitor')
  assert.equal(lead.draft,null)
})

test('skip duplicates within pages and across scans, count all returned rows against cap',async()=>{
  const postings=[row(1),row(2,{jobUrl:'https://example.org/other'}),row(3,{title:'Project Manager'}),
    row(4,{title:'Project manager grants',companyName:'Other',jobUrl:'https://example.org/other-job'})]
  const options={apiKey:key,limit:4,now,request:async()=>reply(postings)}
  const first=await scrapeLoopster(options)
  assert.equal(first.signals.length,2)
  assert.equal(first.retrieved,4)
  const otherBoard={...first.signals[0],id:'job:employer',title:'KIEROWNIK PROJEKTU UE',url:'https://board.example.org/jobs/12'}
  const again=await scrapeLoopster({...options,existing:[otherBoard,first.signals[1]]})
  assert.equal(again.signals.length,0)
})

test('ignore malformed, stale, unrelated, private and unsafe rows without trusting vendor summaries',async()=>{
  const invalid=[row(1,{title:'Accountant'}),row(2,{postedAt:'2026-02-31'}),row(3,{jobCountry:'DE'}),
    row(4,{postedAt:'2026-12-20'}),row(5,{postedAt:'2026-08-04'}),row(6,{jobUrl:'javascript:alert(1)'}),
    row(7,{jobUrl:'https://user:pass@example.org/hire'}),row(8,{expiresAt:'2026-12-19'}),
    row(9,{companyName:'Test hr@example.org'}),row(10,{jobUrl:'https://127.0.0.1/hire'}),{},null]
  const alias={id:'job_23',fields:{title:'Project manager',company:'Example',country:'PL',
    job_url:'https://example.org/job?id=7&utm_campaign=hire',date_posted:'2026-12-01',aiSummary:null}}
  const result=await scrapeLoopster({apiKey:key,limit:20,now,request:async()=>reply([...invalid,alias])})
  assert.equal(result.signals.length,1)
  assert.equal(result.signals[0].url,'https://example.org/job?id=7')
  assert.equal(result.signals[0].org,'Example')
})

test('invalid caps and dates fail before a request, provider failures never leak secrets or retry',async()=>{
  let calls=0
  const request=async()=>{++calls;return new Response(key,{status:429})}
  for(const limit of [-1,0.5,NaN,51,Infinity])
    await assert.rejects(scrapeLoopster({apiKey:key,request,limit}),/record limit/)
  for(const since of ['invalid','2026-12-27','2026-02-31'])
    await assert.rejects(scrapeLoopster({apiKey:key,request,now,since}),/timestamp/)
  assert.equal(calls,0)
  await assert.rejects(scrapeLoopster({apiKey:key,request,limit:1}),{message:'Loopster HTTP 429'})
  assert.equal(calls,1)
  await assert.rejects(scrapeLoopster({apiKey:key,request:async()=>{throw Error(key)},limit:1}),{message:'Loopster request failed'})
  await assert.rejects(scrapeLoopster({apiKey:key,request:async()=>reply([row(1)]),limit:0}),/Unexpected Loopster/)
  await assert.rejects(scrapeLoopster({apiKey:key,request:async()=>reply([],{entity:'people'}),limit:1}),/Unexpected Loopster/)
})
