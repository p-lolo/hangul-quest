import {expect,it} from 'vitest'
import {bestDifference,nextRank,rank,rate,ScoreRun,timing,type Difficulty} from './adventureScore.ts'
import {split} from './guided.ts'
import {toKeys} from './hangul.ts'

function play(difficulty:Difficulty,syllable:string,ms:number,misses=0){
  const score=new ScoreRun(difficulty)
  score.begin(toKeys(syllable).length,1000)
  score.running(true,1000)
  for(let i=0;i<misses;i++)score.miss()
  return score.complete(1000+ms)
}

it('scores the fixed-clock acceptance cases, counting syllables in NFC and Shift as part of a key',()=>{
  const cases:[Difficulty,string,number,number,number,string][]=[
    ['Easy','가',5000,0,88,'GREAT'],
    ['Normal','가',2000,1,80,'GREAT'],
    ['Normal','한',2500,2,60,'GOOD'],
    ['Normal','한',5500,1,40,'OK'],
    ['Normal','관',3000,0,100,'PERFECT'],
    ['Normal','읽',3000,0,100,'PERFECT'],
    ['Normal','가',8000,0,0,'TIME UP'],
    ['Hard','가',2000,0,80,'GREAT'],
    ['Hard','가',6000,0,0,'TIME UP'],
    ['Normal','가',1000,5,0,'0 pt'],
    ['Normal','까',5000,0,50,'GOOD'],
    ['Normal','왔',6000,0,50,'GOOD']
  ]
  for(const [d,s,t,m,points,label] of cases)expect(play(d,s,t,m)).toEqual({points,label})
})

it('does not round time points before the mistake multiplier, including half ties',()=>{
  // 51.25 * 0.4 = 20.5. Rounding the time component first would give 20.
  expect(play('Easy','가',7900,3).points).toBe(21)
  expect(play('Easy','가',7900.1,3).points).toBe(20)
  expect(play('Easy','가',7899.9,3).points).toBe(21)
  expect([0,1,2,3,4,5,6,100].map(n=>play('Normal','가',2000,n).points)).toEqual([100,80,60,40,20,0,0,0])
})

it('preserves half points when starting and pausing at fractional milliseconds',()=>{
  const s=new ScoreRun('Easy')
  s.begin(2,81.2)
  s.running(true,81.2)
  expect(s.gauge(8201.2).points).toBe(49)
  s.running(false,8201.2)
  s.running(true,10300.075)
  expect(s.complete(10300.075).points).toBe(49)
  s.begin(2,11111.525)
  expect(s.complete(19231.526).points).toBe(48)
})

it('keeps grace, decay and timeout boundaries distinct for every difficulty and key count',()=>{
  for(const difficulty of ['Easy','Normal','Hard'] as const){
    for(const syllable of ['가','한','읽','괆']){
      const score=new ScoreRun(difficulty)
      const keys=toKeys(syllable).length
      const {grace,decay}=timing(difficulty,keys)
      const end=grace+decay
      score.running(true,0)
      score.begin(keys,0)
      expect([grace-1,grace,grace+1].map(t=>score.gauge(t).phase)).toEqual(['full','full','falling'])
      expect(score.gauge(grace+decay/2)).toMatchObject({phase:'falling',points:50})
      expect([end-1,end,end+1].map(t=>play(difficulty,syllable,t).label)).toEqual(['0 pt','TIME UP','TIME UP'])
    }
  }
})

it('counts initial thinking, freezes across overlapping pauses and ignores idle and repeated completions',()=>{
  const s=new ScoreRun('Normal')
  s.begin(3,0)
  s.running(true,500)
  s.running(true,1500)
  s.running(false,2000)
  s.miss()
  s.running(false,3500)
  expect(s.gauge(11999)).toEqual({points:100,phase:'full',misses:0})
  s.complete(11999)
  expect(s.result()).toMatchObject({max:0,rank:''})
  s.running(true,12000)
  s.running(true,12500)
  expect(s.gauge(13000).phase).toBe('full')
  expect(s.gauge(13001).phase).toBe('falling')
  expect(s.complete(13001).points).toBe(100)
  s.complete(13001)
  expect(s.result()).toMatchObject({points:100,max:100,misses:0})
})

it('leaves spaces and punctuation unscored, allows finishing and keeps losses additive',()=>{
  const s=new ScoreRun('Normal')
  s.running(true,0)
  const parts=split('가 한!').words.flat()
  expect(parts.map(p=>p.keys.length)).toEqual([2,1,3,0])
  s.begin(2,0)
  expect(s.complete(8000).points).toBe(0)
  s.begin(0,8000)
  s.miss()
  s.complete(18000)
  s.begin(3,18000)
  s.miss()
  s.miss()
  expect(s.complete(23500).points).toBe(30)
  expect(s.result()).toEqual({version:1,difficulty:'Normal',rank:'D',points:30,max:200,
    misses:2,timeLoss:150,mistakeLoss:20})
})

it('compares the exact ratio at all rank thresholds and never rounds the display up',()=>{
  expect(rank(0,0)).toBe('')
  expect(rate(0,0)).toBe('—')
  expect(rank(0,100)).toBe('D')
  expect(rate(0,100)).toBe('0.00%')
  for(const [threshold,below,at] of [[99,'SS','SSS'],[95,'S','SS'],[90,'A','S'],[80,'B','A'],[70,'C','B'],[60,'D','C']] as const){
    expect(rank(threshold*1000-1,100000)).toBe(below)
    expect(rate(threshold*1000-1,100000)).toBe((threshold-1)+'.99%')
    expect(rank(threshold*1000,100000)).toBe(at)
    expect(rank(threshold*1000+1,100000)).toBe(at)
  }
})

it('shows the gap for this draw and a consistent percentage difference across different draws',()=>{
  const base=new ScoreRun('Normal').result()
  const prior={...base,points:2369,max:2400}
  const perfect={...base,points:2300,max:2300}
  expect(rate(prior.points,prior.max)).toBe('98.70%')
  expect(bestDifference(perfect,prior)).toContain('＋1.30ポイント')
  expect(bestDifference(prior,perfect)).toContain('1.30ポイント')
  expect(bestDifference(perfect,{...base,points:2400,max:2400})).toContain('同率')
  expect(nextRank(2369,2400)).toEqual({gap:7,label:'SSS',threshold:99})
  expect(nextRank(2376,2400)).toBeUndefined()
  expect(nextRank(0,2400)).toEqual({gap:1440,label:'C',threshold:60})
  expect(nextRank(0,0)).toBeUndefined()
})
