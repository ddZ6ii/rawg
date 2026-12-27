import { createApp } from './app.js'
import { parseEnv } from './config.js'

const { port, config } = parseEnv(process.env)
const app = createApp(config)

app.listen(port, () => {
  console.log(`Backend listening on ${String(port)}...`)
})
