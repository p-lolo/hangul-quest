import {it,expect,vi,afterEach} from 'vitest'
import {Guided,split} from './guided.ts'
import {airport} from './travel.ts'
import {route,courseFor} from './route.ts'
import {allClear,blank,stars,open,earned,advice,grade,resume,update,loadBook,persist,cleared} from './progress.ts'

const score=(right:number,crown=false)=>({right,total:10000,crown})
it.each([[8999,1],[9000,2],[9699,2],[9700,3],[10000,3]])('scores %i first hits without rounding', (right,n)=>{
  expect(stars(score(right))).toBe(n)
})
it('counts each failed position once, ignores a stopped game and requires zero hints',()=>{
  for(const usedHint of [true,false]) for(const wrong of [true,false]){
    const run=new Guided(airport)
    run.usedHint=usedHint
    if(wrong) for(let n=0;n<20;n++) run.press('x')
    run.done=true
    expect(grade(run)).toBeNull()
    run.done=false
    while(!run.done) run.press(run.expected)
    expect(grade(run)).toEqual({right:wrong?62:63,total:63,crown:!usedHint&&!wrong})
  }
})
it('requires four clears, 8 stars and a boss, then 10 local stars without forcing a boss replay',()=>{
  let b=blank()
  b[0]=b[1]=b[2]=score(9900)
  expect(open(b,4)).toBe(false)
  b[1]=score(9000)
  b[2]=b[3]=score(7000)
  expect(open(b,4)).toBe(false)
  expect(advice(b,0).message).toContain('あと★1。1-3で90%')
  b=update(b,2,score(9000))
  expect(open(b,4)).toBe(true)
  b=update(b,4,score(7000))
  expect(earned(b,0)).toBe(9)
  expect(open(b,5)).toBe(false)
  b=update(b,3,score(9000))
  expect(open(b,5)).toBe(true)
  expect(resume(b)).toBe(5)
  for(let i=5;i<9;i++) b=update(b,i,score(7000))
  expect(open(b,9)).toBe(false)
  expect(earned(b,1)).toBe(4)
})
it('never loses crowns or unlocks and ends even when the last star comes from a normal stage',()=>{
  let b=blank()
  for(let i=0;i<15;i++){
    expect(resume(b)).toBe(i)
    b=update(b,i,i===14?score(1):score(9000))
  }
  expect(cleared(b)).toBe(false)
  b=update(b,12,score(10000,true))
  b=update(b,12,score(8000))
  expect(cleared(b)).toBe(true)
  expect(b[12]).toEqual(score(10000,true))
  expect(earned(b,2)).toBe(10)
})
it('defines distinct playable pools, correct quotas and a fixed first course',()=>{
  expect(route).toHaveLength(100)
  expect(courseFor(0,true).items).toEqual(airport.items)
  route.forEach((s,i)=>{
    const pool=[...s.words,...s.lines]
    expect(new Set(pool.map(p=>p.ko)).size).toBe(pool.length)
    for(const p of pool) expect(split(p.ko).code).toMatch(/^[A-Za-z ]+$/)
    const c=courseFor(i,false)
    expect(c.items.length).toBe(i%5===4?8:5)
    expect(new Set(c.items).size).toBe(c.count)
    expect(c.items.filter(p=>s.lines.includes(p))).toHaveLength(s.lineCount)
    expect(courseFor(i,false,c).items).not.toEqual(c.items)
  })
})
afterEach(()=>vi.unstubAllGlobals())
it('recovers from missing and damaged records and tolerates denied storage',()=>{
  let raw=''
  vi.stubGlobal('localStorage',{getItem:()=>raw,setItem:(_:string,v:string)=>raw=v})
  const b=update(blank(),0,score(10000,true))
  expect(persist(b)).toBe(true)
  expect(loadBook()).toEqual(b)
  for(raw of ['','{','null','{}','{"version":1,"best":[{"right":5,"total":0}]}'])
    expect(loadBook()).toEqual(blank())
  vi.stubGlobal('localStorage',undefined)
  expect(persist(b)).toBe(false)
  expect(loadBook()).toEqual(blank())
})

it('does not replace a damaged or future save, or lose independent branch updates',()=>{
  let raw=''
  vi.stubGlobal('localStorage',{getItem:()=>raw,setItem:(_:string,v:string)=>raw=v})
  const chapter=blank().fill(score(9700),0,15)
  for(const damaged of ['{','{"version":2,"best":[]}','{"version":1,"best":[null,{}]}']){
    raw=damaged
    expect(persist(chapter)).toBe(false)
    expect(raw).toBe(damaged)
  }
  raw=JSON.stringify({version:1,best:chapter.slice(0,15)})
  expect(loadBook()).toEqual(chapter)
  for(const stage of [50,45,15])expect(persist(update(chapter,stage,score(9900)))).toBe(true)
  const combined=loadBook()
  for(const stage of [50,45,15])expect(combined[stage]).toEqual(score(9900))
  expect([1,2,3].map(line=>resume(combined,line))).toEqual([16,46,51])
  expect(open(combined,20)).toBe(false)
})

it.each([[9,55,75],[10,75,55]])('advances only route %i after a legacy boss gains the tenth star',(city,next,other)=>{
  const b=blank().fill(score(9700),0,15)
  b.fill(score(9000),city*5,city*5+4)
  b[city*5+4]=score(8000)
  expect(open(b,next)).toBe(false)
  const won=update(b,city*5,score(9700))
  expect(open(won,next)).toBe(true)
  expect(open(won,other)).toBe(false)
})

it('keeps the 55 legacy results, joins independent replays and reaches both new termini',()=>{
  const best=Array(55).fill(score(10000,true))
  let raw=JSON.stringify({version:1,best})
  vi.stubGlobal('localStorage',{getItem:()=>raw,setItem:(_:string,v:string)=>raw=v})
  const old=loadBook()
  expect(old.slice(0,55)).toEqual(best)
  expect(old.slice(55)).toEqual(Array(45).fill(null))
  expect([2,3].map(n=>resume(old,n))).toEqual([55,75])
  expect(allClear(old)).toBe(false)
  for(const [first,end] of [[75,100],[55,75]]){
    let tab=old
    for(let i=first;i<end;i++)tab=update(tab,i,score(10000,true))
    expect(persist(tab)).toBe(true)
  }
  const full=loadBook()
  expect(allClear(full)).toBe(true)
  expect(full.filter(b=>b?.crown)).toHaveLength(100)
  expect([2,3].map(n=>resume(full,n))).toEqual([74,99])
  expect(full.reduce((a,b)=>a+stars(b),0)).toBe(300)
})
