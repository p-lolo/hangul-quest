import {useLayoutEffect,useState} from 'react'
import {Tracker} from './mastery.ts'
export function useTracker(mode:string,paused:boolean,done:boolean){
 const [t]=useState(()=>new Tracker(mode,performance.now()))
 useLayoutEffect(()=>{
  const sync=()=>t.freeze(paused||done||document.hidden,performance.now())
  sync()
  if(done)t.flush(true)
  document.addEventListener('visibilitychange',sync)
  return ()=>document.removeEventListener('visibilitychange',sync)
 },[t,paused,done])
 useLayoutEffect(()=>()=>t.flush(true),[t])
 return t
}
