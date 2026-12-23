import {afterEach,expect,test,vi} from 'vitest'
import {adaptive,add,applyBatch,codes,fresh,grade,ledger,load,median,Tracker,weights,type Hit} from './mastery.ts'
import {blank,bookKey,lessons,library,rank,records,Training} from './training.ts'
import {split,Guided} from '../guided.ts'
import {courseFor,route} from '../route.ts'
import {ScoreRun} from '../adventureScore.ts'
import {shiftDay} from '../trends.ts'
import {glyph} from '../questions.ts'
const day='2026-12-01'
function hit(key='j',d=0,ok=true):Hit{
 return {key,ok,date:shiftDay(day,d),mode:'test',guide:6,first:false,ms:300,mix:ok?[]:['h'],topics:[],help:false}
}
function store(){
 const data=new Map<string,string>()
 vi.stubGlobal('window',{})
 vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)})
 vi.stubGlobal('navigator',{})
 return data
}
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()})
test('every physical and shift key gets three distinct target words',()=>{
 expect(codes).toHaveLength(33)
 for(const k of codes){
  const words=library(k)
  expect(new Set(words.map(p=>p.ko)).size).toBe(3)
  for(const w of words)expect(split(w.ko).code).toContain(k)
 }
})
test('calendar retention, advance only when due, two consecutive low evaluations to demote',()=>{
 const s=fresh()
 for(let n=0;n<20;n++)add(s,hit())
 const p=s.keys.j
 expect(p.grade).toBe(3)
 for(const [i,interval] of [1,2,2,4,4,4,4,8].entries()){
   add(s,hit('j',i))
   expect(p.interval).toBe(interval)
 }
 expect(p.grade).toBe(5)
 add(s,hit('j',8,false))
 expect(p.due).toBe(shiftDay(day,8))
 add(s,hit('j',8,false))
 expect(grade(p)).toBe(4);expect(p.grade).toBe(5)
 add(s,hit('j',8,false));expect(p.grade).toBeLessThan(5)
 expect(median([40,110,90,430])).toBe(100)
})
test('first error stays wrong after correction; keep partial and supported separately, exclude pause',()=>{
 store()
 const t=new Tracker('test')
 t.press('r','r','거',6,false,true,100,'id',false)
 t.press('j','h','거',6,false,false,210,'id',false)
 t.press('j','j','거',6,true,true,300,'id',true)
 t.freeze(true,310);t.freeze(false,6310)
 t.press('r','r','거',6,false,true,6500,'id',false)
 t.press('j','h','거',6,false,false,6510,'id',false)
 t.flush(true)
 const s=load()
 expect(s.keys.j).toMatchObject({n:2,ok:0,hints:1,unfinished:1,mix:{h:2}})
 expect(s.keys.r.start).toEqual([100,200])
 expect(s.days.length).toBe(2)
 expect(s.topics['pair.rj'].n).toBe(2)
})
test('seeded adaptive sampling over five classes; sparse, cold and fluent courses',()=>{
 const s=fresh(),keys='qwert'
 let seed=9321
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pool=[...keys].map(k=>({ko:glyph(k),ja:k,id:k,category:'test'}))
 expect(adaptive(pool,20,s,rand,day)).toHaveLength(5)
 for(const k of 'qwer')add(s,hit(k))
 s.keys.q.grade=1;s.keys.w.due=day;s.keys.r.grade=4
 const counts=weights.map(()=>0)
 for(let i=0;i<10000;i++)counts[keys.indexOf(adaptive(pool,1,s,rand,day)[0].id)]++
 console.info('seed 9321',counts)
 counts.forEach((n,i)=>expect(Math.abs(n-weights[i]*100)).toBeLessThan(165))
 for(const key of 'qwert'){add(s,hit(key));s.keys[key].grade=5}
 expect(new Set(adaptive(pool,6,s,rand,day)).size).toBe(5)
 expect(adaptive([],1,s,rand,day)).toEqual([])
})
test('100 stage × three difficulties with a populated ledger, all keys accepted, scoring intact',()=>{
 const db=store(),s=fresh()
 for(const k of codes)for(let i=0;i<6;i++)add(s,hit(k,0,k!=='j'))
 db.set(ledger,JSON.stringify(s))
 expect(route.length).toBe(100)
 for(let i=0;i<100;i++)for(const diff of ['Easy','Normal','Hard'] as const){
   const course=courseFor(i,false),run=new Guided(course),score=new ScoreRun(diff)
   expect(course.items).toHaveLength(route[i].count)
   expect(new Set(course.items).size).toBe(course.count)
   const retry=courseFor(i,false,course)
   expect(retry.items[0].ko).not.toBe(course.items[0].ko)
   score.running(true,0)
   let n=0
   for(const item of course.items)for(const char of split(item.ko).words.flat()){
     if(!char.keys)continue
     if(char.char!==' '){score.begin(char.keys.length,0);n++}
     for(const key of char.keys)if(run.press(key)==='miss')throw Error('bad input')
     if(char.char!==' ')score.complete(0)
   }
   expect(run.done).toBe(true);expect(score.result().points).toBe(n*100)
 }
})
test('exam stops at 60 active seconds, absent axes, closure, rank gates',()=>{
 const g=new Training(7,'j',0,false,0)
 g.freeze(true,5000);g.freeze(false,20000)
 g.input(g.run.expected,74999);g.input(g.run.expected,75000)
 expect(g.axes.kpm).toBe(1);expect(g.axes.tail).toBeNull()
 expect(g.done).toBe(true)
 const a={...g.axes,kpm:300,error:0,solo:100}
 expect(rank(a)).toBe(8)
 expect(rank({...a,error:61})).toBe(0)
 expect(rank({...a,solo:10})).toBe(0)
 const interrupted=new Training(7,'j',0,false,0)
 interrupted.finish();expect(interrupted.official).toBe(false)
 const star=new Training(5,'j',0,false,0)
 star.help();star.help()
 while(!star.done)star.input(star.run.expected,200)
 expect(star.official).toBe(false)
})
test('library attribution and no ghost text; corrupt and future versions protected',()=>{
 const db=store()
 const g=new Training(1,'j',0,false,0)
 while(!g.done)g.input(g.run.expected,g.last+90)
 expect(load().days.map(r=>r.guide)).toEqual([6,3,1])
 const mirror=new Training(4,'j',0,false,0)
 while(!mirror.done)mirror.input(mirror.run.expected,mirror.last+190)
 expect(records().ghost).toEqual(mirror.ticks)
 expect(db.get(bookKey)).not.toContain(lessons(4,'j')[0].ko)
 for(const bad of ['{','{"v":9}',JSON.stringify({...blank(),tests:[{a:{kpm:3},date:{}}]})]){
   db.set(bookKey,bad);db.set(ledger,bad)
   const duel=new Training(3,'j',0,false,0)
   duel.input(' ',110);expect(duel.unsaved).toBe(true)
   expect(db.get(bookKey)).toBe(bad);expect(db.get(ledger)).toBe(bad)
 }
})
test('long practice carries combo across decks, closing twice pays no second finish',()=>{
 const g=new Training(0,'j',0,false,0)
 g.continuous=true
 for(let i=0;i<202;i++)g.input(g.run.expected,300*i)
 expect(g.count).toBe(101)
 expect(g.run.best).toBe(202)
 g.finish();g.finish()
 expect(g.completed).toBe(101)
})
test('six years of synthetic daily activity keeps bounded detail and cumulative totals',()=>{
 const db=store(),s=fresh()
 applyBatch(s,Array.from({length:2192},(_,i)=>({...hit('j',i),topics:['word.'+i]})))
 db.set(ledger,JSON.stringify(s))
 const saved=load()
 expect(saved.days).toHaveLength(300)
 expect(Object.keys(saved.topics)).toHaveLength(1800)
 expect(saved.keys.j.n).toBe(2192)
 expect(saved.keys.j.dates).toHaveLength(32)
 expect(saved.keys.j.next).toHaveLength(31)
})
test('timing offset is circular and does not penalize an off-beat correct key',()=>{
 const g=new Training(6,'j',0,false,80)
 g.beatClock=()=>80
 g.input(g.run.expected,200)
 g.beatClock=()=>380
 g.input(g.run.expected,320)
 expect([g.hits,g.misses,g.beatHits]).toEqual([2,0,1])
})
