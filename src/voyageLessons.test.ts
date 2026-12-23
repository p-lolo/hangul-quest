import {afterEach,expect,it,vi} from 'vitest'
import {cities,code,courseFor,route} from './route.ts'
import {Guided,partial,split,type Course} from './guided.ts'
import {toKeys} from './hangul.ts'
import {HistoryRun,readHistory,exportHistory,importHistory,clearHistory,bestFor} from './history.ts'
import {Tutor} from './learning.ts'
import {ScoreRun} from './adventureScore.ts'

afterEach(()=>{
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('keeps the original IDs and supplies four scenes plus a review in each new area',()=>{
  expect(cities.map(c=>c.ko)).toEqual(['인천공항','서울역','명동','광장시장','성수','경복궁','홍대','강남','한강','편의점','수원','치킨집','호텔','노래방','지하철','대전','전주','경주','부산','제주도'])
  expect(route).toHaveLength(100)
  expect([0,14,15,44,45,50,54].map(code)).toEqual(['1-1','3-5','4-1','9-5','10-1','11-1','11-5'])
  for(const [i,s] of route.entries()){
    if(i>=15){
      expect(s.intro?.trim()).toBeTruthy()
      expect(s.ending?.trim()).toBeTruthy()
      expect(s.lineCount).toBe([1,1,2,3,4][i%5])
      if(i%5===4)expect(s.name).toBe(cities[Math.floor(i/5)].enemy+'戦')
    }
    expect(s.words.length).toBeGreaterThan(s.count-s.lineCount)
    expect(s.lines.length).toBeGreaterThan(s.lineCount)
    const pool=[...s.words,...s.lines]
    expect(new Set(pool.map(p=>p.ko)).size).toBe(pool.length)
    expect(new Set(pool.map(p=>p.id)).size).toBe(pool.length)
    for(const p of pool){
      expect(p.ja.trim()).toBeTruthy()
      expect(p.ko).toMatch(/^[가-힣]+(?: [가-힣]+)*[.?!]?$/)
      expect(p.ko).toBe(p.ko.normalize('NFC'))
      const line=split(p.ko)
      expect(split(p.ko.normalize('NFD')).code).toBe(line.code)
      expect(line.code).toMatch(/^[A-Za-z ]+$/)
      expect(line.ends.size).toBe(p.ko.replace(/[^가-힣]/g,'').length)
      for(const part of line.words.flat()){
        if(!part.keys.trim())continue
        expect(part.keys).toBe(toKeys(part.char))
        expect(partial(part.char,part.keys.length)).toBe(part.char)
      }
    }
  }
})

// Keep each batch small even under parallel browser tests on two-core runners.
const batches=Array.from({length:Math.ceil(route.length/20)},(_,n)=>n*20)
it.each(batches)('rotates opening words and covers each boss scene, batch starting at %i',start=>{
  let seed=20261223+start
  vi.spyOn(Math,'random').mockImplementation(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32))
  for(let i=start;i<Math.min(start+20,route.length);i++){
    const s=route[i]
    const counts=new Map([...s.words,...s.lines].map(p=>[p,0]))
    let prior:Course|undefined
    const runs=600
    for(let r=0;r<runs;r++){
      const course=courseFor(i,false,prior)
      const {items}=course
      if(items[0]===prior?.items[0]||new Set(items).size!==course.count)
        throw Error('Repeated item at '+code(i))
      if(i>=15&&i%5===4){
        for(const scene of route.slice(i-4,i)){
          if(!items.some(p=>scene.words.includes(p))||!items.some(p=>scene.lines.includes(p)))
            throw Error('Incomplete review at '+code(i))
        }
      }
      for(const p of items)counts.set(p,counts.get(p)!+1)
      prior=course
    }
    for(const [p,n] of counts){
      const expected=runs*(s.words.includes(p)?(s.count-s.lineCount)/s.words.length:s.lineCount/s.lines.length)
      expect(Math.abs(n-expected),code(i)+' '+p.ko).toBeLessThan(expected*.5)
    }
  }
})

it.each(batches)('types, scores and restores all difficulties, batch starting at %i',start=>{
  // Isolate each stage to keep this test independent of the cost of a long journal.
  const store=new Map<string,string>()
  vi.stubGlobal('localStorage',{
    get length(){return store.size},
    key:(n:number)=>[...store.keys()][n],
    getItem:(key:string)=>store.get(key)??null,
    setItem:(key:string,value:string)=>store.set(key,value),
    removeItem:(key:string)=>store.delete(key)
  })
  vi.spyOn(Math,'random').mockReturnValue(.317)
  for(let i=start;i<Math.min(start+20,route.length);i++){
    const s=route[i]
    store.clear()
    const course=courseFor(i,false)
    const pool=[...s.words,...s.lines].map(p=>p.ko)
    const expected=course.items.map(p=>p.ko).join('').replace(/[^가-힣]/g,'').length
    for(const difficulty of ['Easy','Normal','Hard'] as const){
      const guide={Easy:1,Normal:7,Hard:6}[difficulty]
      const game=new Guided(course)
      const score=new ScoreRun(difficulty)
      const record=new HistoryRun({kind:'冒険',stage:i,guide,goal:s.count,pool})
      const tutor=new Tutor()
      let now=0
      score.running(true,now)
      record.running(true,now)
      for(const prompt of course.items){
        for(const {char,keys} of split(prompt.ko).words.flat()){
          if(!keys)continue
          score.begin(keys.trim().length,now)
          tutor.begin(char,guide,now)
          for(const key of keys){
            now+=100
            const event=game.press(key)
            if(!event||event==='miss')throw Error('Incorrect key at '+code(i)+' '+prompt.ko)
            record.key(key,true,event==='finish'||event==='strike')
            tutor.attempt(true,now)
            if(event!=='spark')score.complete(now)
          }
        }
      }
      expect(game.done&&game.hp===0&&game.perfect===s.count).toBe(true)
      record.finish(tutor,now,new Date('2026-12-23T12:00:00Z'),score.result())
      expect(record.saved,code(i)+' '+difficulty).toBe(true)
      expect(record.entry?.recall??record.entry?.fixed).toMatchObject({n:expected,solo:difficulty==='Easy'?0:expected})
    }
    const backup=exportHistory()
    clearHistory()
    expect(importHistory(backup)).toBe(3)
    expect(importHistory(backup)).toBe(0)
    const rows=readHistory()
    for(const d of ['Easy','Normal','Hard'] as const)
      expect(bestFor(rows,i,d)).toMatchObject({rank:'SSS',points:expected*100,max:expected*100})
  }
})

it('uses 360 distinct new prompts and minimizes immediate repeats without changing quotas',()=>{
  const known=new Set(route.slice(0,55).flatMap(s=>[...s.words,...s.lines].map(p=>p.ko)))
  const added=new Set<string>()
  vi.spyOn(Math,'random').mockReturnValue(.325)
  for(let i=55;i<route.length;i++){
    const {words,lines,count,lineCount}=route[i]
    if(i%5!==4){
      expect(words.length+lines.length).toBe(10)
      for(const {ko} of [...words,...lines]){
        expect(known.has(ko)||added.has(ko),ko).toBe(false)
        added.add(ko)
      }
    }
    const first=courseFor(i,false)
    const again=courseFor(i,false,first)
    expect(again.items[0]).not.toBe(first.items[0])
    for(const [pool,n] of [[words,count-lineCount],[lines,lineCount]] as const){
      const picked=again.items.filter(p=>pool.includes(p))
      expect(picked).toHaveLength(n)
      expect(picked.filter(p=>first.items.includes(p))).toHaveLength(Math.max(0,2*n-pool.length))
    }
  }
  expect(added.size).toBe(360)
})
