import { neon } from '@neondatabase/serverless'
import { cloudConnection } from './activity.ts'
import { digest } from './pipeline.ts'

export const caps={loopster:25,bettercontact:5,podcasts:60}
export type Provider=keyof typeof caps
export type Entry={operation:string,units:number,reserved:string,result:unknown}
export type Pilot={
  history:(provider:Provider)=>Promise<Entry[]>,
  reserve:(provider:Provider,id:string,units:number)=>Promise<boolean>,
  save:(provider:Provider,id:string,result:unknown)=>Promise<void>,
}

// A non-idempotent provider call is never retried after an ambiguous failure.
// The lock and the allowance read are separate statements inside one transaction.
export function cloudPilot():Pilot{
  const {workspace,url}=cloudConnection()
  const sql=neon(url)
  return {
    async history(provider){
      const rows=await sql`SELECT operation, units, reserved, result FROM public.waterflow_pilot
        WHERE workspace=${workspace} AND provider=${provider} ORDER BY reserved DESC`
      return rows.map(({operation,units,reserved,result})=>({operation,units,reserved:new Date(reserved).toISOString(),result}))
    },
    async reserve(provider,id,units){
      if(!id||!Number.isSafeInteger(units)||units<=0||units>caps[provider])return false
      const daily=Number(process.env.WATERFLOW_PODCAST_MINUTES_PER_DAY)
      if(provider==='podcasts'&&(!Number.isInteger(daily)||daily<1||daily>30))return false
      const [,rows]=await sql.transaction([
        sql`SELECT pg_advisory_xact_lock(hashtext(${workspace}),hashtext(${provider}))`,
        sql`INSERT INTO public.waterflow_pilot (workspace,provider,operation,units)
          SELECT ${workspace},${provider},${digest(id)},${units}
          WHERE (SELECT COALESCE(SUM(units),0) FROM public.waterflow_pilot
            WHERE workspace=${workspace} AND provider=${provider}) + ${units} <= ${caps[provider]}
          AND (${provider}::text <> 'podcasts' OR
            (SELECT COALESCE(SUM(units),0) FROM public.waterflow_pilot
              WHERE workspace=${workspace} AND provider='podcasts'
              AND (reserved AT TIME ZONE 'Europe/Warsaw')::date=(now() AT TIME ZONE 'Europe/Warsaw')::date)
            + ${units} <= ${provider==='podcasts'?daily:0})
          ON CONFLICT DO NOTHING RETURNING operation`
      ],{isolationLevel:'ReadCommitted'})
      return rows.length===1
    },
    async save(provider,id,result){
      const rows=await sql`UPDATE public.waterflow_pilot SET result=${JSON.stringify(result)}
        WHERE workspace=${workspace} AND provider=${provider} AND operation=${digest(id)} RETURNING operation`
      if(!rows.length)throw Error('Missing pilot reservation')
    }
  }
}

export function remaining(provider:Provider,entries:Entry[]){
  return Math.max(0,caps[provider]-entries.reduce((sum,row)=>sum+row.units,0))
}
