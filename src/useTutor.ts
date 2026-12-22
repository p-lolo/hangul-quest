import {useLayoutEffect,useReducer,useState} from 'react'
import {Tutor} from './learning.ts'
import {hints} from './Hints.tsx'
import {useOptions} from './Options.tsx'

export function useTutor(char:string,level:number,temporary:boolean,inactive:boolean,review=false,displayOnly=false){
  const [tutor]=useState(()=>{
    const t=new Tutor(review)
    // The first syllable becomes actionable when the input listeners mount.
    const now=performance.now()
    t.begin(char,level,now)
    t.pause(true,now)
    return t
  })
  const {visible}=useOptions()
  const [,refresh]=useReducer(n=>n+1,0)
  const recall=level===7
  const stage=recall?(tutor.manual?3:tutor.stage):0
  // A delayed hint timer must not count as assistance before React shows it.
  useLayoutEffect(()=>{
    if(displayOnly&&stage&&!inactive&&!visible&&!document.hidden)tutor.reveal()
  })
  useLayoutEffect(()=>{
    let id:number
    function sync(){
      clearTimeout(id)
      const now=performance.now()
      tutor.pause(inactive||visible||document.hidden,now)
      if(!recall || tutor.manual)return
      const before=tutor.stage
      tutor.tick(now,!displayOnly)
      if(tutor.stage!==before)refresh()
      const delay=tutor.wait(now)
      if(isFinite(delay))id=window.setTimeout(sync,Math.max(1,delay))
    }
    sync()
    document.addEventListener('visibilitychange',sync)
    return ()=>{clearTimeout(id);document.removeEventListener('visibilitychange',sync)}
  })
  function help(){
    tutor.setManual(!tutor.manual)
    refresh()
  }
  function change(n:number){
    tutor.switch(n,performance.now())
  }
  return {tutor,recall,stage,help,change,guide:recall?
    {letters:stage===3,fingers:false,highlight:stage>=2,keyboard:true,breakdown:stage>0}:hints(level,temporary)}
}
