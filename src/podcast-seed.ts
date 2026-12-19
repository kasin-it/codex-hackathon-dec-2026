import { checkedEpisodes } from './podcasts.ts'
import { localEvidence, cacheKey, cloudCache } from './podcast-cloud.ts'

// Run on the operator's machine. No transcription calls and no full transcripts in Blob.
if(import.meta.main){
  const write=process.argv.includes('--write')
  const store=write?await cloudCache():null
  const episodes=await checkedEpisodes(name=>{console.warn('Unavailable feed',name);process.exitCode=1})
  let matched=0,saved=0
  for(const {recording} of episodes){
    if(!recording)continue
    const state=await localEvidence(recording)
    if(!state)continue
    matched++
    if(store){
      const key=cacheKey(recording)
      const cached=await store.read(key)
      if(cached?.state.offset===recording.size)continue
      await store.write(key,state,cached?.etag)
      saved++
    }
  }
  console.log({matched,saved})
}
