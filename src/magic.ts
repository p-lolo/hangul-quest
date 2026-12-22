import type {Guided} from './guided.ts'
import type {Cue} from './sound.ts'

export type Action=NonNullable<ReturnType<Guided['press']>>
export function feedback(action:Action,combo:number,adventure:boolean){
  const threshold=adventure && [10,20,30].includes(combo)?combo:0
  const cue:Cue=action==='finish'?'finish':threshold===30?'meteor':threshold===20?'gold':threshold===10?'assist':action
  return {threshold,cue}
}
