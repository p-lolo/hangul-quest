import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, rank } from '../../src/world/people.ts'
import { enter, react, advance } from '../../src/world/game.ts'
test('Minji remembers only approved facts and reports her exam after the visit', () => {
  const p = fresh()
  let v = enter('minji', p, 10)
  const reply = (text: string) => {
    const out = react(v, p, text)
    advance(p, out)
    v = out.visit
    if (out.candidate) p.facts.push(out.candidate)
    return v.line[0]
  }
  reply('커피 한 잔 주세요')
  reply('제 취미는 클라리넷이에요')
  assert.match(reply('시험은 어땠어요?'), /아직/)
  reply('힘내세요!')
  reply('내일 또 올게요')
  assert.equal(rank(p), '顔見知り')
  v = enter('minji', p, 11)
  assert.match(v.line[0], /약속.*클라리넷/)
  assert.match(reply('시험은 어땠어요?'), /합격.*응원/)
  assert.equal(rank(p), '常連')
  p.facts = []
  assert.doesNotMatch(enter('minji', p, 12).line[0], /클라리넷/)
})

import { Archive } from '../../server/dialogue/store.ts'
test('write refusal cannot silently undo a deletion, play stays available', () => {
  const db = new Archive(':memory:')
  const first = fresh()
  first.facts = [{ kind: 'hobby', day: 10, value: '기타' }]
  db.put('minji', first)
  db.db!.exec('PRAGMA query_only=1')
  assert.throws(() => db.put('minji', fresh(), true), /storage/)
  assert.equal(db.state.minji.facts.length, 1)
  db.put('jihun', fresh())
  assert.equal(db.saved, false)
  db.db!.exec('PRAGMA query_only=0')
  db.put('minji', fresh(), true)
  assert.equal(db.state.minji.facts.length, 0)
  db.db!.close()
})

test('chicken orders require correct items and distinguish amounts, changes and negation', () => {
  function order(...lines: string[]) {
    const p = fresh()
    let v = enter('seongho', p, 1)
    for (const text of lines) v = react(v, p, text).visit
    return v.done.slice(0, 2)
  }
  for (const line of [
    '맥주 두 병하고 치킨 하나 주세요',
    '치킨 한 마리랑 맥주 2병이요',
    '맥주 두 병에 치킨 하나만 주세요',
  ]) {
    assert.deepEqual(order(line), [true, true], line)
  }
  assert.deepEqual(order('맥주 두 병이요'), [true, false])
  assert.deepEqual(order('맥주 주세요', '두 병이요', '치킨 하나'), [true, true])
  assert.deepEqual(order('맥주 두 병이요', '맥주 말고 치킨 하나 주세요'), [false, true])
  assert.deepEqual(order('맥주 두 병이요', '맥주 취소해 주세요'), [false, false])
  assert.deepEqual(order('맥주 두 잔하고 치킨 하나 주세요'), [false, true])
  assert.deepEqual(order('맥주 한 병 말고 두 병 주세요'), [true, false])
  for (const line of [
    '소주 두 병',
    '맥주 주세요',
    '맥주 두 병 안 먹어요',
    '맥주 두 병은 없어요',
    '맥주 두 병이랑 맥주 한 병',
    '생맥주 두 병',
    '맥주 두 병은 품절이에요',
    '아무거나',
  ]) {
    assert.deepEqual(order(line), [false, false], line)
  }
})
test('free answers are received without guessing personal facts', () => {
  const p = fresh(),
    v = enter('minji', p, 1)
  for (const t of ['제 취미는 종이접기예요', '취미가 없어요']) {
    const r = react(v, p, t)
    assert.equal(r.understood, true)
    assert.equal(r.candidate, undefined)
  }
  assert.equal(react(v, p, '제 전화번호는 010-0000-0000이에요').candidate, undefined)
  assert.match(react(v, p, '클라리넷을 불어요').visit.line[0], /클라리넷이요/)
})

import { hints } from '../../src/dialogue/hints.ts'
import { ids } from '../../src/world/people.ts'
test('all three stories and the next chapter can be played through with the displayed grammar', () => {
  for (const id of ids) {
    const p = fresh()
    for (let day = 10; day <= 14; day++) {
      let v = enter(id, p, day)
      for (let i = 0; i < 5 && !v.done.every(Boolean); i++) {
        const example = hints[v.ask][4]
        const r = react(v, p, example)
        assert.equal(r.understood, true, id + ' / ' + day + ' / ' + example)
        advance(p, r)
        v = r.visit
      }
      assert.ok(v.done.every(Boolean), id + ' / ' + day + ' / ' + v.ask)
    }
    assert.equal(rank(p), '友達')
    assert.equal(p.stage, 4)
  }
})
test('a greeting is not a relationship milestone and time cannot reverse', () => {
  for (const id of ids) {
    const p = fresh()
    for (let day = 1; day < 12; day++) {
      let v = enter(id, p, day)
      for (let i = 0; i < 10; i++) {
        const r = react(v, p, '안녕하세요')
        advance(p, r)
        v = r.visit
        assert.ok(v.line[0].length < 50)
      }
    }
    assert.equal(rank(p), '初対面')
  }
  const p = { ...fresh(), start: 1, last: 1 }
  const v = enter('minji', p, 2)
  for (const text of ['힘내세요', '클라리넷이요', '커피 주세요']) {
    assert.doesNotMatch(react(v, p, text).visit.line[0], /내일.*시험/)
  }
  assert.equal(react(v, p, '모르겠어요').understood, false)
})
