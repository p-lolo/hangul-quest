import {expect,it} from 'vitest'
import {Guided,split,partial} from './guided.ts'
import {airport,phrases} from './travel.ts'
import {vocabulary} from './vocabulary.ts'

it('accepts only supported original phrases with unique ids and text',()=>{
  expect(phrases).toHaveLength(100)
  expect(new Set(phrases.map(p=>p.category)).size).toBe(7)
  const prompts=[...phrases,...vocabulary]
  for(const field of ['id','ko'] as const) expect(new Set(prompts.map(p=>p[field])).size).toBe(350)
  for(const p of prompts){
    expect(p.ko.normalize()).toBe(p.ko)
    expect(p.ja.trim()).toBeTruthy()
    expect(split(p.ko).code).toMatch(/^[a-zA-Z ]+$/)
  }
})
it('keeps two successive S strokes separate and completes each syllable once',()=>{
  const line=split('안녕하세요'.normalize('NFD'))
  expect(line.code).toBe('dkssudgktpdy')
  expect([...line.ends]).toEqual([3,6,8,10,12])
  expect(line.words[0][1]).toMatchObject({start:3,keys:'sud',char:'녕'})
  expect(split('한 과, 까 읽!').code).toBe('gks rhk Rk dlfr')
})
it('builds the intermediate Korean forms without waiting for the last key',()=>{
  expect([1,2,3].map(i=>partial('한',i))).toEqual(['ㅎ','하','한'])
  expect([1,2,3].map(i=>partial('과',i))).toEqual(['ㄱ','고','과'])
  expect([1,2,3,4].map(i=>partial('읽',i))).toEqual(['ㅇ','이','일','읽'])
  expect(partial('까',1)).toBe('ㄲ')
})
it('retains partial syllables and excludes punctuation from combos',()=>{
  const r=new Guided({items:[{...phrases[0],ko:'까 읽.'}],count:1})
  for(const c of 'rRk dlx') r.press(c)
  expect(r.expected).toBe('f')
  expect(r.combo).toBe(0)
  expect(r.press('f')).toBe('spark')
  expect(r.press('r')).toBe('finish')
  expect(r.perfect).toBe(0)
  expect(r.hits).toBe(7)
  expect([...r.missed.values()][0]).toEqual(new Set([0,5]))
})
it('never lowers HP on mistakes or while paused and finishes on the last stroke',()=>{
  const r=new Guided(airport)
  expect(r.total).toBe(63)
  r.paused=true
  r.press('r')
  expect(r.index).toBe(0)
  r.paused=false
  r.press('a')
  expect(r.hp).toBe(63)
  for(let i=63;i>0;i--){
    expect(r.hp).toBe(i)
    expect(r.done).toBe(false)
    r.press(r.expected)
  }
  r.press('k')
  expect(r.hp).toBe(0)
  expect(r.done).toBe(true)
  expect(r.perfect).toBe(4)
  expect(new Guided(airport).hp).toBe(63)
})
