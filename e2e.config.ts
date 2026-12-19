import type { E2EConfig } from 'e2e'
import { web } from '@e2e-dev/web'

const app={
  url:'http://127.0.0.1:0',
  command:{
    executable:'node',
    args:['tests/fixture-server.ts'],
    env:{WATERFLOW_PORT:'{port}'},
    log:'.e2e/logs/dashboard.log'
  }
}

export default {
  tests:'tests/**/*.e2e.ts',
  workers:1,
  retries:0,
  targets:[
    {name:'desktop',engine:web({viewport:{width:1366,height:768}}),app},
    {name:'phone',engine:web({viewport:{width:390,height:844}}),app}
  ]
} satisfies E2EConfig
