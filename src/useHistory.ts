import {useLayoutEffect,useState} from 'react'
import {useOptions} from './Options.tsx'
import {HistoryRun} from './history.ts'

export function useHistory(create:()=>HistoryRun,guide:number,idle:boolean){
  const state=useState(create)
  const [record]=state
  const {visible}=useOptions()
  useLayoutEffect(()=>{
    record.guide(guide)
    const sync=()=>record.running(!idle&&!visible&&!document.hidden)
    sync()
    document.addEventListener('visibilitychange',sync)
    return ()=>document.removeEventListener('visibilitychange',sync)
  },[record,idle,guide,visible])
  return state
}
