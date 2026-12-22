import {expect,it} from 'vitest'
import {Guided,split} from './guided.ts'
import {airport} from './travel.ts'
import {feedback} from './magic.ts'

it('emits once per streak and folds the 30th hit into the last victory',()=>{
  const run=new Guided({...airport,stage:0})
  const keys=airport.items.map(p=>split(p.ko).code).join('')
  const events=[]
  for(const [i,key] of [...keys].entries()){
    if(i===33){
      expect(run.press('!')).toBe('miss')
      expect(run.combo).toBe(0)
    }
    const event=feedback(run.press(key)!,run.combo,true)
    if(event.threshold)events.push([run.hits,event.cue,event.threshold])
  }
  expect(events).toEqual([[10,'assist',10],[20,'gold',20],[30,'meteor',30],
    [43,'assist',10],[53,'gold',20],[63,'finish',30]])
  expect(run.failedPositions).toBe(1)
  expect(run.hp).toBe(0)
  expect(feedback('star',30,false)).toEqual({cue:'star',threshold:0})
})
