// node --experimental-transform-types scripts/chronicle-sim.mjs [new-output-name]
// No browser data. The only inputs are invented daily practice totals.
import {fresh,credit,today,level,threshold,draw,odds,decode,tiers} from '../src/growth.ts'
import {shiftDay} from '../src/trends.ts'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const days=30,from='2026-12-23'
let seed=9465
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
for(let lv=1;lv<=100;lv++){
  assert.equal(level(threshold(lv)),lv)
  if(lv>1)assert.equal(level(threshold(lv)-1),lv-1)
}
const schedules=[
 ['ガイド付き短時間',12,0,0],['ガイド付き中時間',24,0,0],['入門冒険',30,0,2],
 ['自力中心・もくもく',30,20,0],['通常冒険',60,30,3],['熟練冒険',160,152,8]
]
const candidates={現行:()=>{},'代案 直近の完成数に合わせる':(s,d)=>{
 const recent=Object.values(s.days).slice(-7)
 const typical=recent.map(d=>d.n).sort((a,b)=>a-b)[Math.floor(recent.length/2)]
 const cap=typical>=80?50:typical>=45?25:12
 s.days[d]={...today(s,d),goal:Math.min(cap,today(s,d).goal)}
}}
const output={trials:10000,seed,days,from,drawOrder:{},scenarios:[]}
const firstDress=[],firstUR=[],firstCounts={}
for(let n=0;n<output.trials;n++){
 const s=fresh()
 s.tickets=tiers.length+1
 let wardrobe=false
 for(let j=1;j<=tiers.length;j++){
  const weights=odds(s)
  assert(Math.abs(weights.reduce((a,b)=>a+b)-1)<1e-8)
  const i=draw(s,random())
  assert(i>=0)
  if(j===1)firstCounts[tiers[i]]=(firstCounts[tiers[i]]||0)+1
  if(!wardrobe&&tiers[i]!=='R'){firstDress.push(j);wardrobe=true}
  if(tiers[i]==='UR')firstUR.push(j)
  assert.equal(new Set(s.owned).size,j)
 }
 assert.equal(draw(s,random()),-1)
 assert.equal(s.tickets,1)
}
function dist(a){a.sort((x,y)=>x-y);return {p10:a[a.length/10],p50:a[a.length/2],p90:a[.9*a.length],counts:Array.from({length:tiers.length},(_,i)=>a.filter(n=>n===i+1).length)}}
output.drawOrder={firstCounts,firstDress:dist(firstDress),firstUR:dist(firstUR)}
for(const [policy,preset] of Object.entries(candidates)){
 for(const [kind,n,solo,wins] of schedules){
  let s=fresh(),firstTicket=null,firstUp=null,soldOut=null,daysPaid=0
  const goals=[]
  for(let i=0;i<days;i++){
    const day=shiftDay(from,i)
    preset(s,day)
    const d=today(s,day)
    if(goals.at(-1)?.goal!==d.goal)goals.push({day:i+1,goal:d.goal})
    const runs=Math.max(1,wins)
    let awarded=false
    for(let r=0;r<runs;r++){
      const perRun=x=>Math.floor((r+1)*x/runs)-Math.floor(r*x/runs)
      const result=credit(s,day,perRun(n),perRun(solo),wins>0)
      if(result.tickets>0)firstTicket??=i+1
      if(result.up)firstUp??=i+1
      assert.equal(d.goal,today(s,day).goal)
      if(result.daily){assert(!awarded);awarded=true;daysPaid++}
      while(s.tickets&&s.owned.length<tiers.length)draw(s,random())
      if(s.owned.length===tiers.length)soldOut??=i+1
      s=decode(JSON.stringify(s))
    }
  }
  output.scenarios.push({policy,kind,n,solo,wins,firstTicket,firstUp,daysPaid,soldOut,endLevel:level(s.xp),left:s.tickets,goals})
 }
}
const test=fresh()
assert.equal(credit(test,from,100,100,true).daily,true)
const persisted=decode(JSON.stringify(test))
assert.equal(credit(persisted,from,100,100,true).daily,false)
assert.equal(credit(persisted,shiftDay(from,1),100,100,true).daily,true)
assert.equal(credit(persisted,from,100,100,true).daily,false)
writeFileSync(new URL(process.argv[2]??'../../chronicle-simulation.json',import.meta.url),JSON.stringify(output,null,2)+'\n')
console.log(output.drawOrder)
console.table(output.scenarios.map(({goals,...rest})=>({...rest,goals:goals.map(({day,goal})=>day+'→'+goal).join(' ')})))
