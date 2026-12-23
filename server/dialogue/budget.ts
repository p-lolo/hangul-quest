import { DatabaseSync } from 'node:sqlite'
import { jst } from '../../src/world/people.ts'

// Integer nano-USD per token, standard tier. Sources in docs/dialogue/README.md.
export const prices: Record<string, number[]> = {
  'gpt-4.1-mini': [400, 100, 1600],
  'gpt-4.1-nano': [100, 25, 400],
}
export const maxOutput = 640
export type Usage = {
  input_tokens: number
  output_tokens: number
  input_tokens_details: { cached_tokens: number }
}
export function amount(model: string, input: number, cached: number, output: number) {
  if (!Object.hasOwn(prices, model)) throw Error('price')
  const [a, b, c] = prices[model]
  return (input - cached) * a + cached * b + output * c
}
export class Ledger {
  db: DatabaseSync
  limit: number
  constructor(path: string, limit = 5) {
    this.limit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit * 1e9) : 0
    this.db = new DatabaseSync(path)
    this.db.exec(`PRAGMA busy_timeout=2000;
      CREATE TABLE IF NOT EXISTS calls(id TEXT PRIMARY KEY, day TEXT, model TEXT, feature TEXT, cost INTEGER, input INTEGER, cached INTEGER, output INTEGER)`)
  }
  summary(day = jst()) {
    const month = day.slice(0, 7)
    const data = this.db
      .prepare(
        `SELECT coalesce(sum(cost),0) monthCost,coalesce(sum(iif(day=?,cost,0)),0) dayCost,
      count(*) FILTER(WHERE input IS NULL) pending FROM calls WHERE substr(day,1,7)=?`,
      )
      .get(day, month)!
    const breakdown = this.db
      .prepare(
        `SELECT feature,model,count(*) requests,sum(cost) cost,
      coalesce(sum(input),0) input,coalesce(sum(cached),0) cached,coalesce(sum(output),0) output
      FROM calls WHERE substr(day,1,7)=? GROUP BY feature,model`,
      )
      .all(month)
      .map((r) => ({
        model: String(r.model),
        feature: String(r.feature),
        requests: Number(r.requests),
        cost: Number(r.cost),
        input: Number(r.input),
        cached: Number(r.cached),
        output: Number(r.output),
      }))
    return {
      month,
      breakdown,
      limit: this.limit,
      monthCost: Number(data.monthCost),
      dayCost: Number(data.dayCost),
      pending: Number(data.pending),
    }
  }
  reserve(id: string, model: string, bytes: number, day = jst()) {
    if (bytes > 8192) throw Error('size')
    // A byte upper bound for text plus framing/schema overhead. Never assume a cache hit.
    const cost = amount(model, bytes + 4096, 0, maxOutput)
    this.db.exec('BEGIN IMMEDIATE')
    try {
      if (this.summary(day).monthCost + cost > this.limit) throw Error('budget')
      this.db.prepare("INSERT INTO calls VALUES(?,?,?,'dialogue',?,NULL,NULL,NULL)").run(id, day, model, cost)
      this.db.exec('COMMIT')
    } catch (e) {
      this.db.exec('ROLLBACK')
      throw e
    }
  }
  settle(id: string, model: string, usage: Usage) {
    const input = usage?.input_tokens,
      output = usage?.output_tokens,
      cached = usage?.input_tokens_details?.cached_tokens
    if (![input, output, cached].every((n) => Number.isSafeInteger(n) && n >= 0 && n < 1e6) || cached > input)
      throw Error('invalid')
    this.db
      .prepare('UPDATE calls SET cost=?,input=?,cached=?,output=? WHERE id=? AND model=? AND input IS NULL')
      .run(amount(model, input, cached, output), input, cached, output, id, model)
  }
}
