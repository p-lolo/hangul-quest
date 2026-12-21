import {expect,it} from 'vitest'
import {decompose,toKeys} from './hangul.ts'
import {accept,advance,fingers,play,stages,start,type State} from './lesson.ts'

it.each([
  ['가','rk'],['나','sk'],['아','dk'],['한','gks'],['과','rhk'],['까','Rk'],
  ['읽','dlfr'],['한국어','gksrnrdj'],['힣','glg'],['한','gks'],['왜','dho'],
  ['값','rkqt'],['ㅒㅖ','OP'],['','']
])('%s → %s',(input,expected)=>expect(toKeys(input)).toBe(expected))

it('separates the final and rejects unsupported input',()=>{
  expect(decompose('한')).toEqual({initial:'ㅎ',vowel:'ㅏ',final:'ㄴ',open:'하'})
  expect(decompose('가').final).toBe('')
  for(const input of ['','한글','A','ㆆ','🙂']) expect(()=>decompose(input)).toThrow(RangeError)
  expect(()=>toKeys('한 글')).toThrow(RangeError)
})

function type(s:State,keys:string) {
  return [...keys].reduce((state,key)=>play(state,'Key'+key),s)
}
it('only advances after completion and teaches all keys first',()=>{
  let s=start()
  expect(advance(s)).toBe(s)
  for(const [i,keys] of ['KJHNLM','RSADG','RKSKAKDKGK','GKS'].entries()) {
    expect(s.stage).toBe(i)
    for(const key of keys) expect(fingers[key]).toBeTruthy()
    s=type(s,keys)
    expect(s.queue).toEqual([])
    expect(s.hits).toBe(stages[i].targets.length)
    s=advance(s)
  }
  expect(s.stage).toBe(3)
})
it('holds the current component, retries the entire syllable once and resets',()=>{
  const partial=type(start(3),'GAA')
  expect(partial.offset).toBe(1)
  expect(partial.hits).toBe(0)
  expect(partial.missed).toEqual(['GKS'])
  const review=type(partial,'KS')
  expect(review.retry).toBe(true)
  expect(review.offset).toBe(0)
  expect(type(review,'GKAS').queue).toEqual([])
  expect(start(3)).toMatchObject({offset:0,hits:0,retry:false,missed:[],wrong:false})
})
it('compares only confused vowels and ignores modifiers',()=>{
  expect(type(start(),'KH').contrast).toBe(true)
  expect(type(start(),'KJJ').contrast).toBe(true)
  expect(type(start(),'KA').contrast).toBe(false)
  expect(accept({altKey:true})).toBe(false)
  expect(accept({metaKey:true})).toBe(false)
})
