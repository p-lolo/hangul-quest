import type { Fact } from '../world/people.ts'
import type { Visit } from '../world/game.ts'
import type { World } from '../../server/dialogue/store.ts'
import type { Ledger } from '../../server/dialogue/budget.ts'
export type View = {
  token: string
  live: boolean
  available: boolean
  model: string
  world: World
  day: number
  budget: ReturnType<Ledger['summary']> | null
  saved: boolean
  visit?: Visit
  revision: number
  candidate?: Fact
  note?: string
  understood?: boolean
  hint?: string
}
