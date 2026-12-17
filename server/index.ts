import { handle } from './app'
import { startIndexer } from './indexer'

startIndexer()
const port = Number(process.env.API_PORT ?? '3001')
Bun.serve({ port, fetch: handle })
console.log(`KindredCaregivers API listening on :${port}`)
