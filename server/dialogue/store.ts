import { DatabaseSync } from 'node:sqlite'
import { fresh, ids, today, type Person, type Id } from '../../src/world/people.ts'
export function blank() {
  return { minji: fresh(), jihun: fresh(), seongho: fresh(), offset: 0 }
}
export type World = ReturnType<typeof blank>
export class Archive {
  db?: DatabaseSync
  state = blank()
  revision = 0
  constructor(path: string) {
    try {
      this.db = new DatabaseSync(path)
      this.saved = true
      this.db.exec(
        'PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS world(id INTEGER PRIMARY KEY, json TEXT)',
      )
      const row = this.db.prepare('SELECT json FROM world WHERE id=1').get()
      if (row) {
        const value = JSON.parse(String(row.json))
        if (!Number.isSafeInteger(value.offset) || !ids.every((i) => Array.isArray(value[i].facts)))
          throw Error()
        this.state = value
      }
    } catch {
      this.saved = false
      this.db?.close()
      this.db = undefined
    }
  }
  day() {
    return today() + this.state.offset
  }
  put(id: Id, p: Person, requireSave = false) {
    this.write({ ...this.state, [id]: p }, requireSave)
  }
  saved = false
  write(world: World, requireSave = false) {
    if (requireSave && !this.db) throw Error('storage')
    try {
      this.db?.prepare('INSERT OR REPLACE INTO world VALUES(1,?)').run(JSON.stringify(world))
    } catch {
      this.saved = false
      if (requireSave) throw Error('storage')
      this.revision++
      this.state = world
      return
    }
    this.saved = !!this.db
    this.revision++
    this.state = world
  }
}
