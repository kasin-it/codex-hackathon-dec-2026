import { eveChannel } from 'eve/channels/eve'
import { authenticate } from '../../lib/auth.ts'

export default eveChannel({ auth: authenticate })
