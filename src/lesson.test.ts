import {expect,it} from 'vitest'
import {start,play,jamo,accept} from './lesson.ts'
it('maps all positions and finishes without penalty',()=>{
  expect(new Set(Object.values(jamo)).size).toBe(26)
  expect(start().queue.map(k=>jamo[k]).join('')).toBe('ㅏㅓㅗㅜㅣㅡ')
  const s=start().queue.reduce((s,k)=>play(s,'Key'+k),start())
  expect(s.queue).toEqual([])
  expect(s.hits).toBe(6)
})
it('retries a missed target once and then stops',()=>{
  const s=[...'AAKJHNLMAK'].reduce((s,k)=>play(s,'Key'+k),start())
  expect(s.missed).toEqual(['K'])
  expect(s.hits).toBe(7)
  expect(play(s,'KeyK')).toBe(s)
})
it('ignores IME and shortcuts',()=>{
  for(const e of [{isComposing:true},{keyCode:229},{repeat:true},{ctrlKey:true},{shiftKey:true}]){
    expect(accept(e as KeyboardEvent)).toBe(false)
  }
  const s=start()
  expect(play(s,'Enter')).toBe(s)
})
