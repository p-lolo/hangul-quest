export type Difficulty='Easy'|'Normal'|'Hard'
export const scoreVersion=1
export type AdventureScore={
  difficulty:Difficulty,version:number,points:number,max:number,rank:string,
  misses:number,timeLoss:number,mistakeLoss:number
}
export type Verdict={points:number,label:string}

// All times use the same monotonic millisecond clock as the input handler.
export function timing(difficulty:Difficulty,keys:number){
  switch(difficulty){
    case 'Easy':return {grace:3000+500*keys,decay:8000}
    case 'Normal':return {grace:1000+500*keys,decay:6000}
    case 'Hard':return {grace:400+300*keys,decay:5000}
  }
}
const ranks=[[99,'SSS'],[95,'SS'],[90,'S'],[80,'A'],[70,'B'],[60,'C'],[0,'D']] as const

export function rank(points:number,max:number){
  return max?ranks.find(([minimum])=>points*100>=minimum*max)![1]:''
}
export function nextRank(points:number,max:number){
  const target=[...ranks].reverse().find(([minimum])=>points*100<minimum*max)
  if(target)return {label:target[1],threshold:target[0],gap:Math.ceil(max*target[0]/100)-points}
}
const hundredths=(points:number,max:number)=>Math.floor(points*10000/max)
export function bestDifference(s:AdventureScore,best:AdventureScore){
  const diff=s.points*best.max-best.points*s.max
  if(!diff)return '自己ベストと同率'
  // Match the two displayed percentages. Never promote a tie to a new best.
  const delta=Math.abs(hundredths(s.points,s.max)-hundredths(best.points,best.max))
  return (diff>0?'自己ベスト更新 ＋':'ベストまで ')+(delta?(delta/100).toFixed(2):'0.01未満')+'ポイント'
}
export function rate(points:number,max:number){
  return max?(hundredths(points,max)/100).toFixed(2)+'%':'—'
}

// Convert clock readings before subtraction. For example, 8201.2 − 81.2
// otherwise becomes 8120.000000000001 and drops an exact half-point tie.
const micros=(ms:number)=>Math.round(ms*1000)

export class ScoreRun{
  private readonly difficulty:Difficulty
  private sinceUs:number|null=null
  private elapsedUs=0
  private window:ReturnType<typeof timing>|null=null
  private errors=0
  private points=0
  private max=0
  private misses=0
  private timeLoss=0

  constructor(difficulty:Difficulty){this.difficulty=difficulty}

  // The caller combines pause, settings and document visibility into one flag.
  running(on:boolean,now:number){
    if(on)this.sinceUs??=micros(now)
    else if(this.sinceUs!==null){
      this.elapsedUs+=micros(now)-this.sinceUs
      this.sinceUs=null
    }
  }
  begin(keyCount:number,now:number){
    this.window=keyCount?timing(this.difficulty,keyCount):null
    this.errors=0
    this.elapsedUs=0
    if(this.sinceUs!==null)this.sinceUs=micros(now)
  }
  miss(){
    if(this.window&&this.sinceUs!==null)this.errors++
  }
  private remaining(now:number){
    if(!this.window)return 0
    const {grace,decay}=this.window
    const t=(this.elapsedUs+(this.sinceUs===null?0:micros(now)-this.sinceUs))/1000
    return Math.max(0,Math.min(decay,grace+decay-t))
  }
  gauge(now:number){
    const left=this.remaining(now)
    const decay=this.window?.decay??1
    // Multiply before dividing. This also avoids 1 - 0.2 * 3 rounding below 0.4.
    const points=Math.round(left*Math.max(0,100-20*this.errors)/decay)
    const phase:'zero'|'full'|'falling'=!points?'zero':left===decay?'full':'falling'
    return {points,phase,misses:this.errors}
  }
  complete(now:number):Verdict{
    if(!this.window||this.sinceUs===null)return {points:0,label:'0 pt'}
    const {points}=this.gauge(now)
    const left=this.remaining(now)
    this.max+=100
    this.points+=points
    this.misses+=this.errors
    // For the breakdown only, compare against the rounded no-miss score.
    this.timeLoss+=100-Math.round(left*100/this.window.decay)
    this.window=null
    this.errors=0
    const label=points===100?'PERFECT':points>=80?'GREAT':points>=50?'GOOD':
      points?'OK':left===0?'TIME UP':'0 pt'
    return {points,label}
  }
  result():AdventureScore{
    return {difficulty:this.difficulty,version:scoreVersion,points:this.points,max:this.max,
      rank:rank(this.points,this.max),misses:this.misses,timeLoss:this.timeLoss,
      mistakeLoss:this.max-this.points-this.timeLoss}
  }
}
