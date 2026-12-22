import {expect,it,vi,afterEach} from 'vitest'
import {visit,firstClear,souvenir,topStage,diary,passportPrefix} from './passport.ts'
import type {RecordBook} from './progress.ts'
import {HistoryRun,type Entry,clearHistory,exportHistory,importHistory,previewHistory,readHistory} from './history.ts'
import {localDay} from './trends.ts'
import {split} from './guided.ts'
import {route} from './route.ts'
import {Tutor} from './learning.ts'
import {ScoreRun} from './adventureScore.ts'

const book:RecordBook=Array(55).fill(null)
const star=(right:number,crown=false)=>({right,total:100,crown})
function store(){
  const data=new Map<string,string>()
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>data.set(k,v),
    removeItem:(k:string)=>data.delete(k),
    get length(){return data.size},
    key:(i:number)=>[...data.keys()][i]??null
  })
  return data
}
afterEach(()=>{
  vi.unstubAllGlobals()
  vi.useRealTimers()
})
it('keeps a visit on an abandoned run and unlocks the picture at nine stars on the first boss win',()=>{
  const data=store(),b=book.slice()
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026,9,21,23,58))
  expect(souvenir(10,b).level).toBe(0)
  expect(visit(10,b)).toBe(true)
  expect(souvenir(10,b)).toMatchObject({day:'2026-10-21',level:1,won:false})
  b.fill(star(91),50,54)
  vi.setSystemTime(new Date(2026,9,22,0,1))
  expect(firstClear(10,b)).toBe(true)
  b[54]=star(65)
  expect(souvenir(10,b)).toMatchObject({level:2,won:true,stars:9})
  vi.setSystemTime(new Date(2026,9,23,19))
  visit(10,b)
  firstClear(10,b)
  clearHistory()
  expect(data.size).toBe(2)
  expect(souvenir(10,b)).toMatchObject({day:'2026-10-21',clearDay:'2026-10-22'})
  expect(souvenir(9,b).level).toBe(0)
})
it('grants retroactive stamps without creating dates and gives priority to crowns',()=>{
  const data=store(),b=book.slice()
  b.fill(star(98),0,15)
  visit(0,b)
  firstClear(0,b)
  expect(souvenir(0,b)).toMatchObject({level:3,stars:15,day:undefined,clearDay:undefined})
  b.fill(star(100,true),0,5)
  expect(souvenir(0,b)).toMatchObject({level:4,stars:15,crowns:5})
  expect(data.size).toBe(0)
})
it('preserves a date from another tab and damaged data, degrades safely without storage',()=>{
  const data=store()
  data.set(passportPrefix+'2.visit','2025-02-30')
  expect(visit(2,book)).toBe(false)
  expect(data.get(passportPrefix+'2.visit')).toBe('2025-02-30')
  expect(souvenir(2,book).day).toBeUndefined()
  data.set(passportPrefix+'1.visit','2025-02-28')
  visit(1,book)
  expect(souvenir(1,book).day).toBe('2025-02-28')
  visit(0,book)
  expect(souvenir(0,book).day).toBe(localDay())
  vi.stubGlobal('localStorage',{getItem:()=>null,setItem:()=>{throw Error('full')}})
  expect(visit(4,book)).toBe(false)
  expect(firstClear(4,book)).toBe(false)
  vi.stubGlobal('localStorage',undefined)
  expect(souvenir(0,book.slice().fill(star(91))).level).toBe(2)
})
it('uses the best actual rate and distinguishes zero points from an unplayed difficulty',()=>{
  const row=(stage:number,points:number,max:number,difficulty='Easy')=>({
    kind:'冒険',stage,score:{points,max,version:1,difficulty,rank:points?'SSS':'D'}
  }) as Entry
  const entries=[row(49,100,100),row(50,0,100,'Hard'),row(51,199,200),row(52,100,100),row(54,600,600)]
  expect(topStage(entries,10,'Easy')?.stage).toBe(52)
  expect(topStage(entries,10,'Hard')).toMatchObject({stage:50,points:0})
  expect(topStage(entries,10,'Normal')).toBeUndefined()
})
it('provides a Korean diary, translation and vocabulary in every city',()=>{
  expect(diary).toHaveLength(11)
  for(const [city,[ko,ja,a,b]] of diary.entries()){
    const lines=route.slice(city*5,city*5+5).flatMap(s=>s.lines)
    expect(lines.some(line=>ko.includes(line.ko.replace(/[?!.]$/,'')))).toBe(true)
    expect(ko).toBe(ko.normalize())
    expect(split(ko).code).toMatch(/^[a-zA-Z ]+$/)
    expect([ja,a,b].every(s=>s.trim())).toBe(true)
  }
})

it('round trips all 165 stage scores and preserves separate records, stamps and dates on learning reset',()=>{
  store()
  const modes=['Easy','Normal','Hard'] as const
  const b=book.slice()
  visit(10,b)
  firstClear(10,b)
  b.fill(star(98),50,55)
  const before=souvenir(10,b)
  for(const difficulty of modes){
    const guide={Easy:1,Normal:7,Hard:6}[difficulty]
    const run=new HistoryRun({kind:'冒険',guide,stage:0,goal:1,pool:['한']})
    const tutor=new Tutor(true)
    const score=new ScoreRun(difficulty)
    run.running(true,0)
    score.running(true,0)
    score.begin(3,0)
    tutor.begin('한',guide,0)
    for(const key of 'gks'){
      run.key(key,true,key==='s')
      tutor.attempt(true,100)
    }
    score.complete(100)
    run.finish(tutor,100,new Date(),score.result())
    expect(run.saved).toBe(true)
  }
  const rows=readHistory().flatMap((source,m)=>route.map((_,stage)=>({
    ...source,stage,id:(m*route.length+stage).toString(16).padStart(32,'0')
  })))
  clearHistory()
  const backup=JSON.stringify({version:1,count:rows.length,entries:rows})
  expect(importHistory(backup)).toBe(165)
  const restore=exportHistory()
  expect(previewHistory(restore)).toEqual({add:0,duplicates:165})
  expect(importHistory(restore)).toBe(0)
  const all=readHistory()
  expect(all).toHaveLength(165)
  for(const mode of modes){
    expect(topStage(all,10,mode)).toMatchObject({stage:50,rank:'SSS'})
    expect(topStage(all.filter(e=>e.stage===54),10,mode)).toMatchObject({stage:54,rank:'SSS'})
  }
  clearHistory()
  expect(topStage(readHistory(),10,'Hard')).toBeUndefined()
  expect(souvenir(10,b)).toEqual(before)
})
