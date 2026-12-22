import {afterEach,expect,it,vi} from 'vitest'
import {categories,vocabulary} from './vocabulary.ts'
import {all,candidates,coursePool,courses,deck,defaults,glyph,presets,restore,save,type Settings} from './questions.ts'
import {toKeys} from './hangul.ts'
import {fingers} from './lesson.ts'
import {Run} from './run.ts'

it('has 250 unique NFC entries with valid Korean and translations',()=>{
  expect(categories.map(category=>vocabulary.filter(w=>w.category===category).length))
    .toEqual([20,30,30,30,30,40,30,20,20])
  expect(vocabulary.length).toBe(250)
  for(const field of ['ko','id'] as const) expect(new Set(vocabulary.map(w=>w[field])).size).toBe(250)
  for(const w of vocabulary){
    expect(w.ko).toMatch(/^[가-힣]+$/)
    expect(w.ko.normalize()).toBe(w.ko)
    expect(toKeys(w.ko)).toMatch(/^[a-zA-Z]+$/)
    expect(w.ja).toBeTruthy()
    expect([1,2,3]).toContain(w.difficulty)
  }
})
it('filters vocabulary by category and typing difficulty',()=>{
  const food=candidates({...presets['初級単語10問'],category:categories[2]})
  expect(food).toContain('물')
  expect(food).not.toContain('딸기')
  expect(food).not.toContain('집')
  expect(candidates({...presets['初級単語10問'],category:categories[2],difficulty:3})).toHaveLength(30)
})
it('introduces single keys before assembly',()=>{
  const learned=new Set<string>()
  for(const [,list] of courses) for(const question of list){
    if(toKeys(question).length===1) learned.add(question)
    for(const key of toKeys(question)){
      expect(learned.has(glyph(key))).toBe(true)
      expect(fingers[key.toUpperCase()]).toBeTruthy()
    }
  }
  expect(learned).toEqual(new Set(all))
  expect(learned.size).toBe(33)
  expect(coursePool(12,true)).toEqual(expect.arrayContaining(['까','과','읽']))
  expect(coursePool(0,true)).not.toContain('ㄲ')
})
const custom:Settings={...defaults,range:'カスタム'}
it('restricts every key including both parts of compounds',()=>{
  expect(candidates(custom).sort()).toEqual(['ㅓ','ㅗ'])
  expect(candidates({...custom,difficulty:3})).toHaveLength(8)
  const s:Settings={...custom,selected:'ㅇㅣㄹㄱ',target:'パッチム',difficulty:3}
  expect(candidates(s)).toContain('읽')
  expect(candidates({...s,difficulty:2})).not.toContain('읽')
  for(const q of candidates(s)) expect(toKeys(q)).toMatch(/^[dlfr]+$/)
  expect(candidates({...s,target:'音節',selected:'ㄱㅗㅏ'}).sort()).toEqual(['가','고','과'])
  expect(candidates({...s,target:'音節',selected:'ㄲㅏ'})).toEqual(['까'])
  expect(candidates({...s,range:'全範囲'})).toHaveLength(19*21*27)
})
it('handles empty and singleton pools',()=>{
  expect(candidates({...custom,target:'子音'})).toEqual([])
  expect(()=>deck([])).toThrow()
  const draw=deck(['ㅓ'])
  expect([draw(),draw()]).toEqual(['ㅓ','ㅓ'])
})
it('shuffles, covers every item and avoids boundary repeats',()=>{
  const a=['a','b','c']
  const draw=deck(a,()=>0)
  expect(draw()).not.toBe(deck(a,()=>0.99)())
  const list=Array.from({length:3000},draw)
  expect(list.every((c,i)=>c!==list[i-1])).toBe(true)
  expect(new Set(list.slice(2,5))).toEqual(new Set(a))
})
afterEach(()=>vi.unstubAllGlobals())
it('round trips settings, rejects old and damaged data and tolerates denied storage',()=>{
  let value=''
  vi.stubGlobal('localStorage',{getItem:()=>value,setItem:(_:string,v:string)=>value=v})
  save(custom)
  expect(restore()).toEqual(custom)
  for(value of ['{','null','{}',JSON.stringify({...custom,minutes:-2}),JSON.stringify({...custom,selected:'A'})])
    expect(restore()).toBeNull()
  vi.stubGlobal('localStorage',undefined)
  save(custom)
  expect(restore()).toBeNull()
})
function start(pool=['읽'],settings:Settings={...defaults,count:1}){
  return new Run({pool,settings,name:'test'},0)
}
it('retains partial input, reports actual accuracy, finishes and restarts',()=>{
  const r=start()
  for(const k of 'dlxxfr') r.press(k,1000)
  expect(r.completed).toBe(1)
  expect(r.finish).toBeTruthy()
  expect([...r.missed]).toEqual(['읽'])
  expect([...r.keys]).toEqual(['ㄹ'])
  expect(r.accuracy).toBe('66.7%')
  expect(r.best).toBe(2)
  expect(r.speed).toBe(360)
  expect(new Run(r.plan,0).completed).toBe(0)
})
it('excludes pauses and enforces the timer even between ticks',()=>{
  const r=start(['ㄱ'],{...defaults,minutes:1})
  r.pause(5000)
  r.press('r',60000)
  r.pause(65000)
  r.press('r',119999)
  r.press('r',120000)
  expect(r.completed).toBe(1)
  expect(r.finish).toBe('時間終了')
  expect(r.elapsed).toBe(60000)
})
it('stops an unbounded run with only unique mistakes',()=>{
  const r=start(['ㄱ'],presets['エンドレス'])
  for(let i=0;i<5000;i++){r.press('x',i);r.press('r',i)}
  expect(r.completed).toBe(5000)
  expect(r.missed.size).toBe(1)
  expect(r.finish).toBe('')
  r.stop(6000)
  r.press('r',7000)
  expect(r.completed).toBe(5000)
  expect(r.elapsed).toBe(6000)
})
it('counts only explicit first submissions',()=>{
  const r=start(['나무'],presets['初級単語10問'])
  r.answer('나',true,10)
  r.answer('나',false,20)
  r.answer('나무',false,30)
  r.proceed(40)
  r.answer('나무',false,50)
  expect(r.completed).toBe(2)
  expect(r.accuracy).toBe('50.0%')
})
