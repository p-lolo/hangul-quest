import {expect,it} from 'vitest'
import {Draws,Encores,type Cut,type Tier} from './magic.ts'
import {Guided,split} from './guided.ts'
import {grade} from './progress.ts'
import {airport} from './travel.ts'

const values=(...rolls:number[])=>()=>{
  if(!rolls.length)throw Error('extra draw')
  return rolls.shift()!
}

it('splits first picks evenly, then allows either normal image to repeat 25% of the time',()=>{
  for(const tier of [10,20,30] as const){
    const pool=new Draws()
    const pick=(x:number)=>pool.draw(tier,tier===30?values(.6,x):values(x))
    expect(pick(.499)).toBe(tier+'A')
    expect(pick(.249)).toBe(tier+'A')
    expect(pick(.25)).toBe(tier+'B')
    expect(pick(.75)).toBe(tier+'B')
    expect(pick(.749)).toBe(tier+'A')
    expect(new Draws().draw(tier,()=>.5)).toBe(tier+'B')
  }
})

it('rolls the rare ticket independently, without overwriting normal picks or other tiers',()=>{
  const deck=new Draws()
  expect(deck.draw(30,values(.1,.4))).toBe('30A')
  expect(deck.draw(30,values(.09999))).toBe('30R')
  expect(deck.draw(30,values(0))).toBe('30R')
  expect(deck.draw(10,values(.4))).toBe('10A')
  expect(deck.draw(20,values(.4))).toBe('20A')
  expect(deck.draw(30,values(.1,.4))).toBe('30B')
})

it('keeps one card through the last syllable, cancels on miss and allows earning another',()=>{
  const calls:Tier[]=[]
  const events=new Encores(t=>{calls.push(t);return '30R'})
  expect(events.trigger('spark',30)).toEqual({tier:30,card:'30R',charging:true})
  expect(events.trigger('spark',31)).toBeNull()
  expect(events.trigger('miss',0)).toBeNull()
  expect(events.trigger('star',1)).toBeNull()
  expect(events.trigger('spark',30)?.charging).toBe(true)
  expect(events.trigger('finish',31)).toEqual({tier:30,card:'30R',charging:false})
  expect(calls).toEqual([30,30])
})

it('replays 1-1 with different cards but identical prompts, scores and a single final release',()=>{
  function runWith(roll:number){
    const game=new Guided({...airport,stage:0})
    const deck=new Draws()
    const magic=new Encores(t=>deck.draw(t,()=>roll))
    const keys=airport.items.map(p=>split(p.ko).code).join('')
    const events:Array<[number,Cut]>=[]
    const prompts=[]
    for(const [i,key] of [...keys].entries()){
      if(i===33)magic.trigger(game.press('!')!,game.combo)
      prompts.push(game.current.id)
      const action=game.press(key)!
      const cut=magic.trigger(action,game.combo)
      if(cut)events.push([game.hits,cut])
    }
    expect(events.map(([id])=>id)).toEqual([10,20,30,32,43,53,63])
    expect(events.filter(([,cut])=>cut.charging).map(([id])=>id)).toEqual([30])
    expect(events.at(-1)![1].card).toBe(roll===0?'30R':'30B')
    return {prompts,grade:grade(game),hp:game.hp}
  }
  expect(runWith(0)).toEqual(runWith(.99))
})
