import {expect,it} from 'vitest'
import {answer,begin,proceed} from './session.ts'
import {sets} from './words.ts'
import {toKeys} from './hangul.ts'

it('accepts NFC equivalents only once',()=>{
  const s=answer(begin(sets[0]),' 나무 ',false)
  expect(s.correct).toBe(true)
  expect(answer(s,'남',false)).toBe(s)
  expect(proceed(s).queue[0].ko).toBe('가방')
})
it('ignores blank and composing text, including a complete-looking word',()=>{
  const s=begin(sets[0])
  for(const text of ['ㄴ','나','남','나무']) expect(answer(s,text,true)).toBe(s)
  expect(answer(s,'  ',false)).toBe(s)
  expect(proceed(s)).toBe(s)
})
it('reviews only missed words once and records unresolved words',()=>{
  let s=begin(sets[0])
  for(const text of ['남','가방','한국','바다','우유']) s=proceed(answer(s,text,false))
  expect(s.review).toBe(true)
  expect(s.queue.map(w=>w.ko)).toEqual(['나무','한국어'])
  s=proceed(answer(s,'나무',false))
  s=proceed(answer(s,'한국',false))
  expect(s.remaining.map(w=>w.ko)).toEqual(['한국어'])
  expect(s.queue).toHaveLength(0)
  expect(answer(s,'한국어',false)).toBe(s)
})
it('provides unshifted guides and completes both sets without mandatory review',()=>{
  for(const words of sets){
    expect(words).toHaveLength(5)
    let s=begin(words)
    for(const w of words){
      expect(toKeys(w.ko)).toMatch(/^[a-z]+$/)
      s=proceed(answer(s,w.ko,false))
    }
    expect(s.queue).toHaveLength(0)
    expect(s.review).toBe(false)
  }
})
