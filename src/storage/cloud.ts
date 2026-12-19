import { createHash, randomUUID } from 'node:crypto'

type Sql = (query: TemplateStringsArray, ...params: string[]) => PromiseLike<Record<string, unknown>[]>
type Blobs = {
  put(path: string, text: string, options: { access:'private', allowOverwrite:false, addRandomSuffix:false, contentType:string }): Promise<{pathname:string}>
  get(path: string, options: { access:'private', useCache:false }): Promise<{
    statusCode: number, blob:{pathname:string}, stream: ReadableStream<Uint8Array> | null
  } | null>
}

const sha = (text:string) => createHash('sha256').update(text).digest('hex')

export function cloudSnapshots(workspace:string, sql:Sql, blobs:Blobs) {
  // The DB stores only a UUID. A pointer can never select an external URL or another workspace's prefix.
  const path = (id:string) => 'waterflow/'+workspace+'/'+id+'.json'
  return {
    async save(text:string, created:string) {
      const id=randomUUID()
      const result=await blobs.put(path(id),text,{
        access:'private', allowOverwrite:false, addRandomSuffix:false, contentType:'application/json'
      })
      if(result.pathname!==path(id))throw Error('Snapshot upload path mismatch')
      // Replace the pointer only after upload. An older scan finishing late must not supersede a newer one.
      const published=await sql`
        INSERT INTO public.waterflow_latest_snapshot AS previous (workspace, scan_started_at, blob_id, sha256)
        VALUES (${workspace}, ${created}, ${id}, ${sha(text)})
        ON CONFLICT (workspace) DO UPDATE SET
          scan_started_at = EXCLUDED.scan_started_at, blob_id = EXCLUDED.blob_id, sha256 = EXCLUDED.sha256
        WHERE previous.scan_started_at < EXCLUDED.scan_started_at
          OR (previous.scan_started_at = EXCLUDED.scan_started_at AND previous.sha256 = EXCLUDED.sha256)
        RETURNING workspace`
      if(published.length!==1)throw Error('A newer or conflicting scan already exists')
    },
    async load():Promise<unknown|null>{
      const [row]=await sql`
        SELECT blob_id, sha256 FROM public.waterflow_latest_snapshot WHERE workspace = ${workspace}`
      if(!row)return null
      if(typeof row.blob_id!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(row.blob_id))
        throw Error('Invalid snapshot pointer')
      const key=path(row.blob_id)
      const result=await blobs.get(key,{access:'private',useCache:false})
      if(result?.statusCode!==200||!result.stream||result.blob.pathname!==key)
        throw Error('Missing private snapshot or path mismatch')
      const text=await new Response(result.stream).text()
      if(sha(text)!==row.sha256)throw Error('Snapshot integrity check failed')
      return JSON.parse(text)
    }
  }
}
