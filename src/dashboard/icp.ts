import { z } from 'zod'

export const segmentLabels={
  'grant-adviser':'Doradcy grantowi',
  sme:'MŚP',
  rd:'Projekty B+R',
  university:'Uczelnie',
  research:'Organizacje badawcze',
  consortium:'Konsorcja',
  business:'Przedsiębiorstwa'
}

const segment=z.enum(Object.keys(segmentLabels) as (keyof typeof segmentLabels)[])
const weight=z.int().min(0).max(100)
export const icpSchema=z.strictObject({
  description:z.string().trim().min(1).max(500).refine(s=>s.isWellFormed()&&!s.includes('\0')),
  segments:z.array(segment).min(1).max(segment.options.length).refine(list=>new Set(list).size===list.length),
  minGrants:z.int().min(1).max(50),
  weights:z.strictObject({event:weight,fit:weight,scale:weight,timing:weight,contact:weight})
    .refine(weights=>Object.values(weights).reduce((sum,w)=>sum+w,0)===100)
})
export type Icp=z.infer<typeof icpSchema>
export const defaultIcp:Icp={
  description:'Szukamy polskich doradców grantowych obsługujących wielu klientów oraz MŚP prowadzących projekty B+R. Priorytet mają zespoły, które zbierają dokumenty do co najmniej trzech równoległych grantów lub jednego złożonego konsorcjum.',
  segments:['grant-adviser','sme','rd'],
  minGrants:3,
  weights:{event:35,fit:25,scale:10,timing:15,contact:15}
}
