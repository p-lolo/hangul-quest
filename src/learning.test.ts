import {afterEach,expect,it,vi} from 'vitest'
import {Tutor,parts,stageAt,studyKey} from './learning.ts'
import {toKeys} from './hangul.ts'
import {partial,split} from './guided.ts'

afterEach(()=>vi.unstubAllGlobals())

function storage(){
  const data=new Map<string,string>()
  vi.stubGlobal('localStorage',{
    getItem:(id:string)=>data.get(id)??null,
    setItem:(id:string,text:string)=>data.set(id,text),
    removeItem:(id:string)=>data.delete(id)
  })
  return data
}
function complete(t:Tutor,char:string,level=7){
  t.begin(char,level,0)
  for(let i=1;i<=toKeys(char).length;i++)t.attempt(true,i*100)
}

it('matches every modern syllable with the existing 두벌식 input and spell boundaries',()=>{
  for(let n=0xac00;n<=0xd7a3;n++){
    const char=String.fromCharCode(n)
    const keys=toKeys(char)
    const built=parts(char)
    if(built.map(p=>p.keys).join('')!==keys || built.at(-1)!.end!==keys.length ||
      partial(char,keys.length)!==char || !split(char).ends.has(keys.length))throw Error(char)
  }
})
it('uses initial, vowel and optional final as separate units, even with Shift or multiple strokes',()=>{
  for(const [char,keys,letters] of [
    ['한','gks','ㅎㅏㄴ'],['가','rk','ㄱㅏ'],['각','rkr','ㄱㅏㄱ'],
    ['과','rhk','ㄱㅘ'],['까','Rk','ㄲㅏ'],['읽','dlfr','ㅇㅣㄺ'],
    ['밖','qkR','ㅂㅏㄲ'],['있','dlT','ㅇㅣㅆ'],['쟤','wO','ㅈㅒ'],['예','dP','ㅇㅖ']
  ]){
    expect(parts(char).map(p=>p.letter).join('')).toBe(letters)
    expect(parts(char).map(p=>p.keys).join('')).toBe(keys)
  }
  const stats=new Tutor(true)
  for(const char of '파차타카쟤예개게과왜외워웨위의밖있까')complete(stats,char)
  const s=stats.session.recall.stats
  expect(s['激音'].n).toBe(4)
  expect(s['濃音'].n).toBe(1)
  expect(s['Shift母音'].n).toBe(2)
  expect(s['複合母音'].n).toBe(7)
  expect(s['単打母音'].n).toBe(9)
  expect(s['単一パッチム'].n).toBe(2)
  expect(s['終声'].n).toBe(2)
  expect(s.Shift.n).toBe(5)
})
it('starts help at 2/4/6 seconds, excludes nested pauses and resets on a correct key',()=>{
  expect([0,1999,2000,3999,4000,5999,6000,12000].map(stageAt)).toEqual([0,0,1,1,2,2,3,3])
  const t=new Tutor(true)
  t.begin('한',7,0)
  t.attempt(true,100)
  t.pause(true,110)
  t.pause(true,250)
  t.attempt(false,2000)
  t.tick(8010)
  expect(t.stage).toBe(0)
  expect(t.wait(8010)).toBe(Infinity)
  t.pause(false,8110)
  t.tick(10099)
  expect(t.stage).toBe(0)
  t.tick(10100)
  expect(t.stage).toBe(1)
  t.tick(12100)
  expect(t.stage).toBe(2)
  t.tick(14100)
  expect(t.stage).toBe(3)
  t.attempt(true,14200)
  expect(t.stage).toBe(0)
  expect(t.wait(14201)).toBe(1999)
  t.attempt(true,14300)
  const {stats,all,duration,gaps,intervals}=t.session.recall
  expect(all).toMatchObject({n:1,ok:1,help:1,solo:0,time:100})
  expect([duration,gaps,intervals]).toEqual([6300,6200,2])
  expect(stats['初声 ㅎ']).toMatchObject({help:0,time:100})
  expect(stats['中声 ㅏ']).toMatchObject({help:1,time:6100})
  expect(stats['終声 ㄴ']).toMatchObject({help:1,time:100})
})
it('records one attempt for a double final and marks only the mistaken key position',()=>{
  const t=new Tutor(true)
  t.begin('읽'.normalize('NFD'),7,0)
  for(const ms of [100,200,300])t.attempt(true,ms)
  for(const ms of [400,500,600])t.attempt(false,ms)
  expect(t.session.recall.all.n).toBe(0)
  expect(t.stage).toBe(0)
  t.attempt(true,700)
  const {all,stats}=t.session.recall
  expect(all).toMatchObject({n:1,ok:0,solo:0,help:0})
  expect(stats['初声 ㅇ'].ok).toBe(1)
  expect(stats['中声 ㅣ'].ok).toBe(1)
  expect(stats['複合パッチム']).toMatchObject({n:1,ok:0,time:100})
  expect(stats['終声 ㄺ 1打目']).toMatchObject({n:1,ok:1})
  expect(stats['終声 ㄺ 2打目']).toMatchObject({n:1,ok:0})
})
it('counts the three learning outcomes independently and never carries help to the next syllable',()=>{
  const t=new Tutor(true)
  complete(t,'한')
  t.begin('과',7,500)
  t.setManual(true)
  t.setManual(false)
  for(const ms of [650,800,960])t.attempt(true,ms)
  t.begin('국',7,960)
  t.attempt(false,1010)
  for(const ms of [1040,1200,1350])t.attempt(true,ms)
  expect(t.session.recall.all).toMatchObject({n:3,ok:2,help:1,solo:1})
  expect(t.session.recall.stats['複合母音']).toMatchObject({n:1,ok:1,help:1})
  expect(t.session.recall.stats['中声 ㅜ']).toMatchObject({ok:1,help:0,solo:1})
  expect(t.session.recall.stats['初声 ㄱ'].recent.at(-1)).toEqual({ok:false,help:false,ms:50})
  for(const char of [' ','.','?','ㄱ']){
    t.begin(char,7,1350)
    t.attempt(true,2000)
  }
  expect(t.session.recall.all.n).toBe(3)
})
it('persists only aggregates by mode, omits repeat drills and resets only this record',()=>{
  const data=storage()
  data.set('quest.journey.v1','retained')
  const t=new Tutor()
  complete(t,'과',1)
  complete(t,'과',6)
  complete(t,'과')
  complete(new Tutor(true),'읽')
  const raw=data.get(studyKey)!
  expect(raw).not.toMatch(/과|읽|rhk|dlfr/)
  const loaded=new Tutor()
  expect(loaded.profile.fixed['中声 ㅘ']).toMatchObject({n:2,help:1,solo:1})
  expect(loaded.profile.recall['中声 ㅘ']).toMatchObject({n:1,help:0,solo:1})
  expect(loaded.profile.recall['終声 ㄺ']).toBeUndefined()
  loaded.reset()
  expect(new Tutor().profile).toEqual({fixed:{},recall:{}})
  expect([...data]).toEqual([['quest.journey.v1','retained']])
})
it('keeps playing when browser storage is unavailable without overwriting newer versions',()=>{
  const data=storage()
  const unknown='{"version":9}'
  data.set(studyKey,unknown)
  const t=new Tutor()
  complete(t,'까')
  expect(t.saved).toBe(false)
  expect(data.get(studyKey)).toBe(unknown)
  vi.stubGlobal('localStorage',undefined)
  const memory=new Tutor()
  complete(memory,'한')
  expect(memory.saved).toBe(false)
  expect(memory.profile.recall['終声 ㄴ'].solo).toBe(1)
})

it('does not turn a previously revealed letter into unaided practice when changing hints',()=>{
  const t=new Tutor(true)
  t.begin('한',1,0)
  t.switch(7,300)
  for(const ms of [400,600,700])t.attempt(true,ms)
  expect(t.session.fixed.all).toMatchObject({n:1,help:1,solo:0})
  complete(t,'국')
  expect(t.session.recall.all).toMatchObject({n:1,help:0,solo:1})
})

it('a stale session cannot overwrite records made by another tab',()=>{
  storage()
  const first=new Tutor()
  const second=new Tutor()
  complete(first,'가')
  complete(second,'나')
  expect(second.saved).toBe(false)
  expect(new Tutor().profile.recall['初声 ㄱ'].n).toBe(1)
  second.reset()
  complete(first,'한')
  expect(first.saved).toBe(false)
  expect(new Tutor().profile.recall).toEqual({})
})
