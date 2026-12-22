import type {Guided} from './guided.ts'
import type {Cue} from './sound.ts'

export type Action=NonNullable<ReturnType<Guided['press']>>
export function feedback(action:Action,combo:number,adventure:boolean){
  const threshold=adventure && [10,20,30].includes(combo)?combo:0
  const cue:Cue=action==='finish'?'finish':threshold===30?'meteor':threshold===20?'gold':threshold===10?'assist':action
  return {threshold,cue}
}

export type Tier=10|20|30
export type Card=`${Tier}${'A'|'B'}`|'30R'
export type Cut={card:Card,tier:Tier,charging:boolean}
const combatRandom=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296

// This short-lived history belongs to the tab, so replaying a stage can also
// vary the artwork. A rare ticket never replaces the previous normal variant.
export class Draws{
  private last:Partial<Record<Tier,'A'|'B'>>={}
  draw(tier:Tier,random=combatRandom):Card{
    if(tier===30 && random()<.1)return '30R'
    const previous=this.last[tier]
    const weightA=previous==='A'?.25:previous==='B'?.75:.5
    const variant=random()<weightA?'A':'B'
    this.last[tier]=variant
    return `${tier}${variant}`
  }
}
const draws=new Draws()

// Called only on adjudicated input. Charging belongs to a single run, not
// the animation lifetime. Pausing never draws twice or loses a pending shot.
export class Encores{
  private pending:Card|null=null
  private draw:(tier:Tier)=>Card
  constructor(draw:(tier:Tier)=>Card=tier=>draws.draw(tier)){this.draw=draw}
  trigger(action:Action,combo:number):Cut|null{
    if(action==='miss'){
      this.pending=null
      return null
    }
    if(combo===10||combo===20)return {card:this.draw(combo),tier:combo,charging:false}
    if(combo===30)this.pending=this.draw(30)
    if(!this.pending || (action==='spark'&&combo!==30))return null
    const card=this.pending
    const charging=action==='spark'
    if(!charging)this.pending=null
    return {card,tier:30,charging}
  }
}
