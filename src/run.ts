import {deck,glyph,type Settings} from './questions.ts'
import {toKeys} from './hangul.ts'

export type Plan={settings:Settings,pool:string[],name:string,course?:number,review?:boolean}
export function clock(ms:number){
  return [Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
}

// 1プレイだけが所有する状態。誤答は問題ごとに一度だけ記録する。
export class Run {
  plan:Plan
  draw:()=>string
  current:string
  next:string
  offset=0
  correct=0
  misses=0
  completed=0
  streak=0
  best=0
  wrong=false
  graded:boolean|null=null
  missed=new Set<string>()
  keys=new Set<string>()
  paused=false
  finish=''
  elapsed=0
  private last:number
  constructor(plan:Plan,now:number,random=Math.random){
    this.plan=plan
    this.draw=deck(plan.pool,random)
    this.current=this.draw()
    this.next=this.draw()
    this.last=now
  }
  get ime(){return this.plan.settings.target==='単語'}
  get limit(){return this.plan.settings.minutes*60000}
  get accuracy(){
    const total=this.correct+this.misses
    return total?(100*this.correct/total).toFixed(1)+'%':'—'
  }
  get speed(){return this.elapsed?Math.round((this.correct+this.misses)*60000/this.elapsed):0}
  get code(){return toKeys(this.current)}
  get lastQuestion(){return this.completed===this.plan.settings.count && this.completed>0}
  tick(now:number){
    if(this.finish) return false
    if(!this.paused) this.elapsed+=now-this.last
    this.last=now
    if(this.limit && this.elapsed>=this.limit){
      this.elapsed=this.limit
      this.finish='時間終了'
    }
    return !this.finish && !this.paused
  }
  pause(now:number){
    this.tick(now)
    if(!this.finish) this.paused=!this.paused
  }
  stop(now:number){
    this.tick(now)
    this.finish ||= '練習終了'
  }
  private score(ok:boolean){
    if(ok){
      this.correct++
      this.best=Math.max(this.best,++this.streak)
    } else {
      this.streak=0
      this.misses++
      this.missed.add(this.current)
    }
  }
  private advance(){
    if(this.lastQuestion){this.finish='目標達成！';return}
    this.current=this.next
    this.next=this.draw()
    this.offset=0
    this.graded=null
  }
  press(key:string,now:number){
    if(this.ime || !this.tick(now)) return
    const expected=this.code[this.offset]
    this.wrong=expected!==key
    this.score(!this.wrong)
    if(this.wrong) this.keys.add(glyph(expected))
    else if(++this.offset===this.code.length){
      this.completed++
      this.advance()
    }
  }
  answer(value:string,composing:boolean,now:number){
    if(!this.ime || !this.tick(now) || composing || !value.trim() || this.graded!==null) return
    this.graded=value.trim().normalize('NFC')===this.current
    this.score(this.graded)
    this.completed++
    if(this.lastQuestion) this.finish='回答完了'
  }
  proceed(now:number){
    if(this.tick(now) && this.graded!==null) this.advance()
  }
}
