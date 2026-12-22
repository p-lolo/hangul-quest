import {expect,it} from 'vitest'
import {category,comparison,percent,shiftDay,streak,summary} from './trends.ts'
import type {Entry,Segment} from './history.ts'
function example(day:string,n=10,solo=8):Entry{
  const recall:Segment={n,solo,ok:solo,time:0,duration:0,help:0,groups:{}}
  return {id:day,at:Date.parse(day),kind:'冒険',stage:0,guide:7,scope:'sample',day,review:false,
    ime:false,keys:{A:n},active:0,completed:5,correct:5,fixed:null,recall}
}
it('divides combined counts and distinguishes zero from no data',()=>{
  const s=summary([example('2026-01-01'),example('2026-01-02',2,1)])
  expect(percent(s.solo,s.n)).toBe('75%')
  expect(percent(0,1)).toBe('0%')
  expect(percent(0,0)).toBe('未計測')
  expect(s.presses).toBe(12)
})
it('counts a streak across leap day without inventing entries on days off',()=>{
  const list=['2024-02-26','2024-02-28','2024-02-29','2024-03-01','2024-03-01'].map(day=>example(day))
  expect(streak(list,'2024-03-01')).toBe(3)
  expect(streak(list,'2024-03-02')).toBe(3)
  expect(streak(list,'2024-03-03')).toBe(0)
  expect(shiftDay('2026-01-01',-1)).toBe('2025-12-31')
})
it('compares only the preceding matching scope and guide, outside review',()=>{
  const e=example('2026-01-06')
  const previous=example('2026-01-01',10,6)
  const mismatch=example('2026-01-05')
  const data=[e,{...mismatch,review:true},{...mismatch,guide:6},{...mismatch,scope:'another'},{...mismatch,stage:2}]
  expect(comparison(e,data)).toContain('初回')
  expect(comparison(e,[...data,previous])).toBe('前回 6/10 → 今回 8/10（+20ポイント）')
  expect(comparison({...e,guide:0},data)).toBe('')
})
it('keeps chronological order within recent group samples',()=>{
  const segments=['00111','1111100000','1111111111'].map(recent=>{
    const s=example('2026-01-02',recent.length,5).recall!
    s.groups={激音:{n:recent.length,solo:5,help:0,ok:5,time:0,recent}}
    return s
  })
  const group=category(segments,'激音')
  expect(group.last).toBe('0000000111')
  expect(group.recent.length).toBe(20)
})

it('only compares the same difficulty and score version, including when guides match Encore',()=>{
  const score={version:1,difficulty:'Hard' as const,points:0,max:1000,rank:'D',timeLoss:1000,mistakeLoss:0,misses:0}
  const now={...example('2026-02-01',10,9),guide:6,score,fixed:example('2026-02-01',10,9).recall,recall:null}
  const previous={...now,id:'previous',at:now.at-1,fixed:example('2026-01-31',10,7).recall}
  const legacy={...previous,score:undefined}
  const otherVersion={...previous,score:{...score,version:2}}
  const otherDifficulty={...previous,score:{...score,difficulty:'Normal' as const}}
  expect(comparison(now,[legacy,otherVersion,otherDifficulty])).toContain('初回')
  expect(comparison(now,[legacy,previous])).toContain('前回 7/10 → 今回 9/10')
  expect(comparison({...now,score:undefined},[previous])).toContain('初回')
})
