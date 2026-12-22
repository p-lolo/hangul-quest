// Reproduce the synthetic Adventure Score profiles: node scripts/balance.mjs
import assert from 'node:assert/strict'
import {ScoreRun,rate,scoreVersion,timing} from '../src/adventureScore.ts'
import {split} from '../src/guided.ts'
import {airport} from '../src/travel.ts'
import {route} from '../src/route.ts'

const difficulties=['Easy','Normal','Hard']
const counts=items=>items.flatMap(p=>split(p.ko).words.flat().filter(part=>part.keys.trim()).map(p=>p.keys.length))
const first=counts(airport.items)
const pools=route.map(s=>counts([...s.words,...s.lines]))
const profiles=[
  {name:'fastClean',think:250,perKey:200,misses:0},
  {name:'fastOneMiss',think:250,perKey:200,misses:1},
  {name:'steadyClean',think:1000,perKey:500,misses:0},
  {name:'slowClean',think:2000,perKey:500,misses:0},
  {name:'verySlowClean',think:3000,perKey:1000,misses:0},
  {name:'fiveMisses',think:250,perKey:200,misses:5}
]

function simulate(difficulty,sequence,profile){
  const run=new ScoreRun(difficulty)
  let now=0
  run.running(true,now)
  for(const keys of sequence){
    run.begin(keys,now)
    for(let i=0;i<profile.misses;i++)run.miss()
    now+=profile.think+profile.perKey*keys
    run.complete(now)
  }
  const result=run.result()
  assert.equal(result.points+result.timeLoss+result.mistakeLoss,result.max)
  if(profile.misses>=5)assert.equal(result.points,0)
  return {...result,rate:rate(result.points,result.max)}
}

// Check ordering over an independent sweep, including the effective rounding boundaries.
let combinations=0
for(const keys of [2,3,4,5]){
  const previous=difficulties.map(()=>Array(7).fill(100))
  for(let ms=0;ms<=14000;ms+=10){
    const modes=difficulties.map((difficulty,d)=>{
      const run=new ScoreRun(difficulty)
      run.begin(keys,0)
      run.running(true,0)
      let prior=100
      return previous[d].map((earlier,m)=>{
        if(m)run.miss()
        const points=run.gauge(ms).points
        assert(points>=0&&points<=prior&&points<=earlier)
        if(m>=5)assert.equal(points,0)
        previous[d][m]=prior=points
        combinations++
        return points
      })
    })
    for(let m=0;m<=6;m++)assert(modes[0][m]>=modes[1][m]&&modes[1][m]>=modes[2][m])
  }
}

// Target exact .5 scores with different time origins. Ignore mathematical
// ties that a microsecond clock cannot represent.
let halfPointChecks=0
for(const d of difficulties)for(const n of [2,3,4,5])for(let m=0;m<5;m++){
  const {grace,decay}=timing(d,n)
  const cap=100-20*m
  for(let p=0;p<cap;p++){
    const elapsed=grace+decay-decay*(p+.5)/cap
    if(!Number.isInteger(elapsed*1000))continue
    for(const start of [.1,81.2,512.333,4000.1,8191.7,10000.4,500000.155,524287.4]){
      const run=new ScoreRun(d)
      run.begin(n,start)
      run.running(true,start)
      for(let i=0;i<m;i++)run.miss()
      assert.equal(run.complete(start+elapsed).points,p+1)
      halfPointChecks++
    }
  }
}

const results=profiles.map(profile=>({
  ...profile,
  firstStage:difficulties.map(d=>simulate(d,first,profile)),
  // Pool-level sensitivity check, not the score of a random stage draw.
  stagePools:pools.map(seq=>difficulties.map(d=>simulate(d,seq,profile).rate))
}))
const sameTime=[1000,2000,2500,3000,4000,5500,6000,8000,12000].map(ms=>({
  ms,points:difficulties.map(d=>[2,3,4].map(n=>simulate(d,[n],{think:ms,perKey:0,misses:0}).points))
}))
console.log(JSON.stringify({scoreVersion,combinations,halfPointChecks,difficulties,
  method:'Synthetic ms per syllable = think + perKey × required keys. Misses per syllable. Same total time including corrections.',
  sameTimeKeys:[2,3,4],sameTime,firstStageSyllables:first.length,results},null,2))
