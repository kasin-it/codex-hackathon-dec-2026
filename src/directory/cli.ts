import { directory } from '../sources.ts'
import { checkDirectory } from './check.ts'

const results = []
for (const row of directory()) results.push(await checkDirectory(row))
console.log(JSON.stringify({ checkedAt:new Date().toISOString(), results }, null, 2))
