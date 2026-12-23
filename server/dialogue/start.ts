import { homedir } from 'node:os'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { local } from './http.ts'
import { prices } from './budget.ts'
const test = process.argv.includes('--mock-test')
const dir = import.meta.dirname
const path = join(dir, '.env.local')
const env = !test && existsSync(path) ? parseEnv(readFileSync(path, 'utf8')) : {}
const model = env.DIALOGUE_MODEL || 'gpt-4.1-mini'
const config = {
  key: env.OPENAI_API_KEY || '',
  model: Object.hasOwn(prices, model) ? model : 'unknown',
  enabled: env.DIALOGUE_LIVE === 'yes',
  limit: Number(env.DIALOGUE_MONTHLY_USD || 5),
}
const port = test ? 47362 : 47361
const url = 'http://127.0.0.1:' + port
const root = join(dir, 'dist')
if (!existsSync(join(root, 'dialogue.html'))) {
  console.error('Run Dialogue-Setup.cmd first.')
  process.exit(1)
}
const server = local(
  config,
  root,
  test ? join(dir, 'private', 'test') : join(process.env.LOCALAPPDATA || homedir(), '.hangul-quest-dialogue'),
)
server.once('error', () => {
  console.error('Cannot open ' + url + '. Check for another Dialogue window. No other process was stopped.')
  process.exitCode = 1
})
server.listen(port, '127.0.0.1', () => {
  console.log('Hangul Quest Dialogue  ' + url + '  |  Ctrl+C to stop')
  if (process.platform === 'win32' && !test) spawn('explorer.exe', [url], { stdio: 'ignore' }).unref()
})
