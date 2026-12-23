import { createServer, type IncomingMessage } from 'node:http'
import { randomBytes } from 'node:crypto'
import { readFileSync, mkdirSync } from 'node:fs'
import { join, extname } from 'node:path'
import { respond, failures, type Config } from './ai.ts'
import { Ledger } from './budget.ts'
import { Archive, blank } from './store.ts'
import { enter, advance, type Visit } from '../../src/world/game.ts'
import { ids, type Id, type Fact } from '../../src/world/people.ts'
import type { View } from '../../src/dialogue/protocol.ts'

type Session = { live: boolean; at: number; rev: number; busy: boolean; visit?: Visit; candidate?: Fact }
const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}
async function body(req: IncomingMessage) {
  if (req.headers['content-type'] !== 'application/json') throw Error('request')
  let raw = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    raw += chunk
    if (Buffer.byteLength(raw) > 2048) throw Error('size')
  }
  try {
    return JSON.parse(raw)
  } catch {
    throw Error('request')
  }
}
export function local(config: Config, root: string, folder: string, request = fetch) {
  try {
    mkdirSync(folder, { recursive: true, mode: 0o700 })
  } catch {
    /* in-memory play */
  }
  const worlds = [new Archive(join(folder, 'demo.db')), new Archive(join(folder, 'live.db'))]
  let ledger: Ledger | null = null
  try {
    ledger = new Ledger(join(folder, 'usage.db'), config.limit)
  } catch {
    /* no paid calls */
  }
  const sessions = new Map<string, Session>()
  let inflight = 0,
    recent: number[] = []
  const server = createServer({ requestTimeout: 10000, headersTimeout: 8000 }, async (req, res) => {
    const host = '127.0.0.1:' + (server.address() as { port: number }).port
    const path = req.url || ''
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'",
    )
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Cache-Control', 'no-store')
    function send(code: number, payload: unknown) {
      res.writeHead(code, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(payload))
    }
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host))
      return send(403, { error: 'origin' })
    if (req.method === 'GET') {
      const asset =
        path === '/'
          ? 'dialogue.html'
          : /^\/assets\/[\w-]+\.(js|css|png|woff2)$/.test(path)
            ? path.slice(1)
            : ''
      if (asset)
        try {
          const file = readFileSync(join(root, asset))
          res.writeHead(200, { 'Content-Type': types[extname(asset)] })
          res.end(file)
          return
        } catch {
          /* setup needed */
        }
      return send(404, { error: 'missing' })
    }
    if (req.method !== 'POST' || path !== '/api' || req.headers.origin !== 'http://' + host)
      return send(403, { error: 'origin' })
    const now = Date.now()
    recent = recent.filter((t) => now - t < 60000)
    if (recent.length >= 120 || inflight >= 4) return send(429, { error: '429' })
    recent.push(now)
    inflight++
    let locked: Session | undefined
    function budget() {
      try {
        return ledger?.summary() || null
      } catch {
        return null
      }
    }
    try {
      const data = await body(req)
      let token = String(req.headers['x-quest'] || '')
      if (data.action === 'hello') {
        for (const [key, s] of sessions) if (s.at < now - 3600000 && !s.busy) sessions.delete(key)
        if (sessions.size >= 64) throw Error('429')
        token = randomBytes(24).toString('hex')
        sessions.set(token, { live: false, at: now, rev: 0, busy: false })
      }
      const s = sessions.get(token)
      if (!s || s.at < now - 3600000) return send(403, { error: 'session' })
      if (s.busy) throw Error('busy')
      locked = s
      s.busy = true
      s.at = now
      if (data.action === 'mode') {
        s.live = data.live === true && data.consent === true
        s.visit = undefined
        s.candidate = undefined
      }
      const book = worlds[Number(s.live)]
      const view = (more: Partial<View> = {}) => {
        s.rev = book.revision
        return send(200, {
          live: s.live,
          available: !!config.key && config.enabled,
          model: config.model,
          token,
          world: book.state,
          day: book.day(),
          budget: budget(),
          saved: book.saved,
          visit: s.visit,
          candidate: s.candidate,
          revision: s.rev,
          ...more,
        } satisfies View)
      }
      if (data.action === 'hello' || data.action === 'mode') return view()
      if (data.revision !== book.revision || s.rev !== book.revision) throw Error('stale')
      if (data.action === 'erase' || (data.action === 'tomorrow' && !s.live)) {
        book.write(
          data.action === 'erase' ? blank() : { ...book.state, offset: book.state.offset + 1 },
          data.action === 'erase',
        )
        s.visit = undefined
        s.candidate = undefined
        return view()
      }
      const id: Id = data.id
      if (!ids.includes(id)) throw Error('request')
      const person = structuredClone(book.state[id])
      if (data.action === 'enter') {
        s.visit = enter(id, person, book.day())
        s.candidate = undefined
        if (person.stage !== book.state[id].stage) book.put(id, person)
        return view()
      }
      if (!s.visit || id !== s.visit.id) throw Error('request')
      if (data.action === 'speak') {
        if (
          s.visit.turn !== data.turn ||
          typeof data.text !== 'string' ||
          !data.text.trim() ||
          data.text.length > 160
        )
          throw Error('request')
        if (s.live && data.confirm !== true) throw Error('request')
        const result = await respond(
          s.visit,
          person,
          data.text.trim(),
          s.live,
          config,
          ledger,
          data.fault,
          request,
        )
        if (book.revision !== s.rev) throw Error('stale')
        advance(person, result)
        book.put(id, person)
        s.visit = result.visit
        s.candidate = data.example ? undefined : result.candidate
        return view({ note: result.note, understood: result.understood, hint: result.hint })
      }
      if (data.action === 'accept' && s.candidate && !person.off) {
        person.facts = person.facts.filter((f) => f.kind !== s.candidate!.kind).concat(s.candidate)
      } else if (data.action === 'forget' || data.action === 'correct' || data.action === 'toggle') {
        if (data.action === 'toggle') person.off = !person.off
        else {
          const old = person.facts.find((f) => f.kind === data.kind)
          if (!old) throw Error('request')
          if (data.action === 'forget') person.facts = person.facts.filter((f) => f !== old)
          else {
            if (
              typeof data.value !== 'string' ||
              !/^[가-힣 ]{1,18}$/.test(data.value) ||
              !data.value.trim() ||
              /주소|번호|비밀|연락|전화|메일/.test(data.value)
            )
              throw Error('request')
            old.value = data.value.trim()
            old.day = book.day()
          }
        }
        // Do not reuse text that may mention an old fact, even as short-term context.
        book.put(id, person, true)
        s.visit = enter(id, person, book.day())
        s.candidate = undefined
        return view()
      } else if (data.action !== 'dismiss') throw Error('request')
      if (data.action === 'accept') book.put(id, person, true)
      s.candidate = undefined
      return view()
    } catch (e) {
      const code =
        e instanceof Error && [...failures, 'request', 'storage', 'stale', 'busy', 'size'].includes(e.message)
          ? e.message
          : 'request'
      send(400, { error: code, budget: budget() })
    } finally {
      if (locked) locked.busy = false
      inflight--
    }
  })
  server.on('close', () => {
    ledger?.db.close()
    for (const book of worlds) book.db?.close()
  })
  return server
}
