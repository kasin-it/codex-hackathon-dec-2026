import { neon } from '@neondatabase/serverless'
import { waitUntil } from '@vercel/functions'
import { z } from 'zod'
import { cloudConnection } from '../activity.ts'
import { searchCompanyMedia } from '../company-media.ts'
import { organizationNews } from '../org-research.ts'
import { organizationProfile, organizationRows } from '../dashboard/organizations.ts'
import type { Queue } from '../dashboard/render.ts'
import { digest, warsawDay } from '../pipeline.ts'
import { readQueue } from '../service.ts'
import { analyze, reviewInquiry, type InboundInput, type InboundAnalysis, type Intent } from './analyze.ts'

export const companyQuery=z.strictObject({
  query:z.string().trim().min(2).max(160).regex(/^[^@\r\n]+$/).describe('Nazwa organizacji, NIP, klucz lub domena bez adresu e-mail.'),
  person:z.string().trim().min(3).max(100).regex(/^[\p{L} .'-]+$/u).optional().describe('Opcjonalny rozmówca. Dopasowanie lokalne w wynikach.'),
  publicName:z.boolean().optional().describe('Tylko gdy podano publiczną nazwę spoza bieżącego skanu.'),
})
export const manualQuery=z.strictObject({
  from:z.email().max(254),subject:z.string().max(500).optional(),text:z.string().trim().min(1).max(32000)
})
export const inboxQuery=z.strictObject({page:z.int().min(1).max(10000).optional(),id:z.uuid().optional()})

const caution='Materiały są wskazówką do sprawdzenia. Zweryfikuj rozmówcę, afiliację i datę w oryginale. Wzmianka nie potwierdza wniosku.'
const empty=()=>({items:[],warnings:[]})
type Media=Awaited<ReturnType<typeof searchCompanyMedia>>
const demoMode=()=>process.env.WATERFLOW_DEMO==='1'

export async function researchCompany(args:z.infer<typeof companyQuery>,search=searchCompanyMedia){
  const {query,person,publicName}=companyQuery.parse(args)
  const demo=demoMode()
  const batch=await readQueue(demo)
  let domain:string|undefined
  let name=query
  if(z.regexes.domain.test(query)){
    domain=query.toLowerCase().replace(/^www\./,'')
    const match=reviewInquiry(domain,'general',batch,demo?batch!.day:warsawDay())
    if(!match.orgKey||!match.researchAllowed)return {status:'hold',reasons:match.reasons,nextStep:match.nextStep,media:empty()}
    name=match.orgKey
  }
  const entries=batch?organizationRows(batch.rows,batch.data.clients):[]
  const profile=batch?organizationProfile(entries,name):undefined
  if(!profile?.organization){
    if(!publicName||domain||profile?.totalOrganizations||!/^[\p{L}][\p{L}\d &()'„”"’–.-]{2,119}$/u.test(name))
      return {status:'unresolved',choices:profile?.organizations??[],media:empty()}
    return {status:'unmatched',caution,media:demo?empty():await search({organization:name,person})}
  }
  const account=profile.organization
  if(account.suppressed||account.ambiguous||entries.some(e=>e.orgKey===account.orgKey&&
    (e.client?.pilot||e.row.reasons.includes('conflicting decision or identity'))))
    return {status:'hold',organization:account,media:empty()}
  domain??=profile.publicContactCandidates?.find(c=>c.email)?.email.split('@')[1]
  const [media,news]=demo?[empty(),undefined]:await Promise.all([
    search({organization:account.org,person,domain}),organizationNews(account.org)
  ])
  return {status:'research',mode:batch!.mode,created:batch!.created,stale:!demo&&batch!.day!==warsawDay(),
    ...profile,media,news,caution,sendAllowed:false}
}

function project(analysis:InboundAnalysis,reviewer:boolean){
  const {draft,...safe}=analysis
  return reviewer&&draft?{...safe,draft,previewOnly:true}:safe
}

export async function manualInquiry(args:z.infer<typeof manualQuery>,reviewer=false,search=searchCompanyMedia){
  const {from,subject='',text}=manualQuery.parse(args)
  const demo=demoMode()
  const batch=await readQueue(demo)
  const receivedAt=demo?batch!.created:new Date().toISOString()
  const result=analyze({from,to:'manual@waterflow.app',text,subject,id:'manual',receivedAt},batch)
  const media=result.researchAllowed&&!demo?await search({organization:result.organization!,domain:result.domain}):empty()
  return {mode:demo?'demo':'manual',...project(result,reviewer),media,caution}
}

type Stored={id:string,receivedAt:string,domain:string,orgKey:string|null,intent:Intent,media:Media|null}
type Store={
  insert:(record:Stored,senderKey:string)=>Promise<boolean>
  attach:(id:string,media:Media)=>Promise<void>
  page:(offset:number,id?:string)=>Promise<Stored[]>
}
function inboxStore():Store{
  const {url,workspace}=cloudConnection()
  const sql=neon(url)
  return {
    async insert(row,senderKey){
      const ids=await sql`INSERT INTO public.waterflow_inquiry
        (workspace,message_id,received_at,sender_key,domain,org_key,intent,media)
        VALUES (${workspace},${row.id},${row.receivedAt},${senderKey},${row.domain},${row.orgKey},${row.intent},
          ${row.media?JSON.stringify(row.media):null}::jsonb)
        ON CONFLICT DO NOTHING RETURNING message_id`
      return ids.length===1
    },
    async attach(id,media){
      await sql`UPDATE public.waterflow_inquiry SET media=${JSON.stringify(media)}::jsonb
        WHERE workspace=${workspace} AND message_id=${id} AND media IS NULL`
    },
    async page(offset,id){
      return await sql`SELECT message_id AS id,received_at AS "receivedAt",domain,org_key AS "orgKey",media,
        CASE WHEN EXISTS (SELECT 1 FROM public.waterflow_inquiry o WHERE o.workspace=i.workspace
          AND o.sender_key=i.sender_key AND o.intent='opt-out') THEN 'opt-out' ELSE i.intent END AS intent
        FROM public.waterflow_inquiry i WHERE i.workspace=${workspace}
          AND (${id??null}::uuid IS NULL OR message_id=${id??null}::uuid)
        ORDER BY received_at DESC,message_id DESC LIMIT 6 OFFSET ${offset}` as Stored[]
    }
  }
}

// Save a minimal, idempotent event before acknowledging the webhook.
// The provider keeps the original email. Only a public company name leaves
// the application for optional media enrichment.
export async function ingest(input:InboundInput,store=inboxStore(),load=()=>readQueue(false),
  search=searchCompanyMedia,defer:(work:Promise<void>)=>void=waitUntil){
  if(demoMode())throw Error('Live inbound unavailable in demo')
  const analysis=analyze(input,await load())
  const {domain,orgKey,organization,intent,researchAllowed}=analysis
  const record:Stored={id:input.id,receivedAt:input.receivedAt,domain,orgKey:orgKey??null,
    intent,media:researchAllowed?null:empty()}
  const added=await store.insert(record,digest(['sender',input.from.toLowerCase()]))
  if(added&&researchAllowed&&organization){
    defer(search({organization,domain})
      .catch(()=>({items:[],warnings:['Brak dostępu do źródeł multimedialnych']}))
      .then(media=>store.attach(input.id,media))
      .catch(()=>console.warn('Waterflow media enrichment unavailable')))
  }
}

export async function inquiries(args:z.infer<typeof inboxQuery>,reviewer=false,store?:Store,load=()=>readQueue(false)){
  const {page=1,id}=inboxQuery.parse(args)
  if(!store&&(demoMode()||process.env.WATERFLOW_STORAGE!=='cloud'))return {available:false,items:[]}
  const entries=await (store??inboxStore()).page(id?0:(page-1)*5,id)
  const batch=entries.length?await load():null
  const items=entries.slice(0,5).map(row=>{
    const report=reviewInquiry(row.domain,row.intent,batch)
    const receivedAt=new Date(row.receivedAt).toISOString()
    if(row.orgKey!==(report.orgKey??null)&&row.intent!=='opt-out')return {
      id:row.id,receivedAt,status:'hold',reasons:['organization match changed'],sendAllowed:false
    }
    const media=report.researchAllowed?row.media:empty()
    const result={id:row.id,receivedAt,status:report.status,organization:report.organization,
      intent:report.intent,mediaCount:media?.items.length??0,sendAllowed:false}
    return id?{...result,...project(report,reviewer),media,caution}:result
  })
  return {available:true,items,nextPage:!id&&entries.length>5?page+1:null}
}
