import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {ScoreRun,type Difficulty} from './adventureScore.ts'
import {HistoryRun,bestFor,clearHistory,exportHistory,historyPrefix,importHistory,previewHistory,readHistory} from './history.ts'
import {Tutor} from './learning.ts'
import {toKeys} from './hangul.ts'

const store=new Map<string,string>()
beforeEach(()=>{
  store.clear()
  vi.stubGlobal('localStorage',{
    get length(){return store.size},
    key:(n:number)=>[...store.keys()][n],
    getItem:(key:string)=>store.get(key)??null,
    setItem:(key:string,value:string)=>store.set(key,value),
    removeItem:(key:string)=>store.delete(key)
  })
})
afterEach(()=>vi.unstubAllGlobals())

const setup={kind:'冒険' as const,stage:0,guide:7,pool:['한','읽'],goal:2}
function play(record:HistoryRun,tutor:Tutor,char:string,level:number,start:number,miss=false){
  tutor.begin(char,level,start)
  const keys=toKeys(char)
  for(let i=0;i<keys.length;i++){
    const last=i===keys.length-1
    if(last&&miss){
      tutor.attempt(false,start+50+i*100)
      record.key('x',false,false)
    }
    record.key(keys[i],true,last)
    tutor.attempt(true,start+100+i*100)
  }
}
function complete(review=false,when=new Date()){
  const record=new HistoryRun({...setup,review})
  const tutor=new Tutor(true)
  record.running(true,0)
  play(record,tutor,'한',7,0)
  play(record,tutor,'읽',7,300,true)
  record.finish(tutor,700,when)
  return record
}

it('takes one immutable snapshot on completion, never on display, and keeps retries separate',()=>{
  const first=complete()
  expect(first.saved).toBe(true)
  expect(first.entry).toMatchObject({completed:2,correct:1,review:false,active:700,guide:7,
    keys:{G:1,K:1,S:1,D:1,L:1,F:1,X:1,R:1},
    recall:{n:2,ok:1,solo:1,help:0,time:200,duration:700,
      groups:{複合パッチム:{n:1,ok:0,recent:'0'},基本子音:{n:2,recent:'11'}}},fixed:null})
  expect([...store.keys()][0]).toBe(historyPrefix+first.entry!.id)
  expect(Object.keys(first.entry!.keys!)).toEqual(['D','F','G','K','L','R','S','X'])
  first.finish()
  first.key('r',true,true)
  expect(readHistory()).toEqual([first.entry])
  const retry=complete(true)
  expect(retry.entry?.review).toBe(true)
  expect(retry.entry?.id).not.toBe(first.entry?.id)
  expect(complete().entry?.id).not.toBe(first.entry?.id)
  expect(readHistory()).toHaveLength(3)
  expect(exportHistory()).not.toMatch(/한|읽|gks|dlfr|初声|中声|終声/)
})

it('does not conflate guide settings, mixed practice or distinct ranges',()=>{
  const record=new HistoryRun(setup)
  const tutor=new Tutor(true)
  play(record,tutor,'한',7,0)
  record.key(' ',true,false)
  record.guide(3)
  play(record,tutor,'읽',3,350)
  record.guide(7)
  record.finish(tutor,800)
  expect(readHistory()[0]).toMatchObject({guide:0,keys:{Space:1},fixed:{n:1,help:1,solo:0},recall:{n:1,help:0,solo:1}})
  const other=(pool:string[],goal=2)=>{
    const r=new HistoryRun({...setup,pool,goal})
    r.key('k',true,true)
    r.finish()
    return r.entry!.scope
  }
  expect(other(['읽','한'])).toBe(record.entry!.scope)
  expect(other(['읽','국'])).not.toBe(record.entry!.scope)
  expect(other(['읽','한'],5)).not.toBe(record.entry!.scope)
})

it('keeps local dates at completion, excludes inactive intervals and never infers IME keystrokes',()=>{
  const ime=new HistoryRun({kind:'単語の冒険',ime:true,stage:0,pool:['나무'],guide:1,goal:1})
  ime.running(true,50)
  ime.running(false,110)
  ime.running(false,190)
  ime.key('r',true,true)
  ime.finish(undefined,240)
  expect(readHistory()).toEqual([])
  ime.running(true,9010)
  ime.running(true,9050)
  ime.answer(false)
  ime.finish(undefined,9110,new Date(2026,11,24,0,1))
  expect(readHistory()[0]).toMatchObject({day:'2026-12-24',active:160,completed:1,correct:0,ime:true,keys:null,fixed:null,recall:null})
})

it('imports only validated new records, rejects conflicting duplicates and leaves other saves untouched',()=>{
  for(const key of ['quest.journey.v1','quest.practice.v1','quest.mastery.v1','quest.options.v1','quest.history.v2.example'])store.set(key,'preserve')
  const previous=new Map(store)
  expect(readHistory()).toEqual([])
  complete()
  const first=exportHistory()
  complete(true)
  const all=exportHistory()
  clearHistory()
  expect(store).toEqual(previous)
  expect(importHistory(first)).toBe(1)
  expect(previewHistory(all)).toEqual({add:1,duplicates:1})
  expect(exportHistory()).toBe(first)
  const row=readHistory()[0]
  const invalid=[{...row,id:'abc'},{...row,active:-1},{...row,active:123},{...row,day:'2026-02-30'},
    {...row,keys:{A:1}},{...row,keys:{A:10,text:'답'}},{...row,stage:100},{...row,guide:2},
    {...row,recall:{...row.recall,solo:2}},{...row,recall:{...row.recall,groups:{}}},
    {...row,text:'personal data'},{...row,correct:20},{...row,ime:true},{...row,scope:'raw content'}]
  for(const bad of ['','{','null','{"version":2}',JSON.stringify({version:1,count:2,entries:[row]}),
    JSON.stringify({version:1,count:2,entries:[row,row]}),...invalid.map(e=>JSON.stringify({version:1,count:1,entries:[e]}))]){
    expect(()=>previewHistory(bad)).toThrow()
    expect(()=>importHistory(bad)).toThrow()
  }
  expect(exportHistory()).toBe(first)
  expect(importHistory(all)).toBe(1)
  expect(importHistory(all)).toBe(0)
  expect(exportHistory()).toBe(all)
})

it('keeps the result when storage is blocked and never partially restores a backup',()=>{
  complete()
  complete()
  const json=exportHistory()
  clearHistory()
  const previous=complete()
  vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw Error('quota')})
  expect(()=>importHistory(json)).toThrow()
  expect(complete()).toMatchObject({saved:false,entry:{completed:2}})
  expect(readHistory()).toEqual([previous.entry])
  vi.stubGlobal('localStorage',undefined)
  expect(complete().saved).toBe(false)
})

it('can restore 1,000 rounds in one write and append independently in another tab',()=>{
  const first=new HistoryRun({...setup,guide:1})
  const second=new HistoryRun({...setup,guide:1})
  const rows=Array.from({length:1000},(_,i)=>complete(false,new Date(2026,11,20,0,0,i)).entry)
  const json=exportHistory()
  expect(json.length).toBeLessThan(2500000)
  clearHistory()
  expect(importHistory(json)).toBe(1000)
  expect(store.size).toBe(1)
  expect(readHistory()).toEqual(rows.reverse())
  for(const tab of [second,first]){
    tab.key('k',true,true)
    tab.finish()
  }
  expect(store.size).toBe(3)
  expect(readHistory()).toHaveLength(1002)
})

it('isolates a local corrupt batch without hiding good rounds, but rejects damaged imports',()=>{
  const good=complete()
  const broken=historyPrefix+'b'.repeat(32)
  store.set(broken,'{')
  const another=complete(true)
  const notify=vi.fn()
  const entries=readHistory(notify)
  expect(notify).toHaveBeenCalledWith(1)
  expect(entries).toEqual(expect.arrayContaining([good.entry,another.entry]))
  expect(JSON.parse(exportHistory()).count).toBe(2)
  expect(()=>importHistory('{')).toThrow()
  expect(store.get(broken)).toBe('{')
  clearHistory()
  expect(store.size).toBe(0)
})


function adventure(difficulty:Difficulty,delay=0,errors=0,stage=0){
  const guide={Easy:1,Normal:7,Hard:6}[difficulty]
  const run=new HistoryRun({...setup,guide,stage,goal:1})
  const tutor=new Tutor(true)
  const score=new ScoreRun(difficulty)
  run.running(true,0)
  score.running(true,0)
  score.begin(3,0)
  tutor.begin('한',guide,0)
  for(let i=0;i<errors;i++){
    run.key('x',false,false)
    tutor.attempt(false,i)
    score.miss()
  }
  for(const k of 'gks'){
    run.key(k,true,k==='s')
    tutor.attempt(true,delay+100)
  }
  score.complete(delay+100)
  run.finish(tutor,delay+100,new Date(),score.result())
  return run
}

it('keeps zero point self-recall and assisted full marks independent of difficulty and rank',()=>{
  const zero=adventure('Hard',6500)
  expect(zero.saved).toBe(true)
  expect(zero.previousBest).toBeUndefined()
  expect(zero.entry).toMatchObject({score:{rank:'D',points:0,max:100,timeLoss:100},fixed:{solo:1,ok:1,help:0},recall:null})
  expect(adventure('Easy').entry).toMatchObject({score:{rank:'SSS'},fixed:{solo:0,ok:1,help:1}})
  expect(adventure('Normal',2400).entry).toMatchObject({score:{points:100},recall:{solo:0,ok:1,help:1}})
  expect(adventure('Normal',0,5).entry).toMatchObject({score:{points:0,misses:5,mistakeLoss:100},recall:{n:1,ok:0,solo:0}})
  const rows=readHistory()
  expect(rows).toHaveLength(4)
  expect(bestFor(rows,0,'Hard')).toEqual(zero.entry!.score)
  expect(bestFor(rows,1,'Hard')).toBeUndefined()
  expect(adventure('Hard',0,1,1).previousBest).toBeUndefined()
  const better=adventure('Hard',0,1)
  expect(better.previousBest).toEqual(zero.entry!.score)
  expect(adventure('Hard',0,1).previousBest).toEqual(better.entry!.score)
  expect(adventure('Hard',0,2).previousBest).toEqual(better.entry!.score)
  expect(bestFor(readHistory(),0,'Hard')).toMatchObject({rank:'A',points:80})
  const e=better.entry!
  const more={...e,score:{...e.score!,points:150,max:200,rank:'B'}}
  const otherVersion={...e,score:{...e.score!,version:2,points:100,rank:'SSS'}}
  expect(bestFor([more,otherVersion,e],0,'Hard')).toEqual(e.score)
})

it('round trips Encore and scored JSON together, rejecting malformed or conflicting scores',()=>{
  const old=complete()
  const legacyJSON=exportHistory()
  const round=adventure('Hard',0,2)
  const row=round.entry!
  const score=row.score!
  const mixed=exportHistory()
  clearHistory()
  expect(importHistory(legacyJSON)).toBe(1)
  expect(readHistory()[0]).toEqual(old.entry)
  expect(readHistory()[0].score).toBeUndefined()
  expect(previewHistory(mixed)).toEqual({add:1,duplicates:1})
  expect(importHistory(mixed)).toBe(1)
  expect(importHistory(mixed)).toBe(0)
  expect(bestFor(readHistory(),0,'Hard')).toEqual(score)
  expect(exportHistory()).toEqual(mixed)
  clearHistory()
  expect(bestFor(readHistory(),0,'Hard')).toBeUndefined()
  const broken=[{version:99},{difficulty:'easy'},{difficulty:'Normal'},{difficulty:'Easy'},
    {points:-1},{points:60.5},{max:300},{timeLoss:1},{mistakeLoss:-1},{misses:1},
    {rank:'SSS'},{misses:5},{points:100,rank:'SSS',mistakeLoss:0},{answer:'sensitive'}]
  for(const bad of [...broken.map(part=>({...row,score:{...score,...part}})),{...row,review:true},
    {...row,score:null},{...row,kind:'基礎レッスン'}]){
    expect(()=>importHistory(JSON.stringify({version:1,count:2,entries:[old.entry,bad]}))).toThrow()
    expect(readHistory()).toEqual([])
  }
  importHistory(mixed)
  vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw Error('quota')})
  const unsaved=adventure('Hard')
  expect(unsaved.saved).toBe(false)
  expect(unsaved.previousBest).toEqual(score)
  expect(exportHistory()).toEqual(mixed)
})
