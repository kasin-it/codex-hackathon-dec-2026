import { defineSchedule } from 'eve/schedules'
import { scan } from '../../lib/scan.ts'
import { validWorkspace } from '../../lib/auth.ts'

export default defineSchedule({
  cron: '0 8 * * 1-5',
  timezone: 'Europe/Warsaw',
  async run() {
    if (process.env.WATERFLOW_SCHEDULE_ENABLED !== '1') return
    if (!validWorkspace(process.env.WATERFLOW_WORKSPACE) ||
        process.env.WATERFLOW_STORAGE !== 'cloud' || process.env.WATERFLOW_DEMO === '1') {
      throw new Error('Scheduled scans require a configured live team workspace and cloud storage.')
    }
    const result = await scan(true)
    if (result && typeof result === 'object' && 'partial' in result && result.partial) {
      const failed = 'failed' in result && Array.isArray(result.failed) ? result.failed.join(', ').slice(0,200) : 'unknown'
      throw new Error('Incomplete scheduled scan. Check sources: '+failed)
    }
  },
})
