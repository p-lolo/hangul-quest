import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { Ledger, amount } from '../../server/dialogue/budget.ts'
import { respond, context } from '../../server/dialogue/ai.ts'
import { local } from '../../server/dialogue/http.ts'
import { fresh, jst } from '../../src/world/people.ts'
import { enter } from '../../src/world/game.ts'

const fixture = () => mkdtempSync(join(tmpdir(), 'quest-fixture-'))
const config = { enabled: true, key: 'TEST_ONLY_NO_KEY', model: 'gpt-4.1-mini', limit: 5 }
const reply = {
  ko: '안녕하세요!',
  ja: 'こんにちは！',
  hint: '커피',
  evidence: '',
  memory: '',
  correction: '',
  npc: 'minji',
}
function fake(content: unknown = reply) {
  return Response.json({
    status: 'completed',
    usage: { input_tokens: 100, output_tokens: 20, input_tokens_details: { cached_tokens: 40 } },
    output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(content) }] }],
  })
}
test('JST boundary, one reservation wins, interruption stays reserved across restart', async () => {
  assert.equal(jst(Date.parse('2026-05-31T15:00:00Z')), '2026-06-01')
  const db = join(fixture(), 'fixture.db')
  const ledgers = [new Ledger(db, 0.004), new Ledger(db, 0.004)]
  const reserved = await Promise.allSettled(
    ledgers.map(async (l, i) => l.reserve(String(i), config.model, 2000, '2026-05-31')),
  )
  assert.equal(reserved.filter((r) => r.status === 'fulfilled').length, 1)
  ledgers.forEach((l) => l.db.close())
  const next = new Ledger(db, 0.004)
  assert.equal(next.summary('2026-05-31').pending, 1)
  assert.equal(next.summary('2026-06-01').monthCost, 0)
  assert.throws(() => next.reserve('x', 'unknown', 1), /price/)
  next.db.close()
})
test('transport uses fixed Responses endpoint, bounded context, typed evidence and cached billing', async () => {
  const p = fresh(),
    v = enter('minji', p, 11),
    l = new Ledger(':memory:')
  const run = (fn: typeof fetch) => respond(v, p, '오늘 날씨가 좋네요', true, config, l, '', fn)
  const x = await run(async (url, init) => {
    assert.equal(url, 'https://api.openai.com/v1/responses')
    const body = JSON.parse(String(init?.body))
    assert.equal(body.store, false)
    assert.equal(body.text.format.strict, true)
    assert.equal(body.max_output_tokens, 640)
    assert.equal(JSON.parse(body.input).id, 'minji')
    assert.ok(!String(init?.body).includes(config.key))
    return fake()
  })
  assert.equal(x.visit.line[0], reply.ko)
  assert.equal(l.summary().monthCost, amount(config.model, 100, 40, 20))
  assert.equal(l.summary().monthCost, 60000)
  for (const bad of [
    { npc: 'jihun' },
    { ko: 'a'.repeat(121) },
    { evidence: '없음' },
    { memory: '기타' },
    { reward: 1 },
    { ko: 'https://test' },
  ]) {
    await assert.rejects(
      run(async () => fake({ ...reply, ...bad })),
      /invalid/,
    )
  }
  for (const status of [401, 429])
    await assert.rejects(
      run(async () => new Response(config.key, { status })),
      new RegExp(String(status)),
    )
  assert.equal(l.summary().pending, 0)
  await assert.rejects(
    run(async () => {
      throw new DOMException('', 'TimeoutError')
    }),
    /timeout/,
  )
  await assert.rejects(
    run(async () => new Response('not JSON')),
    /invalid/,
  )
  assert.equal(l.summary().pending, 2)
  await assert.rejects(
    respond(v, p, '안녕하세요', true, { ...config, key: '' }, l, '', async () => fake()),
    /key/,
  )
  l.db.close()
})
test('local API protects session, origin, memory isolation, replay and usage on erasure', async () => {
  let calls = 0
  const dir = fixture()
  const app = local(config, join(dir, 'empty'), dir, async () => {
    calls++
    return fake()
  })
  app.listen(0, '127.0.0.1')
  await once(app, 'listening')
  try {
    const origin = 'http://127.0.0.1:' + (app.address() as { port: number }).port
    const post = async (data: Record<string, unknown>, token = '', from = origin) => {
      const r = await fetch(origin + '/api', {
        method: 'POST',
        headers: { origin: from, 'content-type': 'application/json', 'x-quest': token },
        body: JSON.stringify(data),
      })
      const raw = await r.text()
      assert.ok(!raw.includes(config.key))
      return JSON.parse(raw)
    }
    assert.equal((await post({ action: 'hello' }, '', 'https://evil.invalid')).error, 'origin')
    assert.equal((await post({ action: 'tomorrow' })).error, 'session')
    assert.equal((await post({ action: 'hello', payload: 'x'.repeat(3000) })).error, 'size')
    assert.equal((await fetch(origin + '/.env.local')).status, 404)
    const { token } = await post({ action: 'hello' })
    const id = 'minji',
      speak = { action: 'speak', id, revision: 0, turn: 0, text: '제 취미는 클라리넷이에요.' }
    await post({ action: 'enter', revision: 0, id }, token)
    const results = await Promise.all([post(speak, token), post(speak, token)])
    assert.equal(results.filter((r) => r.visit?.turn === 1).length, 1)
    assert.equal(results.find((r) => r.visit).world.minji.facts.length, 0)
    const saved = await post({ action: 'accept', id, revision: 1 }, token)
    assert.equal(saved.world.minji.facts.length, 1)
    assert.equal(calls, 0)
    assert.equal((await post({ action: 'mode', live: true }, token)).live, false)
    const other = await post({ action: 'mode', live: true, consent: true }, token)
    assert.equal(other.world.minji.facts.length, 0)
    await post({ action: 'enter', revision: 0, id }, token)
    assert.equal((await post(speak, token)).error, 'request')
    const paid = await post({ ...speak, confirm: true }, token)
    assert.equal(calls, 1)
    const cleared = await post({ action: 'erase', revision: paid.revision }, token)
    assert.equal(cleared.budget.monthCost, 60000)
    assert.equal(cleared.world.minji.visits, 0)
    const demo = await post({ action: 'mode' }, token)
    assert.equal(demo.world.minji.facts[0].value, '클라리넷')
    const oldToken = (await post({ action: 'hello' })).token
    await post({ action: 'enter', revision: demo.revision, id }, oldToken)
    await post({ action: 'enter', revision: demo.revision, id }, token)
    await post({ action: 'forget', id, kind: 'hobby', revision: demo.revision }, token)
    assert.equal((await post({ ...speak, revision: demo.revision }, oldToken)).error, 'stale')
    assert.ok(!readFileSync(join(dir, 'demo.db')).includes('클라리넷'))
    assert.ok(!readFileSync(join(dir, 'live.db')).includes(speak.text))
  } finally {
    app.close()
  }
})
test('only relevant facts for this prompt', () => {
  const p = fresh(),
    v = enter('minji', p, 20)
  p.facts = [
    { day: 3, kind: 'hobby', value: '기타' },
    { day: 4, kind: 'cheer', value: '시험 응원' },
  ]
  assert.equal(context(v, p, '커피 한 잔 주세요').facts.length, 0)
  p.off = true
  assert.deepEqual(context(v, p, '시험은 어땠어요?').facts, [])
})

test('a rival origin cannot bootstrap with a forged host and a missing price fails closed', async () => {
  const app = local({ ...config, model: 'unknown' }, fixture(), fixture(), async () => {
    throw Error('unexpected call')
  })
  app.listen(0, '127.0.0.1')
  await once(app, 'listening')
  try {
    const { request } = await import('node:http')
    const port = (app.address() as { port: number }).port
    const code = await new Promise((resolve, reject) => {
      const req = request(
        {
          host: '127.0.0.1',
          port,
          method: 'POST',
          path: '/api',
          headers: { Host: 'evil.invalid', Origin: 'http://127.0.0.1:' + port },
        },
        (res) => {
          res.resume()
          resolve(res.statusCode)
        },
      )
      req.on('error', reject)
      req.end()
    })
    assert.equal(code, 403)
    const ledger = new Ledger(':memory:')
    await assert.rejects(
      respond(
        enter('minji', fresh(), 10),
        fresh(),
        '안녕하세요',
        true,
        { ...config, model: 'unknown' },
        ledger,
        '',
        async () => fake(),
      ),
      /price/,
    )
    ledger.db.close()
  } finally {
    app.close()
  }
})
