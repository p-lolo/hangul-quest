import {describe,expect,it} from 'vitest'
import {credit,decode,draw,fresh,level,odds,threshold,today} from './growth.ts'
import {Tutor} from './learning.ts'
import {tempo,score} from './score.ts'

describe('Chronicle growth is separate from exam grades',()=>{
  it('accepts every level boundary, including multiple levels in one run',()=>{
    for(let i=2;i<101;i++){
      expect(level(threshold(i)-1)).toBe(i-1)
      expect(level(threshold(i))).toBe(i)
    }
    const s=fresh()
    expect(credit(s,'2026-12-23',100,80,true)).toEqual({xp:180,solo:80,daily:true,tickets:3,up:true})
    expect(s.tickets).toBe(3)
    expect(s.solo).toBe(80)
  })
  it('keeps the targets and grants exactly one daily ticket even after going back across midnight',()=>{
    const s=fresh(),d='2026-12-23',next='2026-12-24'
    const goal=today(s,d).goal
    expect(credit(s,d,1,0,false).daily).toBe(false)
    expect(credit(s,d,goal*2-1,0,false).daily).toBe(true)
    const saved=decode(JSON.stringify(s))
    expect(credit(saved,next,100,0,false).daily).toBe(true)
    expect(credit(saved,d,100,30,true).daily).toBe(false)
    expect(today(saved,d).goal).toBe(goal)
    expect(saved.xp).toBe(230+goal*2)
  })
  it('renders the four odds, no duplicates or empty purchases',()=>{
    const s=fresh()
    expect(draw(s,0)).toBe(-1)
    s.tickets=7
    expect(odds(s)[5]).toBeCloseTo(.05)
    expect(odds(s)[0]).toBeCloseTo(.55/3)
    expect(draw(s,.999)).toBe(5)
    expect(odds(s)[5]).toBe(0)
    for(let i=0;i<5;i++)expect(draw(s,0)).toBe(i)
    expect(draw(s,.5)).toBe(-1)
    expect(s.tickets).toBe(1)
    expect(new Set(s.owned).size).toBe(6)
  })
  it('refuses malformed, future or inconsistent ledgers',()=>{
    for(const patch of [{version:2},{tickets:-1},{xp:'a'},{owned:[1,1]},{look:2},{days:{x:{}}},{dates:{a:'2026-02-31'}}])
      expect(()=>decode(JSON.stringify({...fresh(),...patch}))).toThrow()
  })
  it('uses the same solo definition as the original Tutor',()=>{
    const t=new Tutor(true)
    for(const time of [0,100,200]){
      t.begin('가',7,time)
      if(time===0)t.reveal()
      if(time===100)t.attempt(false,time+1)
      t.attempt(true,time+10)
      t.attempt(true,time+20)
    }
    expect(t.session.recall.all).toMatchObject({n:3,solo:1,ok:2,help:1})
  })
  it('has a dedicated quiet room score with finite notes',()=>{
    expect(tempo(6,19)).toBe(78)
    const colors=new Set<string>()
    for(let i=0;i<512;i++)score(6,19,i,0,(pitch,after,length,gain,color)=>{
      expect([pitch,after,length,gain].every(Number.isFinite)).toBe(true)
      colors.add(color!)
    })
    expect(colors.size).toBeGreaterThanOrEqual(4)
  })
})
