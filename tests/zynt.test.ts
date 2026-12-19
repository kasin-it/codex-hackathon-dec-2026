import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scrapeZynt,scrapeZyntTimelines} from '../src/zynt.ts'
import {buildQueue,signalSchema} from '../src/pipeline.ts'

const key='test-only'
const now=new Date('2026-12-19T13:00:00Z')
const company={name:'Uczelnia Testowa',website_url:'https://testowa.edu.pl',is_target:true,description:'private text'}
function row(id:string,change:Record<string,unknown>={}){
  return {id,title:'Nabór na granty',summary:'Program FENG, private@example.org',received_at:'2026-12-17T23:40:00Z',
    source_url:'https://example.org/news/'+id+'?utm_source=abc&token=private#footer',companies:[company],status:{type:'todo'},
    assignee_id:'private-user',people:[{name:'Private Person'}],...change}
}
const page=(data:unknown[],next_cursor:string|null=null)=>Response.json({data,next_cursor})
const scan=(rows:unknown[])=>scrapeZynt({apiKey:key,now,request:async()=>page(rows)})

test('read-only Zynt scans use minimal fields, deduplicate shifted pages and preserve the Warsaw receipt date',async()=>{
  let calls=0
  const request:typeof fetch=async(url,init)=>{
    const u=new URL(String(url))
    assert.equal(u.origin+u.pathname,'https://app.getzynt.com/api/v1/signals')
    assert.equal(u.searchParams.get('fields'),'id,title,summary,source_url,received_at,companies,status')
    assert.equal(u.searchParams.get('received_after'),'2026-09-20T13:00:00.000Z')
    assert.equal(u.searchParams.get('limit'),'100')
    assert.equal(init?.method,'GET')
    assert.equal(init?.redirect,'error')
    assert.equal(new Headers(init?.headers).get('authorization'),'Bearer '+key)
    assert.equal(u.searchParams.get('cursor'),calls?'1':null)
    return ++calls===1?page([row('1')],'1'):page([row('1'),row('2',{source_url:'https://example.org/news/1'})])
  }
  assert.equal((await scrapeZynt({apiKey:'',request})).mode,'disabled')
  const result=await scrapeZynt({apiKey:key,now,request})
  assert.equal(calls,2)
  assert.equal(result.received,2)
  assert.equal(result.truncated,false)
  assert.equal(result.signals.length,1)
  const signal=signalSchema.parse(result.signals[0])
  assert.equal(signal.kind,'context')
  assert.equal(signal.title,'Zynt · FENG')
  assert.match(signal.id,/^zynt:/)
  assert.equal(signal.url,'https://example.org/news/1')
  assert.equal(signal.at,'2026-12-18')
  assert.match(signal.evidence,/odebrano 2026-12-18/)
  assert.doesNotMatch(JSON.stringify(signal),/private|token|assignee|utm_|@/i)
  const [lead]=buildQueue({clients:[],signals:[signal],calls:[]},[],'2026-12-19')
  assert.equal(lead.lane,'monitor')
  assert.equal(lead.draft,null)
  const duplicate=await scrapeZynt({apiKey:key,now,request:async()=>page([row('1')]),existing:[{...signal,id:'job:1'}]})
  assert.equal(duplicate.signals.length,0)
})

test('Polish grant context requires an unambiguous organization and usable public source',async()=>{
  const foreign={...company,website_url:'https://example.org',is_target:false}
  const bad=[
    {title:'Funding round',summary:'Series A'}, {title:'Grant Thornton',summary:''},
    {title:'Grant access',summary:''},{title:'Research grants',summary:'',companies:[foreign]},
    {companies:[company,company]}, {companies:[foreign,foreign]}, {companies:[]},
    {companies:[{...company,name:'office@example.org'}]}, {status:{type:'done'}},
    {received_at:'2026-01-01T10:00:00Z'}, {received_at:'2026-12-20T05:00:00Z'}, {received_at:'not a date'},
    ...['javascript:alert(1)','https://example.org','https://foo@example.org/path','https://127.0.0.1/admin',
      'https://app.getzynt.com/signals?id=5','https://example.org/invite/abc','https://example.org/foo%40example.org'].map(source_url=>({source_url}))
  ]
  const result=await scan([...bad.map((changes,i)=>row(String(i),changes)),
    row('a',{title:'Nabór Erasmus+',summary:'',companies:[foreign,company]}),
    row('b',{title:'Polish research grants',summary:'',companies:[foreign],status:null}),
    row('c',{title:'Wniosek o dofinansowanie',summary:'',status:{type:'in_progress'}})])
  assert.equal(result.signals.length,3)
  assert.deepEqual(result.signals.map(s=>s.url.split('/').pop()),['a','b','c'])
})

test('Zynt stops pagination at three pages and never logs API response bodies or credentials',async()=>{
  let n=0
  const options={apiKey:key,now}
  const result=await scrapeZynt({...options,request:async()=>page([row(String(++n))],String(n))})
  assert.equal(n,3)
  assert.equal(result.truncated,true)
  await assert.rejects(scrapeZynt({...options,request:async()=>page([],'0')}),/^Error: Invalid Zynt pagination$/)
  await assert.rejects(scrapeZynt({...options,request:async()=>Response.json({error:key},{status:401})}),/^Error: Zynt HTTP 401$/)
  await assert.rejects(scrapeZynt({...options,request:async()=>Response.json({data:key})}),/^Error: Unexpected Zynt page$/)
  await assert.rejects(scrapeZynt({...options,request:async()=>{throw Error(key)}}),/^Error: Zynt request failed$/)
})

test('Zynt timelines bind all five domains to a verified organization and exclude loose mentions',async()=>{
  const domains=['civitas.edu.pl','swps.pl','pcss.pl','uwb.edu.pl','lukasiewicz.gov.pl']
  const names=['Civitas','SWPS','PSNC','UwB','Łukasiewicz']
  const requests:string[]=[]
  const request:typeof fetch=async(url,init)=>{
    assert.equal(init?.method,'GET')
    assert.equal(init.redirect,'error')
    const u=new URL(String(url))
    assert.equal(u.origin,'https://app.getzynt.com')
    const domain=u.searchParams.get('website')
    if(domain){
      assert.equal(u.pathname,'/api/v1/companies/lookup')
      requests.push(domain)
      const n=domains.indexOf(domain)
      return Response.json({id:'c749c130-378c-44db-b645-41550372b37'+n,domain,name:names[n],
        website_url:'https://www.'+domain,crm:[{owner_email:'private@example.org'}]})
    }
    if(u.searchParams.has('cursor')){
      assert.equal(u.searchParams.get('cursor'),'opaque-token')
      return page([{kind:'news',relation:'author',occurred_at:'2026-12-17T23:10:00Z',
        title:'FENG',source:{url:'https://example.org/news/1'}}],'opaque-token')
    }
    assert.equal(u.search,'?period=90&limit=100')
    const n=Number(u.pathname.split('/').at(-2)!.slice(-1))
    const entry={kind:'linkedin_post',title:'Granty na badania FERS',source:{url:'https://example.org/news/'+n},
      relation:n===2?'author':'subject',occurred_at:'2026-12-17T23:10:00Z',evidence:'private@example.org'}
    return page([entry,entry,{...entry,relation:'mentioned',source:{url:'https://example.org/mention'}},
      {...entry,kind:'reaction',source:{url:'https://example.org/like'}},
      {...entry,title:'Fundraising',source:{url:'https://example.org/funding'}}],n===1?'opaque-token':null)
  }
  const opts={apiKey:key,request,now}
  const result=await scrapeZyntTimelines(opts)
  assert.deepEqual(requests,domains)
  assert.equal(result.received,26)
  assert.equal(result.failed,0)
  assert.equal(result.truncated,true)
  assert.equal(result.signals.length,5)
  assert.ok(result.signals.every(s=>s.at==='2026-12-18'&&s.kind==='context'&&s.id.startsWith('zynt:')))
  assert.equal(result.signals[2].title,'Zynt · FERS')
  assert.equal(result.signals[2].org,'Poznańskie Centrum Superkomputerowo-Sieciowe')
  assert.match(result.signals[2].evidence,/wykryto.*autor publikacji/)
  assert.doesNotMatch(JSON.stringify(result),/private|opaque-token|@/)
  assert.equal((await scrapeZyntTimelines({...opts,existing:result.signals})).signals.length,0)
})

test('timeline lookup stops on mismatched domains and unverified names, counts errors per institution',async()=>{
  let calls=0
  const request:typeof fetch=async url=>{
    calls++
    const domain=new URL(String(url)).searchParams.get('website')
    if(domain==='swps.pl')return Response.json({private:key},{status:403})
    if(domain==='pcss.pl')throw Error('private')
    return Response.json({id:'f2b306c8-50a2-42d7-a043-5133ef8f1579',name:'Civitas',domain,website_url:'https://uwb.edu.pl'})
  }
  await scrapeZyntTimelines({apiKey:'',request})
  assert.equal(calls,0)
  const result=await scrapeZyntTimelines({apiKey:key,request})
  assert.equal(calls,5)
  assert.deepEqual(result,{signals:[],received:0,truncated:false,failed:5})
})
